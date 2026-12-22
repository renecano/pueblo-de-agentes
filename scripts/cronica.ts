/** Imprime la crónica de una temporada: npm run cronica -- [temporada] [días] */
import { Mundo } from '../src/sim/mundo.js';
import { TICKS_POR_DIA, diaDe, horaDe } from '../src/sim/tiempo.js';

const [temporada = 1, dias = 10] = process.argv.slice(2).map(Number);
const m = new Mundo(temporada);
const t0 = performance.now();
let ultimo = -1;
const n: Record<string, number> = {};
const vistos = new Set<number>();
for (let t = 0; t < dias * TICKS_POR_DIA; t++) {
  m.paso();
  for (const p of m.platicas.values()) if (!vistos.has(p.id)) { vistos.add(p.id); n[p.tipo] = (n[p.tipo] ?? 0) + 1; }
  for (const s of m.sucesos.slice(-6)) if (s.id > ultimo) { ultimo = s.id; if (s.peso >= 5) console.log(`Día ${diaDe(s.tick)} ${horaDe(s.tick)}  ${s.texto}`); }
}
const etapas: Record<string, number> = {};
for (const c of m.conflictos) etapas[c.etapa] = (etapas[c.etapa] ?? 0) + 1;
console.log('\nPláticas:', n, '\nConflictos:', etapas, '\nHechos:', m.hechos.length, 'Huella:', m.huella(), `${Math.round(performance.now() - t0)} ms`);
