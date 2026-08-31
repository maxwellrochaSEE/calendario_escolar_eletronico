import { useEffect, useState } from 'react';
import { aiApi } from '../../lib/scenarioApi';
import { blankScenario, type Regime, type Scenario } from '../../types';
import { mergeExtractedIntoScenario } from '../../lib/extractionMerge';

type Mode = 'choose' | 'upload';

type OllamaStatus = 'checking' | 'running' | 'not_running_installed' | 'not_installed';

/** Verifica, ao entrar na tela de criação de cenário, se a IA local (Ollama) está pronta para a
 * extração automática de PDFs — e, se não estiver, oferece instalar (se nem estiver instalada) ou
 * iniciar (se estiver instalada, mas parada), em vez do usuário só descobrir isso ao tentar extrair. */
function OllamaStatusBanner() {
  const [status, setStatus] = useState<OllamaStatus>('checking');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    aiApi
      .ollamaStatus()
      .then((s) => {
        if (cancelled) return;
        setStatus(s.running ? 'running' : s.installed ? 'not_running_installed' : 'not_installed');
      })
      .catch(() => {
        if (!cancelled) setStatus('not_installed');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleStart() {
    setStarting(true);
    try {
      const res = await aiApi.ollamaStart();
      setStatus(res.running ? 'running' : 'not_running_installed');
    } catch {
      setStatus('not_running_installed');
    } finally {
      setStarting(false);
    }
  }

  if (status === 'checking' || status === 'running') return null;

  return (
    <div className="card" style={{ maxWidth: 640, marginBottom: '1rem', borderColor: '#e6a23c' }}>
      {status === 'not_installed' ? (
        <>
          <p style={{ margin: 0 }}>
            A IA local (Ollama), usada para extrair calendários automaticamente de um PDF, não está
            instalada nesta máquina. Você ainda pode criar o cenário em branco ou usar o caminho de
            prompt manual (colar em outra IA de sua preferência) — mas para a extração automática
            funcionar é preciso instalá-la.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: '0.5rem' }}
            onClick={() => window.open('https://ollama.com/download', '_blank', 'noopener')}
          >
            Instalar Ollama
          </button>
        </>
      ) : (
        <>
          <p style={{ margin: 0 }}>A IA local (Ollama) está instalada, mas não está rodando no momento.</p>
          <button className="btn btn-primary" style={{ marginTop: '0.5rem' }} onClick={handleStart} disabled={starting}>
            {starting ? 'Iniciando…' : 'Iniciar Ollama'}
          </button>
        </>
      )}
    </div>
  );
}

export default function ImportResolutionView({
  onDraftReady,
}: {
  onDraftReady: (draft: Scenario, rawAiText?: string) => void;
}) {
  const [mode, setMode] = useState<Mode>('choose');
  const [name, setName] = useState('');
  const [year, setYear] = useState(new Date().getFullYear() + 1);
  const [regime, setRegime] = useState<Regime>('semestral');
  const [divisaoPeriodica, setDivisaoPeriodica] = useState<'bimestre' | 'trimestre'>('trimestre');
  const [file, setFile] = useState<File | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [pasteback, setPasteback] = useState('');
  const [ollamaUnavailable, setOllamaUnavailable] = useState(false);

  function createBlank() {
    const draft = blankScenario(name || `Calendário ${year}`, year, regime, divisaoPeriodica);
    onDraftReady(draft);
  }

  async function extractAutomatic() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const result = await aiApi.extractFromPdf(file, divisaoPeriodica);
      if (result.error === 'ollama_unavailable') {
        setOllamaUnavailable(true);
        setPrompt(result.prompt ?? null);
        return;
      }
      if (result.parsed) {
        const draft = mergeExtractedIntoScenario(name || `Calendário ${year}`, result.parsed, divisaoPeriodica);
        onDraftReady(draft, result.raw);
      } else {
        setError('A IA não devolveu um JSON válido. Copie o texto abaixo e ajuste manualmente, ou use o caminho manual.');
        setPrompt(result.raw ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na extração automática.');
    } finally {
      setBusy(false);
    }
  }

  async function generateManualPrompt() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const res = await aiApi.promptFromPdf(file, divisaoPeriodica);
      setPrompt(res.prompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao gerar o prompt.');
    } finally {
      setBusy(false);
    }
  }

  async function processManualPaste() {
    setBusy(true);
    setError(null);
    try {
      const res = await aiApi.parseManual(pasteback);
      const draft = mergeExtractedIntoScenario(name || `Calendário ${year}`, res.parsed, divisaoPeriodica);
      onDraftReady(draft, pasteback);
    } catch {
      setError('Não consegui interpretar o JSON colado. Confira se copiou a resposta completa da IA.');
    } finally {
      setBusy(false);
    }
  }

  if (mode === 'choose') {
    return (
      <>
        <OllamaStatusBanner />
        <div className="card" style={{ maxWidth: 520 }}>
        <h2 style={{ marginTop: 0 }}>Novo cenário</h2>
        <div className="form-grid">
          <div className="form-field">
            <label>Nome do cenário</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Calendário ${year}`} />
          </div>
          <div className="form-field">
            <label>Ano</label>
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
          </div>
          <div className="form-field">
            <label>Regime</label>
            <select value={regime} onChange={(e) => setRegime(e.target.value as Regime)}>
              <option value="anual">Anual</option>
              <option value="semestral">Semestral</option>
            </select>
          </div>
          <div className="form-field">
            <label>Divisão do ano letivo</label>
            <select value={divisaoPeriodica} onChange={(e) => setDivisaoPeriodica(e.target.value as 'bimestre' | 'trimestre')}>
              <option value="trimestre">Trimestres (3 períodos)</option>
              <option value="bimestre">Bimestres (4 períodos)</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={createBlank}>
            Criar em branco
          </button>
          <button className="btn" onClick={() => setMode('upload')}>
            Importar de uma resolução (PDF)
          </button>
        </div>
        </div>
      </>
    );
  }

  return (
    <>
      <OllamaStatusBanner />
      <div className="card" style={{ maxWidth: 640 }}>
      <h2 style={{ marginTop: 0 }}>Importar resolução em PDF</h2>
      <div className="form-grid">
        <div className="form-field">
          <label>Nome do cenário</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Calendário ${year}`} />
        </div>
        <div className="form-field">
          <label>Ano</label>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
      </div>
      <div className="form-field" style={{ marginTop: '0.75rem' }}>
        <label>PDF da resolução</label>
        <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        <button className="btn btn-primary" disabled={!file || busy} onClick={extractAutomatic}>
          {busy ? 'Processando…' : 'Extrair automaticamente (IA local)'}
        </button>
        <button className="btn" disabled={!file || busy} onClick={generateManualPrompt}>
          Gerar prompt manual
        </button>
        <button className="btn" onClick={() => setMode('choose')}>
          Voltar
        </button>
      </div>

      {ollamaUnavailable && (
        <p style={{ color: '#a35b00', fontSize: '0.85rem' }}>
          A IA local (Ollama) não respondeu. Use o prompt abaixo com o assistente de IA de sua preferência.
        </p>
      )}
      {error && <p style={{ color: '#b3261e', fontSize: '0.85rem' }}>{error}</p>}

      {prompt && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ fontWeight: 600 }}>Prompt para colar em um assistente de IA</label>
            <button className="btn" onClick={() => navigator.clipboard.writeText(prompt)}>
              Copiar
            </button>
          </div>
          <textarea readOnly rows={8} style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.75rem' }} value={prompt} />

          <label style={{ fontWeight: 600, display: 'block', marginTop: '0.75rem' }}>Cole aqui o JSON devolvido pela IA</label>
          <textarea
            rows={8}
            style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.75rem' }}
            value={pasteback}
            onChange={(e) => setPasteback(e.target.value)}
          />
          <button className="btn btn-primary" style={{ marginTop: '0.5rem' }} disabled={!pasteback || busy} onClick={processManualPaste}>
            Processar JSON colado
          </button>
        </div>
      )}
      </div>
    </>
  );
}
