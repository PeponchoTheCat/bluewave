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
- [ ] Convertire podcast dataset da `url` a `feedUrl`.
- [ ] Aggiornare eventuali riferimenti runtime/test che usano `item.url` per podcast.
- [ ] Test: aggiornare unit test rotti da rename campo.
- DoD:
  - build logica invariata per radio;
  - test verdi sui file toccati.

### A2. PodcastService Skeleton
- [ ] Creare `src/renderer/src/services/PodcastService.js`.
- [ ] Esporre API:
  - `getFeed(podcastId)`
  - `refreshFeed(podcastId)`
- [ ] Implementare cache in-memory base (senza TTL avanzato).
- DoD:
  - servizio importabile in App senza side effects.

### A3. RSS Parsing + Normalization
- [ ] Parsing XML feed in oggetto show + lista episodi.
- [ ] Normalizzare campi episodio:
  - `id`, `podcastId`, `title`, `audioUrl`, `publishedAt`, `duration`, `description`, `image`
- [ ] Fallback robusti su campi mancanti.
- [ ] Gestione errori non bloccante.
- Tests:
  - [ ] feed valido
  - [ ] feed malformato
  - [ ] item senza enclosure

### A4. UI Episodi in Podcasts View
- [ ] In `App.vue`, separare rendering podcasts da station grid generica.
- [ ] Mostrare elenco episodi del podcast selezionato.
- [ ] Gestire loading/error/empty state.
- Tests:
  - [ ] selezione podcast -> rendering episodi
  - [ ] stato errore feed

### A5. Playback Episodio End-to-End
- [ ] Click episodio avvia playback con mode podcast.
- [ ] Aggiornare metadata player per episodio corrente.
- [ ] Verifica manuale MVP in dev mode.
- Tests:
  - [ ] flusso App selezione episodio
  - [ ] regressione test radio esistenti

## Milestone B - Progress, Seek, Resume
### B1. AudioService Podcast Mode
- [ ] Estendere state:
  - `playbackMode`, `currentTime`, `duration`, `playbackRate`, `episodeId`
- [ ] Gestire eventi audio: `timeupdate`, `loadedmetadata`, `ended`.
- [ ] No polling ICY in mode podcast.
- Tests:
  - [ ] transizione radio/podcast
  - [ ] aggiornamento currentTime/duration

### B2. Seek + Playback Rate API
- [ ] Implementare `seek(seconds)`.
- [ ] Implementare `setPlaybackRate(rate)`.
- [ ] Protezioni input invalidi (NaN, range estremi).
- Tests:
  - [ ] seek dentro range
  - [ ] seek fuori range clampato
  - [ ] playbackRate applicato

### B3. PlayerBar Podcast Controls
- [ ] Progress bar reale per podcast.
- [ ] Seek slider bidirezionale.
- [ ] Visualizzazione tempo corrente e durata.
- [ ] Fallback testo differenziato radio/podcast.
- Tests:
  - [ ] rendering mode podcast
  - [ ] emit action seek

### B4. Resume Persistence
- [ ] Estendere `StorageService` con resume map per episodio.
- [ ] Salvare posizione su intervallo o eventi chiave.
- [ ] Ripristinare posizione all'avvio episodio (con soglia minima).
- [ ] Marcare completed a fine episodio.
- Tests:
  - [ ] save/load resume
  - [ ] complete flag a fine episodio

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
- [ ] `npm test` green
- [ ] flusso podcast MVP manualmente verificato
- [ ] nessuna regressione radio evidente

### Gate 2 (end Milestone B)
- [ ] test unitari nuovi + legacy green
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
