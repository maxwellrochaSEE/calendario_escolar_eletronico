import {
  applyCorrespondencias,
  computeWeekdayBuckets,
  countDaysOfType,
  getBalancePeriods,
  getSemestreEscolarLetivoRanges,
  tallyOf,
  targetPerWeekday,
  validateBalance,
} from './calendarEngine';
import { WEEKDAY_LABELS, type DateRange, type Scenario, type Weekday } from '../types';

export function totalLetivos(scenario: Scenario, ranges: DateRange[]): number {
  const valid = ranges.filter((r) => r.start && r.end);
  if (valid.length === 0) return 0;
  return Object.values(tallyOf(computeWeekdayBuckets(scenario, valid))).reduce((a, b) => a + b, 0);
}

export interface CrivoStatus {
  ok: boolean;
  issues: string[];
}

/** Avalia todas as obrigatoriedades do crivo (Art. 3º e itens a-d): férias, recesso, dias
 * letivos no ano/semestre e balanceamento de dias da semana por período. Usado tanto para
 * exibir pendências quanto para travar a impressão até que tudo esteja resolvido. */
export function evaluateCrivo(scenario: Scenario): CrivoStatus {
  const issues: string[] = [];

  const diasFerias = countDaysOfType(scenario, 'ferias');
  if (diasFerias !== 30) issues.push(`Dias de férias: ${diasFerias} de 30 obrigatórios (consecutivos)`);

  const diasRecesso = countDaysOfType(scenario, 'recesso');
  if (diasRecesso !== 30) issues.push(`Dias de recesso: ${diasRecesso} de 30 obrigatórios (alternados)`);

  const anoLetivoRanges: DateRange[] =
    scenario.regime === 'anual' && scenario.periods.anual
      ? [scenario.periods.anual.anoLetivo]
      : scenario.regime === 'semestral' && scenario.periods.semestral
        ? scenario.periods.semestral.semestresLetivos
        : [];
  const diasLetivosAno = totalLetivos(scenario, anoLetivoRanges);
  if (diasLetivosAno !== 200) issues.push(`Dias letivos no ano: ${diasLetivosAno} de 200 obrigatórios`);

  if (scenario.regime === 'semestral' && scenario.periods.semestral) {
    const [sem1, sem2] = scenario.periods.semestral.semestresLetivos;
    const diasSemestre1 = totalLetivos(scenario, [sem1]);
    const diasSemestre2 = totalLetivos(scenario, [sem2]);
    if (diasSemestre1 !== 100) issues.push(`Dias letivos do 1º semestre: ${diasSemestre1} de 100 obrigatórios`);
    if (diasSemestre2 !== 100) issues.push(`Dias letivos do 2º semestre: ${diasSemestre2} de 100 obrigatórios`);
  }

  const semestreEscolarRanges = getSemestreEscolarLetivoRanges(scenario);
  if (semestreEscolarRanges) {
    const [range1, range2] = semestreEscolarRanges;
    const diasSemestreEscolar1 = totalLetivos(scenario, [range1]);
    const diasSemestreEscolar2 = totalLetivos(scenario, [range2]);
    if (diasSemestreEscolar1 !== 100) {
      issues.push(`Dias letivos do 1º semestre escolar: ${diasSemestreEscolar1} de 100 obrigatórios`);
    }
    if (diasSemestreEscolar2 !== 100) {
      issues.push(`Dias letivos do 2º semestre escolar: ${diasSemestreEscolar2} de 100 obrigatórios`);
    }
  }

  const target = targetPerWeekday(scenario);
  for (const period of getBalancePeriods(scenario)) {
    if (!period.range.start || !period.range.end) {
      issues.push(`${period.label}: preencha as datas do período para calcular o balanceamento (Art. 3º)`);
      continue;
    }
    const rawBuckets = computeWeekdayBuckets(scenario, [period.range]);
    const adjusted = applyCorrespondencias(rawBuckets, scenario.correspondencias);
    const balance = validateBalance(adjusted, target);
    if (!balance.ok) {
      const parts: string[] = [];
      (Object.keys(balance.deltas) as Weekday[]).forEach((wd) => {
        const delta = balance.deltas[wd];
        if (delta !== 0) parts.push(`${WEEKDAY_LABELS[wd]} ${delta > 0 ? '+' : ''}${delta}`);
      });
      if (balance.sabadoRestante > 0) {
        parts.push(`${balance.sabadoRestante} sábado(s) letivo(s) sem correspondência definida`);
      }
      issues.push(`Balanceamento (Art. 3º) — ${period.label}: ${parts.join(', ')}`);
    }
  }

  return { ok: issues.length === 0, issues };
}
