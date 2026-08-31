import { computeMovableDates } from '../../lib/easter';
import {
  blankEscolaInfo,
  EVENT_TAG_LABELS,
  type DateRange,
  type EscolaInfo,
  type EventTag,
  type FeriadoMunicipal,
  type FeriadoNacional,
  type Regime,
  type Scenario,
} from '../../types';

const ALL_EVENT_TAGS = Object.keys(EVENT_TAG_LABELS) as EventTag[];

const FIXED_NATIONAL_HOLIDAYS = (year: number): FeriadoNacional[] => [
  { date: `${year}-01-01`, label: 'Confraternização Universal', movel: false },
  { date: `${year}-04-21`, label: 'Tiradentes', movel: false },
  { date: `${year}-05-01`, label: 'Dia do Trabalho', movel: false },
  { date: `${year}-09-07`, label: 'Independência do Brasil', movel: false },
  { date: `${year}-10-12`, label: 'Nossa Senhora Aparecida', movel: false },
  { date: `${year}-11-02`, label: 'Finados', movel: false },
  { date: `${year}-11-15`, label: 'Proclamação da República', movel: false },
  { date: `${year}-11-20`, label: 'Dia Nacional de Zumbi e da Consciência Negra', movel: false },
  { date: `${year}-12-25`, label: 'Natal', movel: false },
];

function rangeField(
  range: DateRange,
  onChange: (next: DateRange) => void,
  label: string,
  key?: string | number,
) {
  return (
    <div className="form-grid" style={{ marginBottom: '0.75rem' }} key={key}>
      <div className="form-field">
        <label>{label} — início</label>
        <input type="date" value={range.start} onChange={(e) => onChange({ ...range, start: e.target.value })} />
      </div>
      <div className="form-field">
        <label>{label} — fim</label>
        <input type="date" value={range.end} onChange={(e) => onChange({ ...range, end: e.target.value })} />
      </div>
    </div>
  );
}

type AnualPeriods = NonNullable<Scenario['periods']['anual']>;

function AnualPeriodFields({ anual, onChange }: { anual: AnualPeriods; onChange: (next: AnualPeriods) => void }) {
  const periodoLabel = anual.divisaoPeriodica === 'bimestre' ? 'bimestre' : 'trimestre';

  function setDivisaoPeriodica(divisao: 'bimestre' | 'trimestre') {
    const desiredLength = divisao === 'bimestre' ? 4 : 3;
    const trimestres = Array.from({ length: desiredLength }, (_, i) => anual.trimestres[i] ?? { start: '', end: '' });
    onChange({ ...anual, divisaoPeriodica: divisao, trimestres });
  }

  return (
    <>
      {rangeField(anual.anoLetivo, (r) => onChange({ ...anual, anoLetivo: r }), 'Ano letivo')}
      <div className="form-field" style={{ maxWidth: 320, marginBottom: '0.75rem' }}>
        <label>Divisão do ano letivo</label>
        <select
          value={anual.divisaoPeriodica ?? 'trimestre'}
          onChange={(e) => setDivisaoPeriodica(e.target.value as 'bimestre' | 'trimestre')}
        >
          <option value="trimestre">Trimestres (3 períodos)</option>
          <option value="bimestre">Bimestres (4 períodos)</option>
        </select>
      </div>
      {anual.trimestres.map((periodo, i) =>
        rangeField(
          periodo,
          (r) => {
            const trimestres = [...anual.trimestres];
            trimestres[i] = r;
            onChange({ ...anual, trimestres });
          },
          `${i + 1}º ${periodoLabel} letivo`,
          i,
        ),
      )}
      <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
        Divisão administrativa do 1º/2º Semestre Escolar, conforme a resolução — usada para dividir
        a tabela "Dias Letivos por Mês e Dia da Semana" do crivo em duas metades, mesmo no regime
        anual.
      </p>
      {(anual.semestresEscolares ?? [{ start: '', end: '' }, { start: '', end: '' }]).map((sem, i) =>
        rangeField(
          sem,
          (r) => {
            const semestresEscolares = [
              ...(anual.semestresEscolares ?? [{ start: '', end: '' }, { start: '', end: '' }]),
            ] as [DateRange, DateRange];
            semestresEscolares[i] = r;
            onChange({ ...anual, semestresEscolares });
          },
          `${i + 1}º semestre escolar (período)`,
          i,
        ),
      )}
    </>
  );
}

export default function ConfigForm({
  value,
  onChange,
}: {
  value: Scenario;
  onChange: (next: Scenario) => void;
}) {
  const scenario = value;

  function set<K extends keyof Scenario>(key: K, val: Scenario[K]) {
    onChange({ ...scenario, [key]: val });
  }

  const escola = scenario.escola ?? blankEscolaInfo();
  function setEscola<K extends keyof EscolaInfo>(key: K, val: EscolaInfo[K]) {
    set('escola', { ...escola, [key]: val });
  }

  function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setEscola('logoDataUrl', reader.result as string);
    reader.readAsDataURL(file);
  }

  function setRegime(regime: Regime) {
    onChange({
      ...scenario,
      regime,
      periods: {
        ...scenario.periods,
        anual:
          regime === 'anual'
            ? scenario.periods.anual ?? {
                anoLetivo: { start: '', end: '' },
                divisaoPeriodica: 'trimestre',
                trimestres: [
                  { start: '', end: '' },
                  { start: '', end: '' },
                  { start: '', end: '' },
                ],
                semestresEscolares: [{ start: '', end: '' }, { start: '', end: '' }],
              }
            : null,
        semestral:
          regime === 'semestral'
            ? scenario.periods.semestral ?? {
                semestresEscolares: [{ start: '', end: '' }, { start: '', end: '' }],
                semestresLetivos: [{ start: '', end: '' }, { start: '', end: '' }],
              }
            : null,
      },
    });
  }

  function addDateRange(key: 'diasEscolares' | 'recessos') {
    set(key, [...scenario[key], { start: '', end: '' }]);
  }

  function updateDateRange(key: 'diasEscolares' | 'recessos', index: number, next: DateRange) {
    const list = [...scenario[key]];
    list[index] = next;
    set(key, list);
  }

  function removeDateRange(key: 'diasEscolares' | 'recessos', index: number) {
    set(key, scenario[key].filter((_, i) => i !== index));
  }

  function fillFixedHolidays() {
    const fixed = FIXED_NATIONAL_HOLIDAYS(scenario.year);
    const existingDates = new Set(scenario.feriadosNacionais.map((f) => f.date));
    set('feriadosNacionais', [...scenario.feriadosNacionais, ...fixed.filter((f) => !existingDates.has(f.date))]);
  }

  function suggestCarnavalRecess() {
    const movable = computeMovableDates(scenario.year);
    set('recessos', [...scenario.recessos, { start: movable.carnavalSabado, end: movable.quartaDeCinzas }]);
    set('feriadosNacionais', [
      ...scenario.feriadosNacionais,
      { date: movable.sextaFeiraSanta, label: 'Sexta-feira Santa', movel: true },
    ]);
  }

  function updateFeriado(list: 'feriadosNacionais' | 'feriadosMunicipais', index: number, patch: Partial<FeriadoNacional>) {
    const items = [...scenario[list]] as FeriadoNacional[];
    items[index] = { ...items[index], ...patch };
    set(list, items as Scenario[typeof list]);
  }

  function addFeriado(list: 'feriadosNacionais' | 'feriadosMunicipais') {
    const items = [...scenario[list]] as (FeriadoNacional | FeriadoMunicipal)[];
    items.push({ date: '', label: '' });
    set(list, items as Scenario[typeof list]);
  }

  function removeFeriado(list: 'feriadosNacionais' | 'feriadosMunicipais', index: number) {
    set(list, scenario[list].filter((_, i) => i !== index) as Scenario[typeof list]);
  }

  function addEvento() {
    set('eventos', [...scenario.eventos, { date: '', tags: [] }]);
  }

  function updateEventoDate(index: number, date: string) {
    const items = [...scenario.eventos];
    items[index] = { ...items[index], date };
    set('eventos', items);
  }

  function toggleEventoTag(index: number, tag: EventTag) {
    const items = [...scenario.eventos];
    const tags = new Set(items[index].tags);
    if (tags.has(tag)) tags.delete(tag);
    else tags.add(tag);
    items[index] = { ...items[index], tags: Array.from(tags) };
    set('eventos', items);
  }

  function removeEvento(index: number) {
    set('eventos', scenario.eventos.filter((_, i) => i !== index));
  }

  function toggleEventoMarcador(index: number, marcadorId: string) {
    const items = [...scenario.eventos];
    const marcadores = new Set(items[index].marcadores ?? []);
    if (marcadores.has(marcadorId)) marcadores.delete(marcadorId);
    else marcadores.add(marcadorId);
    items[index] = { ...items[index], marcadores: Array.from(marcadores) };
    set('eventos', items);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Dados gerais</h3>
        <div className="form-grid">
          <div className="form-field">
            <label>Nome do cenário</label>
            <input value={scenario.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Ano</label>
            <input type="number" value={scenario.year} onChange={(e) => set('year', Number(e.target.value))} />
          </div>
          <div className="form-field">
            <label>Regime</label>
            <select value={scenario.regime} onChange={(e) => setRegime(e.target.value as Regime)}>
              <option value="anual">Anual (200 dias letivos / 40 semanas)</option>
              <option value="semestral">Semestral (100 dias letivos / 20 semanas por semestre)</option>
            </select>
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: '0.75rem' }}>
          <div className="form-field">
            <label>Nº da resolução</label>
            <input
              value={scenario.resolucaoMeta.numero}
              onChange={(e) => set('resolucaoMeta', { ...scenario.resolucaoMeta, numero: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Data da resolução</label>
            <input
              type="date"
              value={scenario.resolucaoMeta.data}
              onChange={(e) => set('resolucaoMeta', { ...scenario.resolucaoMeta, data: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Dados da escola (cabeçalho de impressão)</h3>
        <div className="form-field" style={{ marginBottom: '0.75rem' }}>
          <label>Logo da escola</label>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {escola.logoDataUrl && (
              <img
                src={escola.logoDataUrl}
                alt="Logo da escola"
                style={{ height: 48, width: 48, objectFit: 'contain', border: '1px solid var(--color-border)', borderRadius: 6 }}
              />
            )}
            <input type="file" accept="image/*" onChange={(e) => handleLogoUpload(e.target.files?.[0])} />
            {escola.logoDataUrl && (
              <button className="btn btn-danger" type="button" onClick={() => setEscola('logoDataUrl', '')}>
                Remover
              </button>
            )}
          </div>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label>Nome da escola</label>
            <input value={escola.nome} onChange={(e) => setEscola('nome', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Endereço</label>
            <input value={escola.endereco} onChange={(e) => setEscola('endereco', e.target.value)} />
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: '0.75rem' }}>
          <div className="form-field">
            <label>Telefone</label>
            <input value={escola.telefone} onChange={(e) => setEscola('telefone', e.target.value)} />
          </div>
          <div className="form-field">
            <label>E-mail</label>
            <input value={escola.email} onChange={(e) => setEscola('email', e.target.value)} />
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: '0.75rem' }}>
          <div className="form-field">
            <label>Atos autorizativos</label>
            <input
              value={escola.atosAutorizativos}
              onChange={(e) => setEscola('atosAutorizativos', e.target.value)}
              placeholder="Ex.: Resolução SEE nº 6163 de 11/03/1987; Lei nº 28449 de 01/08/1988"
            />
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: '0.75rem' }}>
          <div className="form-field">
            <label>Título do calendário</label>
            <input
              value={escola.tituloCalendario}
              onChange={(e) => setEscola('tituloCalendario', e.target.value)}
              placeholder="Ex.: CALENDÁRIO ESCOLAR 2026 – ENS. FUND. ANOS FINAIS (PRESENCIAL MODULAR) E EJA (EAD) DE ENSINO MÉDIO"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Períodos</h3>
        {rangeField(scenario.periods.ferias, (r) => set('periods', { ...scenario.periods, ferias: r }), 'Férias escolares')}

        {scenario.regime === 'anual' && scenario.periods.anual && (
          <AnualPeriodFields
            anual={scenario.periods.anual}
            onChange={(anual) => set('periods', { ...scenario.periods, anual })}
          />
        )}

        {scenario.regime === 'semestral' && scenario.periods.semestral && (
          <>
            {scenario.periods.semestral.semestresEscolares.map((sem, i) =>
              rangeField(
                sem,
                (r) => {
                  const semestresEscolares = [...scenario.periods.semestral!.semestresEscolares] as [DateRange, DateRange];
                  semestresEscolares[i] = r;
                  set('periods', { ...scenario.periods, semestral: { ...scenario.periods.semestral!, semestresEscolares } });
                },
                `${i + 1}º semestre escolar (período)`,
                i,
              ),
            )}
            {scenario.periods.semestral.semestresLetivos.map((sem, i) =>
              rangeField(
                sem,
                (r) => {
                  const semestresLetivos = [...scenario.periods.semestral!.semestresLetivos] as [DateRange, DateRange];
                  semestresLetivos[i] = r;
                  set('periods', { ...scenario.periods, semestral: { ...scenario.periods.semestral!, semestresLetivos } });
                },
                `${i + 1}º semestre letivo`,
                i,
              ),
            )}
          </>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Dias escolares</h3>
          <button className="btn" onClick={() => addDateRange('diasEscolares')}>
            + Adicionar
          </button>
        </div>
        {scenario.diasEscolares.map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>{rangeField(r, (next) => updateDateRange('diasEscolares', i, next), `Bloco ${i + 1}`)}</div>
            <button className="btn btn-danger" onClick={() => removeDateRange('diasEscolares', i)}>
              Remover
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Recessos escolares</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn" onClick={suggestCarnavalRecess}>
              Sugerir recesso de Carnaval / Sexta-feira Santa
            </button>
            <button className="btn" onClick={() => addDateRange('recessos')}>
              + Adicionar
            </button>
          </div>
        </div>
        {scenario.recessos.map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>{rangeField(r, (next) => updateDateRange('recessos', i, next), `Recesso ${i + 1}`)}</div>
            <button className="btn btn-danger" onClick={() => removeDateRange('recessos', i)}>
              Remover
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Feriados nacionais</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn" onClick={fillFixedHolidays}>
              Preencher feriados fixos de {scenario.year}
            </button>
            <button className="btn" onClick={() => addFeriado('feriadosNacionais')}>
              + Adicionar
            </button>
          </div>
        </div>
        {scenario.feriadosNacionais.map((f, i) => (
          <div key={i} className="form-grid" style={{ marginBottom: '0.5rem', alignItems: 'flex-end' }}>
            <div className="form-field">
              <label>Data</label>
              <input type="date" value={f.date} onChange={(e) => updateFeriado('feriadosNacionais', i, { date: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Descrição</label>
              <input value={f.label} onChange={(e) => updateFeriado('feriadosNacionais', i, { label: e.target.value })} />
            </div>
            <button className="btn btn-danger" onClick={() => removeFeriado('feriadosNacionais', i)}>
              Remover
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Feriados municipais</h3>
          <button className="btn" onClick={() => addFeriado('feriadosMunicipais')}>
            + Adicionar
          </button>
        </div>
        {scenario.feriadosMunicipais.map((f, i) => (
          <div key={i} className="form-grid" style={{ marginBottom: '0.5rem', alignItems: 'flex-end' }}>
            <div className="form-field">
              <label>Data</label>
              <input type="date" value={f.date} onChange={(e) => updateFeriado('feriadosMunicipais', i, { date: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Descrição</label>
              <input value={f.label} onChange={(e) => updateFeriado('feriadosMunicipais', i, { label: e.target.value })} />
            </div>
            <button className="btn btn-danger" onClick={() => removeFeriado('feriadosMunicipais', i)}>
              Remover
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Eventos escolares</h3>
          <button className="btn" onClick={addEvento}>
            + Adicionar
          </button>
        </div>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>
          Datas com eventos como Conselho de Classe, Reunião do Colegiado, Censo Escolar etc. — os
          símbolos correspondentes (C, @, CE...) aparecem no calendário e na impressão. Você também
          pode marcar essas datas clicando diretamente num dia no calendário.
        </p>
        {scenario.eventos.length === 0 && (
          <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>Nenhum evento cadastrado.</p>
        )}
        {scenario.eventos.map((evento, i) => (
          <div key={i} className="card" style={{ background: 'var(--color-bg)', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
              <div className="form-field">
                <label>Data</label>
                <input type="date" value={evento.date} onChange={(e) => updateEventoDate(i, e.target.value)} />
              </div>
              <button className="btn btn-danger" onClick={() => removeEvento(i)}>
                Remover
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1rem' }}>
              {ALL_EVENT_TAGS.map((tag) => (
                <label key={tag} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                  <input type="checkbox" checked={evento.tags.includes(tag)} onChange={() => toggleEventoTag(i, tag)} />
                  {EVENT_TAG_LABELS[tag]}
                </label>
              ))}
              {(scenario.marcadoresPersonalizados ?? []).map((m) => (
                <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                  <input
                    type="checkbox"
                    checked={(evento.marcadores ?? []).includes(m.id)}
                    onChange={() => toggleEventoMarcador(i, m.id)}
                  />
                  <strong>{m.symbol}</strong> — {m.label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Observações</h3>
        <textarea
          rows={4}
          style={{ width: '100%', padding: '0.6rem', borderRadius: 6, border: '1px solid var(--color-border)' }}
          value={scenario.observacoes}
          onChange={(e) => set('observacoes', e.target.value)}
        />
      </div>
    </div>
  );
}
