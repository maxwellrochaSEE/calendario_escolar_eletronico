/**
 * Servidor de ativação do Calendário Escolar — roda como um Web App do Google Apps Script
 * vinculado à planilha de controle de chaves. Veja INSTRUCOES.md para o passo a passo de
 * publicação.
 *
 * Antes de publicar, configure em Extensões > Propriedades do Script uma propriedade chamada
 * API_KEY com o MESMO valor usado em backend/src/license.ts (ACTIVATION_API_KEY).
 */

const SHEET_NAME = 'Chaves';
const LIMITE_PADRAO = 2;
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I, evita ambiguidade visual
const GRUPOS = [4, 4, 3, 3, 4, 2];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    const apiKey = PropertiesService.getScriptProperties().getProperty('API_KEY');
    if (!apiKey || body.apiKey !== apiKey) {
      return jsonResponse({ ok: false, error: 'unauthorized' });
    }

    const codigo = String(body.codigo || '').trim().toUpperCase();
    const installId = String(body.installId || '');
    if (!codigo) return jsonResponse({ ok: false, error: 'invalid_code' });

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return jsonResponse({ ok: false, error: 'server_error', detail: 'aba "Chaves" não encontrada' });

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map((h) => String(h).trim().toLowerCase());
    const col = {
      codigo: headers.indexOf('codigo'),
      limite: headers.indexOf('limite_ativacoes'),
      usadas: headers.indexOf('ativacoes_usadas'),
      log: headers.indexOf('log_ativacoes'),
    };

    for (let i = 1; i < data.length; i++) {
      const rowCodigo = String(data[i][col.codigo] || '').trim().toUpperCase();
      if (rowCodigo !== codigo) continue;

      const limite = Number(data[i][col.limite]) || LIMITE_PADRAO;
      const usadas = Number(data[i][col.usadas]) || 0;
      if (usadas >= limite) return jsonResponse({ ok: false, error: 'exhausted' });

      const novaContagem = usadas + 1;
      const rowIndex = i + 1; // getRange é 1-based
      sheet.getRange(rowIndex, col.usadas + 1).setValue(novaContagem);

      const logAtual = String(data[i][col.log] || '');
      const novoLog = (logAtual ? logAtual + '; ' : '') + installId + ' @ ' + new Date().toISOString();
      sheet.getRange(rowIndex, col.log + 1).setValue(novoLog);

      return jsonResponse({ ok: true, ativacoes_usadas: novaContagem, limite: limite });
    }

    return jsonResponse({ ok: false, error: 'invalid_code' });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'server_error', detail: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: 'ativacao-calendario-escolar' });
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---- Menu "Chaves" na planilha: gerar mais chaves sem precisar de nada além do navegador ----

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Chaves')
    .addItem('Adicionar 10 chaves novas', 'adicionar10')
    .addItem('Adicionar 50 chaves novas', 'adicionar50')
    .addItem('Adicionar quantidade personalizada…', 'adicionarPersonalizado')
    .addToUi();
}

function adicionar10() {
  adicionarChaves(10);
}

function adicionar50() {
  adicionarChaves(50);
}

function adicionarPersonalizado() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt('Quantas chaves novas deseja gerar?');
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  const n = parseInt(resp.getResponseText(), 10);
  if (!n || n <= 0) {
    ui.alert('Número inválido.');
    return;
  }
  adicionarChaves(n);
}

function adicionarChaves(quantidade) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const lastRow = sheet.getLastRow();
  const novasLinhas = [];
  for (let i = 0; i < quantidade; i++) {
    novasLinhas.push([gerarCodigo(), '', LIMITE_PADRAO, 0, '', '']);
  }
  sheet.getRange(lastRow + 1, 1, novasLinhas.length, 6).setValues(novasLinhas);
  SpreadsheetApp.getUi().alert(quantidade + ' chave(s) adicionada(s) a partir da linha ' + (lastRow + 1) + '.');
}

function gerarCodigo() {
  return GRUPOS.map((tamanho) => {
    let grupo = '';
    for (let i = 0; i < tamanho; i++) {
      grupo += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length));
    }
    return grupo;
  }).join('-');
}
