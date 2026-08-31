#!/usr/bin/env node
// Gera um lote de chaves de ativação prontas para colar na planilha de controle (aba "Chaves"),
// a partir da linha 2 (abaixo do cabeçalho: codigo | escola | limite_ativacoes | ativacoes_usadas
// | log_ativacoes | observacoes). Reutilizável a qualquer momento para gerar mais lotes — o
// espaço de combinações é grande o bastante para colisão entre execuções ser desprezível.
//
// Uso: node scripts/gerar-chaves.mjs [quantidade] [limitePorChave]
//   node scripts/gerar-chaves.mjs 150        -> 150 chaves, limite padrão de 2 instalações cada
//   node scripts/gerar-chaves.mjs 30 3        -> 30 chaves, limite de 3 instalações cada

import crypto from 'node:crypto';
import { writeFileSync } from 'node:fs';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I, evita ambiguidade visual
const GRUPOS = [4, 4, 3, 3, 4, 2];

const quantidade = Number(process.argv[2] ?? 150);
const limite = Number(process.argv[3] ?? 2);

function gerarCodigo() {
  return GRUPOS.map((tamanho) => {
    let grupo = '';
    for (let i = 0; i < tamanho; i++) {
      grupo += ALFABETO[crypto.randomInt(0, ALFABETO.length)];
    }
    return grupo;
  }).join('-');
}

const usados = new Set();
const linhas = [];
while (linhas.length < quantidade) {
  const codigo = gerarCodigo();
  if (usados.has(codigo)) continue; // colisão praticamente impossível, mas não custa checar
  usados.add(codigo);
  // codigo | escola | limite_ativacoes | ativacoes_usadas | log_ativacoes | observacoes
  linhas.push(`${codigo}\t\t${limite}\t0\t\t`);
}

const conteudo = linhas.join('\n') + '\n';
const nomeArquivo = `chaves-lote-${new Date().toISOString().slice(0, 10)}.tsv`;
writeFileSync(nomeArquivo, conteudo, 'utf8');

console.log(`${quantidade} chave(s) geradas em ${nomeArquivo} (limite de ${limite} instalações cada).`);
console.log('Abra o arquivo, copie todas as linhas e cole na planilha "Chaves", começando na célula A2.');
