# Configurando o controle de ativação (Google Sheets + Apps Script)

Isso só precisa ser feito **uma vez**. Depois de publicado, o Web App fica no ar sozinho —
você só volta na planilha para conferir ativações ou gerar mais chaves.

## 1. Criar a planilha

1. Crie uma planilha nova no Google Sheets (sheets.new).
2. Renomeie a primeira aba para exatamente `Chaves`.
3. Na linha 1, cole estes cabeçalhos (uma coluna por célula, A1 até F1):

   ```
   codigo	escola	limite_ativacoes	ativacoes_usadas	log_ativacoes	observacoes
   ```

4. Abra o arquivo `distribuicao/chaves-lote-2026-08-10.tsv` (já gerado com 150 chaves, limite de
   2 instalações cada), copie todas as linhas e cole a partir da célula **A2**.
   - Preencha a coluna `escola` conforme for entregando cada chave — puramente informativo, não
     afeta a validação.
   - Para gerar mais chaves depois (a planilha é escalável, sem limite fixo), rode de novo
     `node scripts/gerar-chaves.mjs <quantidade>` na raiz do projeto, ou use o menu **Chaves** que
     aparece na própria planilha depois do passo 3 abaixo.

## 2. Colar o código do Apps Script

1. Na planilha, vá em **Extensões → Apps Script**.
2. Apague o conteúdo padrão de `Código.gs` e cole o conteúdo de `distribuicao/apps-script/Code.gs`
   deste projeto.
3. Salve (ícone de disquete ou Ctrl+S).

## 3. Configurar a chave secreta (API_KEY)

1. Ainda no editor do Apps Script, vá em **Configurações do projeto** (ícone de engrenagem, menu
   lateral) → **Propriedades do script** → **Adicionar propriedade do script**.
2. Nome da propriedade: `API_KEY`
   Valor: o mesmo valor que estiver em `backend/.env`, na variável `ACTIVATION_API_KEY` (veja
   `backend/.env.example` para o formato — esse arquivo não é versionado, contém segredo real).

   Se quiser gerar um valor novo (ex.: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`),
   atualize os dois lados juntos: a Propriedade do Script aqui e `ACTIVATION_API_KEY` em
   `backend/.env` — um valor desatualizado em qualquer um dos dois lados quebra a ativação.

## 4. Publicar como Web App

1. No editor do Apps Script, clique em **Implantar → Nova implantação**.
2. Tipo: **App da Web**.
3. Configuração:
   - **Executar como**: Eu (sua conta)
   - **Quem pode acessar**: Qualquer pessoa
4. Clique em **Implantar** e autorize as permissões pedidas (é o seu próprio script acessando sua
   própria planilha).
5. Copie a **URL do app da Web** gerada (termina em `/exec`).

## 5. Ligar o backend à planilha

Me envie a URL copiada no passo anterior. Vou colar em `ACTIVATION_WEBHOOK_URL` (dentro de
`backend/src/license.ts`) e reconstruir o sistema (`npm run build`) antes da próxima distribuição.

Alternativamente, se preferir não me repassar a URL, você mesmo pode editar o arquivo e definir
a variável de ambiente `ACTIVATION_WEBHOOK_URL` (e `ACTIVATION_API_KEY`, se tiver trocado) antes de
rodar `npm run build`.

## Testando

Depois de publicado, abra a URL do Web App direto no navegador — deve responder algo como
`{"ok":true,"service":"ativacao-calendario-escolar"}`. Isso confirma que o deploy está no ar
(esse é o `doGet`; a ativação de verdade usa `doPost`, feita automaticamente pelo sistema).

## Se precisar reimplantar depois de editar o Code.gs

Editar o código sozinho **não** atualiza a URL publicada. Depois de qualquer mudança no
`Code.gs`, vá em **Implantar → Gerenciar implantações**, clique no lápis (editar) da implantação
ativa e escolha **Nova versão** antes de salvar — a mesma URL passa a servir o código atualizado.

## Operação do dia a dia

- **Conferir quem já ativou**: abra a planilha, veja a coluna `ativacoes_usadas` (comparada ao
  `limite_ativacoes`) e `log_ativacoes` (data de cada ativação).
- **Liberar uma chave para reinstalação legítima** (ex.: escola trocou de computador e já usou as
  2 vagas): edite manualmente a célula `ativacoes_usadas` daquela linha, reduzindo o número, ou
  aumente `limite_ativacoes`.
- **Gerar mais chaves**: use o menu **Chaves** que aparece ao abrir a planilha (depois do Code.gs
  colado), ou rode `node scripts/gerar-chaves.mjs <quantidade>` e cole o resultado.
- **Bloquear uma chave específica** (ex.: entregue por engano): coloque `limite_ativacoes = 0`
  naquela linha.
