import { useNavigate } from 'react-router-dom';
import { useScenarioStore } from '../../state/scenarioStore';

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'agora mesmo';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return `há ${days} d`;
}

export default function Sidebar() {
  const navigate = useNavigate();
  const { list, active, selectScenario, duplicateScenario, deleteScenario } = useScenarioStore();

  async function handleSelect(id: string) {
    await selectScenario(id);
    navigate('/calendario');
  }

  async function handleDuplicate(id: string, name: string) {
    const newName = window.prompt('Nome do novo cenário (cópia):', `${name} (cópia)`);
    if (!newName) return;
    await duplicateScenario(id, newName);
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Excluir o cenário "${name}"? Esta ação move o arquivo para a lixeira interna.`)) return;
    await deleteScenario(id);
  }

  return (
    <aside className="sidebar">
      <h1>📅 Calendário Escolar</h1>
      <p className="sidebar-version">Versão {__APP_VERSION__}</p>
      <div className="sidebar-actions">
        <button className="btn btn-primary" onClick={() => navigate('/extrair')}>
          + Novo cenário
        </button>
        <button className="btn" onClick={() => navigate('/')}>
          Início
        </button>
      </div>
      <div className="sidebar-scenario-list" style={{ marginTop: '1rem' }}>
        {list.length === 0 && (
          <p style={{ opacity: 0.7, fontSize: '0.8rem' }}>Nenhum cenário salvo ainda.</p>
        )}
        {list.map((s) => (
          <div key={s.id} className={`sidebar-scenario${active?.id === s.id ? ' active' : ''}`}>
            <div onClick={() => handleSelect(s.id)}>
              <strong>{s.name}</strong>
              <small>
                {s.year} · {s.regime === 'anual' ? 'Anual' : 'Semestral'} · atualizado {timeAgo(s.updatedAt)}
              </small>
            </div>
            <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.4rem' }}>
              <button
                className="btn"
                style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}
                onClick={() => handleDuplicate(s.id, s.name)}
              >
                Duplicar
              </button>
              <button
                className="btn btn-danger"
                style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}
                onClick={() => handleDelete(s.id, s.name)}
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
