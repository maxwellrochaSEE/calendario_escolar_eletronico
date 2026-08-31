import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BACKUP_DIR = path.resolve(import.meta.dirname, '../../backup');
const TRASH_DIR = path.join(BACKUP_DIR, '.trash');

async function ensureDirs() {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  await fs.mkdir(TRASH_DIR, { recursive: true });
}

/** IDs só têm a forma gerada por createScenario ("slug-hexaleatorio"). Qualquer coisa fora disso
 * (ex.: "../../algo") é rejeitada antes de virar caminho de arquivo — sem isso, um id vindo direto
 * da URL (`req.params.id`) poderia escapar de BACKUP_DIR e ler/gravar/apagar arquivos .json fora
 * dela (path traversal). */
export function assertValidId(id: string): void {
  if (!/^[a-z0-9-]{1,80}$/.test(id)) {
    throw new Error('invalid_id');
  }
}

export function slug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40) || 'cenario';
}

async function scenarioFiles(): Promise<string[]> {
  await ensureDirs();
  const entries = await fs.readdir(BACKUP_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => e.name);
}

async function writeAtomic(filePath: string, data: unknown) {
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

export async function listScenarios() {
  const files = await scenarioFiles();
  const summaries = await Promise.all(
    files.map(async (file) => {
      const raw = await fs.readFile(path.join(BACKUP_DIR, file), 'utf8');
      const data = JSON.parse(raw);
      return {
        id: data.id as string,
        name: data.name as string,
        year: data.year as number,
        regime: data.regime as string,
        updatedAt: data.updatedAt as string,
      };
    }),
  );
  return summaries.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function getScenario(id: string) {
  assertValidId(id);
  await ensureDirs();
  const filePath = path.join(BACKUP_DIR, `${id}.json`);
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export async function createScenario(partial: Record<string, unknown>) {
  await ensureDirs();
  const id = `${slug(String(partial.name ?? 'cenario'))}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();
  const scenario = { ...partial, id, createdAt: now, updatedAt: now };
  await writeAtomic(path.join(BACKUP_DIR, `${id}.json`), scenario);
  return scenario;
}

export async function updateScenario(id: string, data: Record<string, unknown>) {
  assertValidId(id);
  await ensureDirs();
  const filePath = path.join(BACKUP_DIR, `${id}.json`);
  const scenario = { ...data, id, updatedAt: new Date().toISOString() };
  await writeAtomic(filePath, scenario);
  return scenario;
}

export async function duplicateScenario(id: string, newName: string) {
  const source = await getScenario(id);
  return createScenario({ ...source, name: newName });
}

export async function deleteScenario(id: string) {
  assertValidId(id);
  await ensureDirs();
  const filePath = path.join(BACKUP_DIR, `${id}.json`);
  const trashPath = path.join(TRASH_DIR, `${id}.${Date.now()}.json`);
  await fs.rename(filePath, trashPath);
}
