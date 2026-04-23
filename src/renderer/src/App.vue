<script setup>
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import Sidebar from './components/Sidebar.vue'
import PlayerBar from './components/PlayerBar.vue'
import StationList from './components/StationList.vue'
import Versions from './components/Versions.vue'
import { audioService } from './services/AudioService'
import { storageService } from './services/StorageService'
import { podcastService } from './services/PodcastService'
import { STATIONS, PODCASTS } from './data/stations'

const activeView = ref('radio')
const selectedPodcastId = ref(PODCASTS[0]?.id || null)
const podcastEpisodes = ref([])
const podcastLoading = ref(false)
const podcastError = ref(null)
const currentTrack = reactive({
  id: STATIONS[0].id,
  name: STATIONS[0].name,
  artist: STATIONS[0].artist,
  url: STATIONS[0].url
})

const loadPodcastEpisodes = async (podcastId, forceRefresh = false) => {
  if (!podcastId) {
    podcastEpisodes.value = []
    podcastError.value = null
    return
  }

  podcastLoading.value = true
  podcastError.value = null

  try {
    const feed = forceRefresh
      ? await podcastService.refreshFeed(podcastId)
      : await podcastService.getFeed(podcastId)
    podcastEpisodes.value = feed.episodes
  } catch {
    if (!podcastEpisodes.value.length) {
      podcastEpisodes.value = []
      podcastError.value = 'Impossibile caricare il feed podcast in questo momento.'
    } else {
      podcastError.value = 'Aggiornamento feed non riuscito. Mostro gli episodi gia disponibili.'
    }
  } finally {
    podcastLoading.value = false
  }
}

const handleNavigate = async (id) => {
  activeView.value = id

  if (id === 'podcasts') {
    if (!selectedPodcastId.value && PODCASTS.length > 0) {
      selectedPodcastId.value = PODCASTS[0].id
    }

    await loadPodcastEpisodes(selectedPodcastId.value)
  }
}

const togglePlay = () => {
  if (!audioService.state.currentUrl) {
    audioService.play(currentTrack.url)
  } else {
    audioService.toggle()
  }
}

const handleVolume = (val) => {
  audioService.setVolume(val)
}

const handleSeek = (seconds) => {
  audioService.seek(seconds)
}

const handleSelect = async (item) => {
  if (item.feedUrl) {
    selectedPodcastId.value = item.id
    activeView.value = 'podcasts'
    await loadPodcastEpisodes(item.id)
    return
  }

  currentTrack.id = item.id
  currentTrack.name = item.name
  currentTrack.artist = item.artist
  currentTrack.url = item.url
  audioService.play(item.url, item)
}

const handleSelectEpisode = (episode) => {
  const selectedPodcast = PODCASTS.find(podcast => podcast.id === selectedPodcastId.value)
  const resumeEntry = storageService.getEpisodeResume(episode.id)
  const startTime = resumeEntry?.completed ? 0 : (resumeEntry?.positionSec || 0)

  currentTrack.id = episode.id
  currentTrack.name = episode.title
  currentTrack.artist = selectedPodcast?.name || 'Podcast'
  currentTrack.url = episode.audioUrl

  audioService.play(
    episode.audioUrl,
    {
      name: episode.title,
      artist: selectedPodcast?.name || 'Podcast'
    },
    {
      mode: 'podcast',
      episodeId: episode.id,
      startTime
    }
  )
}

const closeWindow = () => {
  globalThis.electron?.ipcRenderer?.send('window:close')
}

const restoreWindow = () => {
  globalThis.electron?.ipcRenderer?.send('window:restore')
}

const toggleMaximizeWindow = () => {
  globalThis.electron?.ipcRenderer?.send('window:toggle-maximize')
}

const toggleFavorite = (id) => {
  storageService.toggleFavorite(id)
}

const displayItems = computed(() => {
  if (activeView.value === 'radio') return STATIONS
  if (activeView.value === 'podcasts') return PODCASTS
  if (activeView.value === 'favorites') {
    return [...STATIONS, ...PODCASTS].filter(item =>
      storageService.state.favorites.includes(item.id)
    )
  }
  return []
})

const persistProgress = () => {
  if (audioService.state.playbackMode !== 'podcast' || !audioService.state.episodeId) return

  storageService.updateEpisodeResume(
    audioService.state.episodeId,
    audioService.state.currentTime,
    audioService.state.duration
  )
}

const handleEpisodeEnded = () => {
  if (audioService.state.playbackMode !== 'podcast' || !audioService.state.episodeId) return
  storageService.markEpisodeCompleted(audioService.state.episodeId)
}

onMounted(() => {
  audioService.setVolume(80)
  audioService.audio.addEventListener('timeupdate', persistProgress)
  audioService.audio.addEventListener('ended', handleEpisodeEnded)
})

onUnmounted(() => {
  audioService.audio.removeEventListener('timeupdate', persistProgress)
  audioService.audio.removeEventListener('ended', handleEpisodeEnded)
})
</script>

<template>
  <div class="flex flex-col h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
    <div
      class="h-9 px-4 border-b border-slate-800/50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-between select-none"
      style="-webkit-app-region: drag"
    >
      <span class="text-[11px] uppercase tracking-[0.2em] text-slate-500">Bluewave</span>
      <div class="flex items-center gap-3" style="-webkit-app-region: no-drag">
        <span class="text-[10px] text-slate-600">Streaming Lounge</span>
        <button
          type="button"
          class="h-6 px-2 rounded border border-slate-700 text-[10px] uppercase tracking-wide text-slate-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
          @click="restoreWindow"
        >
          Riduci
        </button>
        <button
          type="button"
          class="h-6 px-2 rounded border border-slate-700 text-[10px] uppercase tracking-wide text-slate-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
          @click="toggleMaximizeWindow"
        >
          Massimizza
        </button>
        <button
          type="button"
          class="h-6 px-2 rounded border border-slate-700 text-[10px] uppercase tracking-wide text-slate-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
          @click="closeWindow"
        >
          Chiudi
        </button>
      </div>
    </div>

    <div class="flex flex-1 overflow-hidden">
      <!-- Sidebar -->
      <Sidebar :active-id="activeView" @navigate="handleNavigate" />

      <!-- Main Content -->
      <main class="flex-1 flex flex-col relative overflow-hidden">
        <!-- Background Glow -->
        <div class="absolute top-0 right-0 -mr-32 -mt-32 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 -ml-32 -mb-32 w-96 h-96 bg-cyan-600/5 rounded-full blur-[120px] pointer-events-none"></div>

        <!-- Header/Scrollable Area -->
        <div class="flex-1 overflow-y-auto p-8 relative z-10">
          <header class="mb-12">
            <h1 class="text-3xl font-bold tracking-tight text-white capitalize">
              {{ activeView.replace('-', ' ') }}
            </h1>
            <p class="text-slate-400 mt-1">
              {{ activeView === 'radio' ? 'Premium hand-picked blues streams.' :
                 activeView === 'podcasts' ? 'Soulful episodes and stories.' : 'Your personal curated collection.' }}
            </p>
          </header>

          <div v-if="activeView === 'podcasts'" class="space-y-8">
            <StationList
              :items="PODCASTS"
              :active-id="selectedPodcastId"
              :favorites="storageService.state.favorites"
              @select="handleSelect"
              @toggle-favorite="toggleFavorite"
            />

            <section class="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-6">
              <div class="flex items-center justify-between mb-5">
                <h2 class="text-lg font-semibold text-slate-100">Episodi</h2>
                <button
                  type="button"
                  class="px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800/70 transition-colors"
                  @click="loadPodcastEpisodes(selectedPodcastId, true)"
                >
                  Aggiorna
                </button>
              </div>

              <div v-if="podcastLoading" class="text-slate-400 text-sm">Caricamento episodi...</div>
              <div v-else-if="podcastError && podcastEpisodes.length === 0" class="text-rose-300 text-sm">{{ podcastError }}</div>
              <div v-else-if="podcastError && podcastEpisodes.length > 0" class="text-amber-300 text-sm mb-3">{{ podcastError }}</div>
              <div v-else-if="podcastEpisodes.length === 0" class="text-slate-500 text-sm">Nessun episodio disponibile.</div>
              <div v-if="podcastEpisodes.length > 0" class="space-y-3">
                <button
                  v-for="episode in podcastEpisodes"
                  :key="episode.id"
                  type="button"
                  class="w-full text-left rounded-xl border border-slate-800/70 bg-slate-900/60 hover:bg-slate-900/90 hover:border-blue-500/40 transition-colors px-4 py-3"
                  @click="handleSelectEpisode(episode)"
                >
                  <p class="text-slate-100 font-medium truncate">{{ episode.title }}</p>
                  <p class="text-xs text-slate-400 truncate">{{ episode.publishedAt ? new Date(episode.publishedAt).toLocaleDateString() : 'Data non disponibile' }}</p>
                </button>
              </div>
            </section>
          </div>

          <!-- Dynamic Content -->
          <div v-else-if="displayItems.length > 0">
            <StationList
              :items="displayItems"
              :active-id="currentTrack.id"
              :favorites="storageService.state.favorites"
              @select="handleSelect"
              @toggle-favorite="toggleFavorite"
            />
          </div>
          <div v-else class="flex flex-col items-center justify-center h-64 text-slate-500 space-y-4">
            <div class="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800">
              <span class="text-2xl">{{ activeView === 'favorites' ? '❤️' : '📭' }}</span>
            </div>
            <p class="font-medium italic">
              {{ activeView === 'favorites' ? 'No favorites saved yet.' : 'This section is coming soon...' }}
            </p>
          </div>
        </div>
      </main>
    </div>

    <!-- Player Bar -->
    <PlayerBar
      :is-playing="audioService.state.isPlaying"
      :current-track="currentTrack"
      :now-playing="audioService.state.nowPlaying"
      :playback-mode="audioService.state.playbackMode"
      :current-time="audioService.state.currentTime"
      :duration="audioService.state.duration"
      :metadata-loading="audioService.state.metadataLoading"
      :volume="audioService.state.volume"
      :is-favorite="storageService.isFavorite(currentTrack.id)"
      :audio-element="audioService.audio"
      @toggle-play="togglePlay"
      @seek="handleSeek"
      @change-volume="handleVolume"
      @toggle-favorite="toggleFavorite"
    />

    <!-- Footer Overlay Info -->
    <div class="absolute bottom-28 left-6 z-40 pointer-events-none opacity-50">
      <Versions />
    </div>
  </div>
</template>
