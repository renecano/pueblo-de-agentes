import { Azar, semillaDe } from './azar.js';
import * as D from './dialogos.js';
import { ELENCO, INDICE, type Persona } from './elenco.js';
import { LUGARES, filaDe, ruta, sitio, type LugarId, type Punto } from './mapa.js';
import { BOTIN, SEMILLAS } from './semillas.js';
import { TICKS_POR_DIA, diaDe, tickDe } from './tiempo.js';
import type { Agente, Cita, Conflicto, Deuda, Hecho, Intencion, Platica, Suceso, TipoHecho, TipoPlatica } from './tipos.js';

/** Se cambia cuando una regla nueva altera la historia: dos versiones no cuentan el mismo pueblo. */
export const VERSION_REGLAS = 1;

const N = ELENCO.length;
const PASO = 34;
const TICKS_POR_LINEA = 3;
const MAX_PLATICAS = 4;
const MAX_RECUERDOS = 32;
const ENFRIAR = 100;
const JULIAN = INDICE.julian;

const tope = (n: number, min: number, max: number) => (n < min ? min : n > max ? max : n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «el Licenciado Paz», «la Doctora Ferrer», «Beto». */
export function elNombre(p: Persona): string {
  return /^(Licenciado|Padre|Doctora|Maestra)/.test(p.nombre) ? `${p.genero === 'f' ? 'la' : 'el'} ${p.nombre}` : p.nombre;
}
const contraer = (s: string) => s.replace(/\b(a|de) el (?=[A-Z])/g, (_, p: string) => (p === 'a' ? 'al ' : 'del '));

export class Mundo {
  readonly azar: Azar;
  tick = 0;
  agentes: Agente[];
  hechos: Hecho[] = [];
  platicas = new Map<number, Platica>();
  conflictos: Conflicto[] = [];
  deudas: Deuda[] = [];
  sucesos: Suceso[] = [];
  /** La plática de más peso de cada día; índice = día. */
  escenas: (Platica | undefined)[] = [];
  private nPlatica = 0;
  private nSuceso = 0;
  private semillaUsada = new Map<number, number>();
  /** Robo → a quién culpa el dueño. */
  private sospechas = new Map<number, number>();
  private ultimoRobo = new Map<LugarId, number>();
  private porResolver: { tick: number; hecho: number; cosa: string }[] = [];

  constructor(readonly temporada: number) {
    this.azar = new Azar(semillaDe(`san-nunca/${VERSION_REGLAS}/${temporada}`));
    this.agentes = ELENCO.map((p, i) => {
      const l = LUGARES[p.casa];
      const pos = { x: l.x, y: l.y };
      return {
        i, pos, antes: pos, camino: [], lugar: p.casa, destino: null, sitio: 0, dentro: true, actividad: 'duerme',
        agenda: [], turno: 0, animo: 20, dinero: 40 + p.sueldo, relaciones: [], recuerdos: [], intenciones: [],
        platica: -1, amor: -1, pareja: -1, reflexion: `Hoy empieza algo. ${p.meta}.`,
      };
    });
    for (const a of this.agentes)
      for (let j = 0; j < N; j++) {
        const cerca = ELENCO[a.i]!.casa === ELENCO[j]!.casa || ELENCO[a.i]!.trabajo === ELENCO[j]!.trabajo;
        a.relaciones.push({ afecto: j === a.i ? 0 : this.azar.entero(-18, 30) + (cerca ? 12 : 0), platicas: 0, ultima: -ENFRIAR });
      }
  }

  hasta(tick: number): this {
    while (this.tick < tick) this.paso();
    return this;
  }

  paso(): void {
    if (this.tick % TICKS_POR_DIA === 0) this.amanecer();
    this.tick++;
    for (const a of this.agentes) {
      a.antes = a.pos;
      if (a.platica >= 0) continue;
      if (a.camino.length) this.caminar(a);
      else {
        const sig = a.agenda[a.turno + 1];
        if (sig && this.tick >= sig.desde) {
          a.turno++;
          this.ir(a, sig);
        }
      }
    }
    for (const p of [...this.platicas.values()]) if (p.alTerminar && this.tick >= p.fin) this.cerrar(p);
    this.encuentros();
    this.tentaciones();
    for (const r of this.porResolver.filter((x) => x.tick === this.tick)) this.descubrirRobo(r.hecho, r.cosa);
  }

  persona(i: number): Persona {
    return ELENCO[i]!;
  }
  nombre(i: number): string {
    return elNombre(ELENCO[i]!);
  }

  // ───────────────────────── Memoria

  private hecho(tipo: TipoHecho, sujeto: number, objeto: number, peso: number, valor: number, texto: string, aTi = texto): Hecho {
    const h: Hecho = { id: this.hechos.length, tick: this.tick, tipo, sujeto, objeto, peso, valor, texto: contraer(texto), aTi: contraer(aTi) };
    this.hechos.push(h);
    return h;
  }

  sabe(a: Agente, hecho: number): boolean {
    return a.recuerdos.some((r) => r.hecho === hecho);
  }

  /** Un hecho entra en la memoria de un agente, y le cambia lo que siente por quien lo hizo. */
  private recordar(i: number, h: Hecho, fuente: number, exag = 0): void {
    const a = this.agentes[i]!;
    if (this.sabe(a, h.id)) return;
    a.recuerdos.push({ hecho: h.id, tick: this.tick, fuente, exag, contado: 0 });
    if (a.recuerdos.length > MAX_RECUERDOS) {
      // Se olvida lo más leve y lo más viejo.
      let peor = 0;
      let min = Infinity;
      a.recuerdos.forEach((r, k) => {
        const v = this.hechos[r.hecho]!.peso - (this.tick - r.tick) / TICKS_POR_DIA;
        if (v < min) { min = v; peor = k; }
      });
      a.recuerdos.splice(peor, 1);
    }
    if (h.sujeto === i) return;
    const suyo = h.objeto === i;
    const fe = fuente < 0 ? 1 : 0.5 + this.rel(i, fuente) / 250;
    this.querer(i, h.sujeto, h.valor * h.peso * (suyo ? 3 : 0.9) * fe * (1 + exag * 0.25));
    if (suyo) a.animo = tope(a.animo + h.valor * h.peso * 4, -100, 100);
    if (suyo && h.valor < 0) {
      if (h.tipo === 'robo') this.saberLadron(a, h);
      else if (h.tipo === 'desaire' || h.tipo === 'quemon')
        this.agraviar(i, h.sujeto, h, h.tipo === 'quemon' ? 'por andar repitiendo lo que no le tocaba' : this.porque(h));
    }
    // Enterarse de que tu amor anda con alguien más.
    if (h.tipo === 'noviazgo' && a.amor >= 0 && (h.sujeto === a.amor || h.objeto === a.amor)) {
      const rival = h.sujeto === a.amor ? h.objeto : h.sujeto;
      if (rival !== i) {
        a.animo = tope(a.animo - 35, -100, 100);
        this.agraviar(i, rival, h, `por celos: quería a ${this.nombre(a.amor)}`);
        a.amor = -1;
      }
    }
  }

  private presenciar(lugar: LugarId, h: Hecho, prob = 1): number[] {
    const vio: number[] = [];
    for (const a of this.agentes)
      if (a.lugar === lugar && !a.dentro && !a.destino && a.i !== h.sujeto && this.azar.suerte(prob)) {
        this.recordar(a.i, h, -1);
        vio.push(a.i);
      }
    return vio;
  }

  rel(i: number, j: number): number {
    return this.agentes[i]!.relaciones[j]!.afecto;
  }
  private querer(i: number, j: number, d: number): void {
    if (i === j) return;
    const r = this.agentes[i]!.relaciones[j]!;
    r.afecto = tope(r.afecto + d, -100, 100);
  }

  /** «porque dijo que…», sin repetir quién. */
  private porque(h: Hecho): string {
    const quien = `${this.nombre(h.sujeto)} `;
    return `porque ${h.texto.startsWith(quien) ? h.texto.slice(quien.length) : h.texto}`;
  }

  // ───────────────────────── Conflictos

  conflictoEntre(i: number, j: number): Conflicto | undefined {
    return this.conflictos.find((c) => c.etapa !== 'resuelto' && ((c.a === i && c.b === j) || (c.a === j && c.b === i)));
  }

  private agraviar(i: number, contra: number, h: Hecho, causa: string): void {
    this.querer(i, contra, -12);
    let c = this.conflictoEntre(i, contra);
    if (c) {
      c.calor = tope(c.calor + 15, 0, 100);
      c.ultimo = this.tick;
      c.hitos.push({ tick: this.tick, texto: h.tipo === 'falta' ? `Ahora también: ${h.texto}.` : `${cap(this.nombre(i))} se enteró de algo más: ${h.texto}.` });
    } else {
      c = { id: this.conflictos.length, a: i, b: contra, causa: contraer(causa), etapa: 'tensión', calor: 20 + h.peso * 3, inicio: this.tick, ultimo: this.tick, hecho: h.id, hitos: [] };
      c.hitos.push({ tick: this.tick, texto: contraer(`${cap(this.nombre(i))} quedó sentid${this.persona(i).genero === 'f' ? 'a' : 'o'} con ${this.nombre(contra)}.`) });
      this.conflictos.push(c);
      this.suceso(`${cap(this.nombre(i))} trae algo contra ${this.nombre(contra)}, ${c.causa}.`, 5, [i, contra], null);
    }
    this.pretender(i, { tipo: 'reclamar', con: contra, conflicto: c.id, hecho: h.id, desde: this.tick });
  }

  private pretender(i: number, n: Intencion): void {
    const a = this.agentes[i]!;
    if (a.intenciones.some((x) => x.tipo === n.tipo && x.con === n.con)) return;
    a.intenciones.push(n);
  }
  private soltar(i: number, n: Intencion): void {
    const a = this.agentes[i]!;
    a.intenciones = a.intenciones.filter((x) => x !== n);
  }

  private resolver(c: Conflicto, texto: string): void {
    c.etapa = 'resuelto';
    c.ultimo = this.tick;
    c.hitos.push({ tick: this.tick, texto });
    for (const a of this.agentes)
      a.intenciones = a.intenciones.filter((n) => !('conflicto' in n) || n.conflicto !== c.id);
    this.querer(c.a, c.b, 28);
    this.querer(c.b, c.a, 28);
  }

  private suceso(texto: string, peso: number, quienes: number[], lugar: LugarId | null, platica = -1): void {
    this.sucesos.push({ id: this.nSuceso++, tick: this.tick, texto: contraer(texto), peso, quienes, lugar, platica });
    if (this.sucesos.length > 1500) this.sucesos = this.sucesos.filter((s) => s.peso >= 5 || s.tick > this.tick - TICKS_POR_DIA * 2);
  }

  // ───────────────────────── El día

  private amanecer(): void {
    const dia = diaDe(this.tick);
    const semana = (dia - 1) % 7;
    // La noche no se ve: lo que quedó a medias termina y todos amanecen en su casa.
    for (const p of [...this.platicas.values()]) if (p.alTerminar) this.cerrar(p);
    for (const a of this.agentes) {
      const p = this.persona(a.i);
      const l = LUGARES[p.casa];
      Object.assign(a, { pos: { x: l.x, y: l.y }, camino: [], lugar: p.casa, destino: null, dentro: true });
      a.antes = a.pos;
      if (dia > 1) this.reflexionar(a, p);
      a.dinero += Math.round((semana === 0 ? 0 : p.sueldo) * 0.5) - this.azar.entero(14, 52);
      if (a.dinero < 0) a.dinero = 0;
      a.dinero = Math.min(a.dinero, 900);
      a.animo = a.animo * 0.7 + 6;
      for (const r of a.relaciones) r.afecto *= 0.975;
      a.intenciones = a.intenciones.filter((n) => this.tick - n.desde < TICKS_POR_DIA * 6);
      this.enamorarse(a, p);
    }
    for (const d of this.deudas) this.revisarDeuda(d);
    for (const c of this.conflictos) this.madurar(c);
    for (const a of this.agentes) this.planear(a, dia, semana);
    for (const a of this.agentes) this.buscar(a);
    for (const a of this.agentes) this.ir(a, a.agenda[(a.turno = 0)]!);
    this.sembrar(dia);
    if (semana === 5) this.suceso('Hoy hay baile en la plaza, a las ocho.', 5, [], 'plaza');
    if (semana === 6) this.suceso('Domingo de tianguis: medio pueblo va al mercado.', 4, [], 'mercado');
    // Las pláticas viejas se olvidan, salvo la escena de cada día.
    for (const [id, p] of this.platicas) if (p.fin < this.tick - TICKS_POR_DIA) this.platicas.delete(id);
  }

  private reflexionar(a: Agente, p: Persona): void {
    let mejor: Hecho | null = null;
    for (const r of a.recuerdos) {
      const h = this.hechos[r.hecho]!;
      if (r.tick > this.tick - TICKS_POR_DIA && h.sujeto !== a.i && h.peso > (mejor?.peso ?? 0)) mejor = h;
    }
    a.reflexion = contraer(D.reflexion(this.azar, mejor && this.nombre(mejor.sujeto), mejor?.valor ?? 0, p.meta));
    // Pensarlo de noche lo vuelve opinión.
    if (mejor) this.querer(a.i, mejor.sujeto, mejor.valor * 3);
  }

  private enamorarse(a: Agente, p: Persona): void {
    if (!p.soltero || a.pareja >= 0) return;
    if (a.amor < 0) {
      let mejor = -1;
      for (let j = 0; j < N; j++) {
        const q = this.persona(j);
        if (j === a.i || !q.soltero || Math.abs(q.edad - p.edad) > 14 || this.rel(a.i, j) < 34) continue;
        if (mejor < 0 || this.rel(a.i, j) > this.rel(a.i, mejor)) mejor = j;
      }
      if (mejor >= 0 && this.azar.suerte(0.1)) a.amor = mejor;
    } else if (this.rel(a.i, a.amor) < 10) a.amor = -1;
    else if (this.rel(a.i, a.amor) > 46 && this.azar.suerte(0.3)) this.pretender(a.i, { tipo: 'declararse', con: a.amor, desde: this.tick });
  }

  private revisarDeuda(d: Deuda): void {
    if (d.estado === 'pagada') return;
    const de = this.agentes[d.de]!;
    const p = this.persona(d.de);
    if (de.dinero >= d.monto + 15 && this.azar.suerte(p.rasgos.honrado * 0.7))
      this.pretender(d.de, { tipo: 'pagar', con: d.a, deuda: d.id, desde: this.tick });
    if (d.estado === 'viva' && this.tick > d.vence) {
      d.estado = 'vencida';
      const h = this.hecho('deuda', d.de, d.a, 5, -0.8, `${this.nombre(d.de)} le quedó a deber ${d.monto} pesos a ${this.nombre(d.a)}`, `${this.nombre(d.de)} te quedó a deber ${d.monto} pesos`);
      this.recordar(d.a, h, -1);
      this.agraviar(d.a, d.de, h, `por ${d.monto} pesos que no volvieron`);
    }
  }

  private madurar(c: Conflicto): void {
    if (c.etapa === 'resuelto') return;
    const quieto = this.tick - c.ultimo;
    if (c.etapa === 'tensión') {
      c.calor -= 5;
      if (c.calor <= 0 || quieto > TICKS_POR_DIA * 7) this.resolver(c, 'Se fue enfriando solo.');
    } else if (c.etapa === 'pleito') {
      if (quieto >= TICKS_POR_DIA && this.azar.suerte(0.5)) this.pretender(c.a, { tipo: 'reclamar', con: c.b, conflicto: c.id, hecho: c.hecho, desde: this.tick });
      if (quieto > TICKS_POR_DIA * 4) this.pretender(c.b, { tipo: 'disculparse', con: c.a, conflicto: c.id, desde: this.tick });
    } else if (c.a !== JULIAN && c.b !== JULIAN && quieto >= TICKS_POR_DIA) {
      const terco = this.persona(c.a).rasgos.orgulloso > this.persona(c.b).rasgos.orgulloso ? c.b : c.a;
      this.pretender(JULIAN, { tipo: 'mediar', con: terco, conflicto: c.id, desde: this.tick });
    }
  }

  private planear(a: Agente, dia: number, semana: number): void {
    const z = this.azar;
    const p = this.persona(a.i);
    const [entra, sale] = p.horario;
    const citas: Cita[] = [{ desde: tickDe(dia, 6), lugar: p.casa, actividad: 'desayuna' }];
    const poner = (hora: number, lugar: LugarId, actividad: string) => {
      const desde = tickDe(dia, hora) + z.entero(0, 9);
      if (desde > citas.at(-1)!.desde + 12) citas.push({ desde, lugar, actividad });
    };
    const paseo = (h: number) => {
      const l = z.suerte(0.3) ? 'plaza' : z.de(p.gusto);
      poner(h, l, l === 'cantina' ? 'se toma algo' : l === 'fonda' ? 'come' : 'pasa el rato');
    };
    const domingo = semana === 6;
    if (entra > 9) paseo(8.5);
    if (domingo) {
      poner(9, 'iglesia', 'va a misa');
      poner(10.5, 'mercado', 'recorre el tianguis');
      paseo(13.5);
      if (sale > 18) poner(16, p.trabajo, 'trabaja');
      else paseo(16);
    } else {
      poner(entra, p.trabajo, 'trabaja');
      if (entra <= 13 && sale > 15 && p.trabajo !== 'fonda' && z.suerte(0.35 + p.rasgos.sociable * 0.4)) {
        poner(14, 'fonda', 'come');
        poner(15.2, p.trabajo, 'trabaja');
      }
      if (sale < 20) paseo(sale);
      if (sale < 17) paseo(sale + 2.4);
    }
    const duerme = 21 + p.rasgos.sociable * 1.6;
    if (semana === 5) {
      poner(19.8, 'plaza', 'baila');
      poner(Math.max(duerme, 22.4), p.casa, 'duerme');
    } else {
      if (sale < 19) paseo(19);
      poner(Math.max(duerme, sale), p.casa, 'duerme');
    }
    a.agenda = citas;
  }

  /** Quien trae un pendiente con alguien acomoda su tarde para encontrárselo. */
  private buscar(a: Agente): void {
    const n = a.intenciones[0];
    if (!n) return;
    const otro = this.agentes[n.con]!.agenda;
    for (let k = 1; k < a.agenda.length - 1; k++) {
      const c = a.agenda[k]!;
      if (c.actividad === 'trabaja') continue;
      const alla = [...otro].reverse().find((x) => x.desde <= c.desde + 25);
      if (!alla || LUGARES[alla.lugar].casa) continue;
      a.agenda[k] = { desde: c.desde, lugar: alla.lugar, actividad: contraer(`busca a ${this.nombre(n.con)}`) };
    }
  }

  private sembrar(dia: number): void {
    const n = this.azar.suerte(0.45) ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const libres = SEMILLAS.map((_, i) => i).filter((i) => dia - (this.semillaUsada.get(i) ?? -99) > 16);
      if (!libres.length) return;
      const i = this.azar.de(libres);
      this.semillaUsada.set(i, dia);
      const s = SEMILLAS[i]!;
      const h = this.hecho(s.tipo, INDICE[s.sujeto], INDICE[s.objeto], s.peso, s.tipo === 'favor' ? 0.8 : -0.8, s.texto, s.aTi);
      this.recordar(h.sujeto, h, -1);
      if (s.tipo === 'favor') this.recordar(h.objeto, h, -1);
      // Lo supo quien trabaja ahí, o quien pasaba. El afectado se entera cuando alguien se lo cuenta.
      const cerca = this.agentes.filter((a) => a.i !== h.sujeto && a.i !== h.objeto && a.agenda.some((c) => c.lugar === s.lugar));
      for (const a of cerca) if (this.azar.suerte(0.4)) this.recordar(a.i, h, -1);
      this.suceso(`${cap(s.texto)}.`, 4, [h.sujeto, h.objeto], s.lugar);
    }
  }

  // ───────────────────────── Moverse

  private ir(a: Agente, c: Cita): void {
    a.actividad = c.actividad;
    if (c.lugar === a.lugar && !a.destino) {
      a.dentro = !!LUGARES[c.lugar].casa;
      return;
    }
    const ocupados = new Set(this.agentes.filter((o) => o !== a && (o.destino ?? o.lugar) === c.lugar && !o.dentro).map((o) => o.sitio));
    let s = 0;
    while (ocupados.has(s)) s++;
    const fila = filaDe(a.lugar);
    a.sitio = s;
    a.destino = c.lugar;
    a.dentro = false;
    a.camino = ruta(a.pos, fila, LUGARES[c.lugar].casa ? { x: LUGARES[c.lugar].x, y: LUGARES[c.lugar].y } : sitio(c.lugar, s), filaDe(c.lugar));
  }

  private caminar(a: Agente): void {
    let queda = PASO;
    let { x, y } = a.pos;
    while (queda > 0 && a.camino.length) {
      const m: Punto = a.camino[0]!;
      const dx = m.x - x;
      const dy = m.y - y;
      // sqrt es exacto en todos los motores; hypot no.
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= queda) {
        x = m.x; y = m.y; queda -= d;
        a.camino.shift();
      } else {
        x += (dx / d) * queda; y += (dy / d) * queda; queda = 0;
      }
    }
    a.pos = { x, y };
    if (!a.camino.length && a.destino) {
      a.lugar = a.destino;
      a.destino = null;
      a.dentro = !!LUGARES[a.lugar].casa;
    }
  }

  // ───────────────────────── Hablar

  private libre(a: Agente): boolean {
    return a.platica < 0 && !a.destino && !a.dentro;
  }

  private encuentros(): void {
    let activas = 0;
    for (const a of this.agentes) if (a.platica >= 0) activas++;
    if (activas / 2 >= MAX_PLATICAS) return;
    const z = this.azar;
    for (const a of this.agentes) {
      if (!this.libre(a)) continue;
      const n = a.intenciones.find((x) => this.libre(this.agentes[x.con]!) && this.agentes[x.con]!.lugar === a.lugar);
      if (n && this.tick - a.relaciones[n.con]!.ultima > 25) {
        if (z.suerte(0.25)) { this.cumplir(a, n); return; }
        continue;
      }
      if (!z.suerte(0.02 + this.persona(a.i).rasgos.sociable * 0.05)) continue;
      const cerca = this.agentes.filter((b) => b !== a && b.lugar === a.lugar && this.libre(b) && this.tick - a.relaciones[b.i]!.ultima > ENFRIAR && this.conflictoEntre(a.i, b.i)?.etapa !== 'guerra');
      if (!cerca.length) continue;
      this.conversar(a, z.de(cerca));
      return;
    }
  }

  private abrir(a: Agente, b: Agente, tipo: TipoPlatica, lineas: ['a' | 'b', string][], peso: number, resumen: string, alTerminar: () => void, extra: string[] = []): void {
    const contexto = [
      ...extra,
      `${this.persona(a.i).nombre} siente por ${this.persona(b.i).nombre}: ${Math.round(this.rel(a.i, b.i))} de 100; al revés: ${Math.round(this.rel(b.i, a.i))}.`,
      `${this.persona(a.i).nombre} pensó al amanecer: «${a.reflexion}»`,
      `${this.persona(b.i).nombre} pensó al amanecer: «${b.reflexion}»`,
    ];
    const p: Platica = {
      id: this.nPlatica++, tick: this.tick, fin: this.tick + lineas.length * TICKS_POR_LINEA + 1, lugar: a.lugar, a: a.i, b: b.i, tipo,
      lineas: lineas.map(([q, texto]) => ({ de: q === 'a' ? a.i : b.i, texto: contraer(texto) })), peso, resumen: contraer(resumen), contexto, alTerminar,
    };
    this.platicas.set(p.id, p);
    a.platica = b.platica = p.id;
    for (const [x, y] of [[a, b], [b, a]] as const) {
      x.relaciones[y.i]!.ultima = this.tick;
      x.relaciones[y.i]!.platicas++;
    }
  }

  private cerrar(p: Platica): void {
    const fin = p.alTerminar!;
    p.alTerminar = null;
    this.agentes[p.a]!.platica = -1;
    this.agentes[p.b]!.platica = -1;
    this.suceso(`${cap(p.resumen)}.`, p.peso, [p.a, p.b], p.lugar, p.id);
    fin();
    const d = diaDe(p.tick);
    if (p.peso >= 3 && p.peso > (this.escenas[d]?.peso ?? 0)) this.escenas[d] = p;
  }

  private conversar(a: Agente, b: Agente): void {
    const z = this.azar;
    const pa = this.persona(a.i);
    const pb = this.persona(b.i);
    const A = this.nombre(a.i);
    const B = this.nombre(b.i);
    if (a.dinero < 38 && !this.deudas.some((d) => d.de === a.i && d.estado !== 'pagada') && z.suerte(0.7)) return this.pedir(a, b);

    const contable = a.recuerdos
      .map((r) => ({ r, h: this.hechos[r.hecho]! }))
      .filter(({ r, h }) => h.sujeto !== a.i && h.sujeto !== b.i && h.objeto !== a.i && h.peso >= 3 && !(r.contado & (1 << b.i)) && this.tick - h.tick < TICKS_POR_DIA * 5)
      .sort((x, y) => (y.h.objeto === b.i ? 20 : 0) + y.h.peso - ((x.h.objeto === b.i ? 20 : 0) + x.h.peso))[0];
    if (contable && z.suerte(contable.h.objeto === b.i ? 0.25 + pa.rasgos.chismoso * 0.6 + Math.max(0, this.rel(a.i, b.i)) / 200 : 0.12 + pa.rasgos.chismoso * 0.75)) {
      const { r, h } = contable;
      r.contado |= 1 << b.i;
      const yaSabe = this.sabe(b, h.id);
      const exag = tope(r.exag + (z.suerte(pa.rasgos.chismoso * 0.45) ? 1 : 0), 0, 2);
      if (h.objeto === b.i && !yaSabe)
        return this.abrir(a, b, 'revelacion', D.revelacion(z, h.aTi, h.valor < 0), h.valor < 0 ? 5 : 3, `${A} le contó a ${B} algo que le tocaba saber`, () => {
          this.recordar(b.i, h, a.i, exag);
          this.querer(b.i, a.i, 6);
        }, [`Lo que se cuenta: ${h.texto}.`]);
      if (!yaSabe) {
        const cree = z.suerte(0.55 + this.rel(b.i, a.i) / 250 - this.rel(b.i, h.sujeto) / 300);
        return this.abrir(a, b, 'chisme', D.chisme(z, pa, h.texto, exag, cree), 3, `${A} le contó a ${B} que ${h.texto}`, () => {
          if (cree) this.recordar(b.i, h, a.i, exag);
          else this.querer(b.i, a.i, -3);
          if (h.valor < 0 && this.rel(b.i, h.sujeto) > 30 && z.suerte(0.3)) {
            const S = this.nombre(h.sujeto);
            const q = this.hecho('quemon', a.i, h.sujeto, 5, -0.7, `${A} anda contando por ahí lo de ${S}`, `${A} anda contando por ahí lo tuyo`);
            this.recordar(b.i, q, -1);
          }
        }, [`El chisme: ${h.texto}.`]);
      }
    }
    if (a.amor === b.i || a.pareja === b.i) {
      const bien = z.suerte(0.5 + this.rel(b.i, a.i) / 150);
      return this.abrir(a, b, 'coqueteo', D.coqueteo(z, pa, pb, bien), 3, bien ? `${A} hizo reír a ${B}` : `${A} quiso quedar bien con ${B} y no le salió`, () => {
        this.querer(b.i, a.i, bien ? 7 : -3);
        this.querer(a.i, b.i, bien ? 4 : -1);
      });
    }
    const afecto = this.rel(b.i, a.i);
    this.abrir(a, b, 'charla', D.charla(z, pa, pb, afecto), 1, afecto < -20 ? `${A} saludó a ${B} y le contestaron a medias` : `${A} y ${B} platicaron un rato`, () => {
      const afin = 1 - (Math.abs(pa.rasgos.sociable - pb.rasgos.sociable) + Math.abs(pa.rasgos.orgulloso - pb.rasgos.orgulloso));
      const d = afecto < -20 ? -1 : 1.5 + afin * 3;
      this.querer(a.i, b.i, d);
      this.querer(b.i, a.i, d);
      a.animo = tope(a.animo + d, -100, 100);
      b.animo = tope(b.animo + d, -100, 100);
    });
  }

  private pedir(a: Agente, b: Agente): void {
    const z = this.azar;
    const monto = z.entero(4, 12) * 10;
    const si = b.dinero > monto + 30 && z.suerte(0.25 + this.persona(b.i).rasgos.amable * 0.4 + this.rel(b.i, a.i) / 150);
    const [A, B] = [this.nombre(a.i), this.nombre(b.i)];
    this.abrir(a, b, 'prestamo', D.prestamo(z, monto, si), 3, si ? `${B} le prestó ${monto} pesos a ${A}` : `${B} no le quiso prestar a ${A}`, () => {
      if (!si) return this.querer(a.i, b.i, -6);
      a.dinero += monto;
      b.dinero -= monto;
      this.querer(a.i, b.i, 8);
      this.deudas.push({ id: this.deudas.length, de: a.i, a: b.i, monto, vence: this.tick + TICKS_POR_DIA * 3, estado: 'viva' });
    });
  }

  private cumplir(a: Agente, n: Intencion): void {
    const z = this.azar;
    const b = this.agentes[n.con]!;
    const pa = this.persona(a.i);
    const pb = this.persona(b.i);
    const A = this.nombre(a.i);
    const B = this.nombre(b.i);
    this.soltar(a.i, n);

    if (n.tipo === 'pagar') {
      const d = this.deudas[n.deuda]!;
      if (d.estado === 'pagada' || a.dinero < d.monto) return;
      const tarde = d.estado === 'vencida';
      return this.abrir(a, b, 'pago', D.pago(z, d.monto, tarde), tarde ? 4 : 2, `${A} le pagó ${d.monto} pesos a ${B}${tarde ? ', tarde' : ''}`, () => this.saldar(d));
    }

    if (n.tipo === 'declararse') {
      if (a.pareja >= 0) return;
      const si = pb.soltero && b.pareja < 0 && z.suerte(0.15 + this.rel(b.i, a.i) / 90);
      return this.abrir(a, b, 'declaracion', D.declaracion(z, pb, si), 8, si ? `${A} se le declaró a ${B}, y ${B} dijo que sí` : `${A} se le declaró a ${B}, y no fue correspondido`.replace('correspondido', pa.genero === 'f' ? 'correspondida' : 'correspondido'), () => {
        const h = si
          ? this.hecho('noviazgo', a.i, b.i, 7, 0.3, `${A} y ${B} andan juntos`.replace('juntos', pa.genero === 'f' && pb.genero === 'f' ? 'juntas' : 'juntos'))
          : this.hecho('rechazo', b.i, a.i, 6, -0.3, `${B} le dijo que no a ${A}`, `${B} te dijo que no`);
        if (si) {
          a.pareja = b.i; b.pareja = a.i; a.amor = b.i; b.amor = a.i;
          this.querer(a.i, b.i, 25);
          this.querer(b.i, a.i, 25);
          a.animo = b.animo = 90;
        } else {
          a.amor = -1;
          a.animo = -60;
          this.querer(a.i, b.i, -25);
        }
        this.recordar(a.i, h, -1);
        this.recordar(b.i, h, -1);
        this.presenciar(a.lugar, h);
      });
    }

    const c = this.conflictos[n.conflicto]!;
    if (c.etapa === 'resuelto') return;

    if (n.tipo === 'mediar') {
      const otro = c.a === b.i ? c.b : c.a;
      const cede = z.suerte(0.35 + pb.rasgos.amable * 0.4 - pb.rasgos.orgulloso * 0.15);
      return this.abrir(a, b, 'mediacion', D.mediacion(z, pb, this.persona(otro), cede), 5, cede ? `${A} convenció a ${B} de buscar a ${this.nombre(otro)}` : `${A} le habló a ${B} de perdonar, sin suerte`, () => {
        c.ultimo = this.tick;
        c.hitos.push({ tick: this.tick, texto: cede ? contraer(`${cap(A)} medió y ${B} aceptó dar el paso.`) : contraer(`${cap(A)} intentó mediar con ${B}.`) });
        if (cede) this.pretender(b.i, { tipo: 'disculparse', con: otro, conflicto: c.id, desde: this.tick });
      }, [`El pleito viene ${c.causa}.`]);
    }

    if (n.tipo === 'disculparse') {
      const ok = z.suerte(0.45 + pb.rasgos.amable * 0.45 - pb.rasgos.orgulloso * 0.2);
      return this.abrir(a, b, 'disculpa', D.disculpa(z, ok), ok ? 7 : 5, ok ? `${A} y ${B} hicieron las paces` : `${A} pidió perdón y ${B} no se lo dio todavía`, () => {
        if (!ok) {
          c.ultimo = this.tick;
          c.hitos.push({ tick: this.tick, texto: contraer(`${cap(A)} pidió perdón. No alcanzó.`) });
          return;
        }
        this.resolver(c, contraer(`${cap(A)} y ${B} hicieron las paces.`));
        const h = this.hecho('paces', a.i, b.i, 5, 0.6, `${A} y ${B} hicieron las paces`);
        this.recordar(a.i, h, -1);
        this.presenciar(a.lugar, h);
      }, [`El pleito venía ${c.causa}.`]);
    }

    this.reclamar(a, b, c, this.hechos[n.hecho]!);
  }

  private reclamar(a: Agente, b: Agente, c: Conflicto, h: Hecho): void {
    const z = this.azar;
    const pb = this.persona(b.i);
    const pa = this.persona(a.i);
    const A = this.nombre(a.i);
    const B = this.nombre(b.i);
    const falso = h.tipo === 'falta';
    const deuda = this.deudas.find((d) => d.de === b.i && d.a === a.i && d.estado === 'vencida');
    const vuelta = 1 + c.hitos.filter((x) => x.texto.includes('reclam')).length;
    let resp: D.Respuesta;
    if (deuda && b.dinero >= deuda.monto) resp = 'paga';
    else if (!falso && z.suerte(0.1 + pb.rasgos.amable * 0.5 + (1 - pb.rasgos.orgulloso) * 0.35 - c.calor / 250)) resp = 'disculpa';
    else resp = falso || z.suerte(0.5) ? 'niega' : 'ataca';
    const acepta = resp === 'disculpa' && z.suerte(0.35 + pa.rasgos.amable * 0.5 - (vuelta - 1) * 0.1);
    const motivo = deuda ? `Me debes ${deuda.monto} pesos y ya se te pasó el día.`
      : h.tipo === 'robo' || falso ? 'Lo que me falta lo tienes tú.'
      : h.tipo === 'noviazgo' ? 'Sabías lo que yo sentía y te dio igual.'
      : h.tipo === 'quemon' ? 'Andas contando mis cosas por todo el pueblo.'
      : vuelta > 1 ? `Sigo esperando que me expliques esto: «${cap(h.aTi)}».`
      : `Ya me contaron: «${cap(h.aTi)}». ¿Es cierto?`;
    const bien = resp === 'paga' || acepta;
    const publico = !bien && resp !== 'disculpa';
    this.abrir(a, b, 'reclamo', D.reclamo(z, pb, motivo, resp, acepta, vuelta), publico ? (c.etapa === 'pleito' ? 9 : 8) : 6,
      bien ? `${A} le reclamó a ${B} y lo arreglaron` : publico ? `${A} y ${B} se pelearon a gritos ${LUGARES[a.lugar].en}` : `${B} pidió perdón y ${A} no lo aceptó`, () => {
        c.ultimo = this.tick;
        if (resp === 'paga') this.saldar(deuda!);
        if (bien) return this.resolver(c, contraer(`${cap(A)} reclamó y ${B} ${resp === 'paga' ? 'pagó' : 'se disculpó'}.`));
        c.calor = tope(c.calor + (publico ? 28 : 6), 0, 100);
        c.hitos.push({ tick: this.tick, texto: contraer(`${cap(A)} le reclamó a ${B} ${LUGARES[a.lugar].en}. ${resp === 'disculpa' ? 'No aceptó la disculpa.' : resp === 'niega' ? 'Lo negó todo.' : 'Le contestaron peor.'}`) });
        if (!publico) return;
        this.querer(a.i, b.i, -14);
        this.querer(b.i, a.i, falso ? -26 : -14);
        a.animo = tope(a.animo - 30, -100, 100);
        b.animo = tope(b.animo - 30, -100, 100);
        c.etapa = c.etapa === 'tensión' ? 'pleito' : 'guerra';
        if (c.etapa === 'guerra') this.suceso(`${cap(A)} y ${B} dejaron de hablarse.`, 8, [a.i, b.i], a.lugar);
        const p = this.hecho('pleito', b.i, a.i, 6, -0.25, `${A} y ${B} se gritaron ${LUGARES[a.lugar].en}`);
        for (const v of this.presenciar(a.lugar, p)) if (v !== a.i && v !== b.i) this.tomarPartido(v, a.i, b.i, c);
        if (a.pareja === b.i) this.tronar(a, b);
      }, [`El reclamo: ${h.texto}.`, ...(falso ? [`${pb.nombre} es inocente y ${pa.nombre} no lo sabe.`] : [])]);
  }

  private tomarPartido(v: number, x: number, y: number, c: Conflicto): void {
    const d = this.rel(v, x) - this.rel(v, y);
    if (Math.abs(d) < 25) return;
    const [con, contra] = d > 0 ? [x, y] : [y, x];
    this.querer(v, contra, -7);
    this.querer(con, v, 5);
    c.hitos.push({ tick: this.tick, texto: contraer(`${cap(this.nombre(v))} se puso del lado de ${this.nombre(con)}.`) });
  }

  private tronar(a: Agente, b: Agente): void {
    a.pareja = b.pareja = a.amor = b.amor = -1;
    const h = this.hecho('truene', a.i, b.i, 7, -0.2, `${this.nombre(a.i)} y ${this.nombre(b.i)} terminaron`);
    this.recordar(a.i, h, -1);
    this.recordar(b.i, h, -1);
    this.presenciar(a.lugar, h);
    this.suceso(`${cap(h.texto)}.`, 8, [a.i, b.i], a.lugar);
  }

  private saldar(d: Deuda): void {
    if (d.estado === 'pagada') return;
    const tarde = d.estado === 'vencida';
    d.estado = 'pagada';
    this.agentes[d.de]!.dinero -= d.monto;
    this.agentes[d.a]!.dinero += d.monto;
    this.querer(d.a, d.de, tarde ? 5 : 10);
    const de = this.agentes[d.de]!;
    de.intenciones = de.intenciones.filter((n) => n.tipo !== 'pagar' || n.deuda !== d.id);
    const c = this.conflictoEntre(d.de, d.a);
    if (tarde && c && this.hechos[c.hecho]!.tipo === 'deuda') this.resolver(c, 'La deuda quedó pagada.');
  }

  // ───────────────────────── Robos y sospechas

  private tentaciones(): void {
    for (const a of this.agentes) {
      const p = this.persona(a.i);
      if (p.rasgos.honrado >= 0.55 || a.dinero > 45 || !this.libre(a)) continue;
      const b = BOTIN[a.lugar];
      if (this.tick - (this.ultimoRobo.get(a.lugar) ?? -Infinity) < TICKS_POR_DIA * 12) continue;
      if (!b || INDICE[b.dueno] === a.i || !this.azar.suerte(0.006 * (1 - p.rasgos.honrado))) continue;
      this.ultimoRobo.set(a.lugar, this.tick);
      const dueno = INDICE[b.dueno];
      const h = this.hecho('robo', a.i, dueno, 8, -1, `${this.nombre(a.i)} se llevó ${b.cosa} de ${this.nombre(dueno)}`, `${this.nombre(a.i)} se llevó ${b.cosa}`);
      this.recordar(a.i, h, -1);
      a.dinero += this.azar.entero(40, 90);
      for (const t of this.agentes)
        if (t !== a && t.i !== dueno && t.lugar === a.lugar && !t.dentro && !t.destino && this.azar.suerte(0.3)) this.recordar(t.i, h, -1);
      this.porResolver.push({ tick: this.tick + this.azar.entero(60, 240), hecho: h.id, cosa: b.cosa });
    }
  }

  private descubrirRobo(id: number, cosa: string): void {
    this.porResolver = this.porResolver.filter((x) => x.hecho !== id);
    const h = this.hechos[id]!;
    const d = this.agentes[h.objeto]!;
    this.suceso(`A ${this.nombre(d.i)} le falta ${cosa}. Nadie dice nada.`, 7, [d.i], null);
    if (this.sabe(d, id)) return;
    // Sin testigos, la culpa cae en quien peor le cae y tiene fama.
    let sospechoso = -1;
    let peor = Infinity;
    for (let j = 0; j < N; j++) {
      if (j === d.i || j === JULIAN) continue;
      const v = this.rel(d.i, j) + this.persona(j).rasgos.honrado * 45 + this.azar.entero(0, 25);
      if (v < peor) { peor = v; sospechoso = j; }
    }
    this.sospechas.set(id, sospechoso);
    const f = sospechoso === h.sujeto ? h
      : this.hecho('falta', sospechoso, d.i, 6, -0.6, `${this.nombre(d.i)} cree que ${this.nombre(sospechoso)} se llevó ${cosa}`, `crees que ${this.nombre(sospechoso)} se llevó ${cosa}`);
    this.recordar(d.i, f, -1);
    if (f !== h) this.agraviar(d.i, sospechoso, f, `porque cree que se llevó ${cosa}`);
  }

  private saberLadron(d: Agente, h: Hecho): void {
    this.agraviar(d.i, h.sujeto, h, this.porque(h));
    const culpado = this.sospechas.get(h.id);
    if (culpado === undefined || culpado === h.sujeto) return;
    const c = this.conflictoEntre(d.i, culpado);
    this.suceso(`${cap(this.nombre(d.i))} supo la verdad: había culpado a ${this.nombre(culpado)} sin razón.`, 8, [d.i, culpado, h.sujeto], null);
    if (!c) return;
    d.intenciones = d.intenciones.filter((n) => !(n.tipo === 'reclamar' && n.con === culpado));
    this.pretender(d.i, { tipo: 'disculparse', con: culpado, conflicto: c.id, desde: this.tick });
  }

  // ───────────────────────── Para las pruebas

  /** Huella del estado: si dos motores difieren en una coma, cambia. */
  huella(): string {
    const s = JSON.stringify([
      this.tick, this.azar.estado,
      this.agentes.map((a) => [a.pos, a.lugar, a.animo, a.dinero, a.relaciones.map((r) => r.afecto), a.recuerdos, a.intenciones, a.amor, a.pareja]),
      this.conflictos, this.deudas, this.sucesos.at(-1),
    ]);
    return (semillaDe(s) >>> 0).toString(16).padStart(8, '0');
  }
}
