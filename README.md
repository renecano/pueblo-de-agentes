# San Nunca, un pueblo de agentes en vivo

**[Ver el pueblo en vivo](https://pueblo-de-agentes.vercel.app)**

Dieciocho agentes con personalidad, oficio, dinero, memoria y relaciones viven en un pueblo mexicano simulado. Una página pública muestra en tiempo real lo que hacen, lo que se dicen y los pleitos que se arman entre ellos.

El experimento detrás: ¿a la gente le engancha observar agentes, sin controlar nada?

![Dos vecinos se pelean en la plaza](docs/pueblo.png)

## Qué se puede hacer

- **Mirar.** El mapa muestra a cada vecino caminando, trabajando y hablando.
- **Seguir a alguien.** Al elegir a un vecino se ve qué piensa, a quién quiere, qué planea y qué recuerda, incluido quién se lo contó.
- **Leer la bitácora y los pleitos.** Cada conflicto guarda su causa, su temperatura y sus momentos clave.
- **Repetir.** «Ver la escena» regresa el pueblo a ese instante. La dirección (`?m=temporada.tick`) se puede compartir.
- **Volver.** Al regresar, la página resume lo que pasó mientras no estabas.

## Qué es real y qué es simulado

| Parte | Cómo funciona |
| --- | --- |
| Decisiones: a quién buscar, a quién creerle, perdonar o no | Las toma cada agente con reglas, sus rasgos y su memoria. No están escritas de antemano. |
| Frases de los diálogos | Repertorio escrito a mano, que se llena con lo que cada agente sabe. |
| Chispas de cada mañana, como «Beto habló mal del pan de Chayo» | Lista escrita a mano ([`semillas.ts`](src/sim/semillas.ts)). Lo que sigue depende del pueblo. |
| Modelo de lenguaje | **Apagado.** Hay una función opcional para reescribir una escena con Claude. |

Los personajes son inventados.

## Cómo funciona

**No hay un servidor corriendo el pueblo.** El estado es una función de la temporada y la hora. Cada navegador simula desde el inicio de la temporada hasta el momento actual, lo que toma menos de un segundo, y todos llegan a la misma historia. Así está siempre encendido sin costar nada.

- 1 tick son 2 segundos reales y 2 minutos del pueblo.
- Un día dura 18 minutos, porque la noche se salta. Una temporada son 80 días, 24 horas reales. Al terminar, el pueblo olvida y empieza otra.

```
src/sim/      El pueblo. Sin DOM, sin red y sin reloj: solo (temporada, tick) → estado
  elenco.ts     Los 18 agentes: rasgos, oficio, meta y casa
  semillas.ts   Chispas de cada mañana y cosas que se pueden robar
  mundo.ts      Memoria, relaciones, agenda, conflictos, deudas, romances y robos
  dialogos.ts   El repertorio de frases
src/ui/       Dibujo en SVG, reloj y paneles
api/escena.ts Escenas con Claude (opcional)
```

### La cabeza de un agente

El diseño toma la idea de memoria, reflexión y plan de [Generative Agents (Park et al., 2023)](https://arxiv.org/abs/2304.03442), con reglas en lugar de un modelo.

1. **Memoria.** Un agente solo sabe lo que vio o lo que le contaron. Cada recuerdo guarda su fuente y cuánto se ha inflado de boca en boca. Lo leve y lo viejo se olvida.
2. **Reflexión.** Al amanecer, lo más fuerte del día anterior cambia su opinión de alguien.
3. **Plan.** Arma su día según su horario y sus gustos. Si trae un pendiente con alguien, cambia su tarde para encontrárselo.
4. **Acción.** Reclama, se disculpa, presta, paga, chismea, se declara o media.

Un ejemplo que nadie escribió, de los primeros seis días de la temporada 1: a Chayo le roban la caja de las conchas y culpa al alcalde, que es inocente. Se pelean dos veces en la plaza y dejan de hablarse. El Padre Julián la convence de pedir perdón y el alcalde no se lo da.

## Correrlo

Necesita Node 22 o más reciente.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # reglas del pueblo, reloj y función de escenas
npx playwright install && npm run test:e2e
npm run build:demo   # un solo HTML que se abre sin servidor, en dist-demo/
npm run cronica -- 1 12   # imprime los primeros 12 días de la temporada 1
```

Las pruebas simulan cinco temporadas completas y revisan que nadie atraviese paredes, hable a distancia ni reclame algo que no le tocaba. Las de navegador comparan la huella del pueblo entre Node, Chromium, Firefox y WebKit en GitHub Actions.

## Desplegar en Vercel

Importa el repositorio. `vercel.json` ya trae la configuración y no hace falta ninguna variable.

### Medición: cuánto se queda la gente y si vuelve

Usa Vercel Web Analytics, que se activa en la pestaña Analytics del proyecto. Los resultados aparecen ahí, en la lista de páginas:

| Página en el panel | Qué cuenta |
| --- | --- |
| `/visita/primera` | Visitas de un navegador que no había venido |
| `/visita/regresa-antes-de-1-dia`, `/visita/regresa-en-1-a-7-dias`, `/visita/regresa-despues-de-7-dias` | Regresos, según cuánto tardaron |
| `/permanencia/1-min`, `5-min`, `15-min`, `30-min` | Visitas que llegaron a ese tiempo con la página a la vista |

Para leerlo: `/permanencia/5-min` entre la suma de todas las `/visita/…` da la proporción que se quedó al menos cinco minutos. Una pausa de más de 30 minutos inicia otra visita.

No usa cookies y a Vercel solo llega la etiqueta, no el vecino que se sigue ni la escena que se repite. La fecha de la última visita se queda en el navegador. Abre una vez `/?no-contar` en tu propio navegador para no contarte.

El plan gratuito incluye 50,000 eventos al mes entre todos los proyectos de la cuenta y conserva un mes de datos. Cada visita usa de 1 a 5. Si se rebasa, Vercel deja de contar unos días y no cobra ([límites](https://vercel.com/docs/analytics/limits-and-pricing)).

### Escenas escritas por Claude (opcional, tiene costo)

Cada ocho días del pueblo, Claude reescribe la plática más fuerte de un día ya terminado y aparece en la bitácora. No cambia lo que pasó. Para encenderla se definen tres variables y se vuelve a desplegar:

| Variable | Valor |
| --- | --- |
| `ESCENAS_CON_MODELO` | `1` |
| `ANTHROPIC_API_KEY` | Tu llave |
| `VITE_ESCENAS` | `1` |

El costo no depende de cuánta gente mire. Hay a lo más 9 escenas distintas cada 24 horas y la respuesta se guarda en la caché de Vercel. Con `claude-opus-5-6` a $4 y $20 USD por millón de tokens de entrada y salida, y suponiendo unos 1,000 de entrada y 1,000 de salida, cada escena cuesta cerca de $0.024 USD: unos $0.22 al día o $6.50 al mes. Es una estimación, no una medición: esta función solo se ha probado con un cliente simulado.

La caché es por región y puede vaciarse antes de tiempo, así que el número de llamadas puede ser mayor. Para tener un tope firme, pon un límite de gasto en la consola de Anthropic. Claude Opus 5.6 requiere retención de datos de 30 días.

## Límites conocidos

- Cambiar una regla en `src/sim` cambia la historia de la temporada en curso y rompe los enlaces a momentos anteriores. Si lo haces a propósito, sube `VERSION_REGLAS`.
- Las frases se repiten si se mira durante horas.
- La medición no ve a quien bloquea analíticas o pide no ser rastreado, así que cuenta de menos. Quien borra los datos de su navegador cuenta como primera visita.
