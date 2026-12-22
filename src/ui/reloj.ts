import { MS_POR_TICK, MS_POR_TEMPORADA, ORIGEN, TICKS_POR_TEMPORADA, momentoEn, type Momento } from '../sim/tiempo.js';

/** La hora del pueblo. En vivo sigue al reloj; en repetición arranca en otro punto y avanza igual. */
export class Reloj {
  private desfase = 0;
  private salto: number | null = null;

  constructor(private readonly ahora: () => number = Date.now) {}

  /** Corrige un reloj de computadora mal puesto con la hora del servidor. */
  async sincronizar(url: string): Promise<void> {
    try {
      const antes = this.ahora();
      const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      const fecha = Date.parse(r.headers.get('date') ?? '');
      const d = fecha + 500 - (antes + this.ahora()) / 2;
      if (Number.isFinite(d) && Math.abs(d) > 5000) this.desfase = d;
    } catch { /* Sin red se usa el reloj local. */ }
  }
  private vivo(): number {
    return this.ahora() + this.desfase;
  }
  get repite(): boolean {
    return this.salto !== null;
  }
  momento(): Momento {
    if (this.salto !== null && this.salto <= 0) this.salto = null;
    return momentoEn(this.vivo() - (this.salto ?? 0));
  }
  /** Viaja a un momento ya ocurrido. Devuelve false si es del futuro. */
  irA(temporada: number, tick: number): boolean {
    if (!Number.isInteger(temporada) || !Number.isInteger(tick) || temporada < 1 || tick < 0 || tick >= TICKS_POR_TEMPORADA) return false;
    const atras = this.vivo() - (ORIGEN + (temporada - 1) * MS_POR_TEMPORADA + tick * MS_POR_TICK);
    if (atras < 0) return false;
    this.salto = atras;
    return true;
  }
  volver(): void {
    this.salto = null;
  }
}

/** «2.14500» → temporada 2, tick 14500. */
export function leerMomento(s: string | null): [number, number] | null {
  const m = /^(\d{1,5})\.(\d{1,5})$/.exec(s ?? '');
  return m ? [Number(m[1]), Number(m[2])] : null;
}
