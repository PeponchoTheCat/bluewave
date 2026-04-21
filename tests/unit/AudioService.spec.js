import { describe, it, expect, beforeEach, vi } from 'vitest'
import { audioService } from '../../src/renderer/src/services/AudioService'

describe('AudioService', () => {
  beforeEach(() => {
    // Reset state
    audioService.state.isPlaying = false
    audioService.state.currentUrl = null
    audioService.audio.src = ''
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
})
