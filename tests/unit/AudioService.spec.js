import { describe, it, expect, beforeEach, vi } from 'vitest'
import { audioService } from '../../src/renderer/src/services/AudioService'

describe('AudioService', () => {
  beforeEach(() => {
    // Reset state
    audioService.state.isPlaying = false
    audioService.state.currentUrl = null
    audioService.state.nowPlaying = null
    audioService.state.metadataLoading = false
    audioService.audio.src = ''
    audioService.stopMetadataMonitor()
    vi.restoreAllMocks()
  })

  it('updates state when playing starts', () => {
    audioService.audio._trigger('playing')
    expect(audioService.state.isPlaying).toBe(true)
    expect(audioService.state.isBuffering).toBe(false)
  })

  it('updates state when buffering', () => {
    audioService.audio._trigger('waiting')
    expect(audioService.state.isBuffering).toBe(true)
  })

  it('sets source and loads when play is called with new URL', () => {
    const spy = vi.spyOn(audioService.audio, 'load')
    const url = 'http://test-stream.mp3'

    audioService.play(url)

    expect(audioService.audio.src).toBe(url)
    expect(spy).toHaveBeenCalled()
  })

  it('updates volume correctly', () => {
    audioService.setVolume(50)
    expect(audioService.state.volume).toBe(50)
    expect(audioService.audio.volume).toBe(0.5)
  })

  it('handles playback toggle', () => {
    const playSpy = vi.spyOn(audioService.audio, 'play')
    const pauseSpy = vi.spyOn(audioService.audio, 'pause')

    // Test pause
    audioService.state.isPlaying = true
    audioService.toggle()
    expect(pauseSpy).toHaveBeenCalled()

    // Test play
    audioService.state.isPlaying = false
    audioService.state.currentUrl = 'some-url'
    audioService.toggle()
    expect(playSpy).toHaveBeenCalled()
  })

  it('updates media session metadata', () => {
    const trackInfo = { name: 'Soulful Blues', artist: 'Blues Legend' }
    audioService.updateMetadata(trackInfo)
    expect(navigator.mediaSession.metadata.title).toBe('Soulful Blues')
    expect(navigator.mediaSession.metadata.artist).toBe('Blues Legend')
  })

  it('sets metadataLoading to true immediately when startMetadataMonitor is called with reset', () => {
    vi.spyOn(audioService, 'probeIcyStreamTitle').mockReturnValue(new Promise(() => {}))
    audioService.startMetadataMonitor('http://stream.mp3', null, { reset: true })
    expect(audioService.state.metadataLoading).toBe(true)
  })

  it('clears metadataLoading and sets nowPlaying after first probe returns a title', async () => {
    vi.spyOn(audioService, 'probeIcyStreamTitle').mockResolvedValue('Blues Song Title')
    audioService.startMetadataMonitor('http://stream.mp3', null, { reset: true })
    expect(audioService.state.metadataLoading).toBe(true)
    await new Promise(r => setTimeout(r, 0))
    expect(audioService.state.metadataLoading).toBe(false)
    expect(audioService.state.nowPlaying).toBe('Blues Song Title')
  })

  it('clears metadataLoading and nowPlaying after first probe returns null', async () => {
    vi.spyOn(audioService, 'probeIcyStreamTitle').mockResolvedValue(null)
    audioService.startMetadataMonitor('http://stream.mp3', null, { reset: true })
    expect(audioService.state.metadataLoading).toBe(true)
    await new Promise(r => setTimeout(r, 0))
    expect(audioService.state.metadataLoading).toBe(false)
    expect(audioService.state.nowPlaying).toBe(null)
  })

  it('disables crossOrigin forcing when playing podcasts', () => {
    audioService.play('https://example.com/podcast-episode.mp3', { name: 'Episode 1', artist: 'Podcast' }, { mode: 'podcast' })
    expect(audioService.audio.crossOrigin).toBe(null)
  })

  it('does not leave metadataLoading enabled when monitor starts with empty url', () => {
    audioService.startMetadataMonitor('', null, { reset: true })
    expect(audioService.state.metadataLoading).toBe(false)
  })

  it('forces metadataLoading to false when monitor is stopped', () => {
    audioService.state.metadataLoading = true
    audioService.stopMetadataMonitor()
    expect(audioService.state.metadataLoading).toBe(false)
  })
})
