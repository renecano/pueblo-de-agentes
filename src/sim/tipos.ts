import type { LugarId, Punto } from './mapa.js';

export type TipoHecho =
  | 'desaire' | 'favor' | 'robo' | 'falta' | 'quemon' | 'pleito' | 'paces' | 'noviazgo' | 'rechazo' | 'truene' | 'deuda' | 'acusacion';

/** Algo que pasó. Los agentes no lo ven aquí: solo lo saben si está en su memoria. */
export interface Hecho {
  id: number;
  tick: number;
  tipo: TipoHecho;
  sujeto: number;
  objeto: number;
  /** En tercera persona, sin punto final. */
  texto: string;
  /** La misma frase dicha a la cara del afectado. */
  aTi: string;
  peso: number;
  /** De -1 a 1: qué tan mal o bien queda el sujeto. */
  valor: number;
}

export interface Recuerdo {
  hecho: number;
  tick: number;
  /** Quién se lo contó; -1 si lo vivió o lo vio. */
  fuente: number;
  /** Cuánto se ha inflado de boca en boca: 0, 1 o 2. */
  exag: number;
  /** A quiénes ya se lo contó, un bit por agente. */
  contado: number;
}

export type Intencion =
  | { tipo: 'reclamar'; con: number; conflicto: number; hecho: number; desde: number }
  | { tipo: 'disculparse'; con: number; conflicto: number; desde: number }
  | { tipo: 'mediar'; con: number; conflicto: number; desde: number }
  | { tipo: 'pagar'; con: number; deuda: number; desde: number }
  | { tipo: 'declararse'; con: number; desde: number };

export interface Cita {
  desde: number;
  lugar: LugarId;
  actividad: string;
}

export interface Relacion {
  /** De -100 a 100. */
  afecto: number;
  platicas: number;
  ultima: number;
}

export interface Agente {
  i: number;
  pos: Punto;
  antes: Punto;
  camino: Punto[];
  lugar: LugarId;
  destino: LugarId | null;
  sitio: number;
  dentro: boolean;
  actividad: string;
  agenda: Cita[];
  turno: number;
  animo: number;
  dinero: number;
  relaciones: Relacion[];
  recuerdos: Recuerdo[];
  intenciones: Intencion[];
  platica: number;
  amor: number;
  pareja: number;
  reflexion: string;
}

export type TipoPlatica =
  | 'charla' | 'chisme' | 'revelacion' | 'prestamo' | 'pago' | 'reclamo' | 'disculpa' | 'mediacion' | 'coqueteo' | 'declaracion';

export interface Platica {
  id: number;
  tick: number;
  fin: number;
  lugar: LugarId;
  a: number;
  b: number;
  tipo: TipoPlatica;
  lineas: { de: number; texto: string }[];
  peso: number;
  resumen: string;
  /** Lo que cada quien traía en la cabeza al empezar. */
  contexto: string[];
  alTerminar: (() => void) | null;
}

export type Etapa = 'tensión' | 'pleito' | 'guerra' | 'resuelto';

export interface Conflicto {
  id: number;
  /** El agraviado. */
  a: number;
  b: number;
  causa: string;
  etapa: Etapa;
  calor: number;
  inicio: number;
  ultimo: number;
  hecho: number;
  hitos: { tick: number; texto: string }[];
}

export interface Deuda {
  id: number;
  de: number;
  a: number;
  monto: number;
  vence: number;
  estado: 'viva' | 'vencida' | 'pagada';
}

export interface Suceso {
  id: number;
  tick: number;
  texto: string;
  peso: number;
  quienes: number[];
  lugar: LugarId | null;
  platica: number;
}
