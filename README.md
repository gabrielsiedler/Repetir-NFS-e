# Repetir NFS-e

Extensão do Chrome para o Emissor Nacional de NFS-e (www.nfse.gov.br).

O portal não tem a opção de copiar uma nota já emitida, então todo mês é preciso digitar tudo de novo. Com esta extensão, você preenche a nota uma vez, salva como modelo e, nas próximas, só informa o que muda (a data e os valores, por exemplo).

Esta não é uma ferramenta oficial. A extensão preenche o formulário e para na tela de revisão: quem clica em "Emitir" é sempre você. Os modelos ficam salvos no seu navegador, e nenhum dado é enviado para fora dele.

## Como instalar

A extensão ainda não está na Chrome Web Store. Por enquanto, a instalação é feita pelo GitHub:

1. Nesta página, clique no botão verde **Code** e depois em **Download ZIP**. Descompacte o arquivo em uma pasta que você não vá apagar, porque a extensão roda a partir dela.
2. No Chrome, acesse `chrome://extensions` e ative o **Modo do desenvolvedor**, no canto superior direito.
3. Clique em **Carregar sem compactação** e selecione a pasta.

Para atualizar, baixe o ZIP de novo, substitua os arquivos na mesma pasta e clique no botão de recarregar (↻) da extensão em `chrome://extensions`. Seus modelos não são apagados.

## Como usar

**Na primeira vez, crie o modelo:**

1. No Emissor Nacional, clique em "Nova NFS-e" e preencha a nota normalmente.
2. Na tela de revisão, vai aparecer o painel **Salvar como modelo**. Dê um nome ao modelo e marque os campos que mudam de uma nota para outra. A data e os valores já vêm marcados.

**Nas próximas notas:**

1. Clique em "Nova NFS-e" e escolha o modelo no painel **Repetir NFS-e**.
2. Preencha só os campos que mudam e clique em **Preencher**.
3. A extensão preenche as etapas Pessoas, Serviço e Valores e para na tela de revisão. Confira tudo e clique em "Emitir NFS-e".

Os campos de valor funcionam igual aos do portal: você digita só os números, e os dois últimos viram os centavos. Por exemplo, `329000` vira `3.290,00`.

Se algum campo não puder ser preenchido, aparece um aviso em vermelho dizendo qual. Nesse caso, termine aquela etapa manualmente.

## Backup dos modelos

Os botões **Exportar** e **Importar** salvam e carregam os modelos em um arquivo `.json`. Use para fazer backup ou para levar os modelos para outro computador.

Atenção: se você limpar os dados de navegação do site, os modelos são apagados. Exporte antes.

## Limitações

Até agora, a extensão foi testada apenas com tomador no exterior e sem IBS/CBS. Outros casos, como tomador no Brasil ou outros municípios, devem funcionar, já que ela só repete o que foi gravado, mas ainda não foram testados. Se encontrar algum problema, abra uma issue.

## Licença

MIT.
