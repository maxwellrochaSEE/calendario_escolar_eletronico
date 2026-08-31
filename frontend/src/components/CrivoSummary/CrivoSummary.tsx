import { totalLetivos } from '../../lib/crivoStatus';
import { countDaysOfType, getSemestreEscolarLetivoRanges } from '../../lib/calendarEngine';
import type { DateRange, Scenario } from '../../types';

function CrivoRow({ label, value, required }: { label: string; value: number; required: number }) {
  const ok = value === required;
  const status = ok ? 'OK' : value > required ? 'Excedente' : 'Insuficiente';
  return (
    <tr>
      <td style={{ textAlign: 'left' }}>{label}</td>
      <td>{value}</td>
      <td>{required}</td>
      <td>
        <span className={`badge ${ok ? 'badge-ok' : 'badge-warn'}`}>{status}</span>
      </td>
    </tr>
  );
}

export default function CrivoSummary({ scenario }: { scenario: Scenario }) {
  const diasFerias = countDaysOfType(scenario, 'ferias');
  const diasRecesso = countDaysOfType(scenario, 'recesso');

  const anoLetivoRanges: DateRange[] =
    scenario.regime === 'anual' && scenario.periods.anual
      ? [scenario.periods.anual.anoLetivo]
      : scenario.regime === 'semestral' && scenario.periods.semestral
        ? scenario.periods.semestral.semestresLetivos
        : [];
  const diasLetivosAno = totalLetivos(scenario, anoLetivoRanges);

  const semestral = scenario.regime === 'semestral' ? scenario.periods.semestral : null;
  const diasSemestre1 = semestral ? totalLetivos(scenario, [semestral.semestresLetivos[0]]) : null;
  const diasSemestre2 = semestral ? totalLetivos(scenario, [semestral.semestresLetivos[1]]) : null;

  const semestreEscolarRanges = getSemestreEscolarLetivoRanges(scenario);
  const diasSemestreEscolar1 = semestreEscolarRanges ? totalLetivos(scenario, [semestreEscolarRanges[0]]) : null;
  const diasSemestreEscolar2 = semestreEscolarRanges ? totalLetivos(scenario, [semestreEscolarRanges[1]]) : null;

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Crivo — condições obrigatórias</h3>
      <table className="balance-table">
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Condição</th>
            <th>Cadastrado</th>
            <th>Obrigatório</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <CrivoRow label="a) Dias de férias (consecutivos)" value={diasFerias} required={30} />
          <CrivoRow label="b) Dias de recesso (alternados)" value={diasRecesso} required={30} />
          <CrivoRow label="c) Dias letivos no ano" value={diasLetivosAno} required={200} />
          {diasSemestre1 !== null && (
            <CrivoRow label="d) Dias letivos — 1º semestre" value={diasSemestre1} required={100} />
          )}
          {diasSemestre2 !== null && (
            <CrivoRow label="d) Dias letivos — 2º semestre" value={diasSemestre2} required={100} />
          )}
          {diasSemestreEscolar1 !== null && (
            <CrivoRow label="d) Dias letivos — 1º semestre escolar" value={diasSemestreEscolar1} required={100} />
          )}
          {diasSemestreEscolar2 !== null && (
            <CrivoRow label="d) Dias letivos — 2º semestre escolar" value={diasSemestreEscolar2} required={100} />
          )}
        </tbody>
      </table>
    </div>
  );
}
