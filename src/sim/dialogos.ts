import type { Azar } from './azar.js';
import type { Persona } from './elenco.js';

type Lineas = [quien: 'a' | 'b', texto: string][];
const may = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Lo que se agrega cada vez que un chisme cambia de boca con alguien dado a inflarlo. */
export const INFLADO = ['', ', y no fue la primera vez', ', y medio pueblo lo vio'];

export function charla(z: Azar, a: Persona, b: Persona, afecto: number): Lineas {
  const abre = z.de(a.temas);
  if (afecto < -20)
    return [['a', abre], ['b', z.de(['Ajá.', 'No te pregunté.', 'Tengo prisa.', 'Qué interesante. Para ti.'])], ['a', z.de(['Buenas tardes, entonces.', 'Era por platicar.', 'Ya veo cómo andamos.'])]];
  const sigue = z.de([
    `Eso mismo pensaba yo, ${b.muletilla}.`,
    `¿Y qué vas a hacer, ${a.nombre}?`,
    'No me hagas reír, que hoy vengo en plan formal.',
    `Mira, ${b.muletilla}: eso no se arregla solo.`,
    'Cuéntame más, que tengo tiempo.',
    `Solo tú, ${a.nombre}, solo tú.`,
  ]);
  return z.suerte(0.5)
    ? [['a', abre], ['b', sigue], ['a', z.de([`Así es esto, ${a.muletilla}.`, 'Un día de estos te cuento completo.', 'Tú sí me entiendes.', 'Pues ahí la llevamos.'])]]
    : [['a', abre], ['b', sigue], ['a', '¿Y tú, qué novedades?'], ['b', z.de(b.temas)]];
}

export function chisme(z: Azar, a: Persona, texto: string, exag: number, cree: boolean): Lineas {
  return [
    ['a', z.de(['¿Ya supiste?', `Mira, ${a.muletilla}.`, 'Esto no lo oíste de mí.', 'Acércate, que hay orejas.'])],
    ['a', `${may(texto)}${INFLADO[exag]}.`],
    ['b', cree ? z.de(['¡No me digas!', 'Ya se me hacía raro.', 'Con razón andaba así.', '¿Y quién más lo sabe?']) : z.de(['Eso no lo creo.', 'Me suena a cuento, la verdad.', 'Cuidado con lo que repites.'])],
  ];
}

export function revelacion(z: Azar, texto: string, malo: boolean): Lineas {
  return malo
    ? [['a', z.de(['Te lo digo porque te toca saberlo.', 'Siéntate tantito.', 'No sé si deba, pero ahí va.'])], ['a', `${may(texto)}.`], ['b', z.de(['¿Quién te dijo eso?', 'Me va a oír.', 'Con que esas tenemos.', 'Mira nada más.'])]]
    : [['a', z.de(['A que no sabes.', 'Esto te va a gustar.'])], ['a', `${may(texto)}.`], ['b', z.de(['No me lo esperaba.', 'Mira qué detalle.', 'Tendré que dar las gracias.'])]];
}

export function prestamo(z: Azar, monto: number, acepta: boolean): Lineas {
  return [
    ['a', z.de([`¿Me prestas ${monto} pesos? Te los pago en tres días.`, `Traigo la bolsa vacía. Con ${monto} pesos salgo del apuro, tres días nada más.`])],
    ['b', acepta ? z.de(['Tres días. Los voy a contar.', 'Toma, pero no me hagas buscarte.', 'Va, pero me acuerdo de todo.']) : z.de(['Hoy no puedo.', 'Todavía me acuerdo de la última vez.', 'Pídele al alcalde, que a él le sobra.'])],
    ['a', acepta ? z.de(['Palabra.', 'No te vas a arrepentir.']) : z.de(['Ni hablar.', 'Lo voy a tener presente.'])],
  ];
}

export function pago(z: Azar, monto: number, tarde: boolean): Lineas {
  return [
    ['a', tarde ? `Aquí están tus ${monto} pesos. Tarde, ya sé.` : `Tus ${monto} pesos, completos.`],
    ['b', tarde ? z.de(['Más vale.', 'Ya los daba por perdidos.']) : z.de(['Así da gusto.', 'Contigo sí se puede.'])],
  ];
}

export type Respuesta = 'disculpa' | 'niega' | 'ataca' | 'paga';
export function reclamo(z: Azar, b: Persona, motivo: string, resp: Respuesta, acepta: boolean, vuelta: number): Lineas {
  const abre = vuelta > 1 ? z.de(['Otra vez tú y yo.', 'No se me ha olvidado.', 'Pensaste que ya se me había pasado.']) : z.de([`${b.nombre}, tú y yo tenemos que hablar.`, 'A ti te andaba buscando.', 'Dímelo en la cara.']);
  const ls: Lineas = [['a', abre], ['a', motivo]];
  if (resp === 'paga') ls.push(['b', 'Ya, ya. Aquí está lo tuyo.'], ['a', 'Era lo único que pedía.']);
  else if (resp === 'disculpa')
    ls.push(['b', z.de(['Tienes razón. Me equivoqué.', 'No tengo cómo defenderme. Perdón.', 'Me da vergüenza. Discúlpame.'])],
      ['a', acepta ? z.de(['Con eso me basta.', 'Va. Pero que no se repita.', 'Ya, dame la mano.']) : z.de(['Las disculpas no me sirven.', 'Hoy no te lo acepto.'])]);
  else if (resp === 'niega')
    ls.push(['b', z.de(['Eso es mentira y lo sabes.', '¿Quién te llenó la cabeza?', `Yo no hice nada, ${b.muletilla}.`])], ['a', z.de(['Hay quien te vio.', 'Todavía lo niegas.', 'Qué poca.'])], ['b', 'Pues créele a quien quieras.']);
  else
    ls.push(['b', z.de(['¿Y qué? Alguien tenía que decirlo.', '¿Tú me vas a dar lecciones a mí?', 'Lo hice y lo volvería a hacer.'])], ['a', z.de(['Conmigo ya no cuentes.', 'Se te acabó el saludo.', 'Esto no se queda así.'])], ['b', z.de(['¡Mejor!', 'Ahí está la calle.', 'Qué miedo.'])]);
  return ls;
}

export function disculpa(z: Azar, acepta: boolean): Lineas {
  return [
    ['a', z.de(['Vengo a pedirte perdón.', 'Me tragué el orgullo para venir, así que escúchame.', 'Le di vueltas toda la noche. La regué.'])],
    ['b', acepta ? z.de(['Ya era hora. Ven, siéntate.', 'Yo también dije cosas.', 'Está bien. Borrón y cuenta nueva.']) : z.de(['Todavía no.', 'Te escuché. Es todo lo que te puedo dar hoy.'])],
    ['a', acepta ? 'Se me quitó un peso de encima.' : 'Lo entiendo.'],
  ];
}

export function mediacion(z: Azar, b: Persona, otro: Persona, cede: boolean): Lineas {
  return [
    ['a', `${b.nombre}, ¿cuánto llevas sin hablarle a ${otro.nombre}?`],
    ['b', z.de(['Lo que haga falta.', 'Ya ni cuento.', `Que empiece ${otro.nombre}.`])],
    ['a', z.de(['Alguien tiene que ir primero. Siempre es quien tiene más cabeza.', 'El rencor pesa y no se vende por kilo.', 'No te pido que olvides. Te pido que vayas.'])],
    ['b', cede ? z.de(['Está bien. Voy a ir.', 'Lo hago por usted.']) : z.de(['No, padre. Todavía no.', 'Rece por mí, porque no voy.'])],
  ];
}

export function coqueteo(z: Azar, a: Persona, b: Persona, bien: boolean): Lineas {
  return [
    ['a', z.de([`Hoy te ves como si el día fuera tuyo, ${b.nombre}.`, `Venía pensando en otra cosa y apareciste.`, `Te guardé lugar. Siempre te guardo lugar.`])],
    ['b', bien ? z.de(['Sigue, que voy bien de tiempo.', 'Eso se lo dices a todo el pueblo.', 'Ya me hiciste reír.']) : z.de(['¿Te sientes bien?', 'Ay, no empieces.'])],
    ['a', bien ? z.de(['Solo a ti.', `Es la verdad, ${a.muletilla}.`]) : 'Era una forma de decir buenas tardes.'],
  ];
}

export function declaracion(z: Azar, b: Persona, si: boolean): Lineas {
  return [
    ['a', z.de(['Llevo días ensayando esto y ya se me olvidó.', 'Te lo voy a decir antes de que se me quite el valor.'])],
    ['a', z.de([`Me gustas, ${b.nombre}. Así, sin adornos.`, 'Quiero que me esperes cuando salga del trabajo. Hoy y luego todos los días.'])],
    ['b', si ? z.de(['Te tardaste.', 'Ya lo sabía el pueblo entero. Faltabas tú.', 'Entonces camina conmigo.']) : z.de(['Te aprecio. Nada más que eso.', 'No me hagas esto, que eres de mis personas favoritas.'])],
  ];
}

export function reflexion(z: Azar, nombre: string | null, valor: number, meta: string): string {
  if (!nombre) return z.de([`Pensé en lo de siempre. ${meta}.`, `Día tranquilo. Sigo en lo mío: ${meta.toLowerCase()}.`]);
  return valor < 0
    ? z.de([`A ${nombre} ya no le creo tan fácil.`, `Voy a andar con cuidado con ${nombre}.`, `Lo de ${nombre} no me dejó dormir.`])
    : z.de([`${nombre} vale más de lo que dice la gente.`, `Me hizo bien lo de ${nombre}.`, `Tengo que buscar más a ${nombre}.`]);
}
