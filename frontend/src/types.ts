export type Regime = 'anual' | 'semestral';

export type DayType =
  | 'letivo'
  | 'dia_escolar'
  | 'recesso'
  | 'ferias'
  | 'feriado_nacional'
  | 'feriado_municipal'
  | 'sabado_letivo'
  | 'paralisacao'
  | 'nao_letivo';

export type Weekday = 'segunda' | 'terca' | 'quarta' | 'quinta' | 'sexta';

export type EventTag =
  | 'conselho_classe'
  | 'reuniao_colegiado'
  | 'assembleia_prestacao_contas'
  | 'censo_escolar'
  | 'estudos_independentes'
  | 'mobilizacao_familias';

export interface DateRange {
  start: string; // ISO yyyy-mm-dd
  end: string; // ISO yyyy-mm-dd
}

export interface ResolucaoMeta {
  numero: string;
  data: string;
  publicadoEm?: string;
  republicadoEm?: string;
}

export interface Periods {
  ferias: DateRange;
  anual?: {
    anoLetivo: DateRange;
    /** Em quantos períodos o ano letivo é dividido para fins de boletim/avaliação: 3 (trimestre)
     * ou 4 (bimestre) — controla quantos campos abaixo existem e como são rotulados na
     * Configuração. Opcional para não quebrar cenários salvos antes deste campo existir
     * (tratado como 'trimestre', preservando os 3 períodos já cadastrados). */
    divisaoPeriodica?: 'bimestre' | 'trimestre';
    /** 3 períodos se divisaoPeriodica for 'trimestre', 4 se for 'bimestre'. */
    trimestres: DateRange[];
    /** Período do 1º/2º Semestre Escolar (divisão administrativa, distinta do regime de
     * contagem de dias letivos) — usado para dividir a tabela de dias letivos por mês e dia da
     * semana do crivo em duas metades, mesmo em regime anual. Opcional para não quebrar
     * cenários salvos antes deste campo existir. */
    semestresEscolares?: [DateRange, DateRange];
  } | null;
  semestral?: {
    semestresEscolares: [DateRange, DateRange];
    semestresLetivos: [DateRange, DateRange];
  } | null;
}

export interface FeriadoNacional {
  date: string;
  label: string;
  movel?: boolean;
}

export interface FeriadoMunicipal {
  date: string;
  label: string;
}

export interface SabadoLetivo {
  date: string;
  tipo: 'mobilizacao' | 'compor_calendario';
}

export interface EventoEscolar {
  date: string;
  tags: EventTag[];
  /** Ids de MarcadorPersonalizado aplicados a este dia. */
  marcadores?: string[];
}

/** Marcador de dia criado pelo usuário (além dos tipos fixos em EventTag) — ex.: "Reunião de
 * Pais". Definido uma vez no cenário e pode ser aplicado a qualquer dia; aparece na legenda
 * (tela e impressão) assim que estiver em uso em pelo menos um dia. */
export interface MarcadorPersonalizado {
  id: string;
  symbol: string;
  label: string;
}

export interface DayOverride {
  date: string;
  dayType?: DayType;
}

export interface Correspondencia {
  date: string;
  correspondeA: Weekday;
}

export interface EscolaInfo {
  nome: string;
  endereco: string;
  telefone: string;
  email: string;
  atosAutorizativos: string;
  tituloCalendario: string;
  /** Data URL (base64) do logo enviado pelo usuário, exibido no cabeçalho da impressão. */
  logoDataUrl: string;
}

export interface Scenario {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  year: number;
  regime: Regime;
  resolucaoMeta: ResolucaoMeta;
  periods: Periods;
  diasEscolares: DateRange[];
  recessos: DateRange[];
  feriadosNacionais: FeriadoNacional[];
  feriadosMunicipais: FeriadoMunicipal[];
  sabadosLetivos: SabadoLetivo[];
  eventos: EventoEscolar[];
  overrides: DayOverride[];
  correspondencias: Correspondencia[];
  observacoes: string;
  /** Opcional para não quebrar cenários salvos antes deste campo existir. */
  marcadoresPersonalizados?: MarcadorPersonalizado[];
  /** Opcional para não quebrar cenários salvos antes deste campo existir. */
  escola?: EscolaInfo;
}

export type ScenarioSummary = Pick<Scenario, 'id' | 'name' | 'year' | 'regime'> & { updatedAt: string };

export const EVENT_TAG_LABELS: Record<EventTag, string> = {
  conselho_classe: 'Conselho de Classe (extraturno)',
  reuniao_colegiado: 'Reunião do Colegiado Escolar',
  assembleia_prestacao_contas: 'Assembleia de Prestação de Contas',
  censo_escolar: 'Dia Nacional do Censo Escolar',
  estudos_independentes: 'Estudos Independentes de Recuperação',
  mobilizacao_familias: 'Sábado Letivo — Mobilização das Famílias',
};

/** Sigla/símbolo sobreposto ao número do dia na impressão, conforme o modelo oficial de calendário. */
export const EVENT_TAG_SYMBOLS: Record<EventTag, string> = {
  conselho_classe: 'C',
  reuniao_colegiado: '@',
  assembleia_prestacao_contas: '&',
  censo_escolar: 'CE',
  estudos_independentes: '♪',
  mobilizacao_familias: '*',
};

/** Cor do símbolo na impressão, conforme o modelo oficial (aferido no PDF de referência). */
export const EVENT_TAG_SYMBOL_COLORS: Record<EventTag, 'red' | 'black'> = {
  conselho_classe: 'red',
  reuniao_colegiado: 'black',
  assembleia_prestacao_contas: 'red',
  censo_escolar: 'red',
  estudos_independentes: 'black',
  mobilizacao_familias: 'black',
};

/** Tipos de dia cujo fundo (na tela e na impressão) é escuro o bastante para exigir texto branco. */
export const DARK_DAY_TYPES = new Set<DayType>(['feriado_nacional', 'feriado_municipal', 'sabado_letivo', 'paralisacao']);

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira',
};

export const DAY_TYPE_LABELS: Record<DayType, string> = {
  letivo: 'Dia letivo',
  dia_escolar: 'Dia Escolar',
  recesso: 'Recesso escolar',
  ferias: 'Férias escolares',
  feriado_nacional: 'Feriado nacional',
  feriado_municipal: 'Feriado municipal',
  sabado_letivo: 'Sábado letivo',
  paralisacao: 'Paralisação (dia não letivo)',
  nao_letivo: 'Não letivo',
};

export function blankEscolaInfo(): EscolaInfo {
  return { nome: '', endereco: '', telefone: '', email: '', atosAutorizativos: '', tituloCalendario: '', logoDataUrl: '' };
}

export function blankScenario(
  name: string,
  year: number,
  regime: Regime,
  divisaoPeriodica: 'bimestre' | 'trimestre' = 'trimestre',
): Scenario {
  return {
    id: '',
    name,
    createdAt: '',
    updatedAt: '',
    year,
    regime,
    resolucaoMeta: { numero: '', data: '' },
    escola: blankEscolaInfo(),
    periods: {
      ferias: { start: '', end: '' },
      anual: regime === 'anual' ? {
        anoLetivo: { start: '', end: '' },
        divisaoPeriodica,
        trimestres: Array.from({ length: divisaoPeriodica === 'bimestre' ? 4 : 3 }, () => ({ start: '', end: '' })),
        semestresEscolares: [{ start: '', end: '' }, { start: '', end: '' }],
      } : null,
      semestral: regime === 'semestral' ? {
        semestresEscolares: [{ start: '', end: '' }, { start: '', end: '' }],
        semestresLetivos: [{ start: '', end: '' }, { start: '', end: '' }],
      } : null,
    },
    diasEscolares: [],
    recessos: [],
    feriadosNacionais: [],
    feriadosMunicipais: [],
    sabadosLetivos: [],
    eventos: [],
    overrides: [],
    correspondencias: [],
    observacoes: '',
    marcadoresPersonalizados: [],
  };
}
