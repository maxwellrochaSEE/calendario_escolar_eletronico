import { z } from 'zod';

// Espelha frontend/src/types.ts (Scenario e tipos relacionados). `.passthrough()` em cada nível
// permite que campos novos/opcionais adicionados no frontend não quebrem o salvamento antes do
// backend ser atualizado — o objetivo aqui é pegar dado obviamente malformado (tipo errado, campo
// obrigatório faltando), não validar cada regra de negócio.

const dateRangeSchema = z.object({ start: z.string(), end: z.string() }).passthrough();

const anualPeriodsSchema = z
  .object({
    anoLetivo: dateRangeSchema,
    divisaoPeriodica: z.enum(['bimestre', 'trimestre']).optional(),
    trimestres: z.array(dateRangeSchema),
    semestresEscolares: z.tuple([dateRangeSchema, dateRangeSchema]).optional(),
  })
  .passthrough();

const semestralPeriodsSchema = z
  .object({
    semestresEscolares: z.tuple([dateRangeSchema, dateRangeSchema]),
    semestresLetivos: z.tuple([dateRangeSchema, dateRangeSchema]),
  })
  .passthrough();

const periodsSchema = z
  .object({
    ferias: dateRangeSchema,
    anual: anualPeriodsSchema.nullable().optional(),
    semestral: semestralPeriodsSchema.nullable().optional(),
  })
  .passthrough();

const feriadoNacionalSchema = z.object({ date: z.string(), label: z.string(), movel: z.boolean().optional() }).passthrough();
const feriadoMunicipalSchema = z.object({ date: z.string(), label: z.string() }).passthrough();
const sabadoLetivoSchema = z.object({ date: z.string(), tipo: z.enum(['mobilizacao', 'compor_calendario']) }).passthrough();
const eventoEscolarSchema = z
  .object({ date: z.string(), tags: z.array(z.string()), marcadores: z.array(z.string()).optional() })
  .passthrough();
const marcadorPersonalizadoSchema = z.object({ id: z.string(), symbol: z.string(), label: z.string() }).passthrough();
const dayOverrideSchema = z.object({ date: z.string(), dayType: z.string().optional() }).passthrough();
const correspondenciaSchema = z.object({ date: z.string(), correspondeA: z.string() }).passthrough();

const escolaInfoSchema = z
  .object({
    nome: z.string(),
    endereco: z.string(),
    telefone: z.string(),
    email: z.string(),
    atosAutorizativos: z.string(),
    tituloCalendario: z.string(),
    logoDataUrl: z.string(),
  })
  .passthrough();

export const scenarioSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, 'name não pode ser vazio'),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    year: z.number(),
    regime: z.enum(['anual', 'semestral']),
    resolucaoMeta: z
      .object({
        numero: z.string(),
        data: z.string(),
        publicadoEm: z.string().optional(),
        republicadoEm: z.string().optional(),
      })
      .passthrough(),
    periods: periodsSchema,
    diasEscolares: z.array(dateRangeSchema),
    recessos: z.array(dateRangeSchema),
    feriadosNacionais: z.array(feriadoNacionalSchema),
    feriadosMunicipais: z.array(feriadoMunicipalSchema),
    sabadosLetivos: z.array(sabadoLetivoSchema),
    eventos: z.array(eventoEscolarSchema),
    overrides: z.array(dayOverrideSchema),
    correspondencias: z.array(correspondenciaSchema),
    observacoes: z.string(),
    marcadoresPersonalizados: z.array(marcadorPersonalizadoSchema).optional(),
    escola: escolaInfoSchema.optional(),
  })
  .passthrough();

export type ScenarioInput = z.infer<typeof scenarioSchema>;
