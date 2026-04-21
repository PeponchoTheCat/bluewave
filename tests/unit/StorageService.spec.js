import { describe, it, expect, beforeEach, vi } from 'vitest'
import { storageService } from '../../src/renderer/src/services/StorageService'

describe('StorageService', () => {
  beforeEach(() => {
    localStorage.clear()
    storageService.state.favorites = []
  })

  it('toggles a favorite correctly', () => {
    storageService.toggleFavorite('station-1')
    expect(storageService.isFavorite('station-1')).toBe(true)
    expect(storageService.state.favorites).toContain('station-1')

    storageService.toggleFavorite('station-1')
    expect(storageService.isFavorite('station-1')).toBe(false)
    expect(storageService.state.favorites).not.toContain('station-1')
  })

  it('persists favorites to localStorage', () => {
    storageService.toggleFavorite('station-2')
    const saved = JSON.parse(localStorage.getItem('bluewave_favorites'))
    expect(saved).toContain('station-2')
  })

  it('loads favorites from localStorage on initialization', () => {
    localStorage.setItem('bluewave_favorites', JSON.stringify(['station-3']))
    // Manually trigger load for test since singleton is already created
    storageService.state.favorites = storageService.load()
    expect(storageService.isFavorite('station-3')).toBe(true)
  })
})
