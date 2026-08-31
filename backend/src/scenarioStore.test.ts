import { describe, expect, it } from 'vitest';
import { assertValidId, slug } from './scenarioStore.js';

describe('assertValidId', () => {
  it('aceita ids no formato gerado por createScenario (slug-hex)', () => {
    expect(() => assertValidId('calendario-2026-d32988')).not.toThrow();
    expect(() => assertValidId('cesec-de-uberlandia-calendario-2025-anua-52243d')).not.toThrow();
  });

  it('rejeita tentativas de path traversal', () => {
    expect(() => assertValidId('../../etc/passwd')).toThrow();
    expect(() => assertValidId('..%2f..%2fetc%2fpasswd')).toThrow();
    expect(() => assertValidId('a/../../b')).toThrow();
  });

  it('rejeita ids vazios, com espaços, maiúsculas ou caminho absoluto', () => {
    expect(() => assertValidId('')).toThrow();
    expect(() => assertValidId('tem espaco')).toThrow();
    expect(() => assertValidId('MAIUSCULA')).toThrow();
    expect(() => assertValidId('C:\\Windows\\System32')).toThrow();
  });

  it('rejeita ids absurdamente longos', () => {
    expect(() => assertValidId('a'.repeat(81))).toThrow();
    expect(() => assertValidId('a'.repeat(80))).not.toThrow();
  });
});

describe('slug', () => {
  it('normaliza acentos, espaços e maiúsculas', () => {
    expect(slug('Calendário Escolar 2026')).toBe('calendario-escolar-2026');
  });

  it('remove caracteres fora de a-z0-9 e hifens nas pontas', () => {
    expect(slug('  --Teste!! ---')).toBe('teste');
  });

  it('nunca gera string vazia (usa "cenario" como fallback)', () => {
    expect(slug('')).toBe('cenario');
    expect(slug('!!!')).toBe('cenario');
  });

  it('limita o tamanho a 40 caracteres', () => {
    expect(slug('a'.repeat(100)).length).toBeLessThanOrEqual(40);
  });

  it('todo slug gerado é sempre um id válido (mesmo combinado com sufixo hex)', () => {
    const samples = ['Escola Estadual Prof. Fulano de Tal', '2026', '!!!', 'ç ã õ ü', 'a'.repeat(200)];
    for (const name of samples) {
      const id = `${slug(name)}-abc123`;
      expect(() => assertValidId(id)).not.toThrow();
    }
  });
});
