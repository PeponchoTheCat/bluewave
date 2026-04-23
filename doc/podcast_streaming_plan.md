# Podcast Streaming Implementation Playbook

## Scope
Implementare lo streaming podcast on-demand in Bluewave mantenendo stabile il flusso radio live esistente.

## Companion Execution Board
- Task board operativa: `doc/podcast_streaming_task_board.md`

## Goal
Abilitare un'esperienza podcast completa:
- caricamento feed RSS,
- visualizzazione episodi,
- riproduzione episodio,
- progress/seek,
- resume posizione,
- test coverage coerente con TDD.

## Current State (Baseline)
- La vista podcasts mostra item statici da `PODCASTS`.
- `url` dei podcast punta al feed RSS ma viene trattato come stream audio diretto.
- `AudioService` e `PlayerBar` sono ottimizzati per radio live (metadata ICY), non per episodic playback.
- `StorageService` salva solo favorites.

## Non-Goals (for now)
- Download offline episodi.
- Gestione playlist podcast multi-coda.
- Autenticazione feed privati.

## Architecture Target
### 1) Domain model
Separare chiaramente:
- Podcast feed (`podcast`): metadati show + `feedUrl`.
- Podcast episode (`episode`): `audioUrl`, `publishedAt`, `duration`, `description`, `image`, `podcastId`.

### 2) Services
- `PodcastService`: fetch + parse feed RSS, normalize episodes, cache in-memory.
- `AudioService`: modalità `radio` vs `podcast`.
- `StorageService`: persistenza resume per episodio.

### 3) UI
- Vista podcasts: elenco show + elenco episodi.
- Player bar: rendering differenziato live/podcast.

## Milestones

## Milestone A - MVP Podcast Playback
### Deliverables
1. Aggiornare dataset podcast da `url` a `feedUrl`.
2. Introdurre `PodcastService` con API minime:
   - `getFeed(podcastId)`
   - `refreshFeed(podcastId)`
3. Parsing RSS con fallback robusto per campi mancanti.
4. Nuova UI episodi in sezione podcasts.
5. Click episodio -> `audioService.play(audioUrl, episode, { mode: 'podcast' })`.

### Acceptance Criteria
1. Selezionando un podcast compare una lista episodi valida.
2. Selezionando un episodio parte audio on-demand.
3. Nessuna regressione nella riproduzione radio.
4. Errori feed mostrati in UI in modo non bloccante.

### Tests Required
1. Unit `PodcastService`: parsing feed valido, feed malformato, feed senza enclosure.
2. Unit `App`: flusso selezione podcast -> episodio.
3. Regression radio: test existing su `AudioService` verdi.

## Milestone B - Progress, Seek, Resume
### Deliverables
1. Estendere stato `AudioService` per podcast:
   - `playbackMode`, `currentTime`, `duration`, `playbackRate`, `episodeId`.
2. API `AudioService`:
   - `seek(seconds)`
   - `setPlaybackRate(rate)`
3. Estendere `PlayerBar`:
   - progress reale per podcast,
   - seek slider,
   - tempo corrente/durata.
4. Estendere `StorageService` con resume map:
   - key: `episodeId`
   - value: `{ positionSec, updatedAt, completed }`.

### Acceptance Criteria
1. Seek funziona su episodio in play.
2. Al riavvio, episodio riprende da posizione salvata (se > soglia minima).
3. Completamento episodio marca `completed=true`.
4. Modalità radio invariata (no progress fake per podcast).

### Tests Required
1. Unit `AudioService`: update `timeupdate`, seek, end event.
2. Unit `StorageService`: save/load resume positions.
3. Unit `PlayerBar`: UI podcast progress e azioni seek.

## Milestone C - Hardening and UX Polish
### Deliverables
1. Cache feed con TTL e refresh esplicito.
2. Stato loading/error per feed e episodic list.
3. Media Session metadata podcast (title episodio + artist show).
4. Miglioramenti di resilienza per feed eterogenei.

### Acceptance Criteria
1. Feed non viene rifetchato inutilmente durante navigazione interna.
2. Messaggi errore/empty-state consistenti e non invasivi.
3. Media controls OS aggiornano metadata podcast corretti.

### Tests Required
1. Unit su cache TTL del `PodcastService`.
2. Unit su fallback campi RSS eterogenei.

## Execution Order (Strict)
1. Data model podcast (`feedUrl`) + tests aggiornati.
2. `PodcastService` + tests parser.
3. Integrazione UI podcasts (show + episodes).
4. Integrazione `AudioService` mode podcast.
5. Progress/seek/resume + tests.
6. Hardening + cleanup + full test run.

## File-Level Work Map
- `src/renderer/src/data/stations.js`
- `src/renderer/src/services/PodcastService.js` (new)
- `src/renderer/src/services/AudioService.js`
- `src/renderer/src/services/StorageService.js`
- `src/renderer/src/App.vue`
- `src/renderer/src/components/PlayerBar.vue`
- `src/renderer/src/components/StationList.vue` (se riuso, altrimenti nuovo componente)
- `tests/unit/PodcastService.spec.js` (new)
- `tests/unit/AudioService.spec.js`
- `tests/unit/App.spec.js`
- `tests/unit/PlayerBar.spec.js`
- `tests/unit/StorageService.spec.js`

## Coding Constraints for Agents
1. Non rompere API pubbliche esistenti salvo necessità documentata.
2. Ogni modifica funzionale deve avere test associato.
3. Non introdurre dipendenze senza motivazione (preferire Web APIs native).
4. Conservare naming e stile attuali del progetto.
5. Non rimuovere il percorso radio ICY metadata già funzionante.

## Validation Checklist
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npx vitest run tests/unit/AudioService.spec.js`
- [ ] test unitari nuovi podcast verdi
- [ ] verifica manuale radio + podcast in dev mode

## Suggested Agent Prompt (Reusable)
Use this exact prompt for any implementation sub-agent:

"Implement Milestone X from doc/podcast_streaming_plan.md.
Respect TDD: write/update tests first, then code.
Do not regress radio playback behavior.
At the end, run targeted tests and summarize:
1) changed files,
2) acceptance criteria status,
3) remaining risks."
