/**
 * Cuánto se queda la gente y si vuelve, sin saber quién es.
 *
 * Vercel recibe solo una etiqueta con forma de página, como «/permanencia/5-min». La fecha de la
 * última visita vive en el navegador de cada quien y nunca se envía. El plan gratuito de Vercel no
 * incluye eventos propios, y por eso cada marca viaja como una vista de página.
 */
export const MARCAS_MIN = [1, 5, 15, 30] as const;
const PAUSA_MS = 30 * 60_000;
const DIA_MS = 86_400_000;
const CLAVE = 'san-nunca:visita';

export interface Visita {
  /** Última señal de vida, en milisegundos. */
  ultima: number;
  /** Segundos con la página a la vista en esta visita. */
  segundos: number;
}

/** Etiqueta de llegada, o null si es la misma visita de hace un momento. */
export function etiquetaDeLlegada(previa: Visita | null, ahora: number): string | null {
  if (!previa) return '/visita/primera';
  const pausa = ahora - previa.ultima;
  if (pausa < PAUSA_MS) return null;
  if (pausa < DIA_MS) return '/visita/regresa-antes-de-1-dia';
  if (pausa < 7 * DIA_MS) return '/visita/regresa-en-1-a-7-dias';
  return '/visita/regresa-despues-de-7-dias';
}

export class Medidor {
  private visita: Visita;

  constructor(
    private readonly enviar: (etiqueta: string) => void,
    private readonly caja: Pick<Storage, 'getItem' | 'setItem'>,
    ahora: number,
  ) {
    const previa = this.leer();
    const llegada = etiquetaDeLlegada(previa, ahora);
    this.visita = { ultima: ahora, segundos: llegada ? 0 : previa!.segundos };
    if (llegada) enviar(llegada);
    this.guardar();
  }

  /** Se llama cada segundo. Solo cuenta el tiempo con la página a la vista. */
  latido(ahora: number, visible: boolean): void {
    if (!visible) return;
    const pausa = ahora - this.visita.ultima;
    // Volvió a una pestaña que dejó abierta: es otra visita.
    const llegada = etiquetaDeLlegada(this.visita, ahora);
    if (llegada) {
      this.visita = { ultima: ahora, segundos: 0 };
      this.enviar(llegada);
      return this.guardar();
    }
    const antes = this.visita.segundos;
    // Un salto largo es una pestaña escondida o una computadora dormida, no alguien mirando.
    const suma = pausa > 0 && pausa < 5000 ? pausa / 1000 : 0;
    this.visita = { ultima: ahora, segundos: antes + suma };
    for (const m of MARCAS_MIN) if (antes < m * 60 && this.visita.segundos >= m * 60) this.enviar(`/permanencia/${m}-min`);
    if (Math.floor(antes / 5) !== Math.floor(this.visita.segundos / 5)) this.guardar();
  }

  guardar(): void {
    try { this.caja.setItem(CLAVE, JSON.stringify(this.visita)); } catch { /* Sin almacenamiento, cada carga cuenta como primera. */ }
  }
  private leer(): Visita | null {
    try {
      const v = JSON.parse(this.caja.getItem(CLAVE) ?? 'null') as Visita | null;
      return v && Number.isFinite(v.ultima) && Number.isFinite(v.segundos) ? v : null;
    } catch { return null; }
  }
}
