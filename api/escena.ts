import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { ELENCO, type AgenteId } from '../src/sim/elenco.js';
import { DIAS_ENTRE_ESCENAS } from '../src/sim/escena.js';
import { LUGARES } from '../src/sim/mapa.js';
import { Mundo } from '../src/sim/mundo.js';
import { DIAS_POR_TEMPORADA, TICKS_POR_DIA, diaDe, horaDe, momentoEn } from '../src/sim/tiempo.js';
import type { Platica } from '../src/sim/tipos.js';

/*
 * GET /api/escena?temporada=N&dia=D
 *
 * Reescribe con Claude la plática más fuerte de un día ya terminado. Está apagada salvo que
 * existan ESCENAS_CON_MODELO=1 y ANTHROPIC_API_KEY. El servidor vuelve a simular el pueblo:
 * nada de lo que mande el navegador llega al modelo.
 */

export interface Escena {
  titulo: string;
  lineas: { de: AgenteId; texto: string }[];
}

const json = (cuerpo: unknown, status: number, cache = 'no-store') =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

/** Solo se acepta la forma exacta que usa la página: cualquier otra se saltaría la caché. */
export function leerPedido(url: string, ahora: number): { temporada: number; dia: number } | null {
  const m = /^\?temporada=([1-9]\d{0,4})&dia=([1-9]\d?)$/.exec(new URL(url).search);
  if (!m) return null;
  const temporada = Number(m[1]);
  const dia = Number(m[2]);
  const hoy = momentoEn(ahora);
  const valido = temporada === hoy.temporada && dia % DIAS_ENTRE_ESCENAS === 0 && dia < diaDe(hoy.tick) && dia < DIAS_POR_TEMPORADA;
  return valido ? { temporada, dia } : null;
}

export function materia(p: Platica): string {
  const [a, b] = [ELENCO[p.a]!, ELENCO[p.b]!];
  return [
    `Lugar y hora: ${LUGARES[p.lugar].en}, ${horaDe(p.tick)}.`,
    ...[a, b].map((x) => `${x.id}: ${x.completo}, ${x.edad} años, ${x.oficio}. ${x.retrato} Quiere: ${x.meta.toLowerCase()}. Suele decir «${x.muletilla}».`),
    ...p.contexto,
    `Qué pasó: ${p.resumen}.`,
    'Diálogo original:',
    ...p.lineas.map((l) => `${ELENCO[l.de]!.id}: ${l.texto}`),
  ].join('\n');
}

const SISTEMA = `Escribes escenas breves para San Nunca, un pueblo mexicano simulado con humor seco y cariño por sus habitantes.
Recibes una plática que ya ocurrió y la reescribes con más vida.
Conserva quién habla, qué motivo tiene cada quien y cómo termina: el resultado ya cambió la simulación y no puede ser otro. No inventes hechos sobre otros vecinos.
Escribe en español de México, entre 6 y 8 líneas de diálogo de menos de 160 caracteres, sin acotaciones ni groserías. El título tiene menos de 50 caracteres y no revela el final.`;

type Cliente = Pick<Anthropic, 'beta'>;

export async function escribir(cliente: Cliente, p: Platica): Promise<Escena> {
  const ids = [ELENCO[p.a]!.id, ELENCO[p.b]!.id] as [AgenteId, AgenteId];
  const Forma = z.object({
    titulo: z.string(),
    lineas: z.array(z.object({ de: z.enum(ids), texto: z.string() })),
  });
  const r = await cliente.beta.messages.parse({
    model: process.env.MODELO_ESCENAS || 'claude-opus-5-6',
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SISTEMA,
    messages: [{ role: 'user', content: materia(p) }],
    output_config: { effort: 'low', format: betaZodOutputFormat(Forma) },
  });
  const e = r.parsed_output;
  if (r.stop_reason !== 'end_turn' || !e || e.lineas.length < 2) throw new Error(`Escena inservible: ${r.stop_reason}`);
  return { titulo: e.titulo.slice(0, 80), lineas: e.lineas.slice(0, 10).map((l) => ({ de: l.de, texto: l.texto.slice(0, 240) })) };
}

/** Pedidos simultáneos de la misma escena comparten una sola llamada. */
const hechas = new Map<string, Promise<Escena>>();

export async function responder(req: Request, cliente: () => Cliente, ahora = Date.now()): Promise<Response> {
  if (process.env.ESCENAS_CON_MODELO !== '1' || !process.env.ANTHROPIC_API_KEY) return json({ error: 'Las escenas con Claude están apagadas.' }, 503);
  const pedido = leerPedido(req.url, ahora);
  if (!pedido) return json({ error: 'Ese día no tiene escena.' }, 404);
  const clave = `${pedido.temporada}.${pedido.dia}`;
  try {
    let e = hechas.get(clave);
    if (!e) {
      const p = new Mundo(pedido.temporada).hasta(pedido.dia * TICKS_POR_DIA).escenas[pedido.dia];
      if (!p) return json({ error: 'Ese día no pasó nada digno de contarse.' }, 404);
      e = escribir(cliente(), p);
      hechas.set(clave, e);
      e.catch(() => hechas.delete(clave));
      if (hechas.size > 50) hechas.delete(hechas.keys().next().value!);
    }
    return json(await e, 200, 'public, max-age=3600, s-maxage=86400');
  } catch (err) {
    console.error('escena', clave, err instanceof Error ? err.message : err);
    // Un minuto de caché en el error evita reintentar con cada visita.
    return json({ error: 'No se pudo escribir la escena.' }, 502, 'public, s-maxage=60');
  }
}

export function GET(req: Request): Promise<Response> {
  return responder(req, () => new Anthropic({ timeout: 45_000, maxRetries: 1 }));
}
