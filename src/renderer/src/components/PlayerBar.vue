<script setup>
import { Play, Pause, Volume2, VolumeX, Heart, Library } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import Visualizer from './Visualizer.vue'

const props = defineProps({
  isPlaying: { type: Boolean, default: false },
  currentTrack: {
    type: Object,
    default: () => ({ id: null, name: 'Select a station', artist: 'No stream active' })
  },
  nowPlaying: { type: String, default: null },
  playbackMode: { type: String, default: 'radio' },
  currentTime: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  metadataLoading: { type: Boolean, default: false },
  volume: { type: Number, default: 80 },
  isFavorite: { type: Boolean, default: false },
  audioElement: { type: Object, required: true }
})

const emit = defineEmits(['toggle-play', 'change-volume', 'toggle-favorite', 'seek'])

const localVolume = ref(props.volume)

watch(() => props.volume, (v) => { localVolume.value = v })

const handleVolumeChange = (e) => {
  const val = parseInt(e.target.value)
  localVolume.value = val
  emit('change-volume', val)
}

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'

  const totalSeconds = Math.floor(seconds)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const progressPercent = () => {
  if (props.playbackMode !== 'podcast') return 33
  if (!Number.isFinite(props.duration) || props.duration <= 0) return 0
  return Math.max(0, Math.min(100, (props.currentTime / props.duration) * 100))
}

const handleSeek = (event) => {
  const value = Number.parseFloat(event.target.value)
  emit('seek', value)
}
</script>

<template>
  <footer class="h-24 bg-slate-950/80 backdrop-blur-2xl border-t border-slate-800/50 flex items-center px-8 relative z-30">
    <!-- Currently Playing -->
    <div class="flex items-center space-x-4 w-1/3">
      <div class="w-14 h-14 bg-slate-800 rounded-lg flex-shrink-0 overflow-hidden relative group shadow-lg shadow-blue-500/5">
        <div class="absolute inset-0 bg-blue-600/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Library class="text-white w-5 h-5" />
        </div>
      </div>
      <div class="min-w-0">
        <h4 class="text-slate-100 font-bold truncate">{{ currentTrack.name }}</h4>
        <p class="text-slate-400 text-xs truncate" :title="nowPlaying || ''">
          {{ nowPlaying
              ? `In onda: ${nowPlaying}`
              : playbackMode === 'radio' && metadataLoading
                ? 'Connessione...'
                : playbackMode === 'podcast'
                  ? 'Episodio podcast pronto all\'ascolto'
                  : 'Metadati brano non disponibili su questa stazione' }}
        </p>
      </div>
      <button
        v-if="currentTrack.id"
        @click="$emit('toggle-favorite', currentTrack.id)"
        :class="[
          'p-2 rounded-full transition-colors',
          isFavorite ? 'text-red-500 bg-red-500/10' : 'text-slate-500 hover:text-slate-300'
        ]"
      >
        <Heart :class="['w-5 h-5', isFavorite ? 'fill-current' : '']" />
      </button>
    </div>

    <!-- Controls -->
    <div class="flex flex-col items-center space-y-2 flex-1 relative px-12">
      <!-- Visualizer Overlay -->
      <div class="absolute inset-0 flex items-center justify-center pointer-events-none px-24">
        <Visualizer :audio-element="audioElement" :is-playing="isPlaying" />
      </div>

      <div class="flex items-center space-x-6 relative z-10">
        <button
          @click="$emit('toggle-play')"
          class="w-10 h-10 bg-white text-slate-950 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg shadow-white/10"
        >
          <Pause v-if="isPlaying" class="w-5 h-5 fill-current" />
          <Play v-else class="w-5 h-5 fill-current ml-1" />
        </button>
      </div>

      <div v-if="playbackMode === 'podcast'" class="w-full max-w-xs relative z-10 space-y-1">
        <input
          type="range"
          min="0"
          :max="duration > 0 ? duration : 0"
          :value="currentTime"
          @input="handleSeek"
          class="w-full accent-blue-600 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
        />
        <div class="flex items-center justify-between text-[10px] text-slate-400">
          <span>{{ formatTime(currentTime) }}</span>
          <span>{{ formatTime(duration) }}</span>
        </div>
      </div>

      <!-- Progress Bar Placeholder -->
      <div v-else class="w-full max-w-xs h-1 bg-slate-800/50 rounded-full overflow-hidden relative z-10">
        <div v-if="isPlaying" class="absolute inset-0 bg-gradient-to-r from-blue-600/50 via-cyan-400/50 to-blue-600/50 animate-pulse"></div>
        <div class="h-full bg-blue-600 relative z-10" :style="{ width: `${progressPercent()}%` }"></div>
      </div>
    </div>

    <!-- Volume & Extra -->
    <div class="flex items-center justify-end space-x-4 w-1/3">
      <div class="flex items-center space-x-2">
        <VolumeX v-if="localVolume === 0" class="w-5 h-5 text-slate-500" />
        <Volume2 v-else class="w-5 h-5 text-slate-500" />
        <input
          type="range"
          min="0"
          max="100"
          :value="localVolume"
          @input="handleVolumeChange"
          class="w-24 accent-blue-600 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  </footer>
</template>

<style scoped>
input[type='range']::-webkit-slider-thumb {
  appearance: none;
  height: 12px;
  width: 12px;
  border-radius: 50%;
  background: white;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(0,0,0,0.5);
}
</style>
