import type { DateRange, Weekday } from '../types';

const WEEKDAY_ORDER: Weekday[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];

/** Converte um Date (UTC) para AAAA-MM-DD, sem depender do fuso local. */
export function toISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Faz parse de uma data AAAA-MM-DD como meio-dia UTC (evita bugs de fuso ao redor da virada do dia). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

/** 0 = domingo ... 6 = sábado (UTC). */
export function weekdayIndex(date: Date): number {
  return date.getUTCDay();
}

export function weekdayIndexOfISO(iso: string): number {
  return weekdayIndex(parseISODate(iso));
}

export const FULL_WEEKDAY_NAMES = [
  'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado',
];

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** Mapeia índice 1..5 (segunda..sexta) para o tipo Weekday; undefined para fins de semana. */
export function weekdayFromIndex(index: number): Weekday | undefined {
  return WEEKDAY_ORDER[index - 1];
}

export function isWeekday(iso: string): boolean {
  const idx = weekdayIndexOfISO(iso);
  return idx >= 1 && idx <= 5;
}

export function isSaturday(iso: string): boolean {
  return weekdayIndexOfISO(iso) === 6;
}

export function* datesInRange(range: DateRange): Generator<string> {
  const start = parseISODate(range.start);
  const end = parseISODate(range.end);
  for (let d = start; d.getTime() <= end.getTime(); d = addDays(d, 1)) {
    yield toISODate(d);
  }
}

export function isDateInRange(iso: string, range: DateRange): boolean {
  return iso >= range.start && iso <= range.end;
}

export function isDateInAnyRange(iso: string, ranges: DateRange[]): boolean {
  return ranges.some((r) => isDateInRange(iso, r));
}

/** Formata AAAA-MM-DD como DD/MM. */
export function formatDDMM(iso: string): string {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

/** Formata AAAA-MM-DD como DD/MM/AAAA. */
export function formatDDMMYYYY(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Formata um timestamp ISO (ex.: "updatedAt", em UTC) como data e hora local, no padrão
 * DD/MM/AAAA às HH:MM — usado para registrar o momento exato da última edição do documento. */
export function formatDateTimeBR(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  const datePart = date.toLocaleDateString('pt-BR');
  const timePart = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${datePart} às ${timePart}`;
}

export { WEEKDAY_ORDER };
