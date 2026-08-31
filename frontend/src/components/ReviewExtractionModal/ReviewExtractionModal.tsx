import { useState } from 'react';
import ConfigForm from '../ConfigForm/ConfigForm';
import type { Scenario } from '../../types';

export default function ReviewExtractionModal({
  draft,
  rawAiText,
  onConfirm,
  onCancel,
}: {
  draft: Scenario;
  rawAiText?: string;
  onConfirm: (scenario: Scenario) => void;
  onCancel: () => void;
}) {
  const [current, setCurrent] = useState(draft);
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ maxWidth: 900 }}>
        <h2 style={{ marginTop: 0 }}>Revise os dados extraídos antes de criar o calendário</h2>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>
          A extração por IA pode errar ou deixar campos em branco. Confira cada período e data contra
          o texto da resolução antes de confirmar — nada é salvo até você clicar em "Confirmar e criar".
        </p>

        {rawAiText && (
          <div style={{ marginBottom: '1rem' }}>
            <button className="btn" onClick={() => setShowRaw((v) => !v)}>
              {showRaw ? 'Ocultar' : 'Ver'} resposta bruta da IA
            </button>
            {showRaw && (
              <pre style={{ maxHeight: 200, overflow: 'auto', background: 'var(--color-bg)', padding: '0.75rem', fontSize: '0.7rem' }}>
                {rawAiText}
              </pre>
            )}
          </div>
        )}

        <ConfigForm value={current} onChange={setCurrent} />

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={() => onConfirm(current)}>
            Confirmar e criar calendário
          </button>
        </div>
      </div>
    </div>
  );
}
