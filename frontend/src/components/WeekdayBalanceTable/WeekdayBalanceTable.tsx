import {
  applyCorrespondencias,
  computeWeekdayBuckets,
  getBalancePeriods,
  targetPerWeekday,
  tallyOf,
  validateBalance,
} from '../../lib/calendarEngine';
import { WEEKDAY_LABELS, type Scenario, type Weekday } from '../../types';
import { WEEKDAY_ORDER } from '../../lib/dateUtils';

function formatDelta(n: number): string {
  if (n === 0) return '—';
  return n > 0 ? `+${n}` : String(n);
}

function formatCount(n: number): string {
  return n === 0 ? '—' : String(n);
}

export default function WeekdayBalanceTable({ scenario }: { scenario: Scenario }) {
  const target = targetPerWeekday(scenario);
  const periods = getBalancePeriods(scenario);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <h3 style={{ margin: 0 }}>Compatibilização</h3>
      {periods.map((period) => {
        if (!period.range.start || !period.range.end) {
          return (
            <div className="card" key={period.label}>
              <p style={{ margin: 0, color: 'var(--color-muted)' }}>
                Preencha as datas de "{period.label}" na configuração do cenário para calcular o balanceamento.
              </p>
            </div>
          );
        }
        const rawBuckets = computeWeekdayBuckets(scenario, [period.range]);
        const adjusted = applyCorrespondencias(rawBuckets, scenario.correspondencias);
        const raw = tallyOf(rawBuckets);
        const tally = tallyOf(adjusted);
        const balance = validateBalance(adjusted, target);

        return (
          <div className="card" key={period.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>{period.label}</h3>
              <span className={`badge ${balance.ok ? 'badge-ok' : 'badge-warn'}`}>
                {balance.ok ? 'Balanceado' : 'Requer ajuste'}
              </span>
            </div>
            <table className="balance-table">
              <thead>
                <tr>
                  <th></th>
                  {WEEKDAY_ORDER.map((wd) => (
                    <th key={wd}>{WEEKDAY_LABELS[wd]}</th>
                  ))}
                  <th>Sábado</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>Bruto (sem correspondência)</td>
                  {WEEKDAY_ORDER.map((wd) => (
                    <td key={wd}>{raw[wd]}</td>
                  ))}
                  <td>{raw.sabado}</td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>Compatibilização (acréscimo/redução)</td>
                  {WEEKDAY_ORDER.map((wd) => (
                    <td key={wd} style={{ color: balance.deltas[wd as Weekday] !== 0 ? '#a3231a' : undefined }}>
                      {formatDelta(tally[wd] - raw[wd])}
                    </td>
                  ))}
                  <td>{formatCount(raw.sabado - tally.sabado)}</td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>Meta</td>
                  {WEEKDAY_ORDER.map((wd) => (
                    <td key={wd}>{target}</td>
                  ))}
                  <td>{formatCount(raw.sabado)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
