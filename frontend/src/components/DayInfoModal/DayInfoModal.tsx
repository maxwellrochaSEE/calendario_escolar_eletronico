import { classifyDay, eventTagsFor, marcadoresFor } from '../../lib/calendarEngine';
import { FULL_WEEKDAY_NAMES, weekdayIndexOfISO } from '../../lib/dateUtils';
import { BOUNDARY_COLORS, RECOMPOSICAO_COLOR, useCalendarHighlights } from '../../lib/useCalendarHighlights';
import {
  DAY_TYPE_LABELS,
  EVENT_TAG_LABELS,
  EVENT_TAG_SYMBOLS,
  EVENT_TAG_SYMBOL_COLORS,
  WEEKDAY_LABELS,
  type EventTag,
  type Scenario,
} from '../../types';
import { SWATCH_VARS } from '../Legend/Legend';

function periodShortLabel(regime: Scenario['regime'], index: number): string {
  return regime === 'anual' ? 'Ano Letivo' : `${index + 1}º Semestre Letivo`;
}

export default function DayInfoModal({
  date,
  scenario,
  onClose,
  onEdit,
}: {
  date: string;
  scenario: Scenario;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { boundaryPeriodIndex, boundarySymbol, semestreEscolarBoundaries, isRecomposicao, correspondenciaPorData } =
    useCalendarHighlights(scenario);

  const dayType = classifyDay(scenario, date);
  const tags = eventTagsFor(scenario, date);
  const marcadorIds = marcadoresFor(scenario, date);
  const marcadoresPersonalizados = scenario.marcadoresPersonalizados ?? [];

  const boundaryIdx = boundaryPeriodIndex(date);
  const recomposicao = boundaryIdx === null && isRecomposicao(date);
  const isSemestreEscolarBoundary = semestreEscolarBoundaries.has(date);
  const boundarySym = boundaryIdx !== null ? boundarySymbol(date, boundaryIdx) : null;
  const correspondeA = correspondenciaPorData.get(date);

  const mainColor = boundaryIdx !== null ? BOUNDARY_COLORS[boundaryIdx] : recomposicao ? RECOMPOSICAO_COLOR : SWATCH_VARS[dayType];
  const mainLabel =
    boundaryIdx !== null
      ? `Início e Término do ${periodShortLabel(scenario.regime, boundaryIdx)}`
      : recomposicao
        ? 'Aula remanejada (recomposição de calendário)'
        : DAY_TYPE_LABELS[dayType];

  const [year, month, day] = date.split('-');
  const weekdayName = FULL_WEEKDAY_NAMES[weekdayIndexOfISO(date)];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>
            {day}/{month}/{year}
          </h3>
          <button className="toast-close" style={{ color: 'var(--color-text)' }} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>
        <p style={{ marginTop: '0.15rem', marginBottom: '1rem', color: 'var(--color-muted)' }}>{weekdayName}</p>

        <div className="legend-list" style={{ marginBottom: '1.25rem' }}>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: mainColor }} />
            <strong>{mainLabel}</strong>
          </div>
          {boundarySym && (
            <div className="legend-item">
              <span className="legend-symbol">{boundarySym}</span>
              {boundarySym === '§' ? 'Início' : 'Término'} {scenario.regime === 'semestral' ? 'do Semestre' : 'do Ano Letivo'}
            </div>
          )}
          {isSemestreEscolarBoundary && (
            <div className="legend-item">
              <span className="legend-symbol legend-symbol-red">♣</span>
              Início ou Término do Semestre Escolar
            </div>
          )}
          {recomposicao && correspondeA && (
            <div className="legend-item" style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
              Conta como aula de {WEEKDAY_LABELS[correspondeA]}
            </div>
          )}
          {tags.map((tag: EventTag) => (
            <div className="legend-item" key={tag}>
              <span className={`legend-symbol legend-symbol-${EVENT_TAG_SYMBOL_COLORS[tag]}`}>{EVENT_TAG_SYMBOLS[tag]}</span>
              {EVENT_TAG_LABELS[tag]}
            </div>
          ))}
          {marcadorIds.map((id) => {
            const marcador = marcadoresPersonalizados.find((m) => m.id === id);
            if (!marcador) return null;
            return (
              <div className="legend-item" key={id}>
                <span className="legend-symbol">{marcador.symbol}</span>
                {marcador.label}
              </div>
            );
          })}
        </div>

        <p style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: 0, marginBottom: '1.25rem' }}>
          Clique duas vezes ou com o botão direito sobre um dia para editá-lo diretamente.
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={onClose}>
            Fechar
          </button>
          <button className="btn btn-primary" onClick={onEdit}>
            Editar este dia
          </button>
        </div>
      </div>
    </div>
  );
}
