import { useState } from 'react';
import {
  applyCorrespondencias,
  computeWeekdayBuckets,
  getBalancePeriods,
  suggestCorrespondencias,
  targetPerWeekday,
} from '../../lib/calendarEngine';
import { WEEKDAY_LABELS, type Correspondencia, type Scenario, type Weekday } from '../../types';
import { useScenarioStore } from '../../state/scenarioStore';
import { FULL_WEEKDAY_NAMES, formatDDMMYYYY, weekdayIndexOfISO } from '../../lib/dateUtils';

const WEEKDAY_OPTIONS: Weekday[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];

export default function CorrespondenceManager({ scenario, editable = true }: { scenario: Scenario; editable?: boolean }) {
  const updateActive = useScenarioStore((s) => s.updateActive);
  const target = targetPerWeekday(scenario);
  const periods = getBalancePeriods(scenario);

  const [newDate, setNewDate] = useState('');
  const [newWeekday, setNewWeekday] = useState<Weekday>('segunda');
  const [proposalsByPeriod, setProposalsByPeriod] = useState<Record<string, Correspondencia[]>>({});

  function addManual() {
    if (!newDate) return;
    updateActive((draft) => ({
      ...draft,
      correspondencias: [...draft.correspondencias.filter((c) => c.date !== newDate), { date: newDate, correspondeA: newWeekday }],
    }));
    setNewDate('');
  }

  function removeEntry(date: string) {
    updateActive((draft) => ({
      ...draft,
      correspondencias: draft.correspondencias.filter((c) => c.date !== date),
    }));
  }

  function suggestFor(periodLabel: string, range: { start: string; end: string }) {
    const usedDates = new Set(scenario.correspondencias.map((c) => c.date));
    const rawBuckets = computeWeekdayBuckets(scenario, [range]);
    const adjustedBuckets = applyCorrespondencias(rawBuckets, scenario.correspondencias);
    const proposals = suggestCorrespondencias(adjustedBuckets, target, usedDates);
    setProposalsByPeriod((prev) => ({ ...prev, [periodLabel]: proposals }));
  }

  function acceptProposals(periodLabel: string) {
    const proposals = proposalsByPeriod[periodLabel] ?? [];
    updateActive((draft) => ({
      ...draft,
      correspondencias: [...draft.correspondencias, ...proposals],
    }));
    setProposalsByPeriod((prev) => ({ ...prev, [periodLabel]: [] }));
  }

  function rejectProposals(periodLabel: string) {
    setProposalsByPeriod((prev) => ({ ...prev, [periodLabel]: [] }));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <h3 style={{ margin: 0 }}>Correspondência</h3>
      {editable && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Adicionar correspondência manual</h3>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            Escolha uma data letiva ou um sábado letivo já usado no calendário, e a qual dia da semana
            ela deve corresponder para efeito de carga horária.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="form-field">
              <label>Data</label>
              <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Corresponde a</label>
              <select value={newWeekday} onChange={(e) => setNewWeekday(e.target.value as Weekday)}>
                {WEEKDAY_OPTIONS.map((wd) => (
                  <option key={wd} value={wd}>
                    {WEEKDAY_LABELS[wd]}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn-primary" onClick={addManual}>
              Adicionar
            </button>
          </div>
        </div>
      )}

      {periods.map((period) => {
        const entriesInPeriod = scenario.correspondencias
          .filter((c) => c.date >= period.range.start && c.date <= period.range.end)
          .sort((a, b) => a.date.localeCompare(b.date));
        const proposals = proposalsByPeriod[period.label] ?? [];

        return (
          <div className="card" key={period.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>{period.label}</h3>
              {editable && (
                <button
                  className="btn"
                  disabled={!period.range.start || !period.range.end}
                  onClick={() => suggestFor(period.label, period.range)}
                >
                  Sugerir automaticamente
                </button>
              )}
            </div>

            {editable && proposals.length > 0 && (
              <div style={{ background: 'var(--color-bg)', borderRadius: 8, padding: '0.75rem', margin: '0.75rem 0' }}>
                <p style={{ marginTop: 0, fontSize: '0.85rem' }}>
                  Propostas (revise antes de aplicar):
                </p>
                <ul style={{ fontSize: '0.85rem' }}>
                  {proposals.map((p) => (
                    <li key={p.date}>
                      {p.date} → conta como {WEEKDAY_LABELS[p.correspondeA]}
                    </li>
                  ))}
                </ul>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-primary" onClick={() => acceptProposals(period.label)}>
                    Aplicar propostas
                  </button>
                  <button className="btn" onClick={() => rejectProposals(period.label)}>
                    Descartar
                  </button>
                </div>
              </div>
            )}

            <table className="correspondence-table" style={{ marginTop: '0.75rem' }}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Dia da Semana</th>
                  <th>Tipo de Recomposição</th>
                  <th>Corresponde a</th>
                  {editable && <th></th>}
                </tr>
              </thead>
              <tbody>
                {entriesInPeriod.length === 0 && (
                  <tr>
                    <td colSpan={editable ? 5 : 4} style={{ color: 'var(--color-muted)' }}>
                      Nenhuma correspondência cadastrada neste período.
                    </td>
                  </tr>
                )}
                {entriesInPeriod.map((c) => {
                  const isSabado = weekdayIndexOfISO(c.date) === 6;
                  return (
                    <tr key={c.date}>
                      <td>{formatDDMMYYYY(c.date)}</td>
                      <td>{FULL_WEEKDAY_NAMES[weekdayIndexOfISO(c.date)]}</td>
                      <td>{isSabado ? 'Sábado letivo' : 'Compatibilização'}</td>
                      <td>{WEEKDAY_LABELS[c.correspondeA]}</td>
                      {editable && (
                        <td>
                          <button className="btn btn-danger" style={{ fontSize: '0.75rem' }} onClick={() => removeEntry(c.date)}>
                            Remover
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
