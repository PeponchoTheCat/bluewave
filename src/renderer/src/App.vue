<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import Sidebar from './components/Sidebar.vue'
import PlayerBar from './components/PlayerBar.vue'
import StationList from './components/StationList.vue'
import Versions from './components/Versions.vue'
import { audioService } from './services/AudioService'
import { storageService } from './services/StorageService'
import { STATIONS, PODCASTS } from './data/stations'

const activeView = ref('radio')
const currentTrack = reactive({
  id: STATIONS[0].id,
  name: STATIONS[0].name,
  artist: STATIONS[0].artist,
  url: STATIONS[0].url
})

const handleNavigate = (id) => {
  activeView.value = id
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

const handleSelect = (item) => {
  currentTrack.id = item.id
  currentTrack.name = item.name
  currentTrack.artist = item.artist
  currentTrack.url = item.url
  audioService.play(item.url, item)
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

onMounted(() => {
  audioService.setVolume(80)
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

          <!-- Dynamic Content -->
          <div v-if="displayItems.length > 0">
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
      :metadata-loading="audioService.state.metadataLoading"
      :volume="audioService.state.volume"
      :is-favorite="storageService.isFavorite(currentTrack.id)"
      :audio-element="audioService.audio"
      @toggle-play="togglePlay"
      @change-volume="handleVolume"
      @toggle-favorite="toggleFavorite"
    />

    <!-- Footer Overlay Info -->
    <div class="absolute bottom-28 left-6 z-40 pointer-events-none opacity-50">
      <Versions />
    </div>
  </div>
</template>
