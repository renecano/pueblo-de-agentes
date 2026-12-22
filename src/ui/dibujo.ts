import { ALTO, ANCHO, CALLES_X, CALLES_Y, LUGARES, type LugarId } from '../sim/mapa.js';
import type { Persona } from '../sim/elenco.js';

/* Todo el pueblo es SVG hecho a mano. La luz entra por la izquierda: cada fachada lleva
   un plano de sombra a la derecha y proyecta una sombra plana sobre el pasto. */

const TINTA = '#23122f';
const VIDRIO = '#7fd0dc';
const luces: string[] = [];

const rect = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const ventana = (x: number, y: number, w = 22, h = 28, arco = false) => {
  const d = arco ? `M${x} ${y + h}v${-(h - w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
  luces.push(`<path d="${d}"/>`);
  return `<path d="${d}" fill="${VIDRIO}" stroke="#fff" stroke-width="4"/><path d="M${x + w / 2} ${y + 2}v${h - 3}" stroke="#fff" stroke-width="2.5"/>`;
};
const puerta = (x: number, y: number, w: number, h: number, f: string) =>
  `<path d="M${x - w / 2 - 5} ${y}v${-(h - w / 2)}a${w / 2 + 5} ${w / 2 + 5} 0 0 1 ${w + 10} 0V${y}z" fill="#fff"/><path d="M${x - w / 2} ${y}v${-(h - w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}z" fill="${f}"/><path d="M${x} ${y}v${-h + 6}" stroke="${TINTA}" stroke-opacity=".35" stroke-width="2"/><circle cx="${x + 5}" cy="${y - h * 0.4}" r="2" fill="#ffc21a"/>`;
const rotulo = (x: number, y: number, t: string, color: string, tam = 19) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${tam}" fill="${color}">${t}</text>`;
const toldo = (x: number, y: number, w: number, a: string, b = '#fff') => {
  const n = Math.round(w / 16);
  const p = w / n;
  let s = '';
  for (let i = 0; i < n; i++) s += `<path d="M${x + i * p} ${y}h${p}v18a${p / 2} ${p / 2} 0 0 1 ${-p} 0z" fill="${i % 2 ? b : a}"/>`;
  return s + `<path d="M${x} ${y + 18}h${w}" stroke="${TINTA}" stroke-opacity=".12" stroke-width="3"/>`;
};
/** Muro con zócalo, sombra propia y sombra en el suelo. */
const muro = (id: LugarId, alto: number, color: string, zocalo: string, remate = '') => {
  const l = LUGARES[id];
  const x = l.x - l.ancho / 2;
  const y = l.y - 14;
  return `<path d="M${x + l.ancho} ${y}V${y - alto + 14}l26 24V${y}z" fill="${TINTA}" opacity=".18"/>`
    + rect(x, y - alto, l.ancho, alto, color)
    + `<path d="M${x + l.ancho * 0.8} ${y - alto}h${l.ancho * 0.2}v${alto}h${-l.ancho * 0.2}z" fill="${TINTA}" opacity=".13"/>`
    + rect(x, y - 24, l.ancho, 24, zocalo) + rect(x - 4, y - alto - 9, l.ancho + 8, 11, remate || '#fff', 2);
};
const teja = (id: LugarId, alto: number, h: number, color = '#c8452b') => {
  const l = LUGARES[id];
  const x = l.x - l.ancho / 2 - 9;
  const y = l.y - 14 - alto;
  const w = l.ancho + 18;
  let s = `<path d="M${x} ${y + 6}L${x + 20} ${y - h}h${w - 40}L${x + w} ${y + 6}z" fill="${color}"/>`;
  for (let i = 14; i < w - 6; i += 15) s += `<path d="M${x + i} ${y + 5}L${x + 20 + ((w - 40) * i) / w} ${y - h + 1}" stroke="${TINTA}" stroke-opacity=".2" stroke-width="3"/>`;
  return s + `<path d="M${x + 20} ${y - h}h${w - 40}" stroke="#ef7d5c" stroke-width="5" stroke-linecap="round"/>`;
};
const maceta = (x: number, y: number, flor: string) =>
  `<circle cx="${x - 5}" cy="${y - 17}" r="7" fill="#2f7a3d"/><circle cx="${x + 5}" cy="${y - 19}" r="8" fill="#3c9150"/><circle cx="${x}" cy="${y - 23}" r="4" fill="${flor}"/><circle cx="${x + 8}" cy="${y - 17}" r="3.4" fill="${flor}"/><path d="M${x - 9} ${y - 12}h18l-3 12h-12z" fill="#b8502c"/>`;
const arbol = (x: number, y: number, r: number, f = '#3c8a43', flor = '') => {
  let s = `<ellipse cx="${x + r * 0.7}" cy="${y}" rx="${r * 1.1}" ry="${r * 0.24}" fill="${TINTA}" opacity=".18"/><path d="M${x - 4} ${y}c2-${r * 0.6} 0-${r * 0.8} 0-${r}h8c0 ${r * 0.3}-1 ${r * 0.6} 1 ${r}z" fill="#6b3f2a"/><circle cx="${x}" cy="${y - r * 1.5}" r="${r}" fill="${f}"/><circle cx="${x - r * 0.35}" cy="${y - r * 1.75}" r="${r * 0.55}" fill="#fff" opacity=".13"/>`;
  if (flor) for (const [a, b] of [[-0.5, -1.3], [0.1, -2], [0.5, -1.5], [-0.1, -1.1], [0.55, -0.95], [-0.65, -1.85]] as const) s += `<circle cx="${x + a * r}" cy="${y + b * r}" r="${r * 0.14}" fill="${flor}"/>`;
  return s;
};
const nopal = (x: number, y: number) =>
  `<g fill="#2f8f5b"><ellipse cx="${x}" cy="${y - 16}" rx="9" ry="16"/><ellipse cx="${x - 13}" cy="${y - 32}" rx="7" ry="12" transform="rotate(-28 ${x - 13} ${y - 32})"/><ellipse cx="${x + 12}" cy="${y - 34}" rx="7" ry="13" transform="rotate(24 ${x + 12} ${y - 34})"/></g><circle cx="${x - 18}" cy="${y - 44}" r="4" fill="#e8447a"/><circle cx="${x + 17}" cy="${y - 47}" r="4" fill="#e8447a"/>`;

const casa = (id: LugarId, color: string, zoc: string, pta: string, alto: number, tejaH: number) => {
  const { x, y } = LUGARES[id];
  const b = y - 14;
  return muro(id, alto, color, zoc) + teja(id, alto, tejaH) + puerta(x, b, 26, 54, pta) + ventana(x - 48, b - 66) + ventana(x + 26, b - 66)
    + maceta(x - 37, b + 2, '#ffc21a') + maceta(x + 37, b + 2, '#ff5b8a');
};

function edificios(): string {
  const p = (id: LugarId) => ({ x: LUGARES[id].x, y: LUGARES[id].y - 14 });
  let s = '';
  s += casa('casa-loma', '#f08a24', '#8f3a12', '#1f5fbf', 92, 34);
  { // Escuela
    const { x, y } = p('escuela');
    s += muro('escuela', 104, '#ffd84d', '#1f5fbf', '#1f5fbf') + `<path d="M${x - 34} ${y - 112}h68l-34-30z" fill="#ffd84d" stroke="#1f5fbf" stroke-width="6" stroke-linejoin="round"/><circle cx="${x}" cy="${y - 121}" r="6" fill="#fff"/>`
      + rotulo(x, y - 80, 'Escuela', '#1f3f8f', 22) + ventana(x - 70, y - 66, 26, 32) + ventana(x - 38, y - 66, 18, 32) + ventana(x + 42, y - 66, 26, 32) + puerta(x + 8, y, 30, 56, '#1f5fbf')
      + `<path d="M${x + 74} ${y - 113}v-50" stroke="#fff" stroke-width="4"/><path d="M${x + 74} ${y - 162}h11v20h-11z" fill="#1d7a45"/><path d="M${x + 85} ${y - 162}h10v20h-10z" fill="#fff"/><path d="M${x + 95} ${y - 162}h11v20h-11z" fill="#c8202f"/>`;
  }
  { // Iglesia
    const { x, y } = p('iglesia');
    const torre = (cx: number) => rect(cx - 27, y - 146, 54, 146, '#fff4dc') + `<path d="M${cx + 13} ${y - 146}h14v146h-14z" fill="${TINTA}" opacity=".13"/>` + rect(cx - 31, y - 152, 62, 9, '#e8447a')
      + `<path d="M${cx - 13} ${y - 100}v-22a13 13 0 0 1 26 0v22z" fill="#5b2a55"/><path d="M${cx - 8} ${y - 104}c3-4 2-14 8-14s5 10 8 14z" fill="#ffc21a"/>`
      + `<path d="M${cx - 27} ${y - 152}a27 27 0 0 1 54 0z" fill="#1c8fa3"/><path d="M${cx - 20} ${y - 160}a21 21 0 0 1 12-13" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${cx} ${y - 178}v-17m-6 6h12" stroke="${TINTA}" stroke-width="4"/>`;
    s += `<path d="M${x + 105} ${y}v-120l26 26v94z" fill="${TINTA}" opacity=".18"/>` + rect(x - 62, y - 116, 124, 116, '#ffe3b0') + `<path d="M${x - 62} ${y - 116}q62-66 124 0z" fill="#ffe3b0"/><path d="M${x - 62} ${y - 116}q62-66 124 0" fill="none" stroke="#e8447a" stroke-width="8"/>`
      + torre(x - 78) + torre(x + 78)
      + `<circle cx="${x}" cy="${y - 96}" r="17" fill="#1c8fa3" stroke="#fff" stroke-width="5"/><path d="M${x} ${y - 112}v32m-16-16h32" stroke="#fff" stroke-width="3"/>` + puerta(x, y, 42, 70, '#7a3b1e') + rect(x - 108, y - 14, 216, 14, '#e8447a');
    luces.push(`<circle cx="${x}" cy="${y - 96}" r="14"/>`);
    s += rect(x - 34, y - 14, 68, 6, '#fff') + rect(x - 42, y - 8, 84, 8, '#f1dcc4');
  }
  { // Palacio
    const { x, y } = p('palacio');
    s += muro('palacio', 118, '#f6b5c8', '#a80f58', '#a80f58') + rect(x - 24, y - 160, 48, 42, '#f6b5c8') + rect(x - 28, y - 165, 56, 8, '#a80f58')
      + `<circle cx="${x}" cy="${y - 140}" r="14" fill="#fff" stroke="${TINTA}" stroke-width="3"/><path d="M${x} ${y - 140}v-8m0 8l6 4" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`
      + rotulo(x, y - 96, 'Palacio', '#7c0a3f', 20);
    for (const k of [-52, -26, 0, 26, 52]) s += `<path d="M${x + k - 10} ${y}v-34a10 10 0 0 1 20 0v34z" fill="${k ? '#8e3157' : '#5b1737'}"/>`;
    for (const k of [-58, -11, 36]) s += ventana(x + k, y - 86, 22, 26) + rect(x + k - 4, y - 58, 30, 4, '#a80f58');
  }
  { // Clínica
    const { x, y } = p('clinica');
    s += muro('clinica', 92, '#eefaf6', '#19a38c', '#19a38c') + rotulo(x + 12, y - 68, 'Clínica', '#0c6f5e', 21) + `<path d="M${x - 51} ${y - 81}h9v7h7v9h-7v7h-9v-7h-7v-9h7z" fill="#d81f3c"/>`
      + puerta(x, y, 30, 52, '#19a38c') + ventana(x - 56, y - 54) + ventana(x + 32, y - 54) + maceta(x - 26, y + 2, '#fff');
  }
  { // Milpa
    const { x, y } = p('milpa');
    s += `<path d="M${x - 86} ${y + 4}l16-112h146l16 112z" fill="#a8693a"/>`;
    for (let f = 0; f < 4; f++) for (let c = 0; c < 8; c++) {
      const px = x - 66 + c * 19 + (f % 2) * 6;
      const py = y - 76 + f * 25;
      s += `<path d="M${px} ${py}v-26M${px} ${py - 6}q-10-2-11-13M${px} ${py - 10}q10-2 11-13" stroke="#3f8f35" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="${px + 3}" cy="${py - 18}" rx="3" ry="6" fill="#ffd84d"/>`;
    }
    s += `<g transform="translate(${x + 48} ${y - 74})"><path d="M0 8v-58M-22-34h44" stroke="#6b3f2a" stroke-width="5"/><path d="M-20-40h40l-8 30h-24z" fill="#c41e3a"/><circle cy="-52" r="10" fill="#f2cf94"/><path d="M-20-56h40l-9-5-4-12h-14l-4 12z" fill="#e0a02a"/></g>`;
  }
  { // Panadería
    const { x, y } = p('panaderia');
    s += muro('panaderia', 108, '#ff8fb4', '#a8234f', '#a8234f') + rotulo(x, y - 82, 'Panadería', '#7a0f34', 21) + ventana(x - 56, y - 50, 52, 30) + toldo(x - 62, y - 72, 124, '#c8202f')
      + `<g fill="#d98a3a" stroke="#8a4a17" stroke-width="1.5"><circle cx="${x - 44}" cy="${y - 28}" r="7"/><circle cx="${x - 29}" cy="${y - 28}" r="7"/><circle cx="${x - 14}" cy="${y - 28}" r="7"/></g>` + puerta(x + 34, y, 28, 48, '#7a3b1e')
      + rect(x + 26, y - 142, 18, 30, '#a8234f');
  }
  { // Fonda
    const { x, y } = p('fonda');
    s += muro('fonda', 100, '#19b3b1', '#0a5d6e', '#ffc21a') + rotulo(x, y - 74, 'Fonda de Beto', '#fff', 20) + toldo(x - 74, y - 64, 148, '#ff7a1a') + puerta(x - 4, y, 30, 44, '#0a5d6e')
      + [-50, 48].map((k) => `<ellipse cx="${x + k}" cy="${y - 18}" rx="21" ry="6" fill="#fff"/><path d="M${x + k} ${y - 16}v16" stroke="${TINTA}" stroke-width="4"/><circle cx="${x + k - 5}" cy="${y - 23}" r="5" fill="#8a3a1a"/><path d="M${x + k + 5} ${y - 22}h7l-1-9h-5z" fill="#ffc21a"/>`).join('');
  }
  { // Plaza y kiosco
    const { x, y } = p('plaza');
    s += `<ellipse cx="${x}" cy="${y - 34}" rx="132" ry="54" fill="#f6dfae"/><ellipse cx="${x}" cy="${y - 34}" rx="108" ry="42" fill="none" stroke="#e2b872" stroke-width="4" stroke-dasharray="10 9"/>`
      + arbol(x - 104, y - 34, 27, '#7d3f98', '#d9a3f0') + arbol(x + 106, y - 38, 28, '#7d3f98', '#d9a3f0')
      + `<ellipse cx="${x + 14}" cy="${y - 20}" rx="70" ry="14" fill="${TINTA}" opacity=".18"/>` + rect(x - 50, y - 46, 100, 24, '#fff4dc') + rect(x + 30, y - 46, 20, 24, '#d9c39c')
      + [-46, -23, 0, 23, 46].map((k) => rect(x + k - 2.5, y - 106, 5, 62, '#0f6b4f')).join('') + `<path d="M${x - 50} ${y - 62}h100M${x - 50} ${y - 54}h100" stroke="#0f6b4f" stroke-width="3"/>`
      + `<path d="M${x - 66} ${y - 104}Q${x} ${y - 122} ${x + 66} ${y - 104}Q${x + 24} ${y - 126} ${x} ${y - 160}Q${x - 24} ${y - 126} ${x - 66} ${y - 104}z" fill="#c8202f"/><path d="M${x} ${y - 160}Q${x + 24} ${y - 126} ${x + 66} ${y - 104}Q${x + 40} ${y - 112} ${x + 20} ${y - 115}z" fill="${TINTA}" opacity=".16"/><circle cx="${x}" cy="${y - 163}" r="6" fill="#ffc21a"/>`
      + rect(x - 16, y - 24, 32, 6, '#fff4dc') + rect(x - 22, y - 18, 44, 7, '#e9d5aa');
    luces.push(`<circle cx="${x - 23}" cy="${y - 92}" r="6"/><circle cx="${x + 23}" cy="${y - 92}" r="6"/><circle cx="${x}" cy="${y - 94}" r="6"/>`);
  }
  { // Radio
    const { x, y } = p('radio');
    s += `<g stroke="#4b3a63" stroke-width="4" fill="none"><path d="M${x + 24} ${y - 92}l16-92 16 92M${x + 29} ${y - 120}h22M${x + 33} ${y - 146}h14M${x + 29} ${y - 120}l18-26M${x + 51} ${y - 120}l-18-26"/></g><circle cx="${x + 40}" cy="${y - 188}" r="6" fill="#ff3b4e"/><path d="M${x + 54} ${y - 200}a18 18 0 0 1 0 24M${x + 26} ${y - 200}a18 18 0 0 0 0 24" stroke="#ff3b4e" stroke-width="4" fill="none" stroke-linecap="round"/>`
      + muro('radio', 92, '#7b4fd0', '#3f2380', '#ffc21a') + rotulo(x, y - 66, 'Radio Nunca', '#ffd84d', 20) + puerta(x + 34, y, 26, 50, '#ffc21a') + ventana(x - 54, y - 54, 62, 30);
    luces.push(`<circle cx="${x + 40}" cy="${y - 188}" r="7"/>`);
  }
  { // Taller
    const { x, y } = p('taller');
    s += muro('taller', 88, '#9fb4c4', '#4a5f70', '#ff7a1a') + rotulo(x, y - 66, 'Taller', '#22313d', 22) + rect(x - 58, y - 54, 78, 54, '#33414d');
    for (let k = 0; k < 3; k++) s += rect(x - 58, y - 54 + k * 6, 78, 3, '#6d8191');
    s += `<path d="M${x - 50} ${y - 6}q2-20 18-20h18q12 0 18 14l8 2v8z" fill="#ff7a1a"/><circle cx="${x - 34}" cy="${y - 5}" r="8" fill="${TINTA}"/><circle cx="${x + 2}" cy="${y - 5}" r="8" fill="${TINTA}"/><circle cx="${x - 34}" cy="${y - 5}" r="3" fill="#cdd8e0"/><circle cx="${x + 2}" cy="${y - 5}" r="3" fill="#cdd8e0"/>`
      + `<circle cx="${x + 48}" cy="${y - 38}" r="17" fill="#fff" stroke="${TINTA}" stroke-width="4"/><path d="M${x + 48} ${y - 38}v-10m0 10l-7 5" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/><g fill="${TINTA}"><circle cx="${x + 64}" cy="${y - 7}" r="8"/><circle cx="${x + 64}" cy="${y - 20}" r="8"/></g><circle cx="${x + 64}" cy="${y - 7}" r="3" fill="#9fb4c4"/><circle cx="${x + 64}" cy="${y - 20}" r="3" fill="#9fb4c4"/>`;
    luces.push(`<path d="M${x - 58} ${y - 36}h78v36h-78z" opacity=".5"/>`);
  }
  s += casa('casa-azul', '#2f6fe0', '#123c8f', '#ffc21a', 96, 32);
  s += casa('casa-rosa', '#f2558c', '#8f1748', '#19a38c', 92, 34);
  s += casa('casa-amarilla', '#ffcf3a', '#c2620f', '#c8202f', 98, 34);
  { // Cantina
    const { x, y } = p('cantina');
    s += muro('cantina', 104, '#1d8f5f', '#0b4a34', '#c8202f') + `<path d="M${x - 74} ${y - 112}h148v-30q-74-26-148 0z" fill="#c8202f"/>` + rotulo(x, y - 120, 'Cantina El Olvido', '#fff', 19)
      + ventana(x - 76, y - 78, 34, 36, true) + ventana(x + 42, y - 78, 34, 36, true) + rect(x - 24, y - 72, 48, 72, '#2b1420') + `<path d="M${x - 24} ${y - 58}h22v36h-22zM${x + 2} ${y - 58}h22v36h-22z" fill="#d98a3a"/><path d="M${x - 20} ${y - 48}h14m-14 8h14m-14 8h14M${x + 6} ${y - 48}h14m-14 8h14m-14 8h14" stroke="#8a4a17" stroke-width="3"/>`
      + `<g transform="translate(${x + 78} ${y})"><path d="M-12 0v-22q12-5 24 0v22q-12 5-24 0z" fill="#9a5a2a"/><path d="M-13-16q13 5 26 0M-13-6q13 5 26 0" stroke="${TINTA}" stroke-width="3" fill="none"/></g>`;
    luces.push(`<path d="M${x - 24} ${y - 72}h48v72h-48z" opacity=".55"/>`);
  }
  { // Mercado
    const { x, y } = p('mercado');
    s += muro('mercado', 100, '#ffa726', '#a8480a', '#19a38c') + rotulo(x, y - 74, 'Mercado', '#7a2c05', 23) + toldo(x - 80, y - 64, 160, '#19a38c') + rect(x - 74, y - 40, 148, 40, '#5e2a10');
    const fruta = ['#d81f3c', '#4caf3a', '#ffd84d', '#ff7a1a', '#8b2fa0'];
    for (let k = 0; k < 5; k++) {
      const cx = x - 72 + k * 29.5;
      for (let j = 0; j < 5; j++) s += `<circle cx="${cx + 4 + j * 4.8}" cy="${y - 21 - (j % 2) * 5}" r="5" fill="${fruta[k]}"/>`;
      s += `<path d="M${cx} ${y - 18}h27l-3 18h-21z" fill="#d98a3a"/><path d="M${cx + 1} ${y - 9}h25" stroke="#8a4a17" stroke-width="2"/>`;
    }
  }
  s += casa('casa-verde', '#6cc24a', '#25702f', '#7b4fd0', 94, 32);
  { // Lago
    const { x, y } = p('lago');
    s += `<path d="M${x - 96} ${y - 50}q8-58 78-60 78-6 116 26v88q-60 20-130 10-70-8-64-64z" fill="#f6dfae"/><path d="M${x - 84} ${y - 50}q8-48 70-50 74-4 112 24v70q-58 18-122 8-64-8-60-52z" fill="url(#agua)"/>`
      + `<g stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" fill="none"><path d="M${x - 50} ${y - 62}q8-5 16 0t16 0M${x + 30} ${y - 78}q8-5 16 0t16 0M${x - 20} ${y - 26}q8-5 16 0t16 0"/></g>`
      + `<g transform="translate(${x + 26} ${y - 44})"><path d="M-34-4h68q-6 20-20 20h-30q-14 0-18-20z" fill="#c8202f"/><path d="M-34-4h68" stroke="#fff" stroke-width="5"/><path d="M0-4v-40l24 34z" fill="#fff4dc"/><path d="M0-4v-44" stroke="#6b3f2a" stroke-width="4"/></g>`
      + `<path d="M${x - 62} ${y - 74}q5-14 10 0m8 0q5-14 10 0m8 0q5-14 10 0" stroke="#0c4f63" stroke-width="6" fill="none" stroke-linecap="round"/>` + rect(x - 20, y - 14, 40, 14, '#a8693a') + rotulo(x + 44, y - 12, 'Lago', '#fff', 19);
  }
  return s;
}

function papel(): string {
  const col = ['#e8447a', '#ffc21a', '#19a38c', '#7b4fd0', '#ff7a1a', '#1f5fbf'];
  const [x0, y0, x1, y1] = [402, 372, 664, 372];
  let s = `<path d="M${x0} ${y0}q131 44 ${x1 - x0} 0" stroke="${TINTA}" stroke-width="1.5" fill="none"/>`;
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + 44 * 2 * t * (1 - t);
    s += `<path d="M${x - 9} ${y}h18v15l-3 4-3-4-3 4-3-4-3 4-3-4z" fill="${col[i % 6]}"/><circle cx="${x}" cy="${y + 7}" r="2.6" fill="#fff"/>`;
  }
  return s;
}

export function pueblo(): string {
  luces.length = 0;
  const casas = edificios();
  let calles = '';
  for (const x of CALLES_X) calles += rect(x - 17, CALLES_Y[0], 34, CALLES_Y[2] - CALLES_Y[0] + 40, '#f0d29a');
  for (const y of CALLES_Y) {
    calles += rect(0, y - 14, ANCHO, 60, '#f0d29a') + rect(0, y + 42, ANCHO, 4, '#d9ae69');
    for (let x = 18; x < ANCHO; x += 47) calles += `<path d="M${x} ${y + 12 + ((x * 7) % 24)}h${9 + (x % 7)}" stroke="#dcb673" stroke-width="4" stroke-linecap="round"/>`;
  }
  let verde = '';
  for (const [x, y, r] of [[26, 330, 15], [200, 330, 0], [1210, 350, 19], [1206, 620, 17], [22, 600, 18], [392, 90, 0]] as const) if (r) verde += arbol(x, y, r);
  verde += nopal(1210, 470) + nopal(14, 470) + nopal(1052, 340) + nopal(202, 610) + arbol(424, 640, 20) + arbol(640, 640, 18, '#3c8a43', '#ff7a1a') + arbol(1042, 640, 16) + nopal(860, 610);
  for (let i = 0; i < 46; i++) {
    const x = (i * 197) % ANCHO;
    const y = [318, 344, 590, 612, 836][i % 5]!;
    verde += `<path d="M${x} ${y}l-3-8m3 8v-10m0 10l4-8" stroke="#5c9a3c" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  return `<defs>
    <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4cc3e6"/><stop offset="1" stop-color="#ffe2a6"/></linearGradient>
    <linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c9fc0"/><stop offset="1" stop-color="#0c6f96"/></linearGradient>
  </defs>
  ${rect(0, 0, ANCHO, ALTO, '#93c25c')}${rect(0, 0, ANCHO, 130, 'url(#cielo)')}
  <circle cx="196" cy="46" r="24" fill="#fff3c4"/>
  <path d="M0 96Q120 26 236 84T470 62T700 86T930 52T1230 92V150H0z" fill="#8fb9c9"/>
  <path d="M0 122Q160 66 330 112T660 98T960 112T1230 100V170H0z" fill="#6fae74"/>
  <path d="M0 150Q300 112 620 142T1230 134V220H0z" fill="#93c25c"/>
  ${calles}${verde}${casas}${papel()}
  <rect id="noche" width="${ANCHO}" height="${ALTO}" fill="#1a1250" opacity="0" pointer-events="none"/>
  <g id="luces" fill="#ffd35c" opacity="0" pointer-events="none">${luces.join('')}</g>
  <g id="gente"></g>
  <g id="nombres" text-anchor="middle" fill="#fff" stroke="${TINTA}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" pointer-events="none"></g>`;
}

/** Un vecino de cuerpo entero, con los pies en (0, 0). */
export function muneco(p: Persona, animo: number): string {
  const { ropa, pelo, piel, tocado } = p.look;
  const claro = parseInt(ropa.slice(1, 3), 16) > 0xe8 && parseInt(ropa.slice(5), 16) > 0xe8;
  const falda = p.genero === 'f';
  const boca = animo > 15 ? 'M-3.4-30q3.4 3.6 6.8 0' : animo < -20 ? 'M-3.4-28q3.4-3.6 6.8 0' : 'M-3-29h6';
  const cabello = {
    largo: `<path d="M-10-34q-2 14-1 17h22q1-3-1-17z" fill="${pelo}"/>`,
    rebozo: `<path d="M-12-36q-3 14-4 24h32q-1-10-4-24z" fill="#1c8fa3"/>`,
    chongo: `<circle cy="-46" r="5" fill="${pelo}"/>`,
    sombrero: '', gorra: '', calvo: '',
  }[tocado ?? 'calvo'];
  const encima = {
    largo: '', chongo: '',
    rebozo: `<path d="M-11-34a11 12 0 0 1 22 0q-3-6-11-6t-11 6z" fill="#1c8fa3"/>`,
    sombrero: `<ellipse cy="-39" rx="17" ry="4.4" fill="#e9c46a"/><path d="M-9-40q1-11 9-11t9 11z" fill="#e9c46a"/><path d="M-9-41h18" stroke="#a8480a" stroke-width="2.5"/>`,
    gorra: `<path d="M-10-36a10 10 0 0 1 20 0z" fill="#1f5fbf"/><path d="M7-37h11q-1 4-10 3z" fill="#123c8f"/>`,
    calvo: '',
  }[tocado ?? 'largo'];
  const copete = tocado === 'calvo' ? `<path d="M-10-32q-1-6 2-8M10-32q1-6-2-8" stroke="${pelo}" stroke-width="4" fill="none"/>` : `<path d="M-10-33a10 11 0 0 1 20 0q-4-6-10-6t-10 6z" fill="${pelo}"/>`;
  return `<ellipse cx="4" cy="0" rx="13" ry="4" fill="${TINTA}" opacity=".25"/>
    <path d="M-4-3v-7M4-3v-7" stroke="${falda ? piel : TINTA}" stroke-width="5"/><path d="M-7-1h6M2-1h6" stroke="${TINTA}" stroke-width="4" stroke-linecap="round"/>
    ${cabello}<path d="${falda ? 'M-6-25h12l6 19q-12 3-24 0z' : 'M-8-25h16l1 17q-9 2-18 0z'}" fill="${ropa}"${claro ? ` stroke="#8fb0c0" stroke-width="1.2"` : ''}/>
    <path d="M3-25h${falda ? '3l6 19q-4 1-7 1.300' : '5l1 17q-3 1-6 1'}z" fill="${TINTA}" opacity=".15"/>
    <path d="M-7-23l-4 11M7-23l4 11" stroke="${ropa}" stroke-width="4.5" stroke-linecap="round"/><circle cx="-11" cy="-11" r="2.4" fill="${piel}"/><circle cx="11" cy="-11" r="2.4" fill="${piel}"/>
    <circle cy="-33" r="9.500" fill="${piel}"/>${copete}<circle cx="-3.400" cy="-33" r="1.300" fill="${TINTA}"/><circle cx="3.400" cy="-33" r="1.300" fill="${TINTA}"/><path d="${boca}" stroke="${TINTA}" stroke-width="1.500" fill="none" stroke-linecap="round"/>${encima}`;
}
