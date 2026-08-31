// Gera, a partir do que está commitado no git (mesma fonte de verdade do .gitignore — nada de
// node_modules, dist, dados reais de escola ou segredos entra por acidente), uma cópia limpa e
// pronta para zipar e entregar a uma escola nova em distribuicao/pacote-distribuicao/.
//
// Roda de novo (sobrescreve o pacote inteiro) sempre que quiser atualizar com as mudanças mais
// recentes: `npm run preparar-distribuicao` na raiz do projeto.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const targetDir = path.join(root, 'distribuicao', 'pacote-distribuicao');

// Versionados, mas de uso exclusivo de quem distribui/desenvolve — nunca vão para a escola.
const EXCLUDE_PREFIXES = [
  'distribuicao/', // a própria pasta de controle (chaves, apps-script) — nunca recursiva
  'scripts/', // gerar-chaves.mjs (só do distribuidor) e bump-version.mjs (só do hook de dev)
  '.husky/', // hooks de git, sem sentido fora de um clone do repositório
  '.gitignore', // sem sentido sem um repositório git na cópia entregue
  'calendario_escolar.code-workspace', // workspace do VS Code de quem desenvolve
  'modelo_splash.html', // rascunho de referência, não é usado pelo app em si
  'backend/.env.example', // substituído pelo backend/.env real, copiado à parte abaixo
  'LEIA-ME.md', // léia-me de desenvolvimento — o da escola (abaixo) é o que a escola recebe
  'LEIA-ME-ESCOLA.md', // copiado à parte abaixo, renomeado para LEIA-ME.md no pacote
];

function isExcluded(relPath) {
  return EXCLUDE_PREFIXES.some((prefix) => relPath === prefix || relPath.startsWith(prefix));
}

console.log(`Preparando pacote de distribuição em ${targetDir}...`);

if (existsSync(targetDir)) {
  rmSync(targetDir, { recursive: true, force: true });
}
mkdirSync(targetDir, { recursive: true });

const trackedFiles = execSync('git ls-files', { cwd: root, encoding: 'utf8' })
  .split('\n')
  .map((f) => f.trim())
  .filter(Boolean);

let copied = 0;
for (const relPath of trackedFiles) {
  if (isExcluded(relPath)) continue;
  const dest = path.join(targetDir, relPath);
  mkdirSync(path.dirname(dest), { recursive: true });
  cpSync(path.join(root, relPath), dest);
  copied++;
}
console.log(`${copied} arquivos copiados do controle de versão.`);

// LEIA-ME-ESCOLA.md é o léia-me de desenvolvimento (LEIA-ME.md fica de fora, ver exclusões acima)
// — na cópia entregue, é o único léia-me, então recebe o nome que uma escola espera encontrar.
cpSync(path.join(root, 'LEIA-ME-ESCOLA.md'), path.join(targetDir, 'LEIA-ME.md'));
console.log('LEIA-ME-ESCOLA.md incluído como LEIA-ME.md.');

// backend/.env real — não é versionado (contém segredo), então git ls-files não o lista; sem
// ele, a ativação de qualquer chave responde "não configurado" na cópia entregue.
const realEnvPath = path.join(root, 'backend', '.env');
if (existsSync(realEnvPath)) {
  cpSync(realEnvPath, path.join(targetDir, 'backend', '.env'));
  console.log('backend/.env (com os segredos reais) incluído.');
} else {
  console.warn(
    'AVISO: backend/.env não existe nesta cópia de trabalho — o pacote gerado NÃO vai conseguir ' +
      'ativar nenhuma chave até você criar backend/.env (veja backend/.env.example) e rodar de novo.',
  );
}

console.log(`\nPronto. Para entregar a uma escola: zipe a pasta "${path.relative(root, targetDir)}" e envie.`);
console.log('Rode este script de novo sempre que quiser atualizar o pacote com as mudanças mais recentes.');
