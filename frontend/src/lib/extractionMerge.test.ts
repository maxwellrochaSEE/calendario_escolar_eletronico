import { describe, expect, it } from 'vitest';
import { mergeExtractedIntoScenario } from './extractionMerge';

describe('mergeExtractedIntoScenario — casos básicos', () => {
  it('não lança exceção e devolve um cenário em branco quando extracted é null/vazio', () => {
    expect(() => mergeExtractedIntoScenario('Teste', null)).not.toThrow();
    const scenario = mergeExtractedIntoScenario('Teste', {});
    expect(scenario.name).toBe('Teste');
    expect(scenario.regime).toBe('anual');
    expect(scenario.diasEscolares).toEqual([]);
    expect(scenario.correspondencias).toEqual([]);
  });

  it('detecta regime semestral só quando explicitamente "semestral"', () => {
    expect(mergeExtractedIntoScenario('T', { regime: 'semestral' }).regime).toBe('semestral');
    expect(mergeExtractedIntoScenario('T', { regime: 'anual' }).regime).toBe('anual');
    expect(mergeExtractedIntoScenario('T', { regime: 'algo-invalido' }).regime).toBe('anual');
    expect(mergeExtractedIntoScenario('T', {}).regime).toBe('anual');
  });

  it('usa o ano do ano corrente quando "year" vem inválido ou ausente', () => {
    const scenario = mergeExtractedIntoScenario('T', { year: 'não é número' });
    expect(scenario.year).toBe(new Date().getFullYear());
  });
});

describe('mergeExtractedIntoScenario — divisão do ano letivo (bimestre/trimestre)', () => {
  const extracted = {
    regime: 'anual',
    periods: {
      anual: {
        anoLetivo: { start: '2026-02-02', end: '2026-12-23' },
        trimestres: [
          { start: '2026-02-04', end: '2026-05-20' },
          { start: '2026-05-21', end: '2026-09-09' },
          { start: '2026-09-10', end: '2026-12-18' },
        ],
      },
    },
  };

  it('gera 3 períodos quando divisaoPeriodica é trimestre', () => {
    const scenario = mergeExtractedIntoScenario('T', extracted, 'trimestre');
    expect(scenario.periods.anual?.trimestres).toHaveLength(3);
    expect(scenario.periods.anual?.divisaoPeriodica).toBe('trimestre');
  });

  it('gera 4 períodos quando divisaoPeriodica é bimestre, mesmo que a IA só tenha extraído 3', () => {
    const scenario = mergeExtractedIntoScenario('T', extracted, 'bimestre');
    expect(scenario.periods.anual?.trimestres).toHaveLength(4);
    // os 3 primeiros vêm do que a IA extraiu; o 4º não veio, então fica em branco (não inventado).
    expect(scenario.periods.anual?.trimestres[3]).toEqual({ start: '', end: '' });
  });
});

describe('mergeExtractedIntoScenario — sábados letivos e correspondência automática', () => {
  it('registra todo sábado letivo extraído, com ou sem correspondência', () => {
    const scenario = mergeExtractedIntoScenario('T', {
      sabadosLetivos: [
        { date: '2026-06-27', correspondeA: 'segunda' },
        { date: '2026-08-22', correspondeA: null },
      ],
    });
    expect(scenario.sabadosLetivos).toEqual([
      { date: '2026-06-27', tipo: 'compor_calendario' },
      { date: '2026-08-22', tipo: 'compor_calendario' },
    ]);
  });

  it('só cria correspondência para sábados em que a IA indicou um dia da semana válido', () => {
    const scenario = mergeExtractedIntoScenario('T', {
      sabadosLetivos: [
        { date: '2026-06-27', correspondeA: 'segunda' }, // válido — compatibilização já pronta
        { date: '2026-08-22', correspondeA: null }, // sem info — fica pendente
        { date: '2026-09-12' }, // campo nem veio — fica pendente
        { date: '2026-11-07', correspondeA: 'domingo' }, // valor inválido — ignorado, fica pendente
      ],
    });
    expect(scenario.correspondencias).toEqual([{ date: '2026-06-27', correspondeA: 'segunda' }]);
  });

  it('ignora entradas de sabadosLetivos sem data', () => {
    const scenario = mergeExtractedIntoScenario('T', {
      sabadosLetivos: [{ correspondeA: 'segunda' }, { date: '2026-06-27', correspondeA: 'terca' }],
    });
    expect(scenario.sabadosLetivos).toEqual([{ date: '2026-06-27', tipo: 'compor_calendario' }]);
  });
});

describe('mergeExtractedIntoScenario — feriados e eventos', () => {
  it('filtra feriados sem data e preserva o rótulo/movel informados', () => {
    const scenario = mergeExtractedIntoScenario('T', {
      feriadosNacionais: [
        { date: '2026-04-21', label: 'Tiradentes', movel: false },
        { label: 'Sem data, deve ser descartado' },
      ],
    });
    expect(scenario.feriadosNacionais).toEqual([{ date: '2026-04-21', label: 'Tiradentes', movel: false }]);
  });

  it('filtra tags de evento inválidas e descarta eventos sem nenhuma tag válida', () => {
    const scenario = mergeExtractedIntoScenario('T', {
      eventos: [
        { date: '2026-03-10', tags: ['conselho_classe', 'tag_inventada'] },
        { date: '2026-04-10', tags: ['tag_que_nao_existe'] },
        { date: '2026-05-10' }, // sem "tags" — descartado
      ],
    });
    expect(scenario.eventos).toEqual([{ date: '2026-03-10', tags: ['conselho_classe'] }]);
  });
});
