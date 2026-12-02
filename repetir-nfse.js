// Repetir NFS-e — grava uma nota preenchida no Emissor Nacional (nfse.gov.br) e a repete.
//
// Gravar: preencha uma nota à mão. A cada "Avançar" a extensão anota os campos da etapa.
//         Na tela de revisão aparece "Salvar como modelo".
// Repetir: em "Nova NFS-e", escolha o modelo, preencha só os campos que mudam e clique em
//          Preencher. A extensão passa pelas etapas e para na revisão. Emitir é sempre manual.
//
// Roda no contexto da página (world: MAIN) porque usa o jQuery do próprio portal.
// Nada sai do navegador: os modelos ficam no localStorage de www.nfse.gov.br.

(function () {
  'use strict';
  if (window.__repetirNfse) return;
  window.__repetirNfse = true;
  const $ = window.jQuery;
  if (!$) return;

  const LS_MODELOS = 'repetir-nfse:modelos';
  const SS_GRAVACAO = 'repetir-nfse:gravacao';
  const SS_JOB = 'repetir-nfse:job';
  const ETAPAS = ['Pessoas', 'Servico', 'Tributacao'];
  const NOME_ETAPA = { Pessoas: 'Pessoas', Servico: 'Serviço', Tributacao: 'Valores' };
  const etapa = location.pathname.split('/').pop();
  const COR = '#2e6b3a';

  // ---- utilidades ------------------------------------------------------------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, ms) {
    const fim = Date.now() + ms;
    while (Date.now() < fim) {
      try { if (fn()) return true; } catch (e) { /* ainda não */ }
      await sleep(150);
    }
    return false;
  }
  const ocioso = () => waitFor(() => !$.active, 15000); // sem AJAX pendente

  const lerJSON = (store, k) => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
  const modelos = () => lerJSON(localStorage, LS_MODELOS) || [];
  const salvarModelos = (m) => localStorage.setItem(LS_MODELOS, JSON.stringify(m));
  const job = () => lerJSON(sessionStorage, SS_JOB);
  const salvarJob = (j) => (j ? sessionStorage.setItem(SS_JOB, JSON.stringify(j)) : sessionStorage.removeItem(SS_JOB));

  function h(tag, props, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v);
    }
    for (const f of filhos.flat()) if (f != null) el.append(f);
    return el;
  }

  function hoje() {
    const d = new Date();
    return [d.getDate(), d.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('/') + '/' + d.getFullYear();
  }

  // Mesma regra dos campos .monetario do portal: só dígitos, os dois últimos são centavos.
  function mascaraMoeda(valor) {
    const d = String(valor).replace(/\D/g, '').replace(/^0+/, '');
    if (!d) return '';
    const c = d.padStart(3, '0');
    return c.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c.slice(-2);
  }
  function mascaraData(valor) {
    const d = String(valor).replace(/\D/g, '').slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
  }
  const MASCARAS = { moeda: mascaraMoeda, percentual: mascaraMoeda, data: mascaraData };
  const VALIDO = { moeda: (v) => /,\d{2}$/.test(v), percentual: (v) => /,\d{2}$/.test(v), data: (v) => /^\d{2}\/\d{2}\/\d{4}$/.test(v) };

  // ---- leitura do formulário ---------------------------------------------------
  // Um campo conta se a pessoa consegue vê-lo e mexer nele. Ocultos e somente leitura
  // são preenchidos pelo próprio portal.
  function ativo(el) {
    if (el.disabled || el.type === 'hidden' || el.readOnly) return false;
    if (el.closest('#repetir-nfse')) return false;
    if (el.type === 'radio' || el.type === 'checkbox') return $(el).parent().is(':visible');
    if (el.tagName === 'SELECT') return $(el).is(':visible') || $(el).next('.chosen-container, .select2').is(':visible');
    return $(el).is(':visible');
  }

  function rotulo(el) {
    let l = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (!l || !l.textContent.trim()) l = $(el).closest('.form-group').find('label').first()[0];
    const t = (l && l.textContent) || el.name;
    return t.replace(/\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function mascaraDe(el) {
    const c = $(el);
    if (c.hasClass('monetario')) return 'moeda';
    if (c.hasClass('percentual')) return 'percentual';
    if (c.hasClass('data')) return 'data';
    return null;
  }

  function capturar() {
    const campos = [];
    $('input, select, textarea').each((i, el) => {
      if (!el.name || !ativo(el)) return;
      if (el.type === 'radio') {
        if (el.checked) campos.push({ n: el.name, t: 'radio', v: el.value });
      } else if (el.type === 'checkbox') {
        campos.push({ n: el.name, t: 'checkbox', v: el.checked });
      } else if (el.tagName === 'SELECT') {
        if (!el.value) return;
        const opt = el.options[el.selectedIndex];
        campos.push({
          n: el.name,
          t: $(el).hasClass('select2-hidden-accessible') ? 'select2' : 'select',
          v: el.value,
          txt: opt ? opt.text : '',
        });
      } else if (el.value !== '') {
        campos.push({ n: el.name, t: 'text', v: el.value, mask: mascaraDe(el), label: rotulo(el) });
      }
    });
    return campos;
  }

  // ---- escrita no formulário ---------------------------------------------------
  const porNome = (n) => document.getElementsByName(n);

  async function escolherSelect2(el, c) {
    const $el = $(el);
    const termo = (c.txt || c.v).split(' - ')[0].trim() || c.v;
    const opcao = () => $('.select2-results__option').filter((i, e) => {
      const t = $(e).text().trim();
      return t === c.txt || t.startsWith(termo);
    });
    for (let t = 0; t < 4 && el.value !== c.v; t++) {
      $el.select2('open');
      await sleep(500);
      $('.select2-container--open .select2-search__field').val(termo).trigger('input').trigger('keyup');
      if (await waitFor(() => opcao().length, 6000)) {
        opcao().first().trigger('mouseup');
        await waitFor(() => el.value === c.v, 3000);
      } else {
        $el.select2('close');
        await sleep(1000);
      }
    }
    return el.value === c.v;
  }

  async function aplicarCampo(c, v) {
    if (c.t === 'radio') {
      const alvo = () => [...porNome(c.n)].find((e) => e.value === v);
      await waitFor(() => alvo() && ativo(alvo()), 6000);
      const e = alvo();
      if (!e) return false;
      if (!e.checked) $(e).prop('checked', true).trigger('click').trigger('change');
      return true;
    }

    await waitFor(() => [...porNome(c.n)].some(ativo), 6000);
    const el = [...porNome(c.n)].find(ativo) || porNome(c.n)[0];
    if (!el) return false;

    if (c.t === 'checkbox') {
      if (el.checked !== v) $(el).trigger('click');
      return true;
    }
    if (c.t === 'select') {
      if (el.value === v) return true;
      if (!(await waitFor(() => [...el.options].some((o) => o.value === v), 10000))) return false;
      $(el).val(v).trigger('change').trigger('chosen:updated');
      return true;
    }
    if (c.t === 'select2') {
      if (el.value === v) return true;
      return escolherSelect2(el, { ...c, v });
    }
    if (el.value !== v) $(el).val(v).trigger('input').trigger('keyup').trigger('change').trigger('blur');
    return true;
  }

  function avancar() {
    const b = $('button, input[type=submit]').filter((i, e) => (e.textContent || e.value || '').trim() === 'Avançar')[0];
    if (b) b.click();
    return !!b;
  }

  // ---- aviso flutuante ---------------------------------------------------------
  function aviso(msg, erro) {
    let el = document.getElementById('repetir-nfse-aviso');
    if (!el) {
      el = h('div', {
        id: 'repetir-nfse-aviso',
        style: 'position:fixed;right:16px;bottom:16px;z-index:99999;max-width:360px;padding:10px 14px;border-radius:6px;font:13px sans-serif;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);white-space:pre-line',
      });
      document.body.append(el);
    }
    el.style.background = erro ? '#b3261e' : COR;
    el.textContent = msg;
  }

  // ---- repetir: executa a etapa atual -------------------------------------------
  async function executar(j) {
    const campos = j.modelo.etapas[etapa];
    if (!campos) return;
    if (j.feitas.includes(etapa)) {
      // Voltamos para a mesma etapa: o portal recusou algum campo.
      aviso(`O portal recusou a etapa ${NOME_ETAPA[etapa]}. Corrija os campos em vermelho e siga à mão.`, true);
      salvarJob(null);
      return;
    }
    aviso(`Preenchendo ${NOME_ETAPA[etapa]}…`);
    const valores = {};
    for (const x of j.variaveis) if (x.etapa === etapa) valores[x.n] = x.valor;

    await ocioso();
    const falhas = [];
    for (const c of campos) {
      const v = c.n in valores ? valores[c.n] : c.v;
      let ok = false;
      try { ok = await aplicarCampo(c, v); } catch (e) { ok = false; }
      if (!ok) falhas.push(c.label || c.txt || c.n);
      await sleep(60);
      await ocioso();
    }
    j.feitas.push(etapa);
    j.ts = Date.now();
    salvarJob(j);

    if (falhas.length) {
      aviso(`${NOME_ETAPA[etapa]}: não consegui preencher\n• ${falhas.join('\n• ')}\nConfira e clique em Avançar.`, true);
      return;
    }
    aviso(`${NOME_ETAPA[etapa]} preenchida. Avançando…`);
    await sleep(400);
    if (!avancar()) aviso('Não achei o botão Avançar.', true);
  }

  // ---- painel --------------------------------------------------------------------
  const estiloInput = 'width:100%;box-sizing:border-box;padding:4px 6px;border:1px solid #bbb;border-radius:4px;font:13px sans-serif';
  const estiloBotao = (cheio) =>
    `padding:6px 10px;border-radius:4px;cursor:pointer;font:13px sans-serif;border:1px solid ${COR};` +
    (cheio ? `background:${COR};color:#fff` : `background:#fff;color:${COR}`);

  function painelBase(titulo) {
    document.getElementById('repetir-nfse')?.remove();
    const corpo = h('div', {});
    const min = h('button', { textContent: '–', title: 'Minimizar', style: 'border:0;background:none;font:16px sans-serif;cursor:pointer;color:' + COR });
    min.onclick = () => {
      const fechado = corpo.style.display === 'none';
      corpo.style.display = fechado ? '' : 'none';
      min.textContent = fechado ? '–' : '+';
    };
    const p = h('div', {
      id: 'repetir-nfse',
      style: 'position:fixed;right:16px;top:90px;z-index:99999;background:#fff;border:2px solid ' + COR +
        ';border-radius:8px;padding:10px 14px;font:13px sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25);width:270px;max-height:80vh;overflow:auto',
    },
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      h('b', { textContent: titulo, style: 'color:' + COR }), min),
    corpo);
    document.body.append(p);
    return corpo;
  }

  function campoTexto(label, valor, mask) {
    const inp = h('input', { value: valor || '', style: estiloInput });
    if (mask) {
      inp.inputMode = 'numeric';
      inp.placeholder = mask === 'data' ? 'dd/mm/aaaa' : '0,00';
      inp.addEventListener('input', () => { inp.value = MASCARAS[mask](inp.value); });
    }
    const wrap = h('div', { style: 'margin-top:8px' }, h('label', { textContent: label, style: 'display:block;margin-bottom:2px;color:#333' }), inp);
    return { wrap, inp };
  }

  // Etapa Pessoas: escolher modelo e repetir
  function painelRepetir() {
    const corpo = painelBase('Repetir NFS-e');
    const lista = modelos();

    if (!lista.length) {
      corpo.append(h('p', {
        style: 'margin:8px 0 0;color:#444;line-height:1.4',
        textContent: 'Nenhum modelo ainda. Preencha esta nota à mão uma vez. Na tela de revisão vai aparecer "Salvar como modelo".',
      }));
      corpo.append(rodapeImportar());
      return;
    }

    const escolha = h('select', { style: estiloInput + ';margin-top:8px' },
      lista.map((m, i) => h('option', { value: String(i), textContent: m.nome })));
    const campos = h('div', {});
    const erro = h('div', { style: 'color:#b3261e;margin-top:6px;font-size:12px' });
    let entradas = [];

    function desenhar() {
      const m = lista[Number(escolha.value)];
      campos.replaceChildren();
      entradas = m.variaveis.map((x) => {
        const padrao = x.mask === 'data' ? hoje() : (m.ultimo && m.ultimo[x.n]) || '';
        const { wrap, inp } = campoTexto(x.label, padrao, x.mask);
        campos.append(wrap);
        return { x, inp };
      });
    }
    escolha.onchange = desenhar;
    desenhar();

    const ir = h('button', { textContent: 'Preencher', style: estiloBotao(true) + ';width:100%;margin-top:12px' });
    ir.onclick = () => {
      const idx = Number(escolha.value);
      const m = lista[idx];
      const variaveis = [];
      for (const { x, inp } of entradas) {
        const v = inp.value.trim();
        if (!v || (x.mask && !VALIDO[x.mask](v))) {
          erro.textContent = `Confira "${x.label}".`;
          inp.focus();
          return;
        }
        variaveis.push({ etapa: x.etapa, n: x.n, valor: v });
      }
      m.ultimo = Object.fromEntries(variaveis.map((v) => [v.n, v.valor]));
      lista[idx] = m;
      salvarModelos(lista);
      const j = { modelo: m, variaveis, feitas: [], ts: Date.now() };
      salvarJob(j);
      document.getElementById('repetir-nfse').remove();
      executar(j);
    };

    const excluir = h('button', { textContent: 'Excluir modelo', style: estiloBotao(false) + ';font-size:11px;padding:3px 6px' });
    excluir.onclick = () => {
      if (excluir.dataset.confirma !== '1') {
        excluir.dataset.confirma = '1';
        excluir.textContent = 'Clique de novo para excluir';
        return;
      }
      lista.splice(Number(escolha.value), 1);
      salvarModelos(lista);
      painelRepetir();
    };

    corpo.append(escolha, campos, erro, ir,
      h('div', { style: 'display:flex;gap:6px;margin-top:10px;flex-wrap:wrap' }, excluir, botaoExportar()),
      rodapeImportar());
  }

  function botaoExportar() {
    const b = h('button', { textContent: 'Exportar', style: estiloBotao(false) + ';font-size:11px;padding:3px 6px' });
    b.onclick = () => {
      const blob = new Blob([JSON.stringify(modelos(), null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'repetir-nfse-modelos.json' });
      document.body.append(a);
      a.click();
      a.remove();
    };
    return b;
  }

  function rodapeImportar() {
    const arquivo = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    const msg = h('span', { style: 'font-size:11px;color:#555;margin-left:6px' });
    arquivo.onchange = async () => {
      try {
        const dados = JSON.parse(await arquivo.files[0].text());
        const novos = (Array.isArray(dados) ? dados : [dados]).filter(
          (m) => m && typeof m.nome === 'string' && m.etapas && typeof m.etapas === 'object' && Array.isArray(m.variaveis));
        if (!novos.length) throw new Error();
        const lista = modelos().filter((m) => !novos.some((n) => n.nome === m.nome));
        salvarModelos(lista.concat(novos));
        painelRepetir();
      } catch (e) {
        msg.textContent = 'Arquivo inválido.';
      }
    };
    const b = h('button', { textContent: 'Importar', style: estiloBotao(false) + ';font-size:11px;padding:3px 6px' });
    b.onclick = () => arquivo.click();
    return h('div', { style: 'margin-top:6px' }, b, msg, arquivo);
  }

  // Tela de revisão: salvar a nota gravada como modelo
  function painelSalvar(gravacao) {
    const corpo = painelBase('Salvar como modelo');
    const nome = campoTexto('Nome do modelo', '', null);
    nome.inp.placeholder = 'ex.: Cliente X mensal';

    const candidatos = [];
    for (const e of ETAPAS) for (const c of gravacao[e] || []) if (c.t === 'text') candidatos.push({ etapa: e, ...c });

    const caixas = candidatos.map((c) => {
      const cb = h('input', { type: 'checkbox', checked: c.mask === 'moeda' || c.mask === 'data' });
      const linha = h('label', { style: 'display:flex;gap:6px;align-items:flex-start;margin-top:4px;cursor:pointer' },
        cb, h('span', {}, h('span', { textContent: c.label }), h('br'),
          h('span', { textContent: String(c.v).slice(0, 40), style: 'color:#777;font-size:11px' })));
      return { c, cb, linha };
    });

    const erro = h('div', { style: 'color:#b3261e;margin-top:6px;font-size:12px' });
    const salvar = h('button', { textContent: 'Salvar modelo', style: estiloBotao(true) + ';width:100%;margin-top:12px' });
    salvar.onclick = () => {
      const n = nome.inp.value.trim();
      if (!n) { erro.textContent = 'Dê um nome ao modelo.'; nome.inp.focus(); return; }
      const variaveis = caixas.filter((x) => x.cb.checked).map(({ c }) => ({ etapa: c.etapa, n: c.n, label: c.label, mask: c.mask }));
      const ultimo = Object.fromEntries(caixas.filter((x) => x.cb.checked).map(({ c }) => [c.n, c.v]));
      const lista = modelos().filter((m) => m.nome !== n);
      lista.push({ nome: n, criado: new Date().toISOString(), etapas: gravacao, variaveis, ultimo });
      salvarModelos(lista);
      corpo.replaceChildren(h('p', { style: 'margin:8px 0 0;line-height:1.4', textContent: `Modelo "${n}" salvo. Na próxima "Nova NFS-e", escolha-o no painel.` }));
    };

    corpo.append(nome.wrap,
      h('div', { style: 'margin-top:10px;color:#333', textContent: 'Marque o que muda de uma nota para outra:' }),
      ...caixas.map((x) => x.linha), erro, salvar);
  }

  // ---- gravação: anota a etapa ao avançar -----------------------------------------
  function gravarEtapa() {
    if (!ETAPAS.includes(etapa)) return;
    const g = lerJSON(sessionStorage, SS_GRAVACAO) || {};
    g[etapa] = capturar();
    sessionStorage.setItem(SS_GRAVACAO, JSON.stringify(g));
  }
  document.addEventListener('submit', gravarEtapa, true);
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('button, input[type=submit]');
    if (b && (b.textContent || b.value || '').trim() === 'Avançar') gravarEtapa();
  }, true);

  // ---- entrada -------------------------------------------------------------------
  let j = job();
  if (j && Date.now() - (j.ts || 0) > 3 * 60 * 1000) { salvarJob(null); j = null; } // sobra de outra tentativa
  if (etapa === 'EmitirNFSe') {
    if (j) {
      aviso('Pronto. Revise a nota e clique em "Emitir NFS-e".');
      salvarJob(null);
    } else {
      const g = lerJSON(sessionStorage, SS_GRAVACAO);
      if (g && ETAPAS.every((e) => g[e])) painelSalvar(g);
    }
  } else if (j && ETAPAS.includes(etapa)) {
    executar(j);
  } else if (etapa === 'Pessoas') {
    if (!/[?&]idr=/.test(location.search)) sessionStorage.removeItem(SS_GRAVACAO); // nota nova
    painelRepetir();
  }
})();
