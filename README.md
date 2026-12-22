# San Nunca, a live town of agents

**[Watch the town live](https://pueblo-de-agentes.vercel.app)**

Eighteen agents with personalities, trades, money, memory and relationships live in a simulated Mexican town. A public page shows in real time what they do, what they say to each other and the feuds that break out between them. The page and the dialogues are in Spanish.

The experiment behind it: do people get hooked on watching agents without controlling anything?

![Two neighbors fighting in the plaza](docs/pueblo.png)

## What you can do

- **Watch.** The map shows every neighbor walking, working and talking.
- **Follow someone.** Pick a neighbor to see what they think, who they like, what they are planning and what they remember, including who told them.
- **Read the log and the feuds.** Each conflict keeps its cause, its temperature and its key moments.
- **Replay.** "Ver la escena" (watch the scene) takes the town back to that instant. The address (`?m=season.tick`) can be shared.
- **Come back.** When you return, the page sums up what happened while you were away.

## What is real and what is simulated

| Part | How it works |
| --- | --- |
| Decisions: who to look for, who to believe, whether to forgive | Each agent makes them with rules, its traits and its memory. They are not scripted. |
| Dialogue lines | A hand-written repertoire, filled in with what each agent knows. |
| Each morning's sparks, such as "Beto badmouthed Chayo's bread" | A hand-written list ([`semillas.ts`](src/sim/semillas.ts)). What follows depends on the town. |
| Language model | **Off.** There is an optional feature to rewrite a scene with Claude. |

The characters are fictional.

## How it works

**There is no server running the town.** The state is a function of the season and the time. Each browser simulates from the start of the season to the present moment, which takes less than a second, and they all arrive at the same story. That way it is always on and costs nothing.

- 1 tick is 2 real seconds and 2 town minutes.
- A day lasts 18 minutes, because the night is skipped. A season is 80 days, 24 real hours. When it ends, the town forgets and another one begins.

```
src/sim/      The town. No DOM, no network and no clock: just (season, tick) → state
  elenco.ts     The 18 agents: traits, trade, goal and home
  semillas.ts   Each morning's sparks and things that can be stolen
  mundo.ts      Memory, relationships, schedule, conflicts, debts, romances and thefts
  dialogos.ts   The repertoire of lines
src/ui/       SVG drawing, clock and panels
api/escena.ts Scenes with Claude (optional)
```

### Inside an agent's head

The design takes the idea of memory, reflection and planning from [Generative Agents (Park et al., 2023)](https://arxiv.org/abs/2304.03442), with rules instead of a model.

1. **Memory.** An agent only knows what it saw or what it was told. Each memory keeps its source and how much it has been inflated by word of mouth. Minor and old things are forgotten.
2. **Reflection.** At dawn, the strongest event of the previous day changes its opinion of someone.
3. **Plan.** It builds its day from its schedule and its tastes. If it has unfinished business with someone, it changes its afternoon to run into them.
4. **Action.** It confronts, apologizes, lends, pays, gossips, declares its love or mediates.

An example nobody wrote, from the first six days of season 1: someone steals Chayo's box of conchas (sweet bread) and Chayo blames the mayor, who is innocent. They fight twice in the plaza and stop speaking. Father Julián persuades Chayo to apologize, and the mayor refuses to forgive.

## Run it

It needs Node 22 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # town rules, clock and scene function
npx playwright install && npm run test:e2e
npm run build:demo   # a single HTML file that opens without a server, in dist-demo/
npm run cronica -- 1 12   # prints the first 12 days of season 1
```

The tests simulate five full seasons and check that nobody walks through walls, talks from a distance or complains about something that wasn't theirs to complain about. The browser tests compare the town's fingerprint across Node, Chromium, Firefox and WebKit in GitHub Actions.

## Deploy to Vercel

Import the repository. `vercel.json` already has the configuration and no variables are needed.

### Measurement: how long people stay and whether they return

It uses Vercel Web Analytics, which is turned on in the project's Analytics tab. The results show up there, in the list of pages:

| Page in the dashboard | What it counts |
| --- | --- |
| `/visita/primera` | Visits from a browser that had not been here before |
| `/visita/regresa-antes-de-1-dia`, `/visita/regresa-en-1-a-7-dias`, `/visita/regresa-despues-de-7-dias` | Return visits, by how long they took: under 1 day, 1 to 7 days, over 7 days |
| `/permanencia/1-min`, `5-min`, `15-min`, `30-min` | Visits that reached that time with the page in view |

To read it: `/permanencia/5-min` divided by the sum of all the `/visita/…` pages gives the share that stayed at least five minutes. A pause of more than 30 minutes starts another visit.

It uses no cookies, and Vercel only receives the label, not which neighbor is being followed or which scene is replayed. The date of the last visit stays in the browser. Open `/?no-contar` once in your own browser so you are not counted.

The free plan includes 50,000 events a month across all the projects in the account and keeps one month of data. Each visit uses 1 to 5. If the limit is exceeded, Vercel stops counting for a few days and does not charge ([limits](https://vercel.com/docs/analytics/limits-and-pricing)).

### Scenes written by Claude (optional, costs money)

Every eight town days, Claude rewrites the most intense conversation of a day that has already ended, and it appears in the log. It does not change what happened. To turn it on, set three variables and redeploy:

| Variable | Value |
| --- | --- |
| `ESCENAS_CON_MODELO` | `1` |
| `ANTHROPIC_API_KEY` | Your key |
| `VITE_ESCENAS` | `1` |

The cost does not depend on how many people are watching. There are at most 9 different scenes every 24 hours, and the response is stored in Vercel's cache. With `claude-opus-5-6` at $4 and $20 USD per million input and output tokens, and assuming about 1,000 input and 1,000 output, each scene costs about $0.024 USD: roughly $0.22 a day or $6.50 a month. This is an estimate, not a measurement: the feature has only been tested with a simulated client.

The cache is per region and can be cleared early, so the number of calls may be higher. For a hard cap, set a spending limit in the Anthropic console. Claude Opus 5.6 requires 30-day data retention.

## Known limits

- Changing a rule in `src/sim` changes the story of the current season and breaks links to earlier moments. If you do it on purpose, bump `VERSION_REGLAS`.
- The lines repeat if you watch for hours.
- The measurement does not see people who block analytics or ask not to be tracked, so it undercounts. Anyone who clears their browser data counts as a first visit.
