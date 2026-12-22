import { beforeAll, describe, expect, it } from 'vitest';
import { ELENCO, INDICE } from '../src/sim/elenco.js';
import { ALTO, ANCHO, CALLES_X, CALLES_Y, LUGARES } from '../src/sim/mapa.js';
import { Mundo } from '../src/sim/mundo.js';
import { SEMILLAS } from '../src/sim/semillas.js';
import { DIAS_POR_TEMPORADA, TICKS_POR_DIA, TICKS_POR_TEMPORADA } from '../src/sim/tiempo.js';
import { ponerAlDia } from '../src/ui/resumen.js';

describe('determinismo', () => {
  it('dos pueblos de la misma temporada son idénticos', () => {
    expect(new Mundo(3).hasta(6000).huella()).toBe(new Mundo(3).hasta(6000).huella());
  });
  it('llegar de golpe o paso a paso da lo mismo', () => {
    const a = new Mundo(4);
    for (let t = 0; t <= 5000; t += 137) a.hasta(t);
    expect(a.hasta(5000).huella()).toBe(new Mundo(4).hasta(5000).huella());
  });
  it('cada temporada cuenta otra historia', () => {
    expect(new Mundo(1).hasta(3000).huella()).not.toBe(new Mundo(2).hasta(3000).huella());
  });
});

describe('el elenco', () => {
  it('tiene entre 15 y 20 agentes con casa, trabajo y rasgos válidos', () => {
    expect(ELENCO.length).toBeGreaterThanOrEqual(15);
    expect(ELENCO.length).toBeLessThanOrEqual(20);
    for (const p of ELENCO) {
      expect(LUGARES[p.casa].casa).toBe(true);
      expect(LUGARES[p.trabajo].casa).toBeUndefined();
      for (const r of Object.values(p.rasgos)) expect(r >= 0 && r <= 1).toBe(true);
    }
  });
  it('ninguna chispa tiene al mismo agente en los dos lados', () => {
    for (const s of SEMILLAS) expect(s.sujeto).not.toBe(s.objeto);
  });
});

describe.each([1, 2, 3, 11, 40])('temporada %i completa', (n) => {
  let m: Mundo;
  const tipos = new Map<string, number>();
  const fallas: string[] = [];

  beforeAll(() => {
    m = new Mundo(n);
    const vistas = new Set<number>();
    while (m.tick < TICKS_POR_TEMPORADA) {
      m.paso();
      for (const p of m.platicas.values()) {
        if (vistas.has(p.id)) continue;
        vistas.add(p.id);
        tipos.set(p.tipo, (tipos.get(p.tipo) ?? 0) + 1);
        const [a, b] = [m.agentes[p.a]!, m.agentes[p.b]!];
        if (p.a === p.b) fallas.push('habla con su sombra');
        if (a.lugar !== b.lugar || a.dentro || b.dentro) fallas.push(`plática a distancia en ${m.tick}`);
        for (const l of p.lineas) if (/undefined|NaN|\ba el [A-Z]|\bde el [A-Z]|\.\.$/.test(l.texto)) fallas.push(l.texto);
      }
      for (const a of m.agentes) {
        const { x, y } = a.pos;
        if (!(x >= 0 && x <= ANCHO && y >= 0 && y <= ALTO)) fallas.push(`${a.i} se salió del mapa`);
        if (a.camino.length > 0) {
          const enCalle = CALLES_Y.some((c) => y >= c - 2 && y <= c + 45) || CALLES_X.some((c) => Math.abs(x - c) < 1);
          if (!enCalle) fallas.push(`${a.i} atraviesa paredes en ${x},${y}`);
        }
        if (a.dinero < 0) fallas.push(`${a.i} tiene dinero negativo`);
        if (a.platica >= 0 && !m.platicas.has(a.platica)) fallas.push('plática fantasma');
      }
    }
  });

  it('no rompe ninguna regla física', () => expect([...new Set(fallas)].slice(0, 5)).toEqual([]));

  it('pasa de todo: chismes, préstamos, reclamos, perdones y declaraciones', () => {
    for (const t of ['charla', 'chisme', 'revelacion', 'prestamo', 'pago', 'reclamo', 'disculpa', 'mediacion', 'coqueteo', 'declaracion'])
      expect(tipos.get(t) ?? 0, t).toBeGreaterThan(0);
  });

  it('hay drama sin que el pueblo se vuelva una guerra permanente', () => {
    expect(m.conflictos.length).toBeGreaterThan(25);
    expect(m.conflictos.filter((c) => c.etapa === 'resuelto').length / m.conflictos.length).toBeGreaterThan(0.6);
    expect(m.conflictos.filter((c) => c.etapa === 'guerra').length).toBeLessThan(15);
    const conEscena = m.escenas.filter(Boolean).length;
    expect(conEscena).toBeGreaterThan(DIAS_POR_TEMPORADA * 0.9);
  });

  it('las parejas son de dos y nunca incluyen al párroco', () => {
    for (const a of m.agentes) if (a.pareja >= 0) expect(m.agentes[a.pareja]!.pareja).toBe(a.i);
    expect(m.agentes[INDICE.julian]!.pareja).toBe(-1);
  });

  it('los sucesos se leen bien', () => {
    for (const s of m.sucesos) expect(s.texto).not.toMatch(/undefined|NaN|\b(a|de) el [A-Z]|\.\.$/);
  });
});

describe('la memoria', () => {
  it('nadie reclama algo que no sabe', () => {
    const m = new Mundo(5);
    while (m.tick < TICKS_POR_DIA * 30) {
      m.paso();
      for (const a of m.agentes)
        for (const n of a.intenciones) {
          if (n.tipo !== 'reclamar') continue;
          const h = m.hechos[n.hecho]!;
          expect(h.tick).toBeLessThanOrEqual(m.tick);
          expect(h.sujeto === n.con || h.objeto === n.con).toBe(true);
          // Le tocaba a él, salvo los celos, que son por alguien más.
          if (h.tipo !== 'noviazgo') expect(h.objeto).toBe(a.i);
        }
    }
  });
  it('un recuerdo contado por alguien nombra a quien lo contó, y esa persona lo sabía', () => {
    const m = new Mundo(6).hasta(TICKS_POR_DIA * 4);
    const contados = m.agentes.flatMap((a) => a.recuerdos.filter((r) => r.fuente >= 0).map((r) => ({ a, r })));
    expect(contados.length).toBeGreaterThan(5);
    for (const { a, r } of contados) {
      expect(r.fuente).not.toBe(a.i);
      expect(m.sabe(m.agentes[r.fuente]!, r.hecho)).toBe(true);
    }
  });
  it('no crece sin límite', () => {
    const m = new Mundo(7).hasta(TICKS_POR_DIA * 60);
    for (const a of m.agentes) expect(a.recuerdos.length).toBeLessThanOrEqual(32);
    expect(m.platicas.size).toBeLessThan(200);
    expect(m.sucesos.length).toBeLessThan(1600);
  });
});

describe('el resumen de llegada', () => {
  const m = new Mundo(1).hasta(TICKS_POR_DIA * 20);
  it('a quien vuelve le cuenta lo que se perdió', () => {
    const r = ponerAlDia(m, TICKS_POR_DIA * 10);
    expect(r.titulo).toBe('Mientras no estabas');
    expect(r.lineas.length).toBeGreaterThan(0);
  });
  it('a quien llega por primera vez, o acaba de irse, le explica cómo están las cosas', () => {
    expect(ponerAlDia(m, null).titulo).toBe('Para ponerte al día');
    expect(ponerAlDia(m, m.tick - 5).titulo).toBe('Para ponerte al día');
  });
});
