/**
 * Cada cuántos días hay una escena escrita por Claude. Es el tope de gasto por diseño:
 * una temporada tiene 80 días, así que con 8 hay a lo más 9 escenas distintas cada 24 horas,
 * sin importar cuánta gente mire.
 */
export const DIAS_ENTRE_ESCENAS = 8;

/** El último día con escena que ya terminó, o 0 si todavía no hay. */
export function diaConEscena(hoy: number): number {
  return Math.floor((hoy - 1) / DIAS_ENTRE_ESCENAS) * DIAS_ENTRE_ESCENAS;
}
