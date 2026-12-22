import '@fontsource/sansita/latin-800.css';
import '@fontsource-variable/figtree/index.css';
import './estilo.css';
import { ELENCO, INDICE, type AgenteId } from './sim/elenco.js';
import { ALTO, ANCHO, LUGARES } from './sim/mapa.js';
import { Mundo } from './sim/mundo.js';
import { TICKS_POR_DIA, diaDe, horaDe, minutoDe, semanaDe } from './sim/tiempo.js';
import type { Conflicto, Platica, Suceso } from './sim/tipos.js';
import { muneco, pueblo } from './ui/dibujo.js';
import { el, h } from './ui/dom.js';
import { Reloj, leerMomento } from './ui/reloj.js';
import { ponerAlDia } from './ui/resumen.js';
import { medir } from './ui/vercel.js';
import { diaConEscena } from './sim/escena.js';

const DEMO = import.meta.env.MODE === 'demo';
const CLAVE = 'san-nunca:visto';
const reloj = new Reloj();
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

let mundo: Mundo;
let sigue = -1;
let ultimoTick = -1;
let ultimoSuceso = -1;
let ultimoDia = -1;

// ───────────────────────── Mapa

const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
svg.setAttribute('role', 'group');
svg.setAttribute('aria-label', 'San Nunca visto desde el cerro');
svg.innerHTML = pueblo();
el('mapa').append(svg);
const gente = svg.querySelector<SVGGElement>('#gente')!;
const nombres = svg.querySelector<SVGGElement>('#nombres')!;
const noche = svg.querySelector<SVGElement>('#noche')!;
const luces = svg.querySelector<SVGElement>('#luces')!;

const vecinos = ELENCO.map((p, i) => {
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'vecino');
  g.setAttribute('role', 'button');
  g.setAttribute('tabindex', '0');
  g.setAttribute('aria-label', `${p.completo}, ${p.oficio}`);
  g.innerHTML = `<ellipse class="aro" cy="0" rx="19" ry="8" fill="none" stroke="#fff" stroke-width="4"/><g class="cuerpo"></g>`;
  // Los nombres van en su propia capa para que nadie los tape.
  const nombre = document.createElementNS(NS, 'text');
  nombre.textContent = p.nombre;
  nombres.append(nombre);
  for (const [e, si] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]] as const)
    g.addEventListener(e, () => nombre.classList.toggle('mira', si));
  g.addEventListener('click', () => seguir(i));
  g.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seguir(i); }
  });
  gente.append(g);
  return { g, nombre, cuerpo: g.querySelector('.cuerpo')!, cara: 9 };
});

function pintarGente(f: number): void {
  const orden: [number, number][] = [];
  for (const a of mundo.agentes) {
    const v = vecinos[a.i]!;
    v.g.style.display = a.dentro ? 'none' : '';
    const k = quieto.matches ? 1 : f;
    const x = a.antes.x + (a.pos.x - a.antes.x) * k;
    const y = a.antes.y + (a.pos.y - a.antes.y) * k;
    const anda = !quieto.matches && a.antes !== a.pos && a.platica < 0;
    v.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - (anda ? Math.abs(Math.sin(f * Math.PI * 4)) * 2.5 : 0)).toFixed(1)})`);
    v.nombre.setAttribute('x', x.toFixed(1));
    v.nombre.setAttribute('y', (y + 18).toFixed(1));
    v.nombre.style.display = v.g.style.display;
    orden.push([y, a.i]);
  }
  orden.sort((p, q) => p[0] - q[0]);
  // Solo se reordena lo que cambió de profundidad, para no perder el foco del teclado.
  orden.forEach(([, i], n) => {
    const g = vecinos[i]!.g;
    if (gente.children[n] !== g && !g.contains(document.activeElement)) gente.insertBefore(g, gente.children[n] ?? null);
  });
}

function lineaDe(p: Platica): { de: number; texto: string } {
  return p.lineas[Math.min(p.lineas.length - 1, Math.max(0, Math.floor((mundo.tick - p.tick) / 3)))]!;
}
const activas = () => [...mundo.platicas.values()].filter((p) => p.alTerminar);

const globos = new Map<number, HTMLElement>();
function pintarGlobos(): void {
  const ps = activas().sort((a, b) => b.peso - a.peso || a.id - b.id);
  const puestos: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const angosto = el('mapa').clientWidth < 1000;
  const ancho = el('mapa').clientWidth;
  const vivos = new Set<number>();
  for (const v of vecinos) v.nombre.classList.remove('habla');
  for (const p of ps) {
    vivos.add(p.id);
    const l = lineaDe(p);
    vecinos[l.de]!.nombre.classList.add('habla');
    let g = globos.get(p.id);
    if (!g) {
      g = h('div', { class: 'globo', 'aria-hidden': 'true' });
      globos.set(p.id, g);
      el('mapa').append(g);
    }
    const leve = p.peso < 3 && p.a !== sigue && p.b !== sigue && (angosto || ps.length > 2);
    const texto = leve ? '···' : l.texto;
    if (g.textContent !== texto) g.textContent = texto;
    g.className = `globo${leve ? ' leve' : ''}${p.peso >= 8 && p.tipo === 'reclamo' ? ' bravo' : ''}`;
    const pos = mundo.agentes[l.de]!.pos;
    const x = (pos.x / ANCHO) * ancho;
    const medio = g.offsetWidth / 2 + 6;
    const cx = Math.max(medio, Math.min(ancho - medio, x));
    g.style.left = `${cx}px`;
    // Dos globos nunca se enciman: el de menos peso sube.
    let base = ((pos.y - 56) / ALTO) * el('mapa').clientHeight;
    for (const o of puestos.sort((a, b) => b.y0 - a.y0))
      if (cx - medio < o.x1 && cx + medio > o.x0 && base > o.y0 - 8 && base - g.offsetHeight < o.y1) base = o.y0 - 9;
    puestos.push({ x0: cx - medio, x1: cx + medio, y0: base - g.offsetHeight, y1: base });
    g.style.top = `${base}px`;
    g.style.zIndex = String(p.peso);
    g.style.setProperty('--pico', `${x - cx}px`);
  }
  for (const [id, g] of globos) if (!vivos.has(id)) { g.remove(); globos.delete(id); }
}

/** La plática que más importa ahora, en grande. */
function pintarSubtitulo(): void {
  const ps = activas().sort((a, b) => Number(b.a === sigue || b.b === sigue) - Number(a.a === sigue || a.b === sigue) || b.peso - a.peso || a.id - b.id);
  const p = ps[0];
  const s = el('subtitulo');
  if (!p) {
    const n = mundo.agentes.filter((a) => a.dentro).length;
    s.replaceChildren(h('p', { class: 'frase' }, n >= 14 ? 'El pueblo está en su casa.' : 'Nadie habla en este momento.'),
      h('p', { class: 'donde' }, sigue >= 0 ? `${cap(mundo.nombre(sigue))} ${mundo.agentes[sigue]!.actividad}.` : 'Elige a un vecino para seguirlo.'));
    return;
  }
  const l = lineaDe(p);
  s.replaceChildren(
    h('p', { class: 'donde' }, `${cap(LUGARES[p.lugar].en)}, ${mundo.nombre(p.a)} con ${mundo.nombre(p.b)}`.replace(/\bcon el /, 'con el ')),
    h('p', { class: 'frase' }, h('b', {}, `${ELENCO[l.de]!.nombre}: `), l.texto));
}

// ───────────────────────── Paneles

function retrato(i: number): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '-20 -53 40 44');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = muneco(ELENCO[i]!, mundo.agentes[i]!.animo);
  return s;
}
const ligaVecino = (i: number, texto = ELENCO[i]!.nombre) => h('button', { class: 'liga', type: 'button', onclick: () => seguir(i) }, texto);

function filaSuceso(s: Suceso): HTMLElement {
  return h('li', {}, h('time', {}, horaDe(s.tick)), h('span', { class: s.peso >= 7 ? 'fuerte' : undefined }, s.texto),
    s.platica >= 0 && s.peso >= 5 && h('button', { class: 'liga', type: 'button', onclick: () => repetir(s) }, 'Ver la escena'));
}
const tituloDia = (dia: number) => h('li', { class: 'dia' }, `Día ${dia}, ${semanaDe(dia)}`);

function pintarBitacora(deCero = false): void {
  const ol = el('bitacora');
  const visibles = mundo.sucesos.filter((s) => s.peso >= 3);
  if (deCero) {
    ol.replaceChildren();
    ultimoSuceso = -1;
    ultimoDia = -1;
  }
  const nuevos = visibles.filter((s) => s.id > ultimoSuceso).slice(-70);
  if (!nuevos.length) return;
  for (const s of nuevos) {
    const d = diaDe(s.tick);
    if (d !== ultimoDia) { ol.prepend(tituloDia(d)); ultimoDia = d; }
    ol.firstElementChild!.after(filaSuceso(s));
  }
  ultimoSuceso = nuevos.at(-1)!.id;
  while (ol.children.length > 140) ol.lastElementChild!.remove();
}

function pintarResumen(visto: number | null): void {
  const r = ponerAlDia(mundo, visto);
  el('resumen').replaceChildren(h('h2', {}, r.titulo), h('ul', {}, ...r.lineas.map((l) => h('li', {}, l))));
}

const ETAPAS: Record<Conflicto['etapa'], string> = { tensión: 'Tensión', pleito: 'Pleito', guerra: 'Guerra', resuelto: 'En paz' };
function tarjeta(c: Conflicto): HTMLElement {
  return h('article', { class: 'pleito' },
    h('h3', {}, `${ELENCO[c.a]!.nombre} contra ${ELENCO[c.b]!.nombre}`),
    h('p', { class: 'causa' }, `${cap(c.causa)}.`),
    c.etapa !== 'resuelto' && h('div', { class: 'calor' }, ETAPAS[c.etapa], h('div', { class: 'barra' }, h('i', { style: `width:${Math.round(c.calor)}%` }))),
    h('ul', { class: 'hitos lista' }, ...c.hitos.slice(-4).map((x) => h('li', {}, `Día ${diaDe(x.tick)}. ${x.texto}`))));
}
function pintarPleitos(): void {
  const vivos = mundo.conflictos.filter((c) => c.etapa !== 'resuelto').sort((a, b) => b.calor - a.calor);
  const paces = mundo.conflictos.filter((c) => c.etapa === 'resuelto').sort((a, b) => b.ultimo - a.ultimo).slice(0, 5);
  el('p-pleitos').replaceChildren(
    ...(vivos.length ? vivos.map(tarjeta) : [h('p', { class: 'vacio' }, 'Hoy nadie está peleado con nadie.')]),
    ...(paces.length ? [h('h2', { class: 'titulo' }, 'Ya se arreglaron'), ...paces.map(tarjeta)] : []));
}

const donde = (i: number) => {
  const a = mundo.agentes[i]!;
  if (a.platica >= 0) {
    const p = mundo.platicas.get(a.platica)!;
    return `habla con ${mundo.nombre(p.a === i ? p.b : p.a)} ${LUGARES[a.lugar].en}`;
  }
  return a.destino ? `camina, va a: ${LUGARES[a.destino].nombre.toLowerCase()}` : `${a.actividad} ${LUGARES[a.lugar].en}`;
};
const filas = ELENCO.map((p, i) => {
  const est = h('span');
  return { est, nodo: h('button', { class: 'fila', type: 'button', onclick: () => seguir(i) }, h('strong', {}, p.completo), est) };
});
function pintarVecinos(): void {
  const c = el('p-vecinos');
  if (!c.children.length) {
    filas.forEach((f, i) => f.nodo.prepend(retrato(i)));
    c.append(...filas.map((f) => f.nodo));
  }
  filas.forEach((f, i) => { f.est.textContent = `${cap(ELENCO[i]!.oficio)}. ${cap(donde(i))}`; });
}

let fichaFirma = '';
function pintarFicha(): void {
  if (sigue < 0) return;
  const p = ELENCO[sigue]!;
  const a = mundo.agentes[sigue]!;
  const lazos = a.relaciones.map((r, j) => ({ j, v: Math.round(r.afecto) })).filter((x) => x.j !== sigue).sort((x, y) => y.v - x.v);
  const ver = [...lazos.slice(0, 4), ...lazos.slice(-3)];
  const recuerdos = [...a.recuerdos].sort((x, y) => y.tick - x.tick).slice(0, 8);
  const firma = JSON.stringify([sigue, donde(sigue), ver, recuerdos.length, recuerdos[0]?.hecho, a.intenciones.length, a.reflexion, a.dinero]);
  if (firma === fichaFirma) return;
  fichaFirma = firma;
  const QUIERE = { reclamar: 'Reclamarle a', disculparse: 'Pedirle perdón a', mediar: 'Hablar de paz con', pagar: 'Pagarle a', declararse: 'Declarársele a' };
  const planes = a.intenciones.map((n) => `${QUIERE[n.tipo]} ${mundo.nombre(n.con)}`.replace(/\ba el (?=[A-Z])/, 'al '));
  const panel = el('p-ficha');
  const alto = panel.scrollTop;
  const teniaFoco = panel.contains(document.activeElement) && document.activeElement !== panel;
  const cierra = h('button', { class: 'liga cierra', type: 'button', onclick: () => soltar() }, 'Dejar de seguir');
  panel.replaceChildren(
    h('div', { class: 'cara' }, cierra, retrato(sigue), h('h2', {}, p.completo),
      h('p', {}, `${cap(p.oficio)}, ${p.edad} años. ${p.retrato}`)),
    h('section', { class: 'bloque' }, h('h3', {}, 'Ahora'), h('p', {}, `${cap(donde(sigue))}. Trae ${a.dinero} pesos.`)),
    h('section', { class: 'bloque' }, h('h3', {}, 'Pensó al amanecer'), h('blockquote', {}, `«${a.reflexion}»`)),
    h('section', { class: 'bloque' }, h('h3', {}, 'Qué quiere'),
      h('ul', { class: 'lista' }, ...planes.map((t) => h('li', {}, `${t}.`)), h('li', {}, `${p.meta}.`),
        a.pareja >= 0 && h('li', {}, `Anda con ${mundo.nombre(a.pareja)}.`),
        a.pareja < 0 && a.amor >= 0 && h('li', {}, `Le gusta ${mundo.nombre(a.amor)}.`))),
    h('section', { class: 'bloque' }, h('h3', {}, 'A quién quiere y a quién no'),
      h('div', { class: 'eje' }, h('span'), h('span', {}, 'le cae mal'), h('span', {}, 'le cae bien')),
      ...ver.map(({ j, v }) => h('div', { class: 'lazo' }, ligaVecino(j),
        h('span', { style: 'display:grid' }, h('i', { class: 'no', style: `width:${v < 0 ? Math.max(2, -v) : 0}%` })),
        h('span', {}, h('i', { class: 'si', style: `width:${v > 0 ? Math.max(2, v) : 0}%` }))))),
    h('section', { class: 'bloque' }, h('h3', {}, 'Qué recuerda'),
      recuerdos.length
        ? h('ul', { class: 'lista memoria' }, ...recuerdos.map((r) => {
          const f = mundo.hechos[r.hecho]!;
          return h('li', {}, `${cap(f.texto)}${['', ', y no fue la primera vez', ', y medio pueblo lo vio'][r.exag]}.`,
            h('small', {}, `Día ${diaDe(r.tick)}. ${r.fuente < 0 ? 'Lo vio o lo vivió' : `Se lo contó ${mundo.nombre(r.fuente)}`}${r.exag ? ', y se lo inflaron' : ''}.`));
        }))
        : h('p', {}, 'Nada importante todavía.')));
  panel.scrollTop = alto;
  if (teniaFoco) cierra.focus({ preventScroll: true });
}

function seguir(i: number): void {
  sigue = i;
  fichaFirma = '';
  vecinos.forEach((v, k) => { v.g.classList.toggle('sigue', k === i); v.nombre.classList.toggle('sigue', k === i); });
  el('p-ficha').hidden = false;
  el('fichas').inert = true;
  document.querySelectorAll<HTMLElement>('aside > [role=tabpanel]').forEach((p) => { p.inert = true; });
  pintarFicha();
  el('p-ficha').scrollTop = 0;
  el('p-ficha').focus({ preventScroll: true });
  if (!DEMO) history.replaceState(null, '', `#${ELENCO[i]!.id}`);
  pintarSubtitulo();
  enfocar(mundo.agentes[i]!.pos.x);
}
function soltar(): void {
  const antes = sigue;
  sigue = -1;
  vecinos.forEach((v) => { v.g.classList.remove('sigue'); v.nombre.classList.remove('sigue'); });
  el('p-ficha').hidden = true;
  el('fichas').inert = false;
  document.querySelectorAll<HTMLElement>('aside > [role=tabpanel]').forEach((p) => { p.inert = false; });
  if (!DEMO) history.replaceState(null, '', location.pathname + location.search);
  (antes >= 0 && !el('p-vecinos').hidden ? filas[antes]!.nodo : document.querySelector<HTMLElement>('[aria-selected=true]')!).focus({ preventScroll: true });
}
/** En pantallas angostas el mapa se desplaza hasta donde pasa algo. */
function enfocar(x: number): void {
  const c = el('lienzo');
  if (c.scrollWidth <= c.clientWidth) return;
  c.scrollTo({ left: (x / ANCHO) * c.scrollWidth - c.clientWidth / 2, behavior: quieto.matches ? 'auto' : 'smooth' });
}

function repetir(s: Suceso): void {
  const p = [...mundo.platicas.values(), ...mundo.escenas].find((x) => x?.id === s.platica);
  // Las pláticas viejas ya no se guardan, pero su duración no pasa de 25 ticks.
  irA(mundo.temporada, Math.max(0, (p?.tick ?? s.tick - 20) - 3));
  if (p) enfocar(LUGARES[p.lugar].x);
  el('lienzo').scrollIntoView({ block: 'nearest', behavior: quieto.matches ? 'auto' : 'smooth' });
}
function irA(temporada: number, tick: number): void {
  if (reloj.irA(temporada, tick) && !DEMO) history.replaceState(null, '', `?m=${temporada}.${tick}${location.hash}`);
}

const pestanas = [...document.querySelectorAll<HTMLElement>('[role=tab]')];
function abrir(t: HTMLElement): void {
  for (const o of pestanas) {
    const si = o === t;
    o.setAttribute('aria-selected', String(si));
    o.tabIndex = si ? 0 : -1;
    el(o.getAttribute('aria-controls')!).hidden = !si;
  }
  pintarPanel();
}
pestanas.forEach((t, i) => {
  t.addEventListener('click', () => abrir(t));
  t.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const o = pestanas[(i + d + pestanas.length) % pestanas.length]!;
    abrir(o);
    o.focus();
  });
});
el('volver').addEventListener('click', () => {
  reloj.volver();
  if (!DEMO) history.replaceState(null, '', location.pathname + location.hash);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && sigue >= 0) soltar(); });

function pintarPanel(): void {
  if (!el('p-pleitos').hidden) pintarPleitos();
  if (!el('p-vecinos').hidden) pintarVecinos();
}

// ───────────────────────── Escena escrita por Claude (opcional)

let escenaPedida = '';
async function pedirEscena(): Promise<void> {
  if (import.meta.env.VITE_ESCENAS !== '1') return;
  const dia = diaConEscena(diaDe(mundo.tick));
  const clave = `temporada=${mundo.temporada}&dia=${dia}`;
  if (!dia || reloj.repite || clave === escenaPedida) return;
  escenaPedida = clave;
  try {
    const r = await fetch(`/api/escena?${clave}`);
    if (!r.ok) return;
    const e = (await r.json()) as { titulo: string; lineas: { de: AgenteId; texto: string }[] };
    el('escena').replaceChildren(h('h2', {}, e.titulo),
      ...e.lineas.map((l) => h('p', {}, h('strong', {}, `${ELENCO[INDICE[l.de]]!.nombre}: `), l.texto)),
      h('p', { class: 'nota' }, h('small', {}, `Escena del día ${dia}, reescrita por Claude a partir de lo que pasó.`)));
  } catch { /* La página funciona igual sin ella. */ }
}

// ───────────────────────── Ciclo

function leerVisto(temporada: number): number | null {
  try {
    const [t, k] = (localStorage.getItem(CLAVE) ?? '').split('.').map(Number);
    return t === temporada && Number.isInteger(k) ? k! : null;
  } catch { return null; }
}
function guardarVisto(): void {
  if (!mundo || reloj.repite) return;
  try { localStorage.setItem(CLAVE, `${mundo.temporada}.${mundo.tick}`); } catch { /* Modo privado. */ }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) guardarVisto(); });
addEventListener('pagehide', guardarVisto);

function alTick(cargando: boolean): void {
  const t = mundo.tick;
  const dia = diaDe(t);
  el('reloj').textContent = `Día ${dia}, ${semanaDe(dia)}, ${horaDe(t)}`;
  el('reloj').dataset.tick = `${mundo.temporada}.${t}`;
  el('estado').textContent = reloj.repite ? 'Repetición' : `En vivo, temporada ${mundo.temporada}`;
  el('estado').classList.toggle('vivo', !reloj.repite);
  el('volver').hidden = !reloj.repite;
  const m = minutoDe(t);
  const oscuro = m < 420 ? (420 - m) / 60 : m > 1110 ? Math.min(1, (m - 1110) / 90) : 0;
  noche.setAttribute('opacity', (oscuro * 0.56).toFixed(2));
  luces.setAttribute('opacity', oscuro.toFixed(2));
  for (const a of mundo.agentes) {
    const p = mundo.platicas.get(a.platica);
    const cara = p?.tipo === 'reclamo' ? -1 : a.animo > 15 ? 1 : a.animo < -20 ? -1 : 0;
    const v = vecinos[a.i]!;
    if (v.cara !== cara) { v.cara = cara; v.cuerpo.innerHTML = muneco(ELENCO[a.i]!, cara * 50); }
  }
  pintarGlobos();
  pintarSubtitulo();
  pintarBitacora(cargando);
  pintarFicha();
  if (cargando || t % 5 === 0) pintarPanel();
  if (cargando || t % TICKS_POR_DIA === 1) void pedirEscena();
  if (t % 30 === 0) guardarVisto();
}

let preparando = true;
function cuadro(): void {
  const m = reloj.momento();
  if (!mundo || mundo.temporada !== m.temporada || mundo.tick > m.tick) {
    mundo = new Mundo(m.temporada);
    preparando = true;
  }
  // Al abrir se avanza en tramos largos: si el navegador limita los cuadros, la carga no se eterniza.
  const fin = performance.now() + (preparando ? 150 : 24);
  const inicio = mundo.tick;
  while (mundo.tick < m.tick && performance.now() < fin) mundo.paso();
  if (mundo.tick < m.tick) {
    if (m.tick - inicio > 400) preparando = true;
    el('carga').hidden = !preparando;
    el<HTMLProgressElement>('avance').value = mundo.tick / m.tick;
  } else {
    if (preparando) {
      el('carga').hidden = true;
      pintarResumen(reloj.repite ? null : leerVisto(m.temporada));
      ultimoTick = -1;
    }
    if (mundo.tick !== ultimoTick) {
      ultimoTick = mundo.tick;
      alTick(preparando);
      preparando = false;
    }
    pintarGente(m.fraccion);
  }
  requestAnimationFrame(cuadro);
}

// Para mirar por dentro desde la consola, y para que las pruebas comparen motores.
Object.assign(window, { sanNunca: { get mundo() { return mundo; }, Mundo } });

if (DEMO) document.querySelector('.aviso')?.remove();
else medir();

const pedido = leerMomento(new URLSearchParams(location.search).get('m'));
if (pedido) reloj.irA(...pedido);
void (DEMO ? Promise.resolve() : reloj.sincronizar(location.pathname)).then(() => {
  if (pedido) reloj.irA(...pedido);
  cuadro();
  const id = INDICE[location.hash.slice(1) as AgenteId];
  if (id !== undefined) {
    const espera = setInterval(() => {
      if (preparando) return;
      clearInterval(espera);
      seguir(id);
    }, 50);
  }
});
