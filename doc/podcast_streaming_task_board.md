# Podcast Streaming Task Board

## Purpose
Questa board traduce il playbook in task atomici, verificabili e assegnabili a uno o più agenti AI.

## Source of Truth
- Base plan: `doc/podcast_streaming_plan.md`
- Questa board: `doc/podcast_streaming_task_board.md`

## Global Rules (apply to every task)
1. TDD obbligatoria: test first, implementazione dopo.
2. Nessuna regressione sul flusso radio live.
3. Non introdurre dipendenze nuove senza motivazione tecnica.
4. Ogni task deve terminare con evidenza test (pass/fail).
5. Se un task richiede refactor extra-scope: aprire follow-up task, non allargare il perimetro.

## Status Legend
- [ ] Not started
- [~] In progress
- [x] Done
- [!] Blocked

## Milestone A - MVP Podcast Playback
### A1. Data Model Podcast
- [x] Convertire podcast dataset da `url` a `feedUrl`.
- [x] Aggiornare eventuali riferimenti runtime/test che usano `item.url` per podcast.
- [x] Test: aggiornare unit test rotti da rename campo.
- DoD:
  - build logica invariata per radio;
  - test verdi sui file toccati.

### A2. PodcastService Skeleton
- [x] Creare `src/renderer/src/services/PodcastService.js`.
- [x] Esporre API:
  - `getFeed(podcastId)`
  - `refreshFeed(podcastId)`
- [x] Implementare cache in-memory base (senza TTL avanzato).
- DoD:
  - servizio importabile in App senza side effects.

### A3. RSS Parsing + Normalization
- [x] Parsing XML feed in oggetto show + lista episodi.
- [x] Normalizzare campi episodio:
  - `id`, `podcastId`, `title`, `audioUrl`, `publishedAt`, `duration`, `description`, `image`
- [x] Fallback robusti su campi mancanti.
- [x] Gestione errori non bloccante.
- Tests:
  - [x] feed valido
  - [x] feed malformato
  - [x] item senza enclosure

### A4. UI Episodi in Podcasts View
- [x] In `App.vue`, separare rendering podcasts da station grid generica.
- [x] Mostrare elenco episodi del podcast selezionato.
- [x] Gestire loading/error/empty state.
- Tests:
  - [x] selezione podcast -> rendering episodi
  - [x] stato errore feed

### A5. Playback Episodio End-to-End
- [x] Click episodio avvia playback con mode podcast.
- [x] Aggiornare metadata player per episodio corrente.
- [x] Verifica manuale MVP in dev mode.
  Note: incluso podcast reale `controradio-popolo-del-blues` per il test manuale.
- Tests:
  - [x] flusso App selezione episodio
  - [x] regressione test radio esistenti

## Milestone B - Progress, Seek, Resume
### B1. AudioService Podcast Mode
- [x] Estendere state:
  - `playbackMode`, `currentTime`, `duration`, `playbackRate`, `episodeId`
- [x] Gestire eventi audio: `timeupdate`, `loadedmetadata`, `ended`.
- [x] No polling ICY in mode podcast.
- Tests:
  - [x] transizione radio/podcast
  - [x] aggiornamento currentTime/duration

### B2. Seek + Playback Rate API
- [x] Implementare `seek(seconds)`.
- [x] Implementare `setPlaybackRate(rate)`.
- [x] Protezioni input invalidi (NaN, range estremi).
- Tests:
  - [x] seek dentro range
  - [x] seek fuori range clampato
  - [x] playbackRate applicato

### B3. PlayerBar Podcast Controls
- [x] Progress bar reale per podcast.
- [x] Seek slider bidirezionale.
- [x] Visualizzazione tempo corrente e durata.
- [x] Fallback testo differenziato radio/podcast.
- Tests:
  - [x] rendering mode podcast
  - [x] emit action seek

### B4. Resume Persistence
- [x] Estendere `StorageService` con resume map per episodio.
- [x] Salvare posizione su intervallo o eventi chiave.
- [x] Ripristinare posizione all'avvio episodio (con soglia minima).
- [x] Marcare completed a fine episodio.
- Tests:
  - [x] save/load resume
  - [x] complete flag a fine episodio

## Milestone C - Hardening + Polish
### C1. Feed Cache TTL
- [ ] Aggiungere TTL in `PodcastService`.
- [ ] `refreshFeed` deve bypassare cache.
- Tests:
  - [ ] hit cache
  - [ ] cache scaduta -> refetch

### C2. UX States and Resilience
- [ ] Uniformare loading/error/empty per feed/episodi.
- [ ] Migliorare fallback parser per feed eterogenei.
- Tests:
  - [ ] UI error state non bloccante
  - [ ] fallback campi mancanti

### C3. Media Session Podcast
- [ ] Metadata OS: titolo episodio + nome show.
- [ ] Verifica play/pause integration invariata.
- Tests:
  - [ ] metadata aggiornato in mode podcast

## Integration Gates
### Gate 1 (end Milestone A)
- [x] `npm test` green
- [x] flusso podcast MVP manualmente verificato
- [x] nessuna regressione radio evidente

### Gate 2 (end Milestone B)
- [x] test unitari nuovi + legacy green
- [ ] resume funzionante in sessione reale

### Gate 3 (end Milestone C)
- [ ] lint + test completi green
- [ ] hardening e UX completati

## Suggested Work Split Across Agents
- Agent 1: Data + PodcastService + parser tests (A1-A3)
- Agent 2: App UI podcasts + integration tests (A4-A5)
- Agent 3: AudioService podcast mode + PlayerBar + resume (B1-B4)
- Agent 4: Hardening cache/error/media session (C1-C3)

## Handoff Template (mandatory after each task)
Use this output format:
1. Task IDs completed
2. Files changed
3. Tests executed + outcome
4. Acceptance criteria covered
5. Residual risks / follow-up tasks

## Command Checklist
- `npm run lint`
- `npm test`
- `npx vitest run tests/unit/AudioService.spec.js`
- `npx vitest run tests/unit/App.spec.js`
- `npx vitest run tests/unit/PlayerBar.spec.js`
