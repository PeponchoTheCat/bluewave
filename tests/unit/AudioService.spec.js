import { describe, it, expect, beforeEach, vi } from 'vitest'
import { audioService } from '../../src/renderer/src/services/AudioService'

describe('AudioService', () => {
  beforeEach(() => {
    // Reset state
    audioService.state.isPlaying = false
    audioService.state.currentUrl = null
    audioService.state.playbackMode = 'radio'
    audioService.state.currentTime = 0
    audioService.state.duration = 0
    audioService.state.playbackRate = 1
    audioService.state.episodeId = null
    audioService.state.nowPlaying = null
    audioService.state.metadataLoading = false
    audioService.audio.src = ''
    audioService.audio.duration = 0
    audioService.audio.currentTime = 0
    audioService.audio.playbackRate = 1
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

  it('sets podcast media session metadata on podcast playback', () => {
    audioService.play(
      'https://example.com/podcast-episode.mp3',
      { name: 'Episode 42', artist: 'Il Popolo del Blues' },
      { mode: 'podcast', episodeId: 'ep-42' }
    )

    expect(navigator.mediaSession.metadata.title).toBe('Episode 42')
    expect(navigator.mediaSession.metadata.artist).toBe('Il Popolo del Blues')
    expect(audioService.state.playbackMode).toBe('podcast')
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

  it('tracks podcast mode timing state from media events', () => {
    audioService.play('https://example.com/podcast-episode.mp3', { name: 'Episode 1', artist: 'Podcast' }, { mode: 'podcast', episodeId: 'ep-1' })

    audioService.audio.duration = 120
    audioService.audio._trigger('loadedmetadata')
    audioService.audio.currentTime = 35
    audioService.audio._trigger('timeupdate')

    expect(audioService.state.playbackMode).toBe('podcast')
    expect(audioService.state.episodeId).toBe('ep-1')
    expect(audioService.state.duration).toBe(120)
    expect(audioService.state.currentTime).toBe(35)
  })

  it('applies pending startTime on loadedmetadata', () => {
    audioService.play('https://example.com/podcast-episode.mp3', { name: 'Episode 1', artist: 'Podcast' }, { mode: 'podcast', episodeId: 'ep-1', startTime: 22 })

    audioService.audio.duration = 300
    audioService.audio._trigger('loadedmetadata')

    expect(audioService.audio.currentTime).toBe(22)
    expect(audioService.state.currentTime).toBe(22)
  })

  it('seek clamps to duration bounds', () => {
    audioService.audio.duration = 100

    audioService.seek(150)
    expect(audioService.audio.currentTime).toBe(100)

    audioService.seek(-5)
    expect(audioService.audio.currentTime).toBe(0)
  })

  it('updates playbackRate with clamping', () => {
    audioService.setPlaybackRate(1.5)
    expect(audioService.state.playbackRate).toBe(1.5)
    expect(audioService.audio.playbackRate).toBe(1.5)

    audioService.setPlaybackRate(3)
    expect(audioService.state.playbackRate).toBe(2)

    audioService.setPlaybackRate(0.1)
    expect(audioService.state.playbackRate).toBe(0.5)
  })

  it('sets currentTime to duration when podcast ends', () => {
    audioService.state.duration = 90
    audioService.state.currentTime = 40
    audioService.audio._trigger('ended')

    expect(audioService.state.currentTime).toBe(90)
    expect(audioService.state.isPlaying).toBe(false)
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
