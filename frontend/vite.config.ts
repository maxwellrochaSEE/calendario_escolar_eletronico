import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf-8'));

// Sem VitePWA/service worker de propósito: o app roda sempre com o servidor Node local
// junto (não há cenário real de "offline" independente dele), e o cache do service worker
// era a causa de o sistema abrir em versões antigas mesmo depois de recompilado — ver o
// script de limpeza em index.html, que remove qualquer service worker de instalações antigas.
export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4001',
        changeOrigin: true,
      },
    },
  },
});
