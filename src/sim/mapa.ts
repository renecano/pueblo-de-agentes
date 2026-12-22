export type LugarId =
  | 'casa-loma' | 'escuela' | 'iglesia' | 'palacio' | 'clinica' | 'milpa'
  | 'panaderia' | 'fonda' | 'plaza' | 'radio' | 'taller' | 'casa-azul'
  | 'casa-rosa' | 'casa-amarilla' | 'cantina' | 'mercado' | 'casa-verde' | 'lago';

export interface Lugar {
  id: LugarId;
  nombre: string;
  /** Con preposición: «en la fonda». */
  en: string;
  x: number;
  /** Altura de la calle a la que da la puerta. */
  y: number;
  ancho: number;
  casa?: true;
}

export const ANCHO = 1230;
export const ALTO = 850;
export const CALLES_Y = [250, 520, 790] as const;
/** Callejones que conectan las tres calles. */
export const CALLES_X = [187, 392, 668, 850, 1040] as const;

const L = (id: LugarId, nombre: string, en: string, x: number, fila: 0 | 1 | 2, ancho: number, casa?: true): Lugar =>
  ({ id, nombre, en, x, y: CALLES_Y[fila], ancho, ...(casa && { casa }) });

export const LUGARES: Record<LugarId, Lugar> = {
  'casa-loma': L('casa-loma', 'Casa de la loma', 'en la casa de la loma', 98, 0, 124, true),
  escuela: L('escuela', 'Escuela', 'en la escuela', 290, 0, 164),
  iglesia: L('iglesia', 'Iglesia', 'en la iglesia', 530, 0, 210),
  palacio: L('palacio', 'Palacio municipal', 'en el palacio municipal', 760, 0, 150),
  clinica: L('clinica', 'Clínica', 'en la clínica', 945, 0, 142),
  milpa: L('milpa', 'Milpa', 'en la milpa', 1132, 0, 160),
  panaderia: L('panaderia', 'Panadería', 'en la panadería', 98, 1, 130),
  fonda: L('fonda', 'Fonda', 'en la fonda', 290, 1, 160),
  plaza: L('plaza', 'Plaza', 'en la plaza', 530, 1, 230),
  radio: L('radio', 'Radio Nunca', 'en la radio', 760, 1, 136),
  taller: L('taller', 'Taller', 'en el taller', 945, 1, 150),
  'casa-azul': L('casa-azul', 'Casa azul', 'en la casa azul', 1132, 1, 130, true),
  'casa-rosa': L('casa-rosa', 'Casa rosa', 'en la casa rosa', 98, 2, 124, true),
  'casa-amarilla': L('casa-amarilla', 'Casa amarilla', 'en la casa amarilla', 290, 2, 140, true),
  cantina: L('cantina', 'Cantina', 'en la cantina', 530, 2, 180),
  mercado: L('mercado', 'Mercado', 'en el mercado', 760, 2, 160),
  'casa-verde': L('casa-verde', 'Casa verde', 'en la casa verde', 945, 2, 130, true),
  lago: L('lago', 'Lago', 'en el lago', 1132, 2, 170),
};

export interface Punto { x: number; y: number }

/** Lugares donde se para la gente frente a cada edificio, del centro hacia afuera. */
export function sitio(lugar: LugarId, n: number): Punto {
  const l = LUGARES[lugar];
  const col = n % 5;
  const fila = Math.floor(n / 5);
  const dx = [0, -1, 1, -2, 2][col]! * 32 + (fila % 2) * 16;
  return { x: l.x + dx, y: l.y + 4 + (fila % 3) * 17 };
}

/** Camino por las calles: sale a la suya, toma el callejón que menos rodea y llega. */
export function ruta(de: Punto, filaDe: number, a: Punto, filaA: number): Punto[] {
  const y1 = CALLES_Y[filaDe]! + 12;
  const y2 = CALLES_Y[filaA]! + 12;
  if (filaDe === filaA) return [{ x: de.x, y: y1 }, { x: a.x, y: y1 }, a];
  let mejor: number = CALLES_X[0];
  let costo = Infinity;
  for (const c of CALLES_X) {
    const k = Math.abs(de.x - c) + Math.abs(a.x - c);
    if (k < costo) { costo = k; mejor = c; }
  }
  return [{ x: de.x, y: y1 }, { x: mejor, y: y1 }, { x: mejor, y: y2 }, { x: a.x, y: y2 }, a];
}

export const filaDe = (l: LugarId) => CALLES_Y.indexOf(LUGARES[l].y as (typeof CALLES_Y)[number]);
