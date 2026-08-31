import { useState } from 'react';
import type { Regime } from '../../types';

const REGIME_LABELS: Record<Regime, string> = { anual: 'Anual', semestral: 'Semestral' };

function composeName(escola: string, year: number, regime: Regime): string {
  return `${escola.trim()} - Calendário ${year} (${REGIME_LABELS[regime]})`;
}

export default function SaveNamingModal({
  year,
  regime,
  initialEscolaNome,
  onConfirm,
  onCancel,
}: {
  year: number;
  regime: Regime;
  initialEscolaNome: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}) {
  const [escolaNome, setEscolaNome] = useState(initialEscolaNome);
  const composed = composeName(escolaNome, year, regime);
  const canConfirm = escolaNome.trim().length > 0;

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ maxWidth: 480 }}>
        <h3 style={{ marginTop: 0 }}>Nome do calendário</h3>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>
          O nome do arquivo salvo em disco é gerado a partir deste nome e não muda depois — dá pra
          renomear o calendário no sistema mais tarde, mas o arquivo continua identificado pelo nome
          de hoje. Seguir o padrão abaixo facilita reconhecer de qual escola é o arquivo quando ele
          for compartilhado (ex.: enviado para a SRE avaliar).
        </p>
        <div className="form-field">
          <label>Nome ou código da escola</label>
          <input
            autoFocus
            value={escolaNome}
            onChange={(e) => setEscolaNome(e.target.value)}
            placeholder="ex.: EE Professor Fulano de Tal"
          />
        </div>
        <div className="form-field" style={{ marginTop: '0.75rem' }}>
          <label>Nome final do calendário</label>
          <input readOnly value={composed} style={{ opacity: 0.8 }} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button className="btn" onClick={onCancel}>
            Voltar
          </button>
          <button className="btn btn-primary" disabled={!canConfirm} onClick={() => onConfirm(composed)}>
            Salvar calendário
          </button>
        </div>
      </div>
    </div>
  );
}
