import { describe, expect, it } from 'vitest';
import { evaluateCrivo, totalLetivos } from './crivoStatus';
import { blankScenario, type Scenario } from '../types';

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  const base = blankScenario('Teste', 2026, 'anual');
  base.periods.ferias = { start: '2026-01-02', end: '2026-01-31' }; // 30 dias corridos
  base.periods.anual = {
    anoLetivo: { start: '2026-02-02', end: '2026-02-27' },
    trimestres: [
      { start: '2026-02-02', end: '2026-02-27' },
      { start: '2026-02-02', end: '2026-02-27' },
      { start: '2026-02-02', end: '2026-02-27' },
    ],
  };
  return { ...base, ...overrides };
}

describe('countDaysOfType (via evaluateCrivo — dias de férias/recesso)', () => {
  it('conta os 30 dias corridos de férias quando não há sobreposição', () => {
    const scenario = makeScenario();
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.startsWith('Dias de férias'))).toBe(false);
  });

  it('desconta um dia de férias reclassificado manualmente como feriado', () => {
    const scenario = makeScenario({
      overrides: [{ date: '2026-01-15', dayType: 'feriado_municipal' }],
    });
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.startsWith('Dias de férias: 29 de 30'))).toBe(true);
  });

  it('conta um dia de recesso marcado manualmente fora de qualquer intervalo cadastrado', () => {
    const scenario = makeScenario({
      recessos: [{ start: '2026-06-01', end: '2026-06-29' }], // 29 dias corridos, falta 1
      overrides: [{ date: '2026-11-21', dayType: 'recesso' }], // dia extra fora do intervalo
    });
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.startsWith('Dias de recesso'))).toBe(false);
  });

  it('um feriado fixo dentro do intervalo de recesso desconta da contagem', () => {
    const scenario = makeScenario({
      recessos: [{ start: '2026-12-24', end: '2026-12-31' }], // 8 dias, mas 25/12 é feriado
      feriadosNacionais: [{ date: '2026-12-25', label: 'Natal', movel: false }],
    });
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.startsWith('Dias de recesso: 7 de 30'))).toBe(true);
  });
});

describe('totalLetivos', () => {
  it('soma os dias letivos (seg-sex) e sábados letivos dentro do intervalo', () => {
    const scenario = makeScenario();
    // 02/02/2026 é segunda; 02 a 27/02 são 4 semanas completas (seg-sex) = 20 dias letivos.
    expect(totalLetivos(scenario, [scenario.periods.anual!.anoLetivo])).toBe(20);
  });

  it('retorna 0 para intervalos sem datas preenchidas', () => {
    const scenario = makeScenario();
    expect(totalLetivos(scenario, [{ start: '', end: '' }])).toBe(0);
  });
});

describe('evaluateCrivo — exigência de 100 dias por semestre escolar (regime anual)', () => {
  it('não avalia essa exigência quando o corte do 2º semestre escolar não está configurado', () => {
    const scenario = makeScenario();
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.includes('semestre escolar'))).toBe(false);
  });

  it('acusa pendência quando as duas metades não somam 100 dias letivos cada', () => {
    const scenario = makeScenario({
      periods: {
        ferias: { start: '2026-01-02', end: '2026-01-31' },
        anual: {
          anoLetivo: { start: '2026-02-02', end: '2026-02-27' },
          trimestres: [
            { start: '2026-02-02', end: '2026-02-27' },
            { start: '2026-02-02', end: '2026-02-27' },
            { start: '2026-02-02', end: '2026-02-27' },
          ],
          semestresEscolares: [
            { start: '', end: '' },
            { start: '2026-02-16', end: '' }, // corte no meio do período curto de teste
          ],
        },
        semestral: null,
      },
    });
    const crivo = evaluateCrivo(scenario);
    expect(crivo.issues.some((i) => i.includes('1º semestre escolar'))).toBe(true);
    expect(crivo.issues.some((i) => i.includes('2º semestre escolar'))).toBe(true);
  });
});

describe('evaluateCrivo — cenário totalmente vazio', () => {
  it('acusa todas as pendências obrigatórias sem lançar exceção', () => {
    const scenario = blankScenario('Vazio', 2026, 'anual');
    const crivo = evaluateCrivo(scenario);
    expect(crivo.ok).toBe(false);
    expect(crivo.issues.length).toBeGreaterThan(0);
  });
});
