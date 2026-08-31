import type { Scenario, ScenarioSummary } from '../types';

const PENDING_KEY_PREFIX = 'pending-save-';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.error ?? `HTTP ${res.status}`), { status: res.status, body });
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const licenseApi = {
  status: () => request<{ activated: boolean }>('/api/license/status'),
  activate: (code: string) =>
    request<{ ok: true }>('/api/license/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    }),
};

export const scenarioApi = {
  list: () => request<ScenarioSummary[]>('/api/scenarios'),
  get: (id: string) => request<Scenario>(`/api/scenarios/${id}`),
  create: (data: Partial<Scenario>) =>
    request<Scenario>('/api/scenarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Scenario) =>
    request<Scenario>(`/api/scenarios/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  duplicate: (id: string, name: string) =>
    request<Scenario>(`/api/scenarios/${id}/duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }),
  remove: (id: string) => request<void>(`/api/scenarios/${id}`, { method: 'DELETE' }),
};

export interface AiExtractResult {
  raw?: string;
  parsed?: unknown;
  error?: string;
  prompt?: string;
}

export const aiApi = {
  ollamaStatus: () => request<{ installed: boolean; running: boolean }>('/api/ai/ollama-status'),
  ollamaStart: () => request<{ running: boolean }>('/api/ai/ollama-start', { method: 'POST' }),
  async promptFromPdf(file: File, divisaoPeriodica: 'bimestre' | 'trimestre' = 'trimestre'): Promise<{ prompt: string }> {
    const form = new FormData();
    form.append('pdf', file);
    form.append('divisaoPeriodica', divisaoPeriodica);
    return request('/api/ai/prompt', { method: 'POST', body: form });
  },
  async extractFromPdf(file: File, divisaoPeriodica: 'bimestre' | 'trimestre' = 'trimestre'): Promise<AiExtractResult> {
    const form = new FormData();
    form.append('pdf', file);
    form.append('divisaoPeriodica', divisaoPeriodica);
    const res = await fetch('/api/ai/extract', { method: 'POST', body: form, credentials: 'include' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok && res.status !== 503) {
      throw Object.assign(new Error(body.error ?? `HTTP ${res.status}`), { status: res.status, body });
    }
    return body as AiExtractResult;
  },
  parseManual: (text: string) =>
    request<{ parsed: unknown }>('/api/ai/parse-manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    }),
};

/** Fila local de autosave pendente, usada quando o backend está inacessível. */
export const pendingQueue = {
  save(scenario: Scenario) {
    localStorage.setItem(PENDING_KEY_PREFIX + scenario.id, JSON.stringify(scenario));
  },
  load(id: string): Scenario | null {
    const raw = localStorage.getItem(PENDING_KEY_PREFIX + id);
    return raw ? (JSON.parse(raw) as Scenario) : null;
  },
  clear(id: string) {
    localStorage.removeItem(PENDING_KEY_PREFIX + id);
  },
};
