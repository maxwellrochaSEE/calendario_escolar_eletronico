// @ts-expect-error pdf-parse has no bundled types and its default export is CJS
import pdfParse from 'pdf-parse';
import { execFile, spawn } from 'node:child_process';

const OLLAMA_URL = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'llama3.2:3b';

function buildSchemaDescription(divisaoPeriodica: 'bimestre' | 'trimestre'): string {
  const periodCount = divisaoPeriodica === 'bimestre' ? 4 : 3;
  const periodExamples = Array.from({ length: periodCount }, () => `{"start":"AAAA-MM-DD","end":"AAAA-MM-DD"}`).join(', ');

  return `{
  "year": number,
  "regime": "anual" | "semestral",
  "resolucaoMeta": { "numero": string, "data": "AAAA-MM-DD", "publicadoEm"?: "AAAA-MM-DD", "republicadoEm"?: "AAAA-MM-DD" },
  "periods": {
    "ferias": { "start": "AAAA-MM-DD", "end": "AAAA-MM-DD" },
    "anual": { "anoLetivo": {"start":"AAAA-MM-DD","end":"AAAA-MM-DD"}, "trimestres": [ ${periodExamples} ] } | null,
    "semestral": { "semestresEscolares": [ {"start":"...","end":"..."}, {"start":"...","end":"..."} ], "semestresLetivos": [ {"start":"...","end":"..."}, {"start":"...","end":"..."} ] } | null
  },
  "diasEscolares": [ {"start":"AAAA-MM-DD","end":"AAAA-MM-DD"} ],
  "recessos": [ {"start":"AAAA-MM-DD","end":"AAAA-MM-DD"} ],
  "feriadosNacionais": [ { "date": "AAAA-MM-DD", "label": string, "movel": boolean } ],
  "sabadosLetivos": [ { "date": "AAAA-MM-DD", "correspondeA": "segunda" | "terca" | "quarta" | "quinta" | "sexta" | null } ],
  "eventos": [ { "date": "AAAA-MM-DD", "tags": [ "conselho_classe" | "reuniao_colegiado" | "assembleia_prestacao_contas" | "censo_escolar" | "estudos_independentes" | "mobilizacao_familias" ] } ]
}`;
}

export function buildExtractionPrompt(resolutionText: string, divisaoPeriodica: 'bimestre' | 'trimestre' = 'trimestre'): string {
  const periodCount = divisaoPeriodica === 'bimestre' ? 4 : 3;

  return `Você é um assistente que extrai dados estruturados de uma Resolução da Secretaria de Estado de \
Educação de Minas Gerais que define o Calendário Escolar de um ano letivo.

Leia o texto da resolução abaixo e devolva **apenas um objeto JSON válido** (sem comentários, sem \
markdown, sem texto antes ou depois), seguindo exatamente este formato:

${buildSchemaDescription(divisaoPeriodica)}

Regras importantes:
- Preencha "anual" OU "semestral" conforme o regime da resolução (o outro campo deve ser null).
- Use os incisos do "Art. 4º" (ou equivalente) para: férias escolares, período do ano/semestres \
escolares, trimestres ou semestres letivos, dias escolares e recessos escolares comuns.
- Se o regime for anual, "trimestres" deve ter exatamente ${periodCount} períodos (${divisaoPeriodica}s), \
na ordem em que aparecem no ano letivo.
- Feriados nacionais fixos (ex.: 1º de janeiro, 21 de abril, 1º de maio, 7 de setembro, 12 de \
outubro, 2 de novembro, 15 de novembro, 20 de novembro, 25 de dezembro) têm "movel": false. \
Feriados móveis (ex.: Sexta-feira Santa) têm "movel": true.
- "sabadosLetivos": todo sábado listado no calendário como dia letivo (usado para compor a carga \
horária), incluindo os de mobilização das famílias. Para cada um, procure no texto se a resolução \
diz explicitamente a qual dia da semana ele corresponde/substitui para fins de compatibilização de \
carga horária (ex.: "sábado, dia XX/XX, em compensação/substituição a uma quarta-feira") e preencha \
"correspondeA" com esse dia; se a resolução não disser isso para aquele sábado específico, use null \
— não deduza ou invente a correspondência.
- "eventos": procure no texto (geralmente no rodapé/legenda do calendário) datas específicas de \
Conselho de Classe/reuniões pedagógicas extraturno (tag "conselho_classe"), Reunião do Colegiado \
Escolar (tag "reuniao_colegiado"), Assembleia de Prestação de Contas (tag \
"assembleia_prestacao_contas"), Dia Nacional do Censo Escolar (tag "censo_escolar"), Estudos \
Independentes de Recuperação (tag "estudos_independentes") e sábados letivos de Mobilização das \
Famílias (tag "mobilizacao_familias" — use a mesma data que já está em "sabadosLetivos"). Uma \
mesma data pode ter mais de uma tag.
- Todas as datas devem estar no formato AAAA-MM-DD, usando o ano correto indicado na própria resolução.
- Se um campo não for encontrado no texto, use null ou lista vazia — não invente datas.

Texto da resolução:
"""
${resolutionText}
"""`;
}

export async function extractPdfText(buffer: Buffer): Promise<string> {
  const result = await pdfParse(buffer);
  return String(result.text ?? '').trim();
}

export async function isOllamaAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Verifica se o executável `ollama` existe no PATH desta máquina (independente de o servidor
 * dele estar rodando) — usado para diferenciar "não instalado" de "instalado, mas não iniciado". */
export function isOllamaInstalled(): Promise<boolean> {
  return new Promise((resolve) => {
    execFile('ollama', ['--version'], { timeout: 5000 }, (err) => resolve(!err));
  });
}

/** Tenta iniciar o servidor local do Ollama (`ollama serve`) em segundo plano — só faz sentido
 * chamar quando `isOllamaInstalled()` for true e `isOllamaAvailable()` for false. Não garante que
 * vai subir (ex.: outra instância pode já estar tentando usar a porta); quem chama deve conferir
 * `isOllamaAvailable()` de novo depois de um instante. */
export function startOllama(): void {
  const child = spawn('ollama', ['serve'], { detached: true, stdio: 'ignore' });
  child.unref();
}

export async function callOllama(prompt: string): Promise<string> {
  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: OLLAMA_MODEL, prompt, format: 'json', stream: false }),
    signal: AbortSignal.timeout(5 * 60 * 1000),
  });
  if (!res.ok) {
    throw new Error(`Ollama respondeu ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { response?: string };
  return data.response ?? '';
}

export function tryParseJson(text: string): unknown | null {
  try {
    return JSON.parse(text);
  } catch {
    // tenta extrair o maior bloco {...} do texto
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}
