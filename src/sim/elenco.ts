import type { LugarId } from './mapa.js';

export type AgenteId =
  | 'chayo' | 'nacho' | 'eusebio' | 'irma' | 'arnulfo' | 'lupita' | 'tono' | 'nadia' | 'beto'
  | 'meche' | 'julian' | 'rufina' | 'simon' | 'valeria' | 'guicho' | 'cata' | 'elias' | 'perla';

/** Rasgos de 0 a 1. Son los que hacen que dos agentes respondan distinto a lo mismo. */
export interface Rasgos {
  amable: number;
  chismoso: number;
  orgulloso: number;
  honrado: number;
  sociable: number;
}

export interface Persona {
  id: AgenteId;
  nombre: string;
  completo: string;
  genero: 'f' | 'm';
  edad: number;
  oficio: string;
  trabajo: LugarId;
  horario: [number, number];
  casa: LugarId;
  /** A dónde va cuando nadie la espera. */
  gusto: LugarId[];
  sueldo: number;
  rasgos: Rasgos;
  /** Quién es, en una frase. También se le da al modelo cuando los diálogos con Claude están encendidos. */
  retrato: string;
  meta: string;
  /** Lo que suelta en una plática cualquiera. */
  temas: string[];
  muletilla: string;
  soltero: boolean;
  look: { ropa: string; pelo: string; piel: string; tocado?: 'sombrero' | 'gorra' | 'chongo' | 'largo' | 'rebozo' | 'calvo' };
}

const r = (amable: number, chismoso: number, orgulloso: number, honrado: number, sociable: number): Rasgos =>
  ({ amable, chismoso, orgulloso, honrado, sociable });

export const ELENCO: readonly Persona[] = [
  { id: 'chayo', nombre: 'Chayo', completo: 'Chayo Rentería', genero: 'f', edad: 52, oficio: 'panadera', trabajo: 'panaderia', horario: [6, 14], casa: 'casa-rosa', gusto: ['mercado', 'iglesia'], sueldo: 90, rasgos: r(0.5, 0.5, 0.9, 0.9, 0.6), soltero: true,
    retrato: 'Hace el mejor pan del pueblo y no soporta que lo pongan en duda.', meta: 'Que su concha gane la feria regional', muletilla: 'y te lo digo de frente',
    temas: ['Hoy la masa subió como si tuviera prisa.', 'El horno viejo ya suena a tos, pero no lo cambio por nada.', 'Alguien compró doce conchas y no quiso decir para quién.', 'Dos levaduras se me murieron. Las otras trabajan el doble.', 'Al que pida pan sin gluten le doy una servilleta.'],
    look: { ropa: '#e8447a', pelo: '#3a2430', piel: '#c98a5e', tocado: 'chongo' } },
  { id: 'nacho', nombre: 'Nacho', completo: 'Nacho Bravo', genero: 'm', edad: 47, oficio: 'cantinero', trabajo: 'cantina', horario: [15, 23], casa: 'casa-amarilla', gusto: ['plaza', 'fonda'], sueldo: 95, rasgos: r(0.7, 0.6, 0.5, 0.6, 0.9), soltero: true,
    retrato: 'Sirve, escucha y se acuerda de todo lo que dijiste a la tercera copa.', meta: 'Traer un piano a la cantina', muletilla: 'aquí entre nos',
    temas: ['Anoche alguien brindó por un caballo que ya se murió.', 'El hielo dura más que las promesas en esa barra.', 'Estoy juntando para un piano, aunque sea desafinado.', 'Cambié de lugar una silla y tres clientes se perdieron.', 'La mejor propina es que se vayan a su hora.'],
    look: { ropa: '#2d7f5e', pelo: '#1f1a1c', piel: '#b9774c' } },
  { id: 'eusebio', nombre: 'Don Eusebio', completo: 'Eusebio Luna', genero: 'm', edad: 71, oficio: 'campanero', trabajo: 'iglesia', horario: [7, 13], casa: 'casa-loma', gusto: ['plaza', 'plaza', 'cantina'], sueldo: 55, rasgos: r(0.6, 0.4, 0.7, 0.95, 0.6), soltero: true,
    retrato: 'Toca las campanas desde los doce años y dice que cada una tiene su carácter.', meta: 'Encontrar quién herede las campanas', muletilla: 'en mis tiempos',
    temas: ['La campana chica anda de malas, se le oye.', 'Va a llover el jueves; me lo dijo la rodilla.', 'Nadie quiere aprender a tocar las doce como se debe.', 'Doce campanadas bien dadas valen más que un discurso.', 'Vi pasar un cometa a tu edad. O era un cohete.'],
    look: { ropa: '#6b5b95', pelo: '#e9e6e1', piel: '#b57a52', tocado: 'sombrero' } },
  { id: 'irma', nombre: 'Maestra Irma', completo: 'Irma Solís', genero: 'f', edad: 44, oficio: 'maestra', trabajo: 'escuela', horario: [8, 14], casa: 'casa-azul', gusto: ['plaza', 'radio'], sueldo: 85, rasgos: r(0.75, 0.2, 0.7, 0.95, 0.5), soltero: true,
    retrato: 'Corrige la ortografía de los letreros con gis rojo, sin pedir permiso.', meta: 'Abrir una biblioteca', muletilla: 'para ser exactos',
    temas: ['Un niño me preguntó si el mar tiene orillas por debajo.', 'El letrero del mercado sigue diciendo «aguacates» con hache.', 'Ya tengo cuarenta libros. Me falta el techo.', 'Puse un examen sorpresa y la sorprendida fui yo.', 'Una coma mal puesta ya causó dos pleitos este año.'],
    look: { ropa: '#1f5fbf', pelo: '#5a3222', piel: '#d9a274', tocado: 'largo' } },
  { id: 'arnulfo', nombre: 'Licenciado Paz', completo: 'Arnulfo Paz', genero: 'm', edad: 55, oficio: 'alcalde', trabajo: 'palacio', horario: [10, 15], casa: 'casa-loma', gusto: ['fonda', 'cantina', 'plaza'], sueldo: 130, rasgos: r(0.4, 0.5, 0.95, 0.35, 0.8), soltero: true,
    retrato: 'Ha inaugurado la misma fuente tres veces.', meta: 'Tener una estatua en vida', muletilla: 'como siempre he dicho',
    temas: ['Estamos por inaugurar la fuente. Otra vez, sí, pero mejor.', 'Una estatua discreta, digo yo, de dos metros.', 'El presupuesto está, lo que falta es encontrarlo.', 'Voy a formar una comisión que estudie las comisiones.', 'El bache de la entrada ya es patrimonio.'],
    look: { ropa: '#3b3f58', pelo: '#77706b', piel: '#cf9a6e' } },
  { id: 'lupita', nombre: 'Lupita', completo: 'Lupita Cantú', genero: 'f', edad: 23, oficio: 'locutora', trabajo: 'radio', horario: [9, 15], casa: 'casa-verde', gusto: ['plaza', 'mercado', 'fonda'], sueldo: 65, rasgos: r(0.6, 0.98, 0.4, 0.6, 0.95), soltero: true,
    retrato: 'Conduce el programa de la mañana y confunde primicia con secreto.', meta: 'Que la escuchen hasta la capital', muletilla: 'no es por nada, pero',
    temas: ['Hoy me pidieron la misma canción siete veces, la misma voz.', 'Tengo una primicia y me está quemando la lengua.', 'Si apagas la luz de la cabina, la antena zumba en fa.', 'Hoy leí el clima al revés y le atiné.', 'Se fue la señal justo en lo bueno. Yo no fui.'],
    look: { ropa: '#ffb000', pelo: '#2a1b3d', piel: '#d09466', tocado: 'largo' } },
  { id: 'tono', nombre: 'Toño', completo: 'Toño Rivas', genero: 'm', edad: 29, oficio: 'mecánico', trabajo: 'taller', horario: [9, 18], casa: 'casa-amarilla', gusto: ['cantina', 'lago'], sueldo: 75, rasgos: r(0.6, 0.3, 0.6, 0.5, 0.6), soltero: true,
    retrato: 'Arregla lo que sea, menos lo que promete para mañana.', meta: 'Echar a andar una lancha con motor de camión', muletilla: 'mañana queda',
    temas: ['La lancha ya prende. Lo que no hace es flotar.', 'Ese camión trae un ruido que no es del camión.', 'Me sobraron tres tornillos y todo funciona. Eso preocupa.', 'Le puse llanta de carretilla a una moto y no se queja.', 'Si suena, vive. Esa es mi garantía.'],
    look: { ropa: '#d2541b', pelo: '#241a16', piel: '#a8683f', tocado: 'gorra' } },
  { id: 'nadia', nombre: 'Doctora Ferrer', completo: 'Nadia Ferrer', genero: 'f', edad: 36, oficio: 'médica', trabajo: 'clinica', horario: [9, 16], casa: 'casa-azul', gusto: ['lago', 'plaza'], sueldo: 110, rasgos: r(0.8, 0.1, 0.5, 0.95, 0.4), soltero: true,
    retrato: 'Llegó por seis meses hace cuatro años y todavía no desempaca una caja.', meta: 'Decidir si se queda', muletilla: 'sin alarmarnos',
    temas: ['Tres pacientes con el mismo dolor: el de escuchar al alcalde.', 'Sigo teniendo una caja sin abrir. No sé qué guardé.', 'Receté una siesta y me la discutieron.', 'Alguien me pagó con una gallina. La gallina está sana.', 'Extraño el ruido de la ciudad, pero solo los martes.'],
    look: { ropa: '#f4f7fb', pelo: '#2b2020', piel: '#e0b088', tocado: 'chongo' } },
  { id: 'beto', nombre: 'Beto', completo: 'Beto Zamora', genero: 'm', edad: 33, oficio: 'fondero', trabajo: 'fonda', horario: [11, 19], casa: 'casa-rosa', gusto: ['mercado', 'cantina'], sueldo: 80, rasgos: r(0.8, 0.5, 0.6, 0.7, 0.8), soltero: true,
    retrato: 'Cocina como su abuela y jura que el mole es receta suya.', meta: 'Que un crítico pruebe su mole', muletilla: 'pruébale',
    temas: ['El mole lleva treinta ingredientes y uno es paciencia.', 'Le puse canela al café y se armó un debate.', 'Dicen que viene un crítico. Llevan un año diciéndolo.', 'Mi abuela decía que la sal se echa enojado o no se echa.', 'Hoy se acabó el arroz antes que el hambre.'],
    look: { ropa: '#c41e3a', pelo: '#33231d', piel: '#c08050' } },
  { id: 'meche', nombre: 'Doña Meche', completo: 'Meche Arriaga', genero: 'f', edad: 63, oficio: 'marchanta', trabajo: 'mercado', horario: [7, 15], casa: 'casa-verde', gusto: ['iglesia', 'panaderia', 'plaza'], sueldo: 70, rasgos: r(0.5, 0.9, 0.6, 0.7, 0.9), soltero: true,
    retrato: 'Vende verdura y datos; la verdura es más fresca.', meta: 'Saber quién le escribe a la doctora', muletilla: 'yo nomás digo lo que vi',
    temas: ['El jitomate está caro, pero el chisme está regalado.', 'A la doctora le llegó otra carta sin remitente.', 'Yo no pregunto. La gente sola se para y me cuenta.', 'Cuando alguien compra flores en martes, algo hizo.', 'A mí el cilantro me avisa cuando va a haber pleito.'],
    look: { ropa: '#8b2fa0', pelo: '#a39a97', piel: '#b87d55', tocado: 'rebozo' } },
  { id: 'julian', nombre: 'Padre Julián', completo: 'Julián Arce', genero: 'm', edad: 40, oficio: 'párroco', trabajo: 'iglesia', horario: [8, 18], casa: 'casa-loma', gusto: ['fonda', 'plaza', 'clinica'], sueldo: 50, rasgos: r(0.95, 0.15, 0.2, 0.9, 0.7), soltero: false,
    retrato: 'Media en todos los pleitos y pierde en todas las partidas de dominó.', meta: 'Que dos enemigos se den la mano', muletilla: 'con calma, hijo',
    temas: ['Perdí al dominó con tres seises en la mano. Tiene mérito.', 'Un pueblo entero cabe en una disculpa, si se dice bien.', 'Don Eusebio me regañó por tocar la campana a destiempo.', 'La misa estuvo llena. Regalaban tamales afuera.', 'He oído la misma confesión de cuatro personas distintas.'],
    look: { ropa: '#26242e', pelo: '#40302a', piel: '#d2a07a' } },
  { id: 'rufina', nombre: 'Rufina', completo: 'Rufina Ochoa', genero: 'f', edad: 58, oficio: 'campesina', trabajo: 'milpa', horario: [6, 13], casa: 'casa-loma', gusto: ['mercado', 'iglesia'], sueldo: 60, rasgos: r(0.55, 0.3, 0.85, 0.95, 0.4), soltero: true,
    retrato: 'Habla poco, y el pueblo entero se calla cuando lo hace.', meta: 'Que no le quiten el terreno del lindero', muletilla: 'así de fácil',
    temas: ['El maíz no miente: o hay agua o no hay.', 'Ese lindero lo puso mi padre. Ahí se queda.', 'Los cuervos ya conocen al espantapájaros. Se saludan.', 'La tierra no pide permiso ni da explicaciones.', 'Vino uno a medir. Se fue sin medir.'],
    look: { ropa: '#5f8f2f', pelo: '#6d6460', piel: '#9c6239', tocado: 'sombrero' } },
  { id: 'simon', nombre: 'Simón', completo: 'Simón Quiroz', genero: 'm', edad: 26, oficio: 'poeta', trabajo: 'plaza', horario: [11, 14], casa: 'casa-verde', gusto: ['cantina', 'lago', 'plaza'], sueldo: 28, rasgos: r(0.7, 0.4, 0.75, 0.45, 0.7), soltero: true,
    retrato: 'Escribe versos por encargo y debe dinero en tres idiomas.', meta: 'Terminar un poema', muletilla: 'si se me permite',
    temas: ['Encontré la rima de «murciélago». No la voy a decir.', 'Llevo un verso perfecto. Me falta el resto del poema.', 'Pagar es una forma de prosa.', 'Me encargaron un verso para una gallina. Pagan bien.', 'La luna de ayer estaba mal corregida.'],
    look: { ropa: '#12a5a5', pelo: '#4a2d1d', piel: '#d8a37a', tocado: 'largo' } },
  { id: 'valeria', nombre: 'Valeria', completo: 'Valeria Montes', genero: 'f', edad: 31, oficio: 'secretaria', trabajo: 'palacio', horario: [9, 16], casa: 'casa-azul', gusto: ['fonda', 'cantina', 'lago'], sueldo: 80, rasgos: r(0.5, 0.45, 0.6, 0.85, 0.6), soltero: true,
    retrato: 'Lleva las cuentas del palacio y una libreta aparte con las verdaderas.', meta: 'Publicar la libreta', muletilla: 'está por escrito',
    temas: ['La fuente ya costó como tres fuentes.', 'Tengo una libreta que pone nervioso a mi jefe.', 'Hoy firmé cuarenta hojas y ninguna decía nada.', 'Pedí tres clips y me mandaron un oficio.', 'Archivé un documento bajo la letra «ojalá».'],
    look: { ropa: '#e36bae', pelo: '#7a2e1d', piel: '#e2b48d', tocado: 'largo' } },
  { id: 'guicho', nombre: 'Güicho', completo: 'Güicho Peralta', genero: 'm', edad: 19, oficio: 'repartidor', trabajo: 'panaderia', horario: [7, 13], casa: 'casa-amarilla', gusto: ['taller', 'plaza', 'lago'], sueldo: 38, rasgos: r(0.65, 0.7, 0.35, 0.3, 0.85), soltero: true,
    retrato: 'Reparte pan en bicicleta; siempre llega una pieza menos.', meta: 'Comprarse una moto', muletilla: 'te lo juro',
    temas: ['La bici ya no frena, pero avisa.', 'El pan se cae solo, yo nomás lo recojo.', 'Me falta poco para la moto. Como todo, menos el tanque.', 'Hoy entregué todo completo. Casi todo. Lo importante.', 'Me siguió un perro y ahora tiene ruta fija.'],
    look: { ropa: '#ff7a3d', pelo: '#191416', piel: '#b87549', tocado: 'gorra' } },
  { id: 'cata', nombre: 'Cata', completo: 'Catalina Robles', genero: 'f', edad: 27, oficio: 'pescadora', trabajo: 'lago', horario: [6, 12], casa: 'casa-rosa', gusto: ['mercado', 'cantina', 'taller'], sueldo: 62, rasgos: r(0.6, 0.25, 0.65, 0.8, 0.5), soltero: true,
    retrato: 'Dice que en el lago hay algo grande y no acepta bromas al respecto.', meta: 'Atrapar lo que vive en el lago', muletilla: 'yo lo vi',
    temas: ['Volvió a romper la red. De adentro hacia afuera.', 'El lago amaneció callado. Eso es peor.', 'Mide como dos lanchas. No me mires así.', 'Saqué una bota. La otra la trae puesta algo.', 'El agua hoy estaba tibia donde no debía.'],
    look: { ropa: '#0f7ea8', pelo: '#0f0f14', piel: '#a9693f', tocado: 'chongo' } },
  { id: 'elias', nombre: 'Elías', completo: 'Elías Tovar', genero: 'm', edad: 60, oficio: 'relojero', trabajo: 'taller', horario: [10, 17], casa: 'casa-amarilla', gusto: ['plaza', 'iglesia', 'radio'], sueldo: 72, rasgos: r(0.6, 0.2, 0.8, 0.85, 0.35), soltero: true,
    retrato: 'Tiene cuarenta relojes y ninguno coincide. Él dice que es a propósito.', meta: 'Arreglar el reloj del palacio', muletilla: 'a su debido tiempo',
    temas: ['El reloj del palacio está bien dos veces al día. Le gana al alcalde.', 'Escuché un segundo de más anoche.', 'Un reloj parado también opina.', 'Vendí un reloj que atrasa. Lo compró alguien con prisa.', 'El tictac de la fonda no es de ningún reloj.'],
    look: { ropa: '#7c5a3a', pelo: '#cfc8c0', piel: '#cc9468', tocado: 'calvo' } },
  { id: 'perla', nombre: 'Perla', completo: 'Perla Domínguez', genero: 'f', edad: 38, oficio: 'cantante', trabajo: 'cantina', horario: [17, 23], casa: 'casa-verde', gusto: ['radio', 'panaderia', 'plaza'], sueldo: 78, rasgos: r(0.55, 0.6, 0.85, 0.65, 0.85), soltero: true,
    retrato: 'Cantó una noche en la capital y vive de contarlo.', meta: 'Grabar un disco', muletilla: 'cariño',
    temas: ['Cuando canté en la capital se fue la luz, y seguí.', 'Hoy traigo la voz en terciopelo, no me hagan gritar.', 'Un piano, nada más pido un piano.', 'Ensayé frente al espejo y me aplaudí de pie.', 'Mi peor público fue una boda sin novio.'],
    look: { ropa: '#b3001b', pelo: '#5b0f1f', piel: '#c98d63', tocado: 'largo' } },
];

export const PERSONA = Object.fromEntries(ELENCO.map((p) => [p.id, p])) as Record<AgenteId, Persona>;
export const INDICE = Object.fromEntries(ELENCO.map((p, i) => [p.id, i])) as Record<AgenteId, number>;
