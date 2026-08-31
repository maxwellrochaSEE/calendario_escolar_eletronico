import { describe, expect, it } from 'vitest';
import { computeEaster, computeMovableDates } from './easter';
import { toISODate } from './dateUtils';
import {
  applyCorrespondencias,
  classifyDay,
  computeWeekdayBuckets,
  suggestCorrespondencias,
  tallyOf,
  validateBalance,
} from './calendarEngine';
import { blankScenario, type Scenario } from '../types';

describe('computeEaster', () => {
  it('calcula datas conhecidas da Páscoa', () => {
    expect(toISODate(computeEaster(2024))).toBe('2024-03-31');
    expect(toISODate(computeEaster(2025))).toBe('2025-04-20');
    expect(toISODate(computeEaster(2026))).toBe('2026-04-05');
    expect(toISODate(computeEaster(2027))).toBe('2027-03-28');
  });

  it('deriva Sexta-feira Santa dois dias antes da Páscoa', () => {
    const dates = computeMovableDates(2026);
    expect(dates.pascoa).toBe('2026-04-05');
    expect(dates.sextaFeiraSanta).toBe('2026-04-03');
  });
});

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  const base = blankScenario('Teste', 2026, 'anual');
  base.periods.anual = {
    anoLetivo: { start: '2026-02-02', end: '2026-02-27' }, // 4 semanas completas p/ teste
    trimestres: [
      { start: '2026-02-02', end: '2026-02-27' },
      { start: '2026-02-02', end: '2026-02-27' },
      { start: '2026-02-02', end: '2026-02-27' },
    ],
  };
  return { ...base, ...overrides };
}

describe('classifyDay', () => {
  it('prioriza recesso sobre dia letivo', () => {
    const scenario = makeScenario({ recessos: [{ start: '2026-02-16', end: '2026-02-18' }] });
    expect(classifyDay(scenario, '2026-02-17')).toBe('recesso');
  });

  it('classifica dias de segunda a sexta dentro do período letivo como letivo', () => {
    const scenario = makeScenario();
    expect(classifyDay(scenario, '2026-02-02')).toBe('letivo'); // segunda-feira
    expect(classifyDay(scenario, '2026-02-07')).toBe('nao_letivo'); // sábado sem marcação
  });

  it('override manual tem prioridade máxima', () => {
    const scenario = makeScenario({ overrides: [{ date: '2026-02-02', dayType: 'feriado_municipal' }] });
    expect(classifyDay(scenario, '2026-02-02')).toBe('feriado_municipal');
  });
});

describe('balanceamento de dias da semana', () => {
  it('identifica desbalanceamento e resolve com correspondência sugerida', () => {
    // Período de 3 semanas (02/02 seg a 21/02 sáb) com um recesso na 3ª sexta-feira (20/02).
    const scenario = makeScenario({
      periods: {
        ferias: { start: '', end: '' },
        anual: {
          anoLetivo: { start: '2026-02-02', end: '2026-02-21' },
          trimestres: [
            { start: '2026-02-02', end: '2026-02-21' },
            { start: '2026-02-02', end: '2026-02-21' },
            { start: '2026-02-02', end: '2026-02-21' },
          ],
        },
        semestral: null,
      },
      recessos: [{ start: '2026-02-20', end: '2026-02-20' }],
      sabadosLetivos: [{ date: '2026-02-21', tipo: 'compor_calendario' }],
    });

    const buckets = computeWeekdayBuckets(scenario);
    const rawTally = tallyOf(buckets);
    // 3 segundas, terças, quartas, quintas; só 2 sextas (20/02 virou recesso); 1 sábado letivo
    expect(rawTally).toMatchObject({ segunda: 3, terca: 3, quarta: 3, quinta: 3, sexta: 2, sabado: 1 });

    const target = 3;
    expect(validateBalance(buckets, target).ok).toBe(false);

    const proposals = suggestCorrespondencias(buckets, target);
    expect(proposals).toEqual([{ date: '2026-02-21', correspondeA: 'sexta' }]);

    const adjusted = applyCorrespondencias(buckets, proposals);
    const balance = validateBalance(adjusted, target);
    expect(balance.ok).toBe(true);
  });
});
