import { blankScenario, type DateRange, type EventTag, type Regime, type Scenario, type Weekday } from '../types';

const VALID_EVENT_TAGS = new Set<EventTag>([
  'conselho_classe',
  'reuniao_colegiado',
  'assembleia_prestacao_contas',
  'censo_escolar',
  'estudos_independentes',
  'mobilizacao_familias',
]);

const VALID_WEEKDAYS = new Set<Weekday>(['segunda', 'terca', 'quarta', 'quinta', 'sexta']);

function coerceDateRange(v: unknown): DateRange {
  const obj = (v ?? {}) as { start?: unknown; end?: unknown };
  return {
    start: typeof obj.start === 'string' ? obj.start : '',
    end: typeof obj.end === 'string' ? obj.end : '',
  };
}

/** Converte o JSON (possivelmente incompleto/impreciso) devolvido pela IA no formato interno de
 * Scenario, preenchendo com valores em branco tudo que não vier reconhecível — nada é inventado. */
export function mergeExtractedIntoScenario(
  name: string,
  extracted: unknown,
  divisaoPeriodica: 'bimestre' | 'trimestre' = 'trimestre',
): Scenario {
  const e = (extracted ?? {}) as Record<string, any>;
  const year = Number(e.year) || new Date().getFullYear();
  const regime: Regime = e.regime === 'semestral' ? 'semestral' : 'anual';
  const base = blankScenario(name, year, regime, divisaoPeriodica);

  base.resolucaoMeta = {
    numero: typeof e.resolucaoMeta?.numero === 'string' ? e.resolucaoMeta.numero : '',
    data: typeof e.resolucaoMeta?.data === 'string' ? e.resolucaoMeta.data : '',
    publicadoEm: typeof e.resolucaoMeta?.publicadoEm === 'string' ? e.resolucaoMeta.publicadoEm : undefined,
    republicadoEm: typeof e.resolucaoMeta?.republicadoEm === 'string' ? e.resolucaoMeta.republicadoEm : undefined,
  };

  base.periods.ferias = coerceDateRange(e.periods?.ferias);

  if (regime === 'anual' && e.periods?.anual) {
    const periodCount = divisaoPeriodica === 'bimestre' ? 4 : 3;
    base.periods.anual = {
      anoLetivo: coerceDateRange(e.periods.anual.anoLetivo),
      divisaoPeriodica,
      trimestres: Array.from({ length: periodCount }, (_, i) => coerceDateRange(e.periods.anual.trimestres?.[i])),
    };
  }

  if (regime === 'semestral' && e.periods?.semestral) {
    base.periods.semestral = {
      semestresEscolares: [0, 1].map((i) => coerceDateRange(e.periods.semestral.semestresEscolares?.[i])) as [
        DateRange,
        DateRange,
      ],
      semestresLetivos: [0, 1].map((i) => coerceDateRange(e.periods.semestral.semestresLetivos?.[i])) as [
        DateRange,
        DateRange,
      ],
    };
  }

  base.diasEscolares = Array.isArray(e.diasEscolares) ? e.diasEscolares.map(coerceDateRange) : [];
  base.recessos = Array.isArray(e.recessos) ? e.recessos.map(coerceDateRange) : [];
  base.feriadosNacionais = Array.isArray(e.feriadosNacionais)
    ? e.feriadosNacionais
        .filter((f: any) => typeof f?.date === 'string' && f.date)
        .map((f: any) => ({ date: f.date, label: typeof f.label === 'string' ? f.label : '', movel: Boolean(f.movel) }))
    : [];

  const sabadosExtraidos = Array.isArray(e.sabadosLetivos)
    ? e.sabadosLetivos.filter((s: any) => typeof s?.date === 'string' && s.date)
    : [];

  base.sabadosLetivos = sabadosExtraidos.map((s: any) => ({ date: s.date, tipo: 'compor_calendario' as const }));

  // Sábados para os quais a resolução já diz explicitamente a qual dia da semana eles
  // correspondem (compatibilização) entram direto na correspondência; os demais ficam
  // registrados como sábado letivo, mas pendentes de correspondência — como já era o caso.
  base.correspondencias = sabadosExtraidos
    .filter((s: any) => VALID_WEEKDAYS.has(s.correspondeA))
    .map((s: any) => ({ date: s.date, correspondeA: s.correspondeA as Weekday }));

  base.eventos = Array.isArray(e.eventos)
    ? e.eventos
        .filter((ev: any) => typeof ev?.date === 'string' && ev.date && Array.isArray(ev.tags))
        .map((ev: any) => ({
          date: ev.date,
          tags: (ev.tags as unknown[]).filter((t): t is EventTag => VALID_EVENT_TAGS.has(t as EventTag)),
        }))
        .filter((ev: { date: string; tags: EventTag[] }) => ev.tags.length > 0)
    : [];

  return base;
}
