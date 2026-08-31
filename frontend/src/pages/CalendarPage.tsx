import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScenarioStore } from '../state/scenarioStore';
import CalendarGrid from '../components/CalendarGrid/CalendarGrid';
import DayEventModal from '../components/DayEventModal/DayEventModal';
import DayInfoModal from '../components/DayInfoModal/DayInfoModal';
import Legend from '../components/Legend/Legend';
import CrivoSummary from '../components/CrivoSummary/CrivoSummary';
import CrivoBlockModal from '../components/CrivoBlockModal/CrivoBlockModal';
import CrivoToast from '../components/CrivoToast/CrivoToast';
import WeekdayBalanceTable from '../components/WeekdayBalanceTable/WeekdayBalanceTable';
import MonthlyWeekdayTable from '../components/MonthlyWeekdayTable/MonthlyWeekdayTable';
import CorrespondenceManager from '../components/CorrespondenceManager/CorrespondenceManager';
import ConfigForm from '../components/ConfigForm/ConfigForm';
import { evaluateCrivo } from '../lib/crivoStatus';
import { formatDateTimeBR } from '../lib/dateUtils';

type Tab = 'calendario' | 'crivo' | 'configuracao';

export default function CalendarPage() {
  const navigate = useNavigate();
  const { active, syncStatus, updateActive, saveNow } = useScenarioStore();
  const [tab, setTab] = useState<Tab>('calendario');
  const [infoDate, setInfoDate] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string | null>(null);
  const [blockModal, setBlockModal] = useState<{ title: string; issues: string[] } | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const crivo = useMemo(() => (active ? evaluateCrivo(active) : { ok: false, issues: [] }), [active]);

  const wasOkRef = useRef<boolean | null>(null);
  useEffect(() => {
    // Enquanto o cenário ainda não terminou de carregar (ex.: logo após um F5), `active` é
    // null e não representa uma pendência real — não deixa isso contar como transição.
    if (!active) return;
    if (wasOkRef.current === null) {
      wasOkRef.current = crivo.ok;
      return;
    }
    if (crivo.ok && !wasOkRef.current) {
      setShowSuccessToast(true);
      const timer = setTimeout(() => setShowSuccessToast(false), 6000);
      wasOkRef.current = true;
      return () => clearTimeout(timer);
    }
    wasOkRef.current = crivo.ok;
  }, [active, crivo.ok]);

  function handlePrintClick() {
    if (!crivo.ok) {
      setBlockModal({ title: 'Impressão bloqueada', issues: crivo.issues });
      return;
    }
    navigate('/imprimir');
  }

  function handleCloseClick() {
    if (!crivo.ok) {
      setBlockModal({ title: 'Calendário incompleto', issues: crivo.issues });
      return;
    }
    window.close();
  }

  if (!active) {
    return (
      <div>
        <p>Nenhum cenário selecionado.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Voltar ao início
        </button>
      </div>
    );
  }

  const statusBadge = {
    idle: null,
    saving: <span className="badge badge-warn">Salvando…</span>,
    synced: <span className="badge badge-ok">Salvo</span>,
    pending: <span className="badge badge-warn">Não sincronizado — tentando novamente</span>,
    error: <span className="badge badge-error">Erro ao salvar</span>,
  }[syncStatus];

  return (
    <div>
      <div className="calendar-sticky-bar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ margin: 0 }}>{active.name}</h1>
            <p style={{ margin: 0, color: 'var(--color-muted)' }}>
              {active.year} · {active.regime === 'anual' ? 'Regime anual' : 'Regime semestral'}
              {active.updatedAt && ` · Última modificação: ${formatDateTimeBR(active.updatedAt)}`}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {statusBadge}
            <span
              className={`badge ${crivo.ok ? 'badge-ok' : 'badge-warn'}`}
              title={crivo.ok ? 'Todas as obrigatoriedades do crivo foram cumpridas' : crivo.issues.join(' · ')}
            >
              {crivo.ok ? 'Crivo OK' : `Crivo: ${crivo.issues.length} pendência(s)`}
            </span>
            <button className="btn" onClick={() => saveNow()}>
              Salvar agora
            </button>
            <button className="btn" onClick={handlePrintClick}>
              Imprimir / Exportar
            </button>
            <button className="btn" onClick={handleCloseClick}>
              Fechar
            </button>
          </div>
        </div>

        <div className="tabs no-print">
          <button className={`tab${tab === 'calendario' ? ' active' : ''}`} onClick={() => setTab('calendario')}>
            Calendário
          </button>
          <button className={`tab${tab === 'crivo' ? ' active' : ''}`} onClick={() => setTab('crivo')}>
            Crivo
          </button>
          <button className={`tab${tab === 'configuracao' ? ' active' : ''}`} onClick={() => setTab('configuracao')}>
            Configuração
          </button>
        </div>

        {tab === 'calendario' && <Legend scenario={active} />}
      </div>

      {tab === 'calendario' && <CalendarGrid scenario={active} onDayClick={setInfoDate} onDayEdit={setEditDate} />}
      {tab === 'crivo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <CrivoSummary scenario={active} />
          <MonthlyWeekdayTable scenario={active} />
          <WeekdayBalanceTable scenario={active} />
          <CorrespondenceManager scenario={active} />
        </div>
      )}
      {tab === 'configuracao' && (
        <ConfigForm value={active} onChange={(next) => updateActive(() => next)} />
      )}

      {infoDate && (
        <DayInfoModal
          date={infoDate}
          scenario={active}
          onClose={() => setInfoDate(null)}
          onEdit={() => {
            setEditDate(infoDate);
            setInfoDate(null);
          }}
        />
      )}

      {editDate && (
        <DayEventModal date={editDate} scenario={active} onClose={() => setEditDate(null)} />
      )}

      {blockModal && (
        <CrivoBlockModal title={blockModal.title} issues={blockModal.issues} onClose={() => setBlockModal(null)} />
      )}

      {showSuccessToast && <CrivoToast onClose={() => setShowSuccessToast(false)} />}
    </div>
  );
}
