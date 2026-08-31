import { create } from 'zustand';
import type { Scenario, ScenarioSummary } from '../types';
import { pendingQueue, scenarioApi } from '../lib/scenarioApi';

const LAST_ACTIVE_KEY = 'lastActiveScenarioId';
const AUTOSAVE_DEBOUNCE_MS = 1500;

export type SyncStatus = 'idle' | 'saving' | 'synced' | 'pending' | 'error';

interface ScenarioState {
  list: ScenarioSummary[];
  active: Scenario | null;
  syncStatus: SyncStatus;
  lastSavedAt: string | null;
  loadingList: boolean;
  loadList: () => Promise<void>;
  selectScenario: (id: string) => Promise<void>;
  createScenario: (data: Partial<Scenario>) => Promise<Scenario>;
  duplicateScenario: (id: string, name: string) => Promise<void>;
  deleteScenario: (id: string) => Promise<void>;
  updateActive: (mutator: (draft: Scenario) => Scenario) => void;
  saveNow: () => Promise<void>;
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export const useScenarioStore = create<ScenarioState>((set, get) => {
  async function persist(scenario: Scenario) {
    set({ syncStatus: 'saving' });
    try {
      const saved = await scenarioApi.update(scenario.id, scenario);
      pendingQueue.clear(scenario.id);
      set((s) => ({
        active: s.active?.id === saved.id ? saved : s.active,
        syncStatus: 'synced',
        lastSavedAt: saved.updatedAt,
      }));
    } catch {
      pendingQueue.save(scenario);
      set({ syncStatus: 'pending' });
    }
  }

  function scheduleAutosave(scenario: Scenario) {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      void persist(scenario);
    }, AUTOSAVE_DEBOUNCE_MS);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      const active = get().active;
      if (active && get().syncStatus === 'pending') void persist(active);
    });
  }

  return {
    list: [],
    active: null,
    syncStatus: 'idle',
    lastSavedAt: null,
    loadingList: false,

    async loadList() {
      set({ loadingList: true });
      try {
        const list = await scenarioApi.list();
        set({ list, loadingList: false });
      } catch {
        set({ loadingList: false });
      }
    },

    async selectScenario(id: string) {
      const scenario = await scenarioApi.get(id);
      const pending = pendingQueue.load(id);
      const effective = pending && pending.updatedAt > scenario.updatedAt ? pending : scenario;
      localStorage.setItem(LAST_ACTIVE_KEY, id);
      set({
        active: effective,
        syncStatus: pending && pending.updatedAt > scenario.updatedAt ? 'pending' : 'synced',
        lastSavedAt: scenario.updatedAt,
      });
    },

    async createScenario(data: Partial<Scenario>) {
      const created = await scenarioApi.create(data);
      await get().loadList();
      localStorage.setItem(LAST_ACTIVE_KEY, created.id);
      set({ active: created, syncStatus: 'synced', lastSavedAt: created.updatedAt });
      return created;
    },

    async duplicateScenario(id: string, name: string) {
      await scenarioApi.duplicate(id, name);
      await get().loadList();
    },

    async deleteScenario(id: string) {
      await scenarioApi.remove(id);
      pendingQueue.clear(id);
      await get().loadList();
      set((s) => (s.active?.id === id ? { active: null } : {}));
    },

    updateActive(mutator) {
      const current = get().active;
      if (!current) return;
      const next = mutator(current);
      set({ active: next, syncStatus: 'pending' });
      scheduleAutosave(next);
    },

    async saveNow() {
      if (debounceTimer) clearTimeout(debounceTimer);
      const active = get().active;
      if (active) await persist(active);
    },
  };
});

export function getLastActiveScenarioId(): string | null {
  return localStorage.getItem(LAST_ACTIVE_KEY);
}
