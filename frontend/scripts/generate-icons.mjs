import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '../public');
const logoPath = path.join(publicDir, 'logo.svg');

async function main() {
  const svg = await readFile(logoPath);

  const targets = [
    { file: 'icon-192.png', size: 192 },
    { file: 'icon-512.png', size: 512 },
    { file: 'maskable-512.png', size: 512 },
  ];

  for (const { file, size } of targets) {
    await sharp(svg, { density: 384 }).resize(size, size).png().toFile(path.join(publicDir, file));
    console.log(`gerado ${file}`);
  }

  const icoSizes = [16, 32, 48, 64, 128, 256];
  const pngBuffers = await Promise.all(
    icoSizes.map((size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer()),
  );
  const icoBuffer = await pngToIco(pngBuffers);
  await writeFile(path.join(publicDir, 'favicon.ico'), icoBuffer);
  console.log('gerado favicon.ico');
}

main().catch((err) => {
  console.error('Falha ao gerar ícones:', err);
  process.exit(1);
});
