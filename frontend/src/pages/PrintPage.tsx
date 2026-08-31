import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScenarioStore } from '../state/scenarioStore';
import PrintCalendar from '../components/PrintCalendar/PrintCalendar';
import PrintCrivo from '../components/PrintCrivo/PrintCrivo';
import CrivoBlockModal from '../components/CrivoBlockModal/CrivoBlockModal';
import { evaluateCrivo } from '../lib/crivoStatus';

export default function PrintPage() {
  const navigate = useNavigate();
  const active = useScenarioStore((s) => s.active);
  const saveNow = useScenarioStore((s) => s.saveNow);
  const [showBlockModal, setShowBlockModal] = useState(false);

  if (!active) {
    return (
      <div>
        <p>Nenhum cenário selecionado.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Voltar
        </button>
      </div>
    );
  }

  const crivo = evaluateCrivo(active);

  async function handlePrintClick() {
    if (!crivo.ok) {
      setShowBlockModal(true);
      return;
    }
    // Garante que o carimbo "Documento atualizado em" impresso reflita a edição mais recente,
    // mesmo que a impressão aconteça antes do autosave (com debounce) disparar sozinho.
    await saveNow();
    window.print();
  }

  return (
    <div>
      <div className="no-print" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button className="btn" onClick={() => navigate('/calendario')}>
          Voltar ao calendário
        </button>
        <button className="btn btn-primary" onClick={handlePrintClick}>
          Imprimir / Salvar como PDF
        </button>
      </div>

      <PrintCalendar scenario={active} />
      <PrintCrivo scenario={active} />

      {showBlockModal && (
        <CrivoBlockModal title="Impressão bloqueada" issues={crivo.issues} onClose={() => setShowBlockModal(false)} />
      )}
    </div>
  );
}
