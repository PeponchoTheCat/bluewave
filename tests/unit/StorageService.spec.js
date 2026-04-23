import { describe, it, expect, beforeEach } from 'vitest'
import { storageService } from '../../src/renderer/src/services/StorageService'

describe('StorageService', () => {
  beforeEach(() => {
    localStorage.clear()
    storageService.state.favorites = []
    storageService.state.episodeResumeMap = {}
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
    storageService.state.favorites = storageService.loadFavorites()
    expect(storageService.isFavorite('station-3')).toBe(true)
  })

  it('saves and retrieves podcast resume position', () => {
    storageService.updateEpisodeResume('ep-1', 125, 180)

    const resume = storageService.getEpisodeResume('ep-1')
    expect(resume.positionSec).toBe(125)
    expect(resume.completed).toBe(false)

    const saved = JSON.parse(localStorage.getItem('bluewave_podcast_resume'))
    expect(saved['ep-1'].positionSec).toBe(125)
  })

  it('marks episode as completed when near end', () => {
    storageService.updateEpisodeResume('ep-2', 178, 180)
    const resume = storageService.getEpisodeResume('ep-2')

    expect(resume.completed).toBe(true)
    expect(resume.positionSec).toBe(0)
  })

  it('explicitly marks episode completed', () => {
    storageService.markEpisodeCompleted('ep-3')
    const resume = storageService.getEpisodeResume('ep-3')

    expect(resume.completed).toBe(true)
    expect(resume.positionSec).toBe(0)
  })
})
