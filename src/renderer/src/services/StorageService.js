import { reactive } from 'vue'

const STORAGE_KEY = 'bluewave_favorites'

class StorageService {
  constructor() {
    this.state = reactive({
      favorites: this.load()
    })
  }

  load() {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      return data ? JSON.parse(data) : []
    } catch (e) {
      console.error('Failed to load favorites:', e)
      return []
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state.favorites))
    } catch (e) {
      console.error('Failed to save favorites:', e)
    }
  }

  toggleFavorite(id) {
    const index = this.state.favorites.indexOf(id)
    if (index === -1) {
      this.state.favorites.push(id)
    } else {
      this.state.favorites.splice(index, 1)
    }
    this.save()
  }

  isFavorite(id) {
    return this.state.favorites.includes(id)
  }
}

export const storageService = new StorageService()
