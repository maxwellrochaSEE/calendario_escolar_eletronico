import { addDays, toISODate } from './dateUtils';

/** Algoritmo Anonymous Gregorian (Meeus/Jones/Butcher) para a data da Páscoa no calendário gregoriano. */
export function computeEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = março, 4 = abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

export interface MovableDates {
  pascoa: string;
  sextaFeiraSanta: string;
  carnavalSabado: string; // sábado de carnaval (sugestão de início do recesso)
  carnavalTerca: string;
  quartaDeCinzas: string;
}

/** Datas móveis derivadas da Páscoa, usadas como sugestão inicial editável pelo usuário. */
export function computeMovableDates(year: number): MovableDates {
  const pascoa = computeEaster(year);
  return {
    pascoa: toISODate(pascoa),
    sextaFeiraSanta: toISODate(addDays(pascoa, -2)),
    carnavalSabado: toISODate(addDays(pascoa, -48)),
    carnavalTerca: toISODate(addDays(pascoa, -47)),
    quartaDeCinzas: toISODate(addDays(pascoa, -46)),
  };
}
