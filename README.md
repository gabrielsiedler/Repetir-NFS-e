# Repetir NFS-e

Extensão do Chrome para o Emissor Nacional de NFS-e (www.nfse.gov.br). O portal não deixa copiar
uma nota anterior. Esta extensão grava uma nota preenchida e preenche as próximas iguais, mudando
só o que você marcar (data, valores).

Não é uma ferramenta oficial. Ela só preenche o formulário e para na tela de revisão: **emitir é
sempre com você**. Os modelos ficam no seu navegador. Nada é enviado para lugar nenhum.

## Instalar

Ainda não está na Chrome Web Store. Por enquanto, instala-se direto do GitHub:

1. Baixe o código: botão verde **Code** → **Download ZIP**, e descompacte numa pasta fixa (se
   apagar a pasta, a extensão para de funcionar).
2. No Chrome, abra `chrome://extensions` e ligue o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e escolha a pasta.

Para atualizar: baixe de novo, substitua os arquivos na mesma pasta e clique em ↻ na extensão,
em `chrome://extensions`. Os modelos gravados não se perdem.

## Usar

**Primeira vez (gravar o modelo):**
1. No Emissor Nacional, clique em "Nova NFS-e" e preencha a nota normalmente, à mão.
2. Na tela de revisão aparece o painel **Salvar como modelo**. Dê um nome e marque os campos que
   mudam de uma nota para outra (data e valores já vêm marcados).

**Nas próximas notas:**
1. "Nova NFS-e" → no painel **Repetir NFS-e**, escolha o modelo.
2. Preencha só os campos que mudam e clique em **Preencher**.
3. A extensão passa por Pessoas, Serviço e Valores e para na revisão. Confira e clique em
   "Emitir NFS-e".

Os campos de valor funcionam como os do portal: digite só os números, os dois últimos são os
centavos (`329000` vira `3.290,00`).

**Exportar / Importar** salva os modelos num arquivo `.json` (backup, ou para usar em outro
computador). Se você limpar os dados do site no navegador, os modelos somem: exporte antes.

Se algum campo não puder ser preenchido, aparece um aviso vermelho dizendo qual. Termine aquela
etapa à mão.

## Limitações

Testada até agora com tomador no exterior e sem IBS/CBS. Outros casos (tomador no Brasil,
outros municípios) devem funcionar, já que ela só repete o que foi gravado, mas ainda não foram
testados. Se algo falhar, abra uma issue.

## Licença

MIT.
