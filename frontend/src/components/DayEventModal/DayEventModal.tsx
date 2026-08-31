import { useMemo, useState } from 'react';
import { classifyDay } from '../../lib/calendarEngine';
import { DAY_TYPE_LABELS, EVENT_TAG_LABELS, type DayType, type EventTag, type Scenario } from '../../types';
import { useScenarioStore } from '../../state/scenarioStore';

const OVERRIDE_OPTIONS: DayType[] = [
  'letivo',
  'dia_escolar',
  'recesso',
  'ferias',
  'feriado_nacional',
  'feriado_municipal',
  'sabado_letivo',
  'paralisacao',
  'nao_letivo',
];

export default function DayEventModal({
  date,
  scenario,
  onClose,
}: {
  date: string;
  scenario: Scenario;
  onClose: () => void;
}) {
  const updateActive = useScenarioStore((s) => s.updateActive);

  const existingOverride = scenario.overrides.find((o) => o.date === date)?.dayType;
  const existingEvento = scenario.eventos.find((e) => e.date === date);

  const [overrideValue, setOverrideValue] = useState<DayType | ''>(existingOverride ?? '');
  const [tags, setTags] = useState<Set<EventTag>>(new Set(existingEvento?.tags ?? []));
  const [marcadores, setMarcadores] = useState<Set<string>>(new Set(existingEvento?.marcadores ?? []));
  const [novoSymbol, setNovoSymbol] = useState('');
  const [novoLabel, setNovoLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSymbol, setEditSymbol] = useState('');
  const [editLabel, setEditLabel] = useState('');

  const marcadoresPersonalizados = scenario.marcadoresPersonalizados ?? [];

  const autoType = useMemo(() => {
    const scenarioWithoutOverride: Scenario = {
      ...scenario,
      overrides: scenario.overrides.filter((o) => o.date !== date),
    };
    return classifyDay(scenarioWithoutOverride, date);
  }, [scenario, date]);

  function toggleTag(tag: EventTag) {
    setTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  function toggleMarcador(id: string) {
    setMarcadores((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleAddMarcador() {
    const symbol = novoSymbol.trim();
    const label = novoLabel.trim();
    if (!symbol || !label) return;

    const id = crypto.randomUUID();
    updateActive((draft) => ({
      ...draft,
      marcadoresPersonalizados: [...(draft.marcadoresPersonalizados ?? []), { id, symbol, label }],
    }));
    setMarcadores((prev) => new Set(prev).add(id));
    setNovoSymbol('');
    setNovoLabel('');
  }

  function startEditMarcador(id: string, symbol: string, label: string) {
    setEditingId(id);
    setEditSymbol(symbol);
    setEditLabel(label);
  }

  function cancelEditMarcador() {
    setEditingId(null);
  }

  function saveEditMarcador() {
    const symbol = editSymbol.trim();
    const label = editLabel.trim();
    if (!symbol || !label || !editingId) return;

    updateActive((draft) => ({
      ...draft,
      marcadoresPersonalizados: (draft.marcadoresPersonalizados ?? []).map((m) =>
        m.id === editingId ? { ...m, symbol, label } : m,
      ),
    }));
    setEditingId(null);
  }

  function deleteMarcador(id: string, label: string) {
    if (!window.confirm(`Excluir o marcador "${label}"? Ele será removido de todos os dias em que estiver aplicado.`)) return;

    updateActive((draft) => ({
      ...draft,
      marcadoresPersonalizados: (draft.marcadoresPersonalizados ?? []).filter((m) => m.id !== id),
      eventos: draft.eventos.map((e) =>
        e.marcadores?.includes(id) ? { ...e, marcadores: e.marcadores.filter((mid) => mid !== id) } : e,
      ),
    }));
    setMarcadores((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (editingId === id) setEditingId(null);
  }

  function handleSave() {
    updateActive((draft) => {
      const overrides = draft.overrides.filter((o) => o.date !== date);
      if (overrideValue) overrides.push({ date, dayType: overrideValue });

      const eventos = draft.eventos.filter((e) => e.date !== date);
      if (tags.size > 0 || marcadores.size > 0) {
        eventos.push({ date, tags: Array.from(tags), marcadores: Array.from(marcadores) });
      }

      return { ...draft, overrides, eventos };
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{date}</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
          Classificação automática (pela resolução/períodos): <strong>{DAY_TYPE_LABELS[autoType]}</strong>
        </p>

        <div className="form-field" style={{ marginBottom: '1rem' }}>
          <label>Sobrescrever tipo do dia</label>
          <select value={overrideValue} onChange={(e) => setOverrideValue(e.target.value as DayType | '')}>
            <option value="">Automático ({DAY_TYPE_LABELS[autoType]})</option>
            {OVERRIDE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {DAY_TYPE_LABELS[opt]}
              </option>
            ))}
          </select>
        </div>

        <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Eventos da escola neste dia</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem' }}>
          {(Object.keys(EVENT_TAG_LABELS) as EventTag[]).map((tag) => (
            <label key={tag} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input type="checkbox" checked={tags.has(tag)} onChange={() => toggleTag(tag)} />
              {EVENT_TAG_LABELS[tag]}
            </label>
          ))}
        </div>

        <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Outros marcadores</p>
        {marcadoresPersonalizados.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {marcadoresPersonalizados.map((m) =>
              editingId === m.id ? (
                <div key={m.id} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input
                    value={editSymbol}
                    maxLength={3}
                    style={{ width: 50 }}
                    data-testid="marcador-edit-symbol"
                    onChange={(e) => setEditSymbol(e.target.value)}
                  />
                  <input
                    value={editLabel}
                    style={{ flex: 1 }}
                    data-testid="marcador-edit-label"
                    onChange={(e) => setEditLabel(e.target.value)}
                  />
                  <button
                    className="btn btn-primary"
                    type="button"
                    style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                    data-testid="marcador-save-edit"
                    onClick={saveEditMarcador}
                    disabled={!editSymbol.trim() || !editLabel.trim()}
                  >
                    Salvar
                  </button>
                  <button
                    className="btn"
                    type="button"
                    style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                    onClick={cancelEditMarcador}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                    <input type="checkbox" checked={marcadores.has(m.id)} onChange={() => toggleMarcador(m.id)} />
                    <strong>{m.symbol}</strong> — {m.label}
                  </label>
                  <button
                    className="btn"
                    type="button"
                    style={{ fontSize: '0.75rem', padding: '0.15rem 0.4rem' }}
                    onClick={() => startEditMarcador(m.id, m.symbol, m.label)}
                  >
                    Editar
                  </button>
                  <button
                    className="btn btn-danger"
                    type="button"
                    style={{ fontSize: '0.75rem', padding: '0.15rem 0.4rem' }}
                    onClick={() => deleteMarcador(m.id, m.label)}
                  >
                    Excluir
                  </button>
                </div>
              ),
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', marginBottom: '1.25rem' }}>
          <div className="form-field" style={{ maxWidth: 90 }}>
            <label>Símbolo</label>
            <input
              value={novoSymbol}
              maxLength={3}
              placeholder="Ex.: R"
              onChange={(e) => setNovoSymbol(e.target.value)}
            />
          </div>
          <div className="form-field" style={{ flex: 1 }}>
            <label>Novo marcador — descrição</label>
            <input
              value={novoLabel}
              placeholder="Ex.: Reunião de Pais"
              onChange={(e) => setNovoLabel(e.target.value)}
            />
          </div>
          <button className="btn" type="button" onClick={handleAddMarcador} disabled={!novoSymbol.trim() || !novoLabel.trim()}>
            + Criar e aplicar
          </button>
        </div>
        <p style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: '-1rem', marginBottom: '1.25rem' }}>
          Um novo marcador fica disponível para qualquer dia do cenário e aparece na legenda do
          calendário e da impressão assim que estiver em uso em pelo menos um dia.
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
