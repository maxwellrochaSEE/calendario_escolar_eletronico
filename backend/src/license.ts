import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Carrega backend/.env explicitamente (não depende do diretório de trabalho de quem iniciou o
// processo — iniciar.ps1 roda o node a partir da raiz do projeto, não de backend/).
dotenv.config({ path: path.resolve(import.meta.dirname, '../.env') });

const DATA_DIR = path.resolve(import.meta.dirname, '../data');
const LICENSE_PATH = path.join(DATA_DIR, 'license.json');

const SESSION_COOKIE = 'cesec_session';
const SESSION_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000; // 1 ano

/** URL do Web App do Google Apps Script que valida as chaves contra a planilha de controle (ver
 * distribuicao/apps-script/) e o segredo compartilhado com ele (API_KEY nas Propriedades do
 * Script). Vêm só de backend/.env (nunca hardcoded aqui) — esse arquivo não é versionado, veja
 * backend/.env.example para o formato. Sem essas variáveis, a ativação simplesmente responde
 * "not_configured" (ver checkRemoteActivation) em vez de falhar/quebrar. */
const ACTIVATION_WEBHOOK_URL = process.env.ACTIVATION_WEBHOOK_URL ?? '';
const ACTIVATION_API_KEY = process.env.ACTIVATION_API_KEY ?? '';

const ACTIVATION_TIMEOUT_MS = 15_000;

interface LicenseFile {
  /** Identificador aleatório desta instalação (não identifica a máquina/usuário), usado só para
   * registrar no log da planilha qual das ativações da chave correspondeu a qual instalação.
   * Opcional só por causa de registros gerados por uma versão anterior (ver `codeHash` abaixo). */
  installId?: string;
  sessionSecret: string;
  createdAt: string;
  activatedAt: string | null;
  /** Chave com a qual esta instalação foi ativada (normalizada, maiúscula). */
  activatedCode?: string | null;
  /** Formato legado (instalações ativadas por uma versão anterior deste arquivo, antes de existir
   * `activatedCode`): hash bcrypt do código digitado. Mantido só para permitir reemitir uma sessão
   * sem consumir uma nova ativação da chave; migrado para `activatedCode` na primeira reentrada
   * com o código correto. */
  codeHash?: string;
}

async function loadLicense(): Promise<LicenseFile | null> {
  try {
    const raw = await fs.readFile(LICENSE_PATH, 'utf8');
    return JSON.parse(raw) as LicenseFile;
  } catch {
    return null;
  }
}

async function saveLicense(license: LicenseFile) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(LICENSE_PATH, JSON.stringify(license, null, 2), 'utf8');
}

export async function ensureLicense(): Promise<void> {
  const existing = await loadLicense();
  if (existing) return;
  await saveLicense({
    installId: crypto.randomUUID(),
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    createdAt: new Date().toISOString(),
    activatedAt: null,
    activatedCode: null,
  });
}

export async function getStatus(): Promise<{ activated: boolean }> {
  const license = await loadLicense();
  return { activated: Boolean(license?.activatedAt) };
}

export type ActivationError = 'invalid_code' | 'exhausted' | 'network_error' | 'not_configured';
export type ActivationResult = { ok: true; token: string } | { ok: false; error: ActivationError };

/** Consulta o Apps Script (planilha de controle) para saber se a chave existe e ainda tem vagas
 * de ativação disponíveis. Só é chamada na PRIMEIRA ativação desta instalação — reentradas
 * subsequentes (sessão expirada, cookies limpos) são validadas localmente, sem consumir vaga. */
async function checkRemoteActivation(
  code: string,
  installId: string,
): Promise<{ ok: true } | { ok: false; error: ActivationError }> {
  if (!ACTIVATION_WEBHOOK_URL) {
    return { ok: false, error: 'not_configured' };
  }

  try {
    const res = await fetch(ACTIVATION_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: ACTIVATION_API_KEY, codigo: code, installId }),
      signal: AbortSignal.timeout(ACTIVATION_TIMEOUT_MS),
    });
    const body = await res.json().catch(() => null);
    if (!body) return { ok: false, error: 'network_error' };
    if (body.ok) return { ok: true };
    if (body.error === 'exhausted') return { ok: false, error: 'exhausted' };
    return { ok: false, error: 'invalid_code' };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

export async function activate(code: string): Promise<ActivationResult> {
  const license = await loadLicense();
  if (!license) return { ok: false, error: 'network_error' };

  const normalized = code.trim().toUpperCase();
  if (!normalized) return { ok: false, error: 'invalid_code' };

  // Instalação já ativada antes nesta máquina (ex.: cookie de sessão expirou/foi limpo) — só
  // confere que é a mesma chave e reemite a sessão local, sem tocar a planilha novamente.
  if (license.activatedAt && license.activatedCode) {
    if (normalized !== license.activatedCode) return { ok: false, error: 'invalid_code' };
    return { ok: true, token: signSession(license.sessionSecret) };
  }

  // Registro no formato legado (ativado por uma versão anterior, só com `codeHash`) — confere
  // localmente contra o hash e migra para o formato atual, também sem consumir uma nova ativação.
  if (license.activatedAt && license.codeHash) {
    const matches = await bcrypt.compare(normalized, license.codeHash).catch(() => false);
    if (!matches) return { ok: false, error: 'invalid_code' };
    license.activatedCode = normalized;
    license.installId = license.installId ?? crypto.randomUUID();
    delete license.codeHash;
    await saveLicense(license);
    return { ok: true, token: signSession(license.sessionSecret) };
  }

  const installId = license.installId ?? crypto.randomUUID();
  const remote = await checkRemoteActivation(normalized, installId);
  if (!remote.ok) return { ok: false, error: remote.error };

  license.installId = installId;
  license.activatedAt = new Date().toISOString();
  license.activatedCode = normalized;
  await saveLicense(license);
  return { ok: true, token: signSession(license.sessionSecret) };
}

function signSession(secret: string): string {
  const payload = { exp: Date.now() + SESSION_MAX_AGE_MS };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${signature}`;
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const license = await loadLicense();
  if (!license?.activatedAt) return false;
  const [payloadB64, signature] = token.split('.');
  if (!payloadB64 || !signature) return false;
  const expected = crypto.createHmac('sha256', license.sessionSecret).update(payloadB64).digest('base64url');
  const sigOk = signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!sigOk) return false;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_COOKIE_MAX_AGE_MS = SESSION_MAX_AGE_MS;
