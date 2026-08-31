import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import path from 'node:path';
import { promises as fs } from 'node:fs';

import * as scenarios from './scenarioStore.js';
import * as license from './license.js';
import * as ai from './aiExtract.js';
import { scenarioSchema } from './scenarioSchema.js';

const PORT = Number(process.env.PORT ?? 4001);
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// Sem CORS de propósito: o navegador sempre acessa este servidor pela mesma origem (direto em
// produção via `--app=http://localhost:4001`, ou pelo proxy do próprio Vite em desenvolvimento,
// que roda servidor-a-servidor e não passa pela política de CORS do navegador). Habilitar CORS
// aqui só abriria a API, protegida por cookie de sessão, para requisições vindas de qualquer site.
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

await license.ensureLicense();

function requireSession(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.cookies?.[license.SESSION_COOKIE_NAME];
  license
    .verifySession(token)
    .then((ok) => {
      if (!ok) return res.status(401).json({ error: 'not_activated' });
      next();
    })
    .catch(next);
}

// --- Licença ---
app.get('/api/license/status', async (_req, res) => {
  res.json(await license.getStatus());
});

app.post('/api/license/activate', async (req, res) => {
  const code = String(req.body?.code ?? '');
  const result = await license.activate(code);
  if (!result.ok) {
    const status = result.error === 'network_error' || result.error === 'not_configured' ? 503 : 401;
    return res.status(status).json({ error: result.error });
  }
  res.cookie(license.SESSION_COOKIE_NAME, result.token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: license.SESSION_COOKIE_MAX_AGE_MS,
  });
  res.json({ ok: true });
});

// --- Cenários (protegidos por sessão ativada) ---
app.get('/api/scenarios', requireSession, async (_req, res) => {
  res.json(await scenarios.listScenarios());
});

app.get('/api/scenarios/:id', requireSession, async (req, res) => {
  try {
    res.json(await scenarios.getScenario(req.params.id));
  } catch {
    res.status(404).json({ error: 'not_found' });
  }
});

app.post('/api/scenarios', requireSession, async (req, res) => {
  const parsed = scenarioSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_scenario', detail: parsed.error.issues });
  res.status(201).json(await scenarios.createScenario(parsed.data));
});

app.put('/api/scenarios/:id', requireSession, async (req, res) => {
  const parsed = scenarioSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_scenario', detail: parsed.error.issues });
  try {
    res.json(await scenarios.updateScenario(req.params.id, parsed.data));
  } catch {
    res.status(400).json({ error: 'invalid_id' });
  }
});

app.post('/api/scenarios/:id/duplicate', requireSession, async (req, res) => {
  const newName = String(req.body?.name ?? 'Cópia');
  try {
    res.status(201).json(await scenarios.duplicateScenario(req.params.id, newName));
  } catch {
    res.status(404).json({ error: 'not_found' });
  }
});

app.delete('/api/scenarios/:id', requireSession, async (req, res) => {
  try {
    await scenarios.deleteScenario(req.params.id);
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'not_found' });
  }
});

// --- Extração por IA ---
function parseDivisaoPeriodica(value: unknown): 'bimestre' | 'trimestre' {
  return value === 'bimestre' ? 'bimestre' : 'trimestre';
}

app.get('/api/ai/ollama-status', requireSession, async (_req, res) => {
  const [installed, running] = await Promise.all([ai.isOllamaInstalled(), ai.isOllamaAvailable()]);
  res.json({ installed, running });
});

app.post('/api/ai/ollama-start', requireSession, async (_req, res) => {
  const installed = await ai.isOllamaInstalled();
  if (!installed) return res.status(400).json({ error: 'not_installed' });

  ai.startOllama();
  // Dá um tempo para o servidor subir antes de responder, para a tela já poder mostrar o
  // resultado sem precisar de outra rodada de polling do zero.
  for (let i = 0; i < 10; i++) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (await ai.isOllamaAvailable()) return res.json({ running: true });
  }
  res.json({ running: false });
});

app.post('/api/ai/prompt', requireSession, upload.single('pdf'), async (req, res) => {
  try {
    const pdfText = req.file ? await ai.extractPdfText(req.file.buffer) : String(req.body?.text ?? '');
    if (!pdfText) return res.status(400).json({ error: 'no_source_text' });
    const divisaoPeriodica = parseDivisaoPeriodica(req.body?.divisaoPeriodica);
    res.json({ prompt: ai.buildExtractionPrompt(pdfText, divisaoPeriodica) });
  } catch (err) {
    res.status(500).json({ error: 'prompt_build_failed', detail: String(err) });
  }
});

app.post('/api/ai/extract', requireSession, upload.single('pdf'), async (req, res) => {
  try {
    const pdfText = req.file ? await ai.extractPdfText(req.file.buffer) : String(req.body?.text ?? '');
    if (!pdfText) return res.status(400).json({ error: 'no_source_text' });
    const divisaoPeriodica = parseDivisaoPeriodica(req.body?.divisaoPeriodica);

    const available = await ai.isOllamaAvailable();
    if (!available) {
      return res.status(503).json({ error: 'ollama_unavailable', prompt: ai.buildExtractionPrompt(pdfText, divisaoPeriodica) });
    }

    const prompt = ai.buildExtractionPrompt(pdfText, divisaoPeriodica);
    const raw = await ai.callOllama(prompt);
    const parsed = ai.tryParseJson(raw);
    res.json({ raw, parsed });
  } catch (err) {
    res.status(500).json({ error: 'extraction_failed', detail: String(err) });
  }
});

app.post('/api/ai/parse-manual', requireSession, (req, res) => {
  const text = String(req.body?.text ?? '');
  const parsed = ai.tryParseJson(text);
  if (!parsed) return res.status(400).json({ error: 'unparseable' });
  res.json({ parsed });
});

// --- Estáticos do frontend em produção ---
const frontendDist = path.resolve(import.meta.dirname, '../../frontend/dist');
if (
  await fs
    .access(frontendDist)
    .then(() => true)
    .catch(() => false)
) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Só escuta em 127.0.0.1: este é um servidor de uso pessoal (dados da escola, sessão de
// ativação) que não deve ficar acessível a outros dispositivos na mesma rede/Wi-Fi.
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`Calendário Escolar backend rodando em http://localhost:${PORT}`);
});

// A extração via IA local pode levar vários minutos num modelo pequeno rodando em CPU;
// o requestTimeout padrão do Node (5min) derrubaria a conexão antes da resposta do Ollama chegar.
server.requestTimeout = 10 * 60 * 1000;
