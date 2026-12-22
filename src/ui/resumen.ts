import type { Mundo } from '../sim/mundo.js';
import { TICKS_POR_DIA } from '../sim/tiempo.js';

/** Lo que alguien debe saber al llegar: lo más fuerte desde su última visita, o cómo están las cosas hoy. */
export function ponerAlDia(m: Mundo, visto: number | null): { titulo: string; lineas: string[] } {
  if (visto !== null && m.tick - visto > TICKS_POR_DIA / 2) {
    const lineas = m.sucesos
      .filter((s) => s.tick > visto && s.peso >= 6)
      .sort((a, b) => b.peso - a.peso || b.tick - a.tick)
      .slice(0, 4)
      .sort((a, b) => a.tick - b.tick)
      .map((s) => s.texto);
    if (lineas.length) return { titulo: 'Mientras no estabas', lineas };
  }
  const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const lineas = m.conflictos
    .filter((c) => c.etapa !== 'resuelto')
    .sort((a, b) => b.calor - a.calor)
    .slice(0, 2)
    .map((c) => `${mayus(m.nombre(c.a))} está en ${c.etapa} con ${m.nombre(c.b)}, ${c.causa}.`);
  const novio = m.agentes.find((a) => a.pareja > a.i);
  if (novio) lineas.push(`${mayus(m.nombre(novio.i))} y ${m.nombre(novio.pareja)} andan juntos.`);
  const enamorado = m.agentes.find((a) => a.amor >= 0 && a.pareja < 0);
  if (enamorado) lineas.push(`A ${m.nombre(enamorado.i)} le gusta ${m.nombre(enamorado.amor)}, y todavía no se lo dice.`.replace(/^A el /, 'Al '));
  if (!lineas.length) lineas.push('Por ahora todos se llevan bien. No suele durar.');
  return { titulo: 'Para ponerte al día', lineas };
}
