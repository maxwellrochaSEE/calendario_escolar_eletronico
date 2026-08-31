import { useNavigate } from 'react-router-dom';
import { useScenarioStore } from '../state/scenarioStore';

export default function HomePage() {
  const navigate = useNavigate();
  const { active, list } = useScenarioStore();

  return (
    <div>
      <h1>Calendário Escolar — SEE-MG</h1>
      <p style={{ color: 'var(--color-muted)', maxWidth: 640 }}>
        Elabore o calendário anual ou semestral da sua escola a partir da Resolução SEE do ano
        vigente, com validação automática do balanceamento de dias da semana exigido pelo Art. 3º.
      </p>

      {active ? (
        <div className="card" style={{ maxWidth: 480 }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-muted)' }}>Cenário ativo</p>
          <h3 style={{ margin: '0.25rem 0' }}>{active.name}</h3>
          <p style={{ margin: 0 }}>
            {active.year} · {active.regime === 'anual' ? 'Regime anual' : 'Regime semestral'}
          </p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/calendario')}>
            Abrir calendário
          </button>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 480 }}>
          <p>
            {list.length === 0
              ? 'Você ainda não tem nenhum cenário salvo.'
              : 'Selecione um cenário na barra lateral, ou crie um novo.'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/extrair')}>
            Importar resolução (PDF) ou criar em branco
          </button>
        </div>
      )}
    </div>
  );
}
