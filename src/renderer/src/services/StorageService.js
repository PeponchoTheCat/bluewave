import { reactive } from 'vue'

const STORAGE_KEY = 'bluewave_favorites'
const PODCAST_RESUME_STORAGE_KEY = 'bluewave_podcast_resume'

class StorageService {
  constructor() {
    this.state = reactive({
      favorites: this.loadFavorites(),
      episodeResumeMap: this.loadEpisodeResumeMap()
    })
  }

  loadFavorites() {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      return data ? JSON.parse(data) : []
    } catch (e) {
      console.error('Failed to load favorites:', e)
      return []
    }
  }

  saveFavorites() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state.favorites))
    } catch (e) {
      console.error('Failed to save favorites:', e)
    }
  }

  loadEpisodeResumeMap() {
    try {
      const data = localStorage.getItem(PODCAST_RESUME_STORAGE_KEY)
      return data ? JSON.parse(data) : {}
    } catch (e) {
      console.error('Failed to load podcast resume map:', e)
      return {}
    }
  }

  saveEpisodeResumeMap() {
    try {
      localStorage.setItem(PODCAST_RESUME_STORAGE_KEY, JSON.stringify(this.state.episodeResumeMap))
    } catch (e) {
      console.error('Failed to save podcast resume map:', e)
    }
  }

  toggleFavorite(id) {
    const index = this.state.favorites.indexOf(id)
    if (index === -1) {
      this.state.favorites.push(id)
    } else {
      this.state.favorites.splice(index, 1)
    }
    this.saveFavorites()
  }

  isFavorite(id) {
    return this.state.favorites.includes(id)
  }

  updateEpisodeResume(episodeId, positionSec, durationSec = 0) {
    if (!episodeId || !Number.isFinite(positionSec)) return

    const safePosition = Math.max(0, positionSec)
    const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0
    const completionThreshold = 5
    const completed = safeDuration > 0 && safeDuration - safePosition <= completionThreshold

    this.state.episodeResumeMap[episodeId] = {
      positionSec: completed ? 0 : safePosition,
      updatedAt: new Date().toISOString(),
      completed
    }

    this.saveEpisodeResumeMap()
  }

  markEpisodeCompleted(episodeId) {
    if (!episodeId) return

    this.state.episodeResumeMap[episodeId] = {
      positionSec: 0,
      updatedAt: new Date().toISOString(),
      completed: true
    }

    this.saveEpisodeResumeMap()
  }

  getEpisodeResume(episodeId) {
    if (!episodeId) return null
    return this.state.episodeResumeMap[episodeId] || null
  }
}

export const storageService = new StorageService()
