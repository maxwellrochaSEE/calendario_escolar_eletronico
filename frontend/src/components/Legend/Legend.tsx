import { useMemo, useState } from 'react';
import { BOUNDARY_COLORS, RECOMPOSICAO_COLOR, useCalendarHighlights } from '../../lib/useCalendarHighlights';
import {
  DAY_TYPE_LABELS,
  EVENT_TAG_LABELS,
  EVENT_TAG_SYMBOLS,
  EVENT_TAG_SYMBOL_COLORS,
  type DayType,
  type EventTag,
  type Scenario,
} from '../../types';

const SWATCH_VARS: Record<DayType, string> = {
  ferias: 'var(--day-ferias)',
  recesso: 'var(--day-recesso)',
  feriado_nacional: 'var(--day-feriado-nacional)',
  feriado_municipal: 'var(--day-feriado-municipal)',
  dia_escolar: 'var(--day-dia-escolar)',
  letivo: 'var(--day-letivo)',
  sabado_letivo: 'var(--day-sabado-letivo)',
  paralisacao: 'var(--day-paralisacao)',
  nao_letivo: 'var(--day-nao-letivo)',
};

const ORDER: DayType[] = [
  'letivo',
  'dia_escolar',
  'sabado_letivo',
  'recesso',
  'ferias',
  'feriado_nacional',
  'feriado_municipal',
  'paralisacao',
  'nao_letivo',
];

function periodShortLabel(regime: Scenario['regime'], index: number): string {
  return regime === 'anual' ? 'Ano Letivo' : `${index + 1}º Semestre Letivo`;
}

export default function Legend({ scenario }: { scenario: Scenario }) {
  const [open, setOpen] = useState(false);
  const { balancePeriods, semestreEscolarBoundaries, correspondenciaPorData } = useCalendarHighlights(scenario);

  const usedTags = useMemo(() => {
    const set = new Set<EventTag>();
    for (const evento of scenario.eventos) {
      for (const tag of evento.tags) set.add(tag);
    }
    return Array.from(set);
  }, [scenario]);

  const usedMarcadores = useMemo(() => {
    const byId = new Map((scenario.marcadoresPersonalizados ?? []).map((m) => [m.id, m]));
    const usedIds = new Set<string>();
    for (const evento of scenario.eventos) {
      for (const id of evento.marcadores ?? []) usedIds.add(id);
    }
    return Array.from(usedIds)
      .map((id) => byId.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [scenario]);

  const hasRecomposicao = useMemo(() => {
    for (const date of correspondenciaPorData.keys()) {
      const weekday = new Date(`${date}T12:00:00`).getUTCDay();
      if (weekday !== 6) return true;
    }
    return false;
  }, [correspondenciaPorData]);

  return (
    <div className="legend-wrapper">
      <button type="button" className="legend-toggle" onClick={() => setOpen(true)} aria-expanded={open}>
        <span className="legend-toggle-caret">▸</span>
        LEGENDA (clique para ver)
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>Legenda</h3>
              <button className="toast-close" style={{ color: 'var(--color-text)' }} onClick={() => setOpen(false)} aria-label="Fechar legenda">
                ×
              </button>
            </div>
            <div className="legend-list">
              {ORDER.map((type) => (
                <div className="legend-item" key={type}>
                  <span className="legend-swatch" style={{ background: SWATCH_VARS[type] }} />
                  {DAY_TYPE_LABELS[type]}
                </div>
              ))}
              {balancePeriods.map((_, i) => (
                <div className="legend-item" key={`boundary-${i}`}>
                  <span className="legend-swatch" style={{ background: BOUNDARY_COLORS[i] }} />
                  Início e Término do {periodShortLabel(scenario.regime, i)}
                </div>
              ))}
              {scenario.regime === 'semestral' && semestreEscolarBoundaries.size > 0 && (
                <div className="legend-item">
                  <span className="legend-symbol legend-symbol-red">♣</span>
                  Início e Término do Semestre Escolar
                </div>
              )}
              {balancePeriods.length > 0 && (
                <>
                  <div className="legend-item">
                    <span className="legend-symbol">§</span>
                    Início {scenario.regime === 'semestral' ? 'do Semestre' : 'do Ano Letivo'}
                  </div>
                  <div className="legend-item">
                    <span className="legend-symbol">#</span>
                    Término {scenario.regime === 'semestral' ? 'do Semestre' : 'do Ano Letivo'}
                  </div>
                </>
              )}
              {usedTags.map((tag) => (
                <div className="legend-item" key={tag}>
                  <span className={`legend-symbol legend-symbol-${EVENT_TAG_SYMBOL_COLORS[tag]}`}>{EVENT_TAG_SYMBOLS[tag]}</span>
                  {EVENT_TAG_LABELS[tag]}
                </div>
              ))}
              {hasRecomposicao && (
                <div className="legend-item">
                  <span className="legend-swatch" style={{ background: RECOMPOSICAO_COLOR }} />
                  Aula remanejada (recomposição de calendário)
                </div>
              )}
              {usedMarcadores.map((m) => (
                <div className="legend-item" key={m.id}>
                  <span className="legend-symbol">{m.symbol}</span>
                  {m.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { SWATCH_VARS };
