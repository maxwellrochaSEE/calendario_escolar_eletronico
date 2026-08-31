import { useMemo } from 'react';
import type { Scenario, Weekday } from '../types';
import { getBalancePeriods, type BalancePeriod } from './calendarEngine';
import { weekdayIndexOfISO } from './dateUtils';

/** Cores dos destaques de início/término de período letivo (1 por período: semestre ou ano
 * letivo) e de recomposição de calendário — as mesmas usadas na impressão, para que a aba
 * Calendário mostre exatamente as mesmas cores do PDF. */
export const BOUNDARY_COLORS = ['#ffff00', '#00ff00'];
export const RECOMPOSICAO_COLOR = '#5b9bd5';

export interface CalendarHighlights {
  balancePeriods: BalancePeriod[];
  /** Índice do período (para BOUNDARY_COLORS) se a data for início/término de um período letivo. */
  boundaryPeriodIndex(iso: string): number | null;
  /** '§' no início do período, '#' no término. */
  boundarySymbol(iso: string, periodIndex: number): '§' | '#' | null;
  /** Datas de início/término do(s) semestre(s) escolar(es) — símbolo ♣ (regime semestral). */
  semestreEscolarBoundaries: Set<string>;
  /** Data -> dia da semana que ela representa (aba Correspondência). */
  correspondenciaPorData: Map<string, Weekday>;
  /** true se a data é um dia de semana (não sábado) remanejado para outro dia (recomposição). */
  isRecomposicao(iso: string): boolean;
}

/** Deriva, a partir do cenário, os mesmos destaques (cores e símbolos de início/término de
 * período, e de recomposição de calendário) usados no PDF impresso — reaproveitado tanto pela
 * aba Calendário quanto pela impressão, para as duas ficarem sempre visualmente idênticas. */
export function useCalendarHighlights(scenario: Scenario): CalendarHighlights {
  const balancePeriods = useMemo(() => getBalancePeriods(scenario), [scenario]);

  const semestreEscolarBoundaries = useMemo(() => {
    const set = new Set<string>();
    if (scenario.regime === 'semestral' && scenario.periods.semestral) {
      for (const range of scenario.periods.semestral.semestresEscolares) {
        if (range.start) set.add(range.start);
        if (range.end) set.add(range.end);
      }
    }
    return set;
  }, [scenario]);

  const correspondenciaPorData = useMemo(() => {
    const map = new Map<string, Weekday>();
    for (const c of scenario.correspondencias) map.set(c.date, c.correspondeA);
    return map;
  }, [scenario.correspondencias]);

  return useMemo(() => {
    function boundaryPeriodIndex(iso: string): number | null {
      for (let i = 0; i < balancePeriods.length; i++) {
        const { start, end } = balancePeriods[i].range;
        if (iso && (iso === start || iso === end)) return i;
      }
      return null;
    }

    function boundarySymbol(iso: string, periodIndex: number): '§' | '#' | null {
      const { start, end } = balancePeriods[periodIndex].range;
      if (iso === start) return '§';
      if (iso === end) return '#';
      return null;
    }

    function isRecomposicao(iso: string): boolean {
      return boundaryPeriodIndex(iso) === null && weekdayIndexOfISO(iso) !== 6 && correspondenciaPorData.has(iso);
    }

    return { balancePeriods, boundaryPeriodIndex, boundarySymbol, semestreEscolarBoundaries, correspondenciaPorData, isRecomposicao };
  }, [balancePeriods, semestreEscolarBoundaries, correspondenciaPorData]);
}
