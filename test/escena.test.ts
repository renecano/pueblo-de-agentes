import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leerPedido, materia, responder } from '../api/escena.js';
import { diaConEscena } from '../src/sim/escena.js';
import { Mundo } from '../src/sim/mundo.js';
import { MS_POR_TEMPORADA, MS_POR_TICK, ORIGEN, TICKS_POR_DIA } from '../src/sim/tiempo.js';

const dia = (temporada: number, d: number) => ORIGEN + (temporada - 1) * MS_POR_TEMPORADA + (d - 1) * TICKS_POR_DIA * MS_POR_TICK + 1000;
const url = (q: string) => `https://pueblo.test/api/escena${q}`;

/** Doble del cliente: ninguna prueba llama al modelo. */
function doble(salida: { stop_reason: string; parsed_output: unknown }) {
  const parse = vi.fn(async (_: unknown) => salida);
  return { parse, cliente: () => ({ beta: { messages: { parse } } }) as never };
}
const buena = (t: number, d: number) => {
  const p = new Mundo(t).hasta(d * TICKS_POR_DIA).escenas[d]!;
  const m = new Mundo(t);
  return { stop_reason: 'end_turn', parsed_output: { titulo: 'Prueba', lineas: [p.a, p.b].map((i) => ({ de: m.persona(i).id, texto: 'Hola.' })) } };
};

beforeEach(() => {
  vi.stubEnv('ESCENAS_CON_MODELO', '1');
  vi.stubEnv('ANTHROPIC_API_KEY', 'prueba');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe('qué días tienen escena', () => {
  it('solo días ya terminados', () => {
    expect([1, 8, 9, 16, 17].map(diaConEscena)).toEqual([0, 0, 8, 8, 16]);
  });
  it('rechaza el futuro, otras temporadas, días sin escena y parámetros de más', () => {
    const ahora = dia(2, 20);
    expect(leerPedido(url('?temporada=2&dia=16'), ahora)).toEqual({ temporada: 2, dia: 16 });
    for (const q of ['', '?temporada=2&dia=24', '?temporada=1&dia=16', '?temporada=3&dia=8', '?temporada=2&dia=15', '?temporada=2&dia=16&x=1', '?dia=16&temporada=2', '?temporada=02&dia=16', '?temporada=2&dia=0'])
      expect(leerPedido(url(q), ahora), q).toBeNull();
  });
});

describe('GET /api/escena', () => {
  it('apagada no llama al modelo aunque haya llave', async () => {
    vi.stubEnv('ESCENAS_CON_MODELO', '');
    const { parse, cliente } = doble(buena(2, 8));
    expect((await responder(new Request(url('?temporada=2&dia=8')), cliente, dia(2, 10))).status).toBe(503);
    expect(parse).not.toHaveBeenCalled();
  });
  it('muchas visitas a la vez pagan una sola llamada', async () => {
    const { parse, cliente } = doble(buena(3, 8));
    const rs = await Promise.all(Array.from({ length: 6 }, () => responder(new Request(url('?temporada=3&dia=8')), cliente, dia(3, 10))));
    expect(rs.map((r) => r.status)).toEqual([200, 200, 200, 200, 200, 200]);
    expect(rs[0]!.headers.get('cache-control')).toContain('s-maxage=86400');
    expect(parse).toHaveBeenCalledTimes(1);
  });
  it('un rechazo o una respuesta cortada no se guarda como escena', async () => {
    const mala = doble({ stop_reason: 'refusal', parsed_output: null });
    const r = await responder(new Request(url('?temporada=4&dia=8')), mala.cliente, dia(4, 10));
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('refusal');
    const bien = doble(buena(4, 8));
    expect((await responder(new Request(url('?temporada=4&dia=8')), bien.cliente, dia(4, 10))).status).toBe(200);
  });
  it('le da al modelo lo que pasó, con los dos personajes', () => {
    const p = new Mundo(2).hasta(8 * TICKS_POR_DIA).escenas[8]!;
    const t = materia(p);
    expect(t).toContain(`Qué pasó: ${p.resumen}.`);
    expect(t).not.toMatch(/undefined|NaN/);
  });
});
