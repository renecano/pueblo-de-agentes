import type { AgenteId } from './elenco.js';
import type { LugarId } from './mapa.js';

/** Chispas: algo pequeño que pasa en la mañana. Lo que el pueblo haga con eso ya no está escrito. */
export interface Semilla {
  tipo: 'desaire' | 'favor';
  sujeto: AgenteId;
  objeto: AgenteId;
  lugar: LugarId;
  texto: string;
  aTi: string;
  peso: number;
}

const mal = (sujeto: AgenteId, objeto: AgenteId, lugar: LugarId, peso: number, texto: string, aTi: string): Semilla =>
  ({ tipo: 'desaire', sujeto, objeto, lugar, peso, texto, aTi });
const bien = (sujeto: AgenteId, objeto: AgenteId, lugar: LugarId, peso: number, texto: string, aTi: string): Semilla =>
  ({ tipo: 'favor', sujeto, objeto, lugar, peso, texto, aTi });

export const SEMILLAS: readonly Semilla[] = [
  mal('beto', 'chayo', 'fonda', 6, 'Beto dijo que el pan de Chayo sirve para calzar mesas', 'Beto dijo que tu pan sirve para calzar mesas'),
  mal('chayo', 'beto', 'panaderia', 6, 'Chayo anda diciendo que el mole de Beto es de frasco', 'Chayo anda diciendo que tu mole es de frasco'),
  mal('arnulfo', 'rufina', 'palacio', 8, 'el Licenciado Paz mandó medir el lindero de Rufina para quitarle una franja', 'el Licenciado Paz mandó medir tu lindero para quitarte una franja'),
  mal('tono', 'guicho', 'taller', 5, 'Toño le devolvió la bici a Güicho con un freno de adorno', 'Toño te devolvió la bici con un freno de adorno'),
  mal('irma', 'meche', 'mercado', 5, 'la Maestra Irma le corrigió con gis rojo el letrero a Doña Meche', 'la Maestra Irma te corrigió el letrero con gis rojo'),
  mal('lupita', 'simon', 'radio', 7, 'Lupita leyó al aire un poema privado de Simón', 'Lupita leyó al aire tu poema privado'),
  mal('perla', 'nacho', 'cantina', 5, 'Perla desafinó y le echó la culpa a la cantina de Nacho', 'Perla desafinó y le echó la culpa a tu cantina'),
  mal('elias', 'eusebio', 'iglesia', 6, 'Elías dijo que las campanas de Don Eusebio dan la hora equivocada', 'Elías dijo que tus campanas dan la hora equivocada'),
  mal('eusebio', 'elias', 'plaza', 5, 'Don Eusebio dijo que los relojes de Elías son pura decoración', 'Don Eusebio dijo que tus relojes son pura decoración'),
  mal('meche', 'nadia', 'mercado', 7, 'Doña Meche abrió a contraluz una carta de la Doctora Ferrer', 'Doña Meche abrió a contraluz una carta tuya'),
  mal('guicho', 'chayo', 'panaderia', 5, 'Güicho se comió medio pedido y le dijo a Chayo que se había caído', 'Güicho se comió medio pedido y te dijo que se había caído'),
  mal('nacho', 'tono', 'cantina', 5, 'Nacho le contó a la barra que la lancha de Toño se hundió amarrada', 'Nacho le contó a la barra que tu lancha se hundió amarrada'),
  mal('arnulfo', 'valeria', 'palacio', 7, 'el Licenciado Paz firmó como suyo el trabajo de Valeria', 'el Licenciado Paz firmó como suyo tu trabajo'),
  mal('valeria', 'arnulfo', 'fonda', 7, 'Valeria enseñó una hoja donde el Licenciado Paz cobró la fuente dos veces', 'Valeria enseñó una hoja donde cobraste la fuente dos veces'),
  mal('simon', 'perla', 'plaza', 6, 'Simón escribió que Perla canta como puerta con historia', 'Simón escribió que cantas como puerta con historia'),
  mal('tono', 'cata', 'lago', 6, 'Toño dijo que el monstruo de Cata es una llanta', 'Toño dijo que tu monstruo del lago es una llanta'),
  mal('rufina', 'cata', 'milpa', 4, 'Rufina dijo que Cata pesca puro cuento', 'Rufina dijo que pescas puro cuento'),
  mal('nadia', 'beto', 'clinica', 4, 'la Doctora Ferrer le prohibió a dos pacientes la fonda de Beto', 'la Doctora Ferrer le prohibió tu fonda a dos pacientes'),
  mal('lupita', 'irma', 'radio', 5, 'Lupita anunció que la biblioteca de la Maestra Irma no va a abrir nunca', 'Lupita anunció que tu biblioteca no va a abrir nunca'),
  mal('meche', 'perla', 'mercado', 6, 'Doña Meche contó que Perla nunca cantó en la capital', 'Doña Meche contó que nunca cantaste en la capital'),
  bien('nadia', 'rufina', 'clinica', 5, 'la Doctora Ferrer curó a Rufina y no le quiso cobrar', 'la Doctora Ferrer te curó y no te quiso cobrar'),
  bien('elias', 'irma', 'escuela', 5, 'Elías arregló de noche el reloj de la escuela sin decirle a la Maestra Irma', 'Elías arregló de noche el reloj de tu escuela'),
  bien('cata', 'beto', 'lago', 4, 'Cata le guardó a Beto el mejor pescado', 'Cata te guardó el mejor pescado'),
  bien('nacho', 'simon', 'cantina', 4, 'Nacho le borró la cuenta a Simón', 'Nacho te borró la cuenta'),
  bien('rufina', 'guicho', 'milpa', 4, 'Rufina le regaló un costal de elotes a Güicho', 'Rufina te regaló un costal de elotes'),
  bien('simon', 'eusebio', 'iglesia', 5, 'Simón subió a aprender las campanas con Don Eusebio', 'Simón subió a aprender tus campanas'),
  bien('chayo', 'julian', 'panaderia', 4, 'Chayo le dejó pan al Padre Julián para los que no tienen', 'Chayo te dejó pan para los que no tienen'),
  bien('perla', 'lupita', 'radio', 4, 'Perla cantó gratis en el programa de Lupita', 'Perla cantó gratis en tu programa'),
];

export const BOTIN: Partial<Record<LugarId, { dueno: AgenteId; cosa: string }>> = {
  panaderia: { dueno: 'chayo', cosa: 'la caja de las conchas' },
  fonda: { dueno: 'beto', cosa: 'el frasco de las propinas' },
  cantina: { dueno: 'nacho', cosa: 'el ahorro del piano' },
  mercado: { dueno: 'meche', cosa: 'la bolsa del cambio' },
  iglesia: { dueno: 'eusebio', cosa: 'la limosna de las campanas' },
  taller: { dueno: 'elias', cosa: 'un reloj de bolsillo' },
};
