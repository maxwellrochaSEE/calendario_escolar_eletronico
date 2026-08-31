import { useMemo } from 'react';
import {
  buildMonthlyWeekdaySegments,
  getSemestreEscolarCorte,
  type MonthlyWeekdaySegment,
  type WeekdayBucketKey,
} from '../../lib/calendarEngine';
import { MONTH_NAMES } from '../../lib/dateUtils';
import type { Scenario } from '../../types';

const WEEKDAY_HEADERS = ['S', 'T', 'Q', 'Q', 'S', 'S'];
const WEEKDAY_KEYS: WeekdayBucketKey[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const GROUP_LABELS = ['1º Semestre', '2º Semestre'];

function segmentLabel(segment: MonthlyWeekdaySegment): string {
  const name = MONTH_NAMES[segment.month - 1];
  return segment.partCount <= 1 ? name : `${name} (${segment.partIndex + 1}ª parte)`;
}

function sumTotal(segments: MonthlyWeekdaySegment[]): number {
  return segments.reduce((sum, s) => sum + s.total, 0);
}

function MonthlyTable({ segments, title }: { segments: MonthlyWeekdaySegment[]; title?: string }) {
  return (
    <div>
      {title && <h4 style={{ textAlign: 'center', margin: '0 0 0.35rem' }}>{title}</h4>}
      <table className="balance-table monthly-weekday-table">
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Mês</th>
            {WEEKDAY_HEADERS.map((h, hi) => (
              <th key={hi}>{h}</th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((s) => (
            <tr key={s.key}>
              <td style={{ textAlign: 'left' }}>{segmentLabel(s)}</td>
              {WEEKDAY_KEYS.map((wd) => (
                <td key={wd}>{s.tally[wd]}</td>
              ))}
              <td>{s.total}</td>
            </tr>
          ))}
          <tr>
            <td style={{ textAlign: 'left', fontWeight: 700 }} colSpan={7}>
              Subtotal
            </td>
            <td style={{ fontWeight: 700 }}>{sumTotal(segments)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function MonthlyWeekdayTable({ scenario }: { scenario: Scenario }) {
  const corte = useMemo(() => getSemestreEscolarCorte(scenario), [scenario]);
  const segments = useMemo(() => buildMonthlyWeekdaySegments(scenario, corte), [scenario, corte]);
  const grandTotal = sumTotal(segments);

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Dias Letivos por Mês e Dia da Semana</h3>

      {corte ? (
        <div className="monthly-weekday-blocks">
          <MonthlyTable segments={segments.filter((s) => s.startDate < corte)} title={GROUP_LABELS[0]} />
          <MonthlyTable segments={segments.filter((s) => s.startDate >= corte)} title={GROUP_LABELS[1]} />
        </div>
      ) : (
        <>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            Preencha o período do 1º/2º Semestre Escolar em Configuração &gt; Períodos para dividir
            esta tabela automaticamente em 1º e 2º Semestre.
          </p>
          <MonthlyTable segments={segments} />
        </>
      )}

      <p style={{ textAlign: 'center', fontWeight: 700, marginTop: '0.75rem' }}>Total: {grandTotal}</p>
    </div>
  );
}
