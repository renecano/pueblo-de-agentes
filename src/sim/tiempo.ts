/**
 * El pueblo no vive en un servidor: su estado es función de (temporada, tick).
 * Todos los navegadores calculan lo mismo a la misma hora.
 */
export const MS_POR_TICK = 2000;
export const MIN_POR_TICK = 2;
/** La noche (de 00:00 a 06:00) se salta. Un día dura 540 ticks, 18 minutos reales. */
export const AMANECE = 6 * 60;
export const TICKS_POR_DIA = (24 * 60 - AMANECE) / MIN_POR_TICK;
export const DIAS_POR_TEMPORADA = 80;
export const TICKS_POR_TEMPORADA = TICKS_POR_DIA * DIAS_POR_TEMPORADA;
export const MS_POR_TEMPORADA = TICKS_POR_TEMPORADA * MS_POR_TICK;
/** Temporada 1: 21 de diciembre de 2026, 00:00 en el centro de México. */
export const ORIGEN = Date.UTC(2026, 11, 21, 6);

export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const;

export interface Momento {
  temporada: number;
  tick: number;
  /** Avance dentro del tick, de 0 a 1, para animar entre dos estados. */
  fraccion: number;
}

export function momentoEn(ms: number): Momento {
  const t = ms - ORIGEN;
  const temporada = Math.floor(t / MS_POR_TEMPORADA) + 1;
  const dentro = t - (temporada - 1) * MS_POR_TEMPORADA;
  const tick = Math.floor(dentro / MS_POR_TICK);
  return { temporada, tick, fraccion: dentro / MS_POR_TICK - tick };
}

export const diaDe = (tick: number) => Math.floor(tick / TICKS_POR_DIA) + 1;
export const minutoDe = (tick: number) => AMANECE + (tick % TICKS_POR_DIA) * MIN_POR_TICK;
export const semanaDe = (dia: number) => DIAS_SEMANA[(dia - 1) % 7]!;
export const horaDe = (tick: number) => {
  const m = minutoDe(tick);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const tickDe = (dia: number, hora: number) =>
  (dia - 1) * TICKS_POR_DIA + Math.round((hora * 60 - AMANECE) / MIN_POR_TICK);
