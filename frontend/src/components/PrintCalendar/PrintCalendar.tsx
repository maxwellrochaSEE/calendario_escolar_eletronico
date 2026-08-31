import { useMemo } from 'react';
import { buildMonthGrids, computeWeekdayBuckets, tallyOf } from '../../lib/calendarEngine';
import { formatDateTimeBR, formatDDMM, formatDDMMYYYY, MONTH_NAMES, weekdayIndexOfISO } from '../../lib/dateUtils';
import { BOUNDARY_COLORS, RECOMPOSICAO_COLOR, useCalendarHighlights } from '../../lib/useCalendarHighlights';
import {
  blankEscolaInfo,
  DARK_DAY_TYPES,
  EVENT_TAG_LABELS,
  EVENT_TAG_SYMBOLS,
  EVENT_TAG_SYMBOL_COLORS,
  WEEKDAY_LABELS,
  type DayType,
  type EventTag,
  type Scenario,
  type Weekday,
} from '../../types';

const MONTH_NAMES_LONG = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const WEEKDAY_HEADERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Cores aferidas diretamente do modelo oficial de calendário (PDF de referência). */
const PRINT_DAY_COLORS: Record<DayType, string> = {
  letivo: '#ffffff',
  nao_letivo: '#ffffff',
  dia_escolar: '#f2b9fd',
  recesso: '#61ffe1',
  ferias: '#fbe2d1',
  feriado_nacional: '#ff0000',
  feriado_municipal: '#b771cd',
  sabado_letivo: '#00b050',
  paralisacao: '#e67e00',
};

function formatResolucaoData(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} de ${MONTH_NAMES_LONG[m - 1]} de ${y}`;
}

function periodShortLabel(regime: Scenario['regime'], index: number): string {
  return regime === 'anual' ? 'Ano Letivo' : `${index + 1}º Semestre Letivo`;
}

type LegendRow =
  | { kind: 'swatch'; color: string; label: string }
  | { kind: 'symbol'; symbol: string; color: 'red' | 'black'; label: string };

export default function PrintCalendar({ scenario }: { scenario: Scenario }) {
  const escola = scenario.escola ?? blankEscolaInfo();
  const grids = useMemo(() => buildMonthGrids(scenario), [scenario]);
  const { balancePeriods, boundaryPeriodIndex, boundarySymbol, semestreEscolarBoundaries, correspondenciaPorData, isRecomposicao } =
    useCalendarHighlights(scenario);

  // Sábados letivos que têm correspondência declarada (para a tabela de Observações).
  const sabadosComCorrespondencia = useMemo(
    () =>
      scenario.correspondencias
        .filter((c) => weekdayIndexOfISO(c.date) === 6)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [scenario.correspondencias],
  );

  // Dias de semana (não-sábado) remanejados para outro dia, agrupados por dia de
  // destino — vira a linha "Aula de X-feira ... (recomposição de calendário)".
  const recomposicoesPorDiaSemana = useMemo(() => {
    const groups = new Map<Weekday, string[]>();
    for (const c of scenario.correspondencias) {
      if (weekdayIndexOfISO(c.date) === 6) continue;
      const list = groups.get(c.correspondeA) ?? [];
      list.push(c.date);
      groups.set(c.correspondeA, list);
    }
    return Array.from(groups.entries())
      .map(([weekday, dates]) => ({ weekday, dates: dates.sort() }))
      .sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
  }, [scenario.correspondencias]);

  const resolucaoLine = useMemo(() => {
    const { numero, data, publicadoEm, republicadoEm } = scenario.resolucaoMeta;
    if (!numero) return '';
    let line = `Resolução SEE nº ${numero}`;
    if (data) line += `, de ${formatResolucaoData(data)}`;
    if (publicadoEm) line += `, publicada em ${formatDDMMYYYY(publicadoEm)}`;
    if (republicadoEm) line += `; republicada em ${formatDDMMYYYY(republicadoEm)}`;
    return `${line}.`;
  }, [scenario.resolucaoMeta]);

  const periodTotals = useMemo(
    () =>
      balancePeriods.map((period) => {
        if (!period.range.start || !period.range.end) return { ...period, total: 0 };
        const tally = tallyOf(computeWeekdayBuckets(scenario, [period.range]));
        const total = tally.segunda + tally.terca + tally.quarta + tally.quinta + tally.sexta + tally.sabado;
        return { ...period, total };
      }),
    [balancePeriods, scenario],
  );

  const totalsAllEqual = periodTotals.length > 0 && periodTotals.every((p) => p.total === periodTotals[0].total);

  const marcadoresPorId = useMemo(() => {
    const map = new Map<string, { symbol: string; label: string }>();
    for (const m of scenario.marcadoresPersonalizados ?? []) map.set(m.id, m);
    return map;
  }, [scenario.marcadoresPersonalizados]);

  const usedMarcadores = useMemo(() => {
    const usedIds = new Set<string>();
    for (const evento of scenario.eventos) {
      for (const id of evento.marcadores ?? []) usedIds.add(id);
    }
    return Array.from(usedIds)
      .map((id) => marcadoresPorId.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [scenario.eventos, marcadoresPorId]);

  const legendRows: LegendRow[] = [
    { kind: 'swatch', color: PRINT_DAY_COLORS.ferias, label: 'Férias Escolares' },
    { kind: 'swatch', color: PRINT_DAY_COLORS.recesso, label: 'Recessos Escolares' },
    ...(scenario.regime === 'semestral'
      ? [{ kind: 'symbol' as const, symbol: '♣', color: 'red' as const, label: 'Início e Término do 1º e 2º Semestre Escolar' }]
      : []),
    ...balancePeriods.map((_, i) => ({
      kind: 'swatch' as const,
      color: BOUNDARY_COLORS[i],
      label: `Início e Término do ${periodShortLabel(scenario.regime, i)}`,
    })),
    { kind: 'symbol', symbol: '§', color: 'black', label: `Início ${scenario.regime === 'semestral' ? 'do Semestre' : 'do Ano Letivo'}` },
    { kind: 'symbol', symbol: '#', color: 'black', label: `Término ${scenario.regime === 'semestral' ? 'do Semestre' : 'do Ano Letivo'}` },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.conselho_classe, color: EVENT_TAG_SYMBOL_COLORS.conselho_classe, label: EVENT_TAG_LABELS.conselho_classe },
    { kind: 'swatch', color: PRINT_DAY_COLORS.feriado_nacional, label: 'Feriados Nacionais' },
    { kind: 'swatch', color: PRINT_DAY_COLORS.feriado_municipal, label: 'Feriados Municipais' },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.estudos_independentes, color: EVENT_TAG_SYMBOL_COLORS.estudos_independentes, label: EVENT_TAG_LABELS.estudos_independentes },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.censo_escolar, color: EVENT_TAG_SYMBOL_COLORS.censo_escolar, label: EVENT_TAG_LABELS.censo_escolar },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.mobilizacao_familias, color: EVENT_TAG_SYMBOL_COLORS.mobilizacao_familias, label: 'Sábados Letivos: Dia de Mobilização das Famílias' },
    { kind: 'swatch', color: PRINT_DAY_COLORS.sabado_letivo, label: 'Sábados Letivos para compor Calendário' },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.reuniao_colegiado, color: EVENT_TAG_SYMBOL_COLORS.reuniao_colegiado, label: EVENT_TAG_LABELS.reuniao_colegiado },
    { kind: 'symbol', symbol: EVENT_TAG_SYMBOLS.assembleia_prestacao_contas, color: EVENT_TAG_SYMBOL_COLORS.assembleia_prestacao_contas, label: EVENT_TAG_LABELS.assembleia_prestacao_contas },
    ...recomposicoesPorDiaSemana.map((group) => ({
      kind: 'swatch' as const,
      color: RECOMPOSICAO_COLOR,
      label: `Aula de ${WEEKDAY_LABELS[group.weekday].toLowerCase()} em ${group.dates.map(formatDDMM).join(', ')} (recomposição de calendário)`,
    })),
    ...usedMarcadores.map((m) => ({
      kind: 'symbol' as const,
      symbol: m.symbol,
      color: 'black' as const,
      label: m.label,
    })),
    {
      kind: 'swatch',
      color: PRINT_DAY_COLORS.dia_escolar,
      label: 'DIAS ESCOLARES: destinados ao planejamento, reuniões e formação continuada dos profissionais das escolas.',
    },
    ...(scenario.overrides.some((o) => o.dayType === 'paralisacao')
      ? [{ kind: 'swatch' as const, color: PRINT_DAY_COLORS.paralisacao, label: 'Paralisação (dia não letivo)' }]
      : []),
  ];

  return (
    <div className="print-calendar">
      <div className="print-header">
        {escola.logoDataUrl && <img className="print-logo" src={escola.logoDataUrl} alt="" />}
        <div className="print-header-text">
          {escola.nome && <div className="print-header-name">{escola.nome}</div>}
          {escola.endereco && <div className="print-header-line">Endereço: {escola.endereco}</div>}
          {(escola.telefone || escola.email) && (
            <div className="print-header-line">
              {escola.telefone && `Telefone: ${escola.telefone}`}
              {escola.telefone && escola.email && ' – '}
              {escola.email && `E-mail: ${escola.email}`}
            </div>
          )}
          {escola.atosAutorizativos && <div className="print-header-line">Atos Autorizativos: {escola.atosAutorizativos}</div>}
          {escola.tituloCalendario && <div className="print-header-title">{escola.tituloCalendario}</div>}
          {resolucaoLine && <div className="print-header-line">{resolucaoLine}</div>}
        </div>
      </div>

      <div className="print-months-grid">
        {grids.map((grid) => (
          <div className="print-month-grid" key={grid.month}>
            <div className="print-month-grid-header">
              <span>{MONTH_NAMES[grid.month - 1]}</span>
              <span>
                Dias Letivos: {grid.diasLetivos} &nbsp; Dias Escol.: {grid.diasEscolares}
              </span>
            </div>
            <div className="print-day-grid">
              {WEEKDAY_HEADERS.map((h, i) => (
                <div className="print-day-grid-weekday" key={i}>
                  {h}
                </div>
              ))}
              {grid.weeks.map((week, wi) =>
                week.map((cell, ci) => {
                  if (!cell) return <div key={`${wi}-${ci}`} className="print-day-card empty" />;
                  const boundaryIdx = boundaryPeriodIndex(cell.date);
                  const recomposicao = boundaryIdx === null && isRecomposicao(cell.date);
                  const background =
                    boundaryIdx !== null
                      ? BOUNDARY_COLORS[boundaryIdx]
                      : recomposicao
                        ? RECOMPOSICAO_COLOR
                        : PRINT_DAY_COLORS[cell.dayType];
                  const color =
                    boundaryIdx !== null
                      ? '#000000'
                      : recomposicao
                        ? '#ffffff'
                        : DARK_DAY_TYPES.has(cell.dayType)
                          ? '#ffffff'
                          : ci === 0
                            ? '#ff0000'
                            : '#000000';
                  const symbol = boundaryIdx !== null ? boundarySymbol(cell.date, boundaryIdx) : null;
                  return (
                    <div key={`${wi}-${ci}`} className="print-day-card" style={{ background, color }}>
                      {cell.day}
                      {symbol && <span className="print-symbol print-symbol-black">{symbol}</span>}
                      {semestreEscolarBoundaries.has(cell.date) && <span className="print-symbol print-symbol-red">♣</span>}
                      {cell.tags.map((tag: EventTag) => (
                        <span className={`print-symbol print-symbol-${EVENT_TAG_SYMBOL_COLORS[tag]}`} key={tag}>
                          {EVENT_TAG_SYMBOLS[tag]}
                        </span>
                      ))}
                      {cell.marcadores.map((id) =>
                        marcadoresPorId.has(id) ? (
                          <span className="print-symbol print-symbol-black" key={id}>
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

      <div className="print-footer">
        <div className="print-legend-card">
          <table className="print-legend-table">
            <tbody>
              {legendRows.map((row, i) => (
                <tr key={i}>
                  <td className="print-legend-mark" style={row.kind === 'swatch' ? { background: row.color } : undefined}>
                    {row.kind === 'symbol' && <span className={`print-symbol print-symbol-${row.color}`}>{row.symbol}</span>}
                  </td>
                  <td>{row.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="print-observacoes">
          <h4>Observações</h4>
          {sabadosComCorrespondencia.length > 0 && (
            <div className="print-sabados-list">
              <strong>Sábados Letivos</strong>
              {sabadosComCorrespondencia.map((c) => (
                <p key={c.date}>
                  {formatDDMMYYYY(c.date)} — Referente a uma {WEEKDAY_LABELS[c.correspondeA].toLowerCase()}
                </p>
              ))}
            </div>
          )}
          {periodTotals.length > 0 && totalsAllEqual && (
            <p>
              Total de Dias Letivos{scenario.regime === 'semestral' ? ' por Semestre' : ''}: {periodTotals[0].total}
            </p>
          )}
          {periodTotals.map((p, i) => (
            <p key={i}>
              {periodShortLabel(scenario.regime, i).toUpperCase()}: {formatDDMM(p.range.start)} a{' '}
              {formatDDMM(p.range.end)} = {p.total} DL
            </p>
          ))}
          {scenario.observacoes && <p className="print-observacoes-freeform">{scenario.observacoes}</p>}
        </div>
      </div>
      {scenario.updatedAt && (
        <p className="print-timestamp">Documento atualizado em {formatDateTimeBR(scenario.updatedAt)}</p>
      )}
    </div>
  );
}
