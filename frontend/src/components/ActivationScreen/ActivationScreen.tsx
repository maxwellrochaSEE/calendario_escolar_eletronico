import { useState } from 'react';
import { licenseApi } from '../../lib/scenarioApi';
import { licenseErrorMessage } from '../../lib/licenseErrors';

export default function ActivationScreen({ onActivated }: { onActivated: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await licenseApi.activate(code);
      onActivated();
    } catch (err) {
      setError(licenseErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate-screen">
      <div className="gate-card">
        <h2>Ativação do sistema</h2>
        <p style={{ color: 'var(--color-muted)' }}>
          Digite a chave de ativação que você recebeu para esta instalação. A ativação é feita uma
          única vez e exige conexão com a internet nesse momento; depois disso o sistema funciona
          normalmente sem internet.
        </p>
        <input
          className="gate-code-input"
          style={{ width: '100%', padding: '0.6rem', textAlign: 'center', marginBottom: '0.75rem' }}
          placeholder="XXXX-XXXX-XXX-XXX-XXXX-XX"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
        />
        {error && <p style={{ color: '#b3261e', fontSize: '0.85rem' }}>{error}</p>}
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy || !code.trim()} onClick={handleConfirm}>
          {busy ? 'Validando…' : 'Ativar'}
        </button>
      </div>
    </div>
  );
}
