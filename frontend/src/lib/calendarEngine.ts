import type { DateRange, DayType, EventTag, Scenario, Weekday } from '../types';
import {
  addDays,
  datesInRange,
  isDateInAnyRange,
  isDateInRange,
  isSaturday,
  isWeekday,
  parseISODate,
  toISODate,
  weekdayFromIndex,
  weekdayIndexOfISO,
  WEEKDAY_ORDER,
} from './dateUtils';

export function getLetivoPeriods(scenario: Scenario): DateRange[] {
  if (scenario.regime === 'anual' && scenario.periods.anual) {
    return [scenario.periods.anual.anoLetivo];
  }
  if (scenario.regime === 'semestral' && scenario.periods.semestral) {
    return scenario.periods.semestral.semestresLetivos;
  }
  return [];
}

/** Meta de dias letivos por dia da semana, conforme Art. 3º da resolução: 40 (anual) ou 20 (por semestre). */
export function targetPerWeekday(scenario: Scenario): number {
  return scenario.regime === 'anual' ? 40 : 20;
}

export interface BalancePeriod {
  label: string;
  range: DateRange;
}

/** Períodos usados para validar o balanceamento de dias da semana (Art. 3º): o ano letivo inteiro
 * no regime anual, ou cada semestre letivo separadamente no regime semestral. */
export function getBalancePeriods(scenario: Scenario): BalancePeriod[] {
  if (scenario.regime === 'anual' && scenario.periods.anual) {
    return [{ label: 'Ano letivo', range: scenario.periods.anual.anoLetivo }];
  }
  if (scenario.regime === 'semestral' && scenario.periods.semestral) {
    return [
      { label: '1º semestre letivo', range: scenario.periods.semestral.semestresLetivos[0] },
      { label: '2º semestre letivo', range: scenario.periods.semestral.semestresLetivos[1] },
    ];
  }
  return [];
}

export function classifyDay(scenario: Scenario, iso: string): DayType {
  const override = scenario.overrides.find((o) => o.date === iso);
  if (override?.dayType) return override.dayType;

  if (scenario.feriadosNacionais.some((f) => f.date === iso)) return 'feriado_nacional';
  if (scenario.feriadosMunicipais.some((f) => f.date === iso)) return 'feriado_municipal';
  if (isDateInAnyRange(iso, scenario.recessos)) return 'recesso';
  if (scenario.periods.ferias.start && isDateInRange(iso, scenario.periods.ferias)) return 'ferias';
  if (isDateInAnyRange(iso, scenario.diasEscolares)) return 'dia_escolar';

  const letivoPeriods = getLetivoPeriods(scenario);
  if (isWeekday(iso) && isDateInAnyRange(iso, letivoPeriods)) return 'letivo';

  if (isSaturday(iso) && scenario.sabadosLetivos.some((s) => s.date === iso)) return 'sabado_letivo';

  return 'nao_letivo';
}

/** Conta quantos dias do ano são efetivamente classificados como `dayType` — em vez de somar o
 * tamanho de intervalos cadastrados (recessos, férias), varre o ano inteiro e usa a classificação
 * real de cada dia. Isso cobre os dois sentidos de edição manual: um feriado dentro de um recesso
 * cadastrado deixa de contar como recesso, e um dia marcado manualmente como recesso fora de
 * qualquer intervalo cadastrado passa a contar. Usado no crivo para férias e recesso. */
export function countDaysOfType(scenario: Scenario, dayType: DayType): number {
  let count = 0;
  for (let month = 1; month <= 12; month++) {
    const daysInMonth = new Date(Date.UTC(scenario.year, month, 0, 12)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toISODate(new Date(Date.UTC(scenario.year, month - 1, day, 12)));
      if (classifyDay(scenario, iso) === dayType) count++;
    }
  }
  return count;
}

export function eventTagsFor(scenario: Scenario, iso: string): EventTag[] {
  return scenario.eventos.find((e) => e.date === iso)?.tags ?? [];
}

export function marcadoresFor(scenario: Scenario, iso: string): string[] {
  return scenario.eventos.find((e) => e.date === iso)?.marcadores ?? [];
}

export interface DayCell {
  date: string;
  day: number;
  dayType: DayType;
  tags: EventTag[];
  marcadores: string[];
}

/** Data de início do 2º Semestre Escolar (divisão administrativa conforme a resolução) — mesmo
 * campo independente do regime anual/semestral ser usado para contagem de dias letivos. `null`
 * se o cenário ainda não tiver essa data configurada. */
export function getSemestreEscolarCorte(scenario: Scenario): string | null {
  if (scenario.regime === 'anual') {
    return scenario.periods.anual?.semestresEscolares?.[1]?.start || null;
  }
  if (scenario.regime === 'semestral') {
    return scenario.periods.semestral?.semestresEscolares?.[1]?.start || null;
  }
  return null;
}

/** Divide o ano letivo (regime anual) em dois intervalos a partir do corte do 2º Semestre
 * Escolar, para validar a exigência de 100 dias letivos em cada metade. `null` se o regime não
 * for anual, ou se o ano letivo/corte ainda não estiverem configurados. No regime semestral essa
 * verificação já é feita separadamente via `periods.semestral.semestresLetivos`. */
export function getSemestreEscolarLetivoRanges(scenario: Scenario): [DateRange, DateRange] | null {
  if (scenario.regime !== 'anual' || !scenario.periods.anual) return null;
  const { anoLetivo } = scenario.periods.anual;
  const corte = getSemestreEscolarCorte(scenario);
  if (!corte || !anoLetivo.start || !anoLetivo.end) return null;

  const cortePrev = toISODate(addDays(parseISODate(corte), -1));
  return [
    { start: anoLetivo.start, end: cortePrev },
    { start: corte, end: anoLetivo.end },
  ];
}

export interface MonthlyWeekdaySegment {
  key: string;
  month: number; // 1-12
  partIndex: number; // 0-based índice do segmento dentro do mês
  partCount: number; // total de segmentos do mês (1 = mês inteiro, sem quebra)
  startDate: string; // AAAA-MM-DD do primeiro dia do segmento
  endDate: string; // AAAA-MM-DD do último dia do segmento
  tally: Record<WeekdayBucketKey, number>;
  total: number;
}

/** Conta, mês a mês, quantos dias letivos (mais sábados letivos) caem em cada dia da semana —
 * usado na tabela "Dias Letivos por Mês e Dia da Semana" do crivo. `corte` (AAAA-MM-DD, tipicamente
 * o início do 2º Semestre Escolar) divide em dois o mês em que cair: os dias antes dele formam um
 * segmento (linha), os dias a partir dele formam outro. */
export function buildMonthlyWeekdaySegments(scenario: Scenario, corte?: string | null): MonthlyWeekdaySegment[] {
  const year = scenario.year;
  const segments: MonthlyWeekdaySegment[] = [];

  let corteMonth: number | null = null;
  let corteDay: number | null = null;
  if (corte) {
    const [corteYear, m, d] = corte.split('-').map(Number);
    if (corteYear === year) {
      corteMonth = m;
      corteDay = d;
    }
  }

  for (let month = 1; month <= 12; month++) {
    const daysInMonth = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
    const cutDay =
      corteMonth === month && corteDay !== null && corteDay > 1 && corteDay <= daysInMonth ? corteDay : null;

    const boundaries = cutDay ? [1, cutDay, daysInMonth + 1] : [1, daysInMonth + 1];
    const partCount = boundaries.length - 1;

    for (let i = 0; i < partCount; i++) {
      const from = boundaries[i];
      const to = boundaries[i + 1]; // exclusivo
      const tally: Record<WeekdayBucketKey, number> = {
        segunda: 0, terca: 0, quarta: 0, quinta: 0, sexta: 0, sabado: 0,
      };

      for (let day = from; day < to; day++) {
        const iso = toISODate(new Date(Date.UTC(year, month - 1, day, 12)));
        const dayType = classifyDay(scenario, iso);
        if (dayType === 'letivo') {
          const wd = weekdayFromIndex(weekdayIndexOfISO(iso));
          if (wd) tally[wd]++;
        } else if (dayType === 'sabado_letivo') {
          tally.sabado++;
        }
      }

      const total = Object.values(tally).reduce((a, b) => a + b, 0);
      const startDate = toISODate(new Date(Date.UTC(year, month - 1, from, 12)));
      const endDate = toISODate(new Date(Date.UTC(year, month - 1, to - 1, 12)));
      segments.push({ key: `${year}-${month}-${i}`, month, partIndex: i, partCount, startDate, endDate, tally, total });
    }
  }

  return segments;
}

export interface MonthGrid {
  month: number; // 1-12
  weeks: (DayCell | null)[][]; // colunas: Dom..Sab
  diasLetivos: number;
  diasEscolares: number;
}

export function buildMonthGrid(scenario: Scenario, month: number): MonthGrid {
  const year = scenario.year;
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1, 12));
  const daysInMonth = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
  const leadingBlanks = firstOfMonth.getUTCDay(); // 0=domingo

  const cells: (DayCell | null)[] = Array.from({ length: leadingBlanks }, () => null);
  let diasLetivos = 0;
  let diasEscolares = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = toISODate(new Date(Date.UTC(year, month - 1, day, 12)));
    const dayType = classifyDay(scenario, date);
    if (dayType === 'letivo' || dayType === 'sabado_letivo') diasLetivos++;
    if (dayType === 'dia_escolar') diasEscolares++;
    cells.push({ date, day, dayType, tags: eventTagsFor(scenario, date), marcadores: marcadoresFor(scenario, date) });
  }

  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (DayCell | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return { month, weeks, diasLetivos, diasEscolares };
}

export function buildMonthGrids(scenario: Scenario): MonthGrid[] {
  return Array.from({ length: 12 }, (_, i) => buildMonthGrid(scenario, i + 1));
}

export type WeekdayBucketKey = Weekday | 'sabado';

export type WeekdayBuckets = Record<WeekdayBucketKey, string[]>;

function emptyBuckets(): WeekdayBuckets {
  return { segunda: [], terca: [], quarta: [], quinta: [], sexta: [], sabado: [] };
}

/** Lista, para os intervalos dados (ou todo o(s) período(s) letivo(s) do cenário), as datas letivas
 * agrupadas pelo dia da semana real, mais os sábados letivos num grupo à parte. */
export function computeWeekdayBuckets(scenario: Scenario, ranges?: DateRange[]): WeekdayBuckets {
  const targetRanges = ranges ?? getLetivoPeriods(scenario);
  const buckets = emptyBuckets();

  for (const range of targetRanges) {
    if (!range.start || !range.end) continue;
    for (const iso of datesInRange(range)) {
      const dayType = classifyDay(scenario, iso);
      if (dayType === 'letivo') {
        const wd = weekdayFromIndex(weekdayIndexOfISO(iso));
        if (wd) buckets[wd].push(iso);
      } else if (dayType === 'sabado_letivo') {
        buckets.sabado.push(iso);
      }
    }
  }
  return buckets;
}

export function tallyOf(buckets: WeekdayBuckets): Record<WeekdayBucketKey, number> {
  return {
    segunda: buckets.segunda.length,
    terca: buckets.terca.length,
    quarta: buckets.quarta.length,
    quinta: buckets.quinta.length,
    sexta: buckets.sexta.length,
    sabado: buckets.sabado.length,
  };
}

/** Aplica as correspondências declaradas: move cada data do seu grupo de origem (dia real da
 * semana, ou "sabado") para o grupo de destino declarado em `correspondeA`. */
export function applyCorrespondencias(
  buckets: WeekdayBuckets,
  correspondencias: { date: string; correspondeA: Weekday }[],
): WeekdayBuckets {
  const result: WeekdayBuckets = {
    segunda: [...buckets.segunda],
    terca: [...buckets.terca],
    quarta: [...buckets.quarta],
    quinta: [...buckets.quinta],
    sexta: [...buckets.sexta],
    sabado: [...buckets.sabado],
  };

  for (const { date, correspondeA } of correspondencias) {
    const originKey = (Object.keys(result) as WeekdayBucketKey[]).find((key) =>
      result[key].includes(date),
    );
    if (!originKey || originKey === correspondeA) continue;
    result[originKey] = result[originKey].filter((d) => d !== date);
    result[correspondeA] = [...result[correspondeA], date];
  }

  return result;
}

export interface BalanceResult {
  deltas: Record<Weekday, number>; // atual - meta (positivo = excedente, negativo = falta)
  sabadoRestante: number;
  ok: boolean;
}

export function validateBalance(buckets: WeekdayBuckets, target: number): BalanceResult {
  const deltas = {
    segunda: buckets.segunda.length - target,
    terca: buckets.terca.length - target,
    quarta: buckets.quarta.length - target,
    quinta: buckets.quinta.length - target,
    sexta: buckets.sexta.length - target,
  };
  const ok = Object.values(deltas).every((d) => d === 0) && buckets.sabado.length === 0;
  return { deltas, sabadoRestante: buckets.sabado.length, ok };
}

/** Sugestão heurística: usa sábados letivos livres e dias de colunas excedentes para preencher
 * colunas deficitárias, até bater a meta (ou esgotar a oferta disponível). Não aplica nada — apenas
 * devolve a lista de propostas para o usuário revisar. */
export function suggestCorrespondencias(
  buckets: WeekdayBuckets,
  target: number,
  jaUsadas: Set<string> = new Set(),
): { date: string; correspondeA: Weekday }[] {
  const proposals: { date: string; correspondeA: Weekday }[] = [];

  const deficits: { weekday: Weekday; need: number }[] = WEEKDAY_ORDER.filter(
    (wd) => buckets[wd].length < target,
  ).map((wd) => ({ weekday: wd, need: target - buckets[wd].length }));

  // pool de oferta: sábados livres primeiro, depois colunas com excedente (maior excedente primeiro)
  const supplyPools: string[][] = [];
  supplyPools.push(buckets.sabado.filter((d) => !jaUsadas.has(d)));

  const excedentes = WEEKDAY_ORDER.filter((wd) => buckets[wd].length > target)
    .map((wd) => ({ weekday: wd, dates: buckets[wd].filter((d) => !jaUsadas.has(d)), excesso: buckets[wd].length - target }))
    .sort((a, b) => b.excesso - a.excesso);

  for (const { dates, excesso } of excedentes) {
    supplyPools.push(dates.slice(0, excesso));
  }

  const flatSupply = supplyPools.flat();
  let supplyIndex = 0;

  for (const { weekday, need } of deficits) {
    let remaining = need;
    while (remaining > 0 && supplyIndex < flatSupply.length) {
      const date = flatSupply[supplyIndex++];
      proposals.push({ date, correspondeA: weekday });
      remaining--;
    }
  }

  return proposals;
}

export { addDays, parseISODate };
