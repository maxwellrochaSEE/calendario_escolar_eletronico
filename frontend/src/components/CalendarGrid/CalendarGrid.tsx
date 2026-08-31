import { useMemo, useRef } from 'react';
import { buildMonthGrids } from '../../lib/calendarEngine';
import { BOUNDARY_COLORS, RECOMPOSICAO_COLOR, useCalendarHighlights } from '../../lib/useCalendarHighlights';
import { DARK_DAY_TYPES, EVENT_TAG_SYMBOLS, EVENT_TAG_SYMBOL_COLORS, type EventTag, type Scenario } from '../../types';
import { SWATCH_VARS } from '../Legend/Legend';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const WEEKDAY_HEADERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Clique simples com o botão esquerdo mostra os detalhes do dia (somente leitura); dois
 * cliques ou o botão direito abrem a edição direto — evita que o duplo clique dispare também
 * a visualização de detalhes no meio do caminho. */
const CLICK_DELAY_MS = 220;

export default function CalendarGrid({
  scenario,
  onDayClick,
  onDayEdit,
}: {
  scenario: Scenario;
  onDayClick: (date: string) => void;
  onDayEdit: (date: string) => void;
}) {
  const grids = useMemo(() => buildMonthGrids(scenario), [scenario]);
  const { boundaryPeriodIndex, boundarySymbol, semestreEscolarBoundaries, isRecomposicao } = useCalendarHighlights(scenario);
  const marcadoresPorId = useMemo(() => {
    const map = new Map<string, { symbol: string; label: string }>();
    for (const m of scenario.marcadoresPersonalizados ?? []) map.set(m.id, m);
    return map;
  }, [scenario.marcadoresPersonalizados]);

  const pendingClickRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelPendingClick() {
    if (pendingClickRef.current) {
      clearTimeout(pendingClickRef.current);
      pendingClickRef.current = null;
    }
  }

  function handleSingleClick(date: string) {
    cancelPendingClick();
    pendingClickRef.current = setTimeout(() => {
      pendingClickRef.current = null;
      onDayClick(date);
    }, CLICK_DELAY_MS);
  }

  function handleDoubleClick(date: string) {
    cancelPendingClick();
    onDayEdit(date);
  }

  function handleContextMenu(e: React.MouseEvent, date: string) {
    e.preventDefault();
    cancelPendingClick();
    onDayEdit(date);
  }

  return (
    <div className="months-grid-container">
      {grids.map((grid) => (
        <div className="month-grid" key={grid.month}>
          <div className="month-grid-header">
            <span>{MONTH_NAMES[grid.month - 1]}</span>
            <span style={{ fontWeight: 400, fontSize: '0.86rem', color: 'var(--color-muted)' }}>
              Letivos: {grid.diasLetivos} · Escol.: {grid.diasEscolares}
            </span>
          </div>
          <div className="day-grid">
            {WEEKDAY_HEADERS.map((h, i) => (
              <div className="day-grid-weekday" key={i}>
                {h}
              </div>
            ))}
            {grid.weeks.map((week, wi) =>
              week.map((cell, ci) => {
                if (!cell) return <div key={`${wi}-${ci}`} className="day-card empty" />;

                const boundaryIdx = boundaryPeriodIndex(cell.date);
                const recomposicao = boundaryIdx === null && isRecomposicao(cell.date);
                const background =
                  boundaryIdx !== null ? BOUNDARY_COLORS[boundaryIdx] : recomposicao ? RECOMPOSICAO_COLOR : SWATCH_VARS[cell.dayType];
                const color =
                  boundaryIdx !== null
                    ? '#000000'
                    : recomposicao
                      ? '#ffffff'
                      : DARK_DAY_TYPES.has(cell.dayType)
                        ? '#ffffff'
                        : undefined;
                const symbol = boundaryIdx !== null ? boundarySymbol(cell.date, boundaryIdx) : null;

                return (
                  <div
                    key={`${wi}-${ci}`}
                    className="day-card"
                    style={{ background, color }}
                    onClick={() => handleSingleClick(cell.date)}
                    onDoubleClick={() => handleDoubleClick(cell.date)}
                    onContextMenu={(e) => handleContextMenu(e, cell.date)}
                    title={cell.date}
                  >
                    {cell.day}
                    {symbol && <span className="day-tag-symbol">{symbol}</span>}
                    {semestreEscolarBoundaries.has(cell.date) && <span className="day-tag-symbol day-tag-symbol-red">♣</span>}
                    {cell.tags.map((tag: EventTag) => (
                      <span className={`day-tag-symbol day-tag-symbol-${EVENT_TAG_SYMBOL_COLORS[tag]}`} key={tag}>
                        {EVENT_TAG_SYMBOLS[tag]}
                      </span>
                    ))}
                    {cell.marcadores.map((id) =>
                      marcadoresPorId.has(id) ? (
                        <span className="day-tag-symbol" key={id}>
                          {marcadoresPorId.get(id)!.symbol}
                        </span>
                      ) : null,
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
