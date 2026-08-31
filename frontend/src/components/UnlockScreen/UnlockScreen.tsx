import { useState } from 'react';
import { licenseApi } from '../../lib/scenarioApi';
import { licenseErrorMessage } from '../../lib/licenseErrors';

export default function UnlockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    try {
      await licenseApi.activate(code);
      onUnlocked();
    } catch (err) {
      setError(licenseErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate-screen">
      <div className="gate-card">
        <h2>Acesso protegido</h2>
        <p style={{ color: 'var(--color-muted)' }}>Informe a chave de ativação desta instalação.</p>
        <input
          style={{ width: '100%', padding: '0.6rem', textAlign: 'center', marginBottom: '0.75rem' }}
          placeholder="XXXX-XXXX-XXX-XXX-XXXX-XX"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        />
        {error && <p style={{ color: '#b3261e', fontSize: '0.85rem' }}>{error}</p>}
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy || !code} onClick={handleSubmit}>
          {busy ? 'Verificando…' : 'Entrar'}
        </button>
        <p style={{ fontSize: '0.75rem', color: 'var(--color-muted)', marginTop: '1rem' }}>
          Perdeu a chave? Consulte o LEIA-ME.md para instruções de recuperação.
        </p>
      </div>
    </div>
  );
}
