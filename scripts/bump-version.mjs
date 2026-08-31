// Incrementa automaticamente o PATCH da versão (X.Y.Z -> X.Y.Z+1) em todos os lugares que a
// guardam, e re-inclui esses arquivos no commit em andamento — chamado pelo hook de pre-commit
// (.husky/pre-commit) sempre que o commit mexe em código-fonte do app e ninguém já bumpou a
// versão manualmente (ex.: para um MINOR/MAJOR deliberado — ver LEIA-ME.md).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');

function bumpPatch(version) {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Versão em formato inesperado: "${version}" (esperado X.Y.Z)`);
  }
  parts[2] += 1;
  return parts.join('.');
}

const rootPkgPath = path.join(root, 'package.json');
const rootPkg = JSON.parse(readFileSync(rootPkgPath, 'utf8'));
const oldVersion = rootPkg.version;
const newVersion = bumpPatch(oldVersion);

const pkgPaths = [rootPkgPath, path.join(root, 'frontend/package.json'), path.join(root, 'backend/package.json')];
for (const pkgPath of pkgPaths) {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  pkg.version = newVersion;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

// package-lock.json: atualiza só os campos "version" dos 3 pacotes do workspace, sem rodar
// `npm install` (evita depender de rede/tempo dentro do hook de commit).
const lockPath = path.join(root, 'package-lock.json');
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
lock.version = newVersion;
if (lock.packages?.['']) lock.packages[''].version = newVersion;
if (lock.packages?.backend) lock.packages.backend.version = newVersion;
if (lock.packages?.frontend) lock.packages.frontend.version = newVersion;
writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');

// loading.html: splash estática, fora do build do Vite — mantém o texto em sincronia à mão.
const loadingPath = path.join(root, 'loading.html');
const loadingHtml = readFileSync(loadingPath, 'utf8');
const updatedHtml = loadingHtml.replace(/Versão \d+\.\d+\.\d+/, `Versão ${newVersion}`);
writeFileSync(loadingPath, updatedHtml);

execSync('git add package.json package-lock.json frontend/package.json backend/package.json loading.html', {
  cwd: root,
  stdio: 'inherit',
});

console.log(`[bump-version] ${oldVersion} -> ${newVersion} (incluído automaticamente neste commit)`);
