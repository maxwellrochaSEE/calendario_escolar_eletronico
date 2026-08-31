import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import SplashScreen, { SPLASH_MIN_DURATION_MS } from './components/SplashScreen/SplashScreen';
import ActivationScreen from './components/ActivationScreen/ActivationScreen';
import UnlockScreen from './components/UnlockScreen/UnlockScreen';
import Sidebar from './components/Sidebar/Sidebar';
import HomePage from './pages/HomePage';
import ExtractPage from './pages/ExtractPage';
import CalendarPage from './pages/CalendarPage';
import PrintPage from './pages/PrintPage';
import { licenseApi, scenarioApi } from './lib/scenarioApi';
import { getLastActiveScenarioId, useScenarioStore } from './state/scenarioStore';

type AuthState = 'checking' | 'need-activation' | 'need-unlock' | 'ready';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const loadList = useScenarioStore((s) => s.loadList);
  const selectScenario = useScenarioStore((s) => s.selectScenario);

  useEffect(() => {
    void checkAuth();
  }, []);

  async function checkAuth() {
    const startedAt = Date.now();
    setAuthState('checking');

    let nextState: AuthState;
    try {
      const status = await licenseApi.status();
      if (!status.activated) {
        nextState = 'need-activation';
      } else {
        await scenarioApi.list();
        nextState = 'ready';
      }
    } catch {
      nextState = 'need-unlock';
    }

    const elapsed = Date.now() - startedAt;
    if (elapsed < SPLASH_MIN_DURATION_MS) {
      await new Promise((resolve) => setTimeout(resolve, SPLASH_MIN_DURATION_MS - elapsed));
    }
    setAuthState(nextState);
  }

  useEffect(() => {
    if (authState !== 'ready') return;
    (async () => {
      await loadList();
      const lastId = getLastActiveScenarioId();
      if (lastId) {
        try {
          await selectScenario(lastId);
        } catch {
          // cenário removido ou indisponível — segue sem cenário ativo
        }
      }
    })();
  }, [authState]);

  if (authState === 'checking') return <SplashScreen />;
  if (authState === 'need-activation') return <ActivationScreen onActivated={checkAuth} />;
  if (authState === 'need-unlock') return <UnlockScreen onUnlocked={checkAuth} />;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/extrair" element={<ExtractPage />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/imprimir" element={<PrintPage />} />
        </Routes>
      </main>
    </div>
  );
}
