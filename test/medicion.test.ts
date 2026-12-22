import { describe, expect, it } from 'vitest';
import { Medidor, etiquetaDeLlegada } from '../src/ui/medicion.js';

const MIN = 60_000;
const DIA = 24 * 60 * MIN;
const caja = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
/** Mira la página de corrido, un latido por segundo. */
const mirar = (m: Medidor, desde: number, segundos: number, visible = true) => {
  for (let s = 1; s <= segundos; s++) m.latido(desde + s * 1000, visible);
  return desde + segundos * 1000;
};

describe('llegadas', () => {
  it('distingue la primera visita, la recarga y los regresos', () => {
    const v = { ultima: 0, segundos: 10 };
    expect(etiquetaDeLlegada(null, 0)).toBe('/visita/primera');
    expect(etiquetaDeLlegada(v, 5 * MIN)).toBeNull();
    expect(etiquetaDeLlegada(v, 40 * MIN)).toBe('/visita/regresa-antes-de-1-dia');
    expect(etiquetaDeLlegada(v, 2 * DIA)).toBe('/visita/regresa-en-1-a-7-dias');
    expect(etiquetaDeLlegada(v, 9 * DIA)).toBe('/visita/regresa-despues-de-7-dias');
  });
});

describe('Medidor', () => {
  it('marca cada permanencia una sola vez', () => {
    const e: string[] = [];
    mirar(new Medidor((x) => e.push(x), caja(), 0), 0, 31 * 60);
    expect(e).toEqual(['/visita/primera', '/permanencia/1-min', '/permanencia/5-min', '/permanencia/15-min', '/permanencia/30-min']);
  });
  it('no cuenta el tiempo con la pestaña escondida', () => {
    const e: string[] = [];
    const m = new Medidor((x) => e.push(x), caja(), 0);
    let t = mirar(m, 0, 30);
    t = mirar(m, t, 600, false);
    mirar(m, t, 25);
    expect(e).toEqual(['/visita/primera']);
  });
  it('una recarga sigue la misma visita y no repite marcas', () => {
    const e: string[] = [];
    const c = caja();
    const m = new Medidor((x) => e.push(x), c, 0);
    const t = mirar(m, 0, 70);
    m.guardar();
    mirar(new Medidor((x) => e.push(x), c, t + 2000), t + 2000, 60);
    expect(e).toEqual(['/visita/primera', '/permanencia/1-min']);
  });
  it('volver a una pestaña abandonada empieza otra visita', () => {
    const e: string[] = [];
    const m = new Medidor((x) => e.push(x), caja(), 0);
    mirar(m, 0, 20);
    mirar(m, 2 * DIA, 61);
    expect(e).toEqual(['/visita/primera', '/visita/regresa-en-1-a-7-dias', '/permanencia/1-min']);
  });
  it('sobrevive a un almacenamiento roto', () => {
    const e: string[] = [];
    const rota = { getItem: () => '{mal', setItem: () => { throw new Error('lleno'); } };
    expect(() => mirar(new Medidor((x) => e.push(x), rota, 0), 0, 6)).not.toThrow();
    expect(e).toEqual(['/visita/primera']);
  });
});
