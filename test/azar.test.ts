import { describe, expect, it } from 'vitest';
import { Azar, semillaDe } from '../src/sim/azar.js';

describe('Azar', () => {
  it('repite la secuencia con la misma semilla', () => {
    const [a, b] = [new Azar(7), new Azar(7)];
    expect(Array.from({ length: 50 }, () => a.num())).toEqual(Array.from({ length: 50 }, () => b.num()));
  });
  it('se queda dentro de los límites y los alcanza', () => {
    const z = new Azar(semillaDe('límites'));
    const xs = Array.from({ length: 2000 }, () => z.entero(3, 6));
    expect(new Set(xs)).toEqual(new Set([3, 4, 5, 6]));
  });
});
