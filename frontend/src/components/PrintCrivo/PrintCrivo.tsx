import MonthlyWeekdayTable from '../MonthlyWeekdayTable/MonthlyWeekdayTable';
import WeekdayBalanceTable from '../WeekdayBalanceTable/WeekdayBalanceTable';
import CorrespondenceManager from '../CorrespondenceManager/CorrespondenceManager';
import { formatDateTimeBR } from '../../lib/dateUtils';
import type { Scenario } from '../../types';

/** Verso da impressão: reúne as tabelas do crivo (dias letivos por mês e dia da semana,
 * compatibilização e correspondência) numa página separada, sem os controles interativos que só
 * fazem sentido na tela. */
export default function PrintCrivo({ scenario }: { scenario: Scenario }) {
  return (
    <div className="print-crivo-page">
      <h2 className="print-crivo-title">Crivo — Condições Obrigatórias</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <MonthlyWeekdayTable scenario={scenario} />
        <WeekdayBalanceTable scenario={scenario} />
        <CorrespondenceManager scenario={scenario} editable={false} />
      </div>
      {scenario.updatedAt && (
        <p className="print-timestamp">Documento atualizado em {formatDateTimeBR(scenario.updatedAt)}</p>
      )}
    </div>
  );
}
