# Calendário Escolar — SEE-MG

Aplicativo local (PWA) para cada escola elaborar seu Calendário Escolar anual ou semestral, a
partir da Resolução SEE do ano vigente, com validação automática do balanceamento de dias da
semana exigido pelo Art. 3º.

## Requisitos

- [Node.js](https://nodejs.org/) **20.11 ou superior** instalado na máquina. (Versões mais antigas,
  como o 18, não são compatíveis com o backend do sistema.)
- (Opcional, para extração automática por IA) [Ollama](https://ollama.com/) instalado, com o modelo
  `llama3.2:3b` baixado (`ollama pull llama3.2:3b`). Sem o Ollama, a extração ainda funciona pelo
  caminho manual (gerar prompt, colar em uma IA de sua preferência, colar o JSON de volta).

## Primeira execução

1. Descompacte esta pasta em qualquer lugar (ex.: `C:\CalendarioEscolar`).
2. Dê duplo clique em `abrir.vbs`. Na primeira vez, uma janela de terminal aparece para instalar as
   dependências e compilar o aplicativo — isso pode levar alguns minutos. Nas próximas vezes, abre
   em segundos, sem nenhuma janela de terminal visível.
3. O sistema abre em uma janela própria, maximizada — sem barra de endereços, abas ou qualquer
   sinal de navegador (usa o Chrome ou Edge instalado na máquina, em modo "app"). A janela já
   aparece **na hora**, com uma animação de abertura, enquanto o servidor termina de subir em
   segundo plano (leva só um instante) — não é preciso clicar de novo nem esperar sem nenhuma
   janela na tela. Não é preciso deixar nenhuma janela preta de terminal aberta: o servidor roda
   oculto em segundo plano e é encerrado automaticamente quando você fecha a janela do calendário.
4. Na primeira tela, digite a **chave de ativação** que você recebeu junto com esta cópia do
   sistema (formato `XXXX-XXXX-XXX-XXX-XXXX-XX`). A ativação exige internet nesse momento — a chave
   é conferida uma única vez contra o controle central, para garantir que não está sendo usada além
   do número de instalações permitido. Depois de ativado, o sistema funciona normalmente sem
   internet. Cada chave libera um número limitado de instalações (hoje, 2 por chave); se aparecer
   aviso de chave esgotada, entre em contato com quem repassou o sistema.

> Se a máquina não tiver Chrome nem Edge instalados, o sistema abre no navegador padrão. Nesse
> caso, uma janela de terminal fica aberta e deve permanecer assim enquanto você usa o calendário —
> feche-a por último para encerrar o servidor.

## Criar um atalho na Área de Trabalho

Copie o arquivo `Calendario Escolar.lnk` (já vem pronto nesta pasta) e cole na sua Área de
Trabalho. Pronto — é só dar duplo clique nele para abrir o sistema, com ícone próprio.

> Esse atalho já vem apontando para esta pasta específica. Se você **mover ou copiar** a pasta do
> sistema para outro lugar (ex.: outro computador, ou outra unidade de disco), o atalho antigo para
> de funcionar — nesse caso, clique com o botão direito em `criar-atalho.ps1` → **"Executar com
> PowerShell"** na nova localização, para gerar um atalho novo e correto.

## Recuperação da chave de ativação

Se a sessão expirar ou os cookies do navegador forem limpos, basta digitar de novo a **mesma**
chave usada na ativação desta máquina — isso é reconhecido localmente e não consome uma nova
instalação.

Evite apagar `backend\data\license.json` sem necessidade: isso faz o sistema esquecer que esta
máquina já foi ativada, e a próxima ativação (mesmo com a mesma chave) vai consumir mais uma das
instalações permitidas por ela. Isso não afeta os cenários salvos em `backup\`.

## Cenários salvos (backup)

Cada calendário elaborado é salvo automaticamente (autosave) como um arquivo JSON dentro da pasta
`backup\`, na raiz do projeto. Você pode alternar entre cenários pelo menu lateral esquerdo do
sistema. Cenários excluídos vão para `backup\.trash\` (não são apagados de fato).

Por ser um armazenamento local por máquina, cenários criados em um computador **não aparecem**
automaticamente em outro — hoje não há sincronização entre instalações. Para enviar um calendário
para outra pessoa avaliar (ex.: a SRE), veja "Compartilhando um cenário para revisão", abaixo.

## Compartilhando um cenário para revisão (ex.: aprovação da SRE)

Não há sincronização automática entre instalações, mas dá para enviar uma **cópia estática** de um
calendário para outra pessoa avaliar no próprio sistema — típico caso: a escola envia para a SRE
aprovar, ou o diretor manda para o supervisor conferir numa outra máquina. Quem recebe vê
exatamente o calendário como estava no momento do envio — não é atualizado depois; para uma versão
mais nova, é preciso reenviar.

> **Pré-requisito**: quem for visualizar (ex.: a pessoa na SRE) precisa ter o Calendário Escolar
> **instalado e ativado na própria máquina**, com sua própria chave de ativação (ver "Primeira
> execução", no início deste documento) — hoje não existe forma de abrir o calendário fora do
> sistema.

### Padrão de nome do cenário

Para ficar fácil identificar de qual escola é cada calendário — importante sobretudo para quem na
SRE for revisar vários de uma vez — nomeie o cenário **já na hora de criá-lo**, seguindo este
padrão:

```
<Nome ou código da escola> - Calendário <ano> (<Anual|Semestral>)
```

Exemplo: `EE Professor Fulano de Tal - Calendário 2026 (Anual)`

> Defina esse nome **na criação** do cenário, não depois: o arquivo salvo em disco recebe
> automaticamente um nome derivado dele, e esse nome de arquivo não muda mesmo que você renomeie o
> cenário posteriormente pelo sistema. Nomear certo desde o início deixa o arquivo já identificável
> mesmo fora do sistema (ex.: como anexo de e-mail).

### Passo a passo — escola envia para revisão

1. Termine as edições e espere aparecer o indicativo **"Salvo"** no topo da tela do calendário (não
   "Salvando…").
2. Feche o aplicativo.
3. Abra a pasta `backup\` (dentro da pasta onde o sistema está instalado). Cada cenário é um
   arquivo `.json` — havendo mais de um, ordene a pasta por "Data de modificação": o mais recente é
   o que você acabou de editar. Para conferir, pode abrir o arquivo num editor de texto (Bloco de
   Notas) e checar o campo `"name"` logo no início.
4. Anexe esse arquivo (por e-mail, por exemplo) para a SRE, **sem renomeá-lo**.

> **Não renomeie o arquivo `.json`** ao enviá-lo. O nome do arquivo é como o próprio sistema
> identifica o cenário internamente — se for renomeado, quem receber não vai conseguir abri-lo pelo
> sistema.

### Passo a passo — SRE visualiza o calendário recebido

1. Tenha o Calendário Escolar instalado e ativado nesta máquina (ver "Primeira execução").
2. Feche o aplicativo, se estiver aberto.
3. Copie o arquivo `.json` recebido (sem renomear) para dentro da pasta `backup\` desta instalação.
4. Abra o aplicativo novamente — o calendário aparece na lista lateral, já com o nome que a escola
   deu a ele.

> Essa cópia é só uma "fotografia" do calendário no momento em que foi enviado. Qualquer edição
> feita aqui **não volta** para a escola, e uma edição feita depois na escola não aparece aqui
> automaticamente — para ver a versão mais atual, peça um novo envio.

## Extração da resolução por IA

Ao criar um novo cenário, você pode importar o PDF da resolução do ano vigente:

- **Automático (IA local)**: se o Ollama estiver instalado e rodando, o sistema lê o PDF e propõe
  os períodos do calendário automaticamente. Sempre revise os dados propostos antes de confirmar —
  modelos pequenos rodando localmente podem errar ou deixar datas em branco.
- **Manual (qualquer IA)**: o sistema gera um prompt de texto para você colar em um assistente de
  IA de sua preferência (ex.: um assistente maior, mais preciso); cole a resposta JSON de volta no
  sistema para revisão.

## Distribuindo para outras escolas

Para levar o sistema para outra máquina, copie (ou zipe) esta pasta — incluindo `backup\` se quiser
levar os cenários já criados, ou uma pasta `backup\` vazia para uma instalação nova. Apague
`backend\data\license.json` da cópia antes de distribuir, para que a nova instalação peça uma chave
de ativação própria em vez de herdar a ativação da máquina de origem.

> **Certifique-se de incluir `backend\.env`** (com `ACTIVATION_WEBHOOK_URL` e `ACTIVATION_API_KEY`
> preenchidos — veja `backend\.env.example` para o formato) na cópia entregue. Esse arquivo não
> fica no controle de versão (contém segredo), então quem clonar o repositório em vez de copiar a
> pasta de trabalho precisa criá-lo manualmente antes de distribuir — sem ele, a ativação de
> qualquer chave falha com "não configurado".

> **Nunca inclua a pasta `distribuicao\` no que é entregue às escolas.** Ela contém o lote de
> chaves de ativação (incluindo as ainda não distribuídas) e o código-fonte do controle de
> ativação — é de uso exclusivo de quem distribui o sistema, não do usuário final. Ao zipar para
> entrega, exclua `distribuicao\` (e `backend\data\license.json`, como já orientado acima).

Cada instalação precisa de uma chave de ativação (ver `distribuicao\apps-script\INSTRUCOES.md` para
como gerar e controlar as chaves pela planilha). Cada chave libera um número limitado de
instalações — hoje configurado para 2 por chave.

## Versionamento

A versão do sistema (mostrada na splash e na barra lateral) fica em `version`, em três
`package.json` (raiz, `frontend\` e `backend\`) — sempre os três com o mesmo valor.

Ela sobe **sozinha**: um hook de pre-commit (`.husky\pre-commit`, ativado automaticamente pelo
`npm install`) roda `scripts\bump-version.mjs` sempre que um commit mexe em código do app
(`frontend\src\`, `backend\src\`, `frontend\index.html`, `loading.html` ou `frontend\public\`),
somando 1 ao PATCH (X.Y.**Z**) e incluindo a mudança no mesmo commit — inclusive atualizando o
texto fixo em `loading.html`. Só não faz isso se a versão já tiver sido alterada manualmente
nesse commit, o que é o caminho para subir MINOR/MAJOR (X.**Y**.Z / **X**.Y.Z) de propósito,
como aconteceu na 1.0.0 → 1.1.0: edite o `version` nos três `package.json` você mesmo antes de
commitar, e o hook respeita a escolha em vez de somar mais um PATCH em cima.
