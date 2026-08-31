import { describe, expect, it } from 'vitest';
import { scenarioSchema } from './scenarioSchema.js';

function baseScenario() {
  return {
    id: 'calendario-2026-d32988',
    name: 'Calendário 2026',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    year: 2026,
    regime: 'anual' as const,
    resolucaoMeta: { numero: '5222', data: '2025-12-04' },
    periods: {
      ferias: { start: '2026-01-02', end: '2026-01-31' },
      anual: {
        anoLetivo: { start: '2026-02-02', end: '2026-12-23' },
        divisaoPeriodica: 'trimestre' as const,
        trimestres: [
          { start: '2026-02-04', end: '2026-05-20' },
          { start: '2026-05-21', end: '2026-09-09' },
          { start: '2026-09-10', end: '2026-12-18' },
        ],
      },
      semestral: null,
    },
    diasEscolares: [],
    recessos: [{ start: '2026-07-20', end: '2026-07-31' }],
    feriadosNacionais: [{ date: '2026-01-01', label: 'Confraternização Universal', movel: false }],
    feriadosMunicipais: [],
    sabadosLetivos: [{ date: '2026-06-27', tipo: 'compor_calendario' as const }],
    eventos: [{ date: '2026-03-10', tags: ['conselho_classe'] }],
    overrides: [{ date: '2026-11-19', dayType: 'recesso' }],
    correspondencias: [{ date: '2026-06-27', correspondeA: 'segunda' }],
    observacoes: '',
  };
}

describe('scenarioSchema', () => {
  it('aceita um cenário completo e bem formado', () => {
    const result = scenarioSchema.safeParse(baseScenario());
    expect(result.success).toBe(true);
  });

  it('aceita campos desconhecidos extras (compatibilidade com o frontend adicionando campos novos)', () => {
    const result = scenarioSchema.safeParse({ ...baseScenario(), umCampoFuturoQualquer: 'valor' });
    expect(result.success).toBe(true);
  });

  it('rejeita quando falta um campo obrigatório', () => {
    const scenario = baseScenario() as any;
    delete scenario.regime;
    const result = scenarioSchema.safeParse(scenario);
    expect(result.success).toBe(false);
  });

  it('rejeita regime fora do enum', () => {
    const result = scenarioSchema.safeParse({ ...baseScenario(), regime: 'mensal' });
    expect(result.success).toBe(false);
  });

  it('rejeita year com tipo errado (string em vez de number)', () => {
    const result = scenarioSchema.safeParse({ ...baseScenario(), year: '2026' });
    expect(result.success).toBe(false);
  });

  it('rejeita name vazio', () => {
    const result = scenarioSchema.safeParse({ ...baseScenario(), name: '' });
    expect(result.success).toBe(false);
  });

  it('rejeita quando recessos não é uma lista de intervalos', () => {
    const result = scenarioSchema.safeParse({ ...baseScenario(), recessos: 'não é uma lista' });
    expect(result.success).toBe(false);
  });

  it('aceita periods.anual nulo em regime semestral', () => {
    const scenario = {
      ...baseScenario(),
      regime: 'semestral' as const,
      periods: {
        ferias: { start: '2026-01-02', end: '2026-01-31' },
        anual: null,
        semestral: {
          semestresEscolares: [
            { start: '2026-02-02', end: '2026-07-08' },
            { start: '2026-07-09', end: '2026-12-23' },
          ],
          semestresLetivos: [
            { start: '2026-02-02', end: '2026-07-08' },
            { start: '2026-07-09', end: '2026-12-23' },
          ],
        },
      },
    };
    const result = scenarioSchema.safeParse(scenario);
    expect(result.success).toBe(true);
  });
});
