import { describe, expect, it } from 'vitest';
import { MS_POR_TEMPORADA, ORIGEN, TICKS_POR_DIA, diaDe, horaDe, momentoEn, semanaDe, tickDe } from '../src/sim/tiempo.js';
import { Reloj, leerMomento } from '../src/ui/reloj.js';

describe('tiempo', () => {
  it('una temporada dura 24 horas exactas', () => {
    expect(MS_POR_TEMPORADA).toBe(24 * 3600 * 1000);
  });
  it('cambia de temporada en el instante justo', () => {
    expect(momentoEn(ORIGEN)).toEqual({ temporada: 1, tick: 0, fraccion: 0 });
    expect(momentoEn(ORIGEN + MS_POR_TEMPORADA - 1).temporada).toBe(1);
    expect(momentoEn(ORIGEN + MS_POR_TEMPORADA)).toEqual({ temporada: 2, tick: 0, fraccion: 0 });
  });
  it('el día va de 06:00 a 23:58 y la noche se salta', () => {
    expect(horaDe(0)).toBe('06:00');
    expect(horaDe(TICKS_POR_DIA - 1)).toBe('23:58');
    expect(horaDe(TICKS_POR_DIA)).toBe('06:00');
    expect(diaDe(TICKS_POR_DIA)).toBe(2);
    expect(horaDe(tickDe(3, 14))).toBe('14:00');
    expect([semanaDe(1), semanaDe(7), semanaDe(8)]).toEqual(['lunes', 'domingo', 'lunes']);
  });
});

describe('Reloj', () => {
  const ahora = ORIGEN + 3_600_000;
  it('repite un momento pasado y vuelve al vivo', () => {
    const r = new Reloj(() => ahora);
    expect(r.irA(1, 500)).toBe(true);
    expect(r.repite).toBe(true);
    expect(r.momento()).toMatchObject({ temporada: 1, tick: 500 });
    r.volver();
    expect(r.momento().tick).toBe(1800);
  });
  it('no deja ver el futuro ni momentos imposibles', () => {
    const r = new Reloj(() => ahora);
    for (const [t, k] of [[1, 1801], [2, 0], [0, 5], [1, -1], [1, 99999]] as const) expect(r.irA(t, k)).toBe(false);
    expect(r.repite).toBe(false);
  });
  it('lee solo enlaces bien formados', () => {
    expect(leerMomento('2.14500')).toEqual([2, 14500]);
    for (const s of [null, '', '2', '2.', 'a.b', '1.2.3', '-1.5']) expect(leerMomento(s)).toBeNull();
  });
});
