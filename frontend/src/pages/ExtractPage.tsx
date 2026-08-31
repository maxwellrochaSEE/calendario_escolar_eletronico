import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ImportResolutionView from '../components/ImportResolutionView/ImportResolutionView';
import ReviewExtractionModal from '../components/ReviewExtractionModal/ReviewExtractionModal';
import SaveNamingModal from '../components/SaveNamingModal/SaveNamingModal';
import { useScenarioStore } from '../state/scenarioStore';
import type { Scenario } from '../types';

export default function ExtractPage() {
  const navigate = useNavigate();
  const createScenario = useScenarioStore((s) => s.createScenario);
  const [draft, setDraft] = useState<Scenario | null>(null);
  const [rawAiText, setRawAiText] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState<Scenario | null>(null);

  function handleReviewConfirm(scenario: Scenario) {
    setPending(scenario);
  }

  async function handleNamingConfirm(name: string) {
    if (!pending) return;
    await createScenario({ ...pending, name });
    navigate('/calendario');
  }

  function handleNamingCancel() {
    if (pending) setDraft(pending);
    setPending(null);
  }

  return (
    <div>
      <h1>Importar / Criar cenário</h1>
      <ImportResolutionView
        onDraftReady={(d, raw) => {
          setDraft(d);
          setRawAiText(raw);
        }}
      />
      {draft && !pending && (
        <ReviewExtractionModal
          draft={draft}
          rawAiText={rawAiText}
          onConfirm={handleReviewConfirm}
          onCancel={() => setDraft(null)}
        />
      )}
      {pending && (
        <SaveNamingModal
          year={pending.year}
          regime={pending.regime}
          initialEscolaNome={pending.escola?.nome ?? ''}
          onConfirm={handleNamingConfirm}
          onCancel={handleNamingCancel}
        />
      )}
    </div>
  );
}
