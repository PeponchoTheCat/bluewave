import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PlayerBar from '../../src/renderer/src/components/PlayerBar.vue'

describe('PlayerBar.vue', () => {
  it('renders track information with metadata fallback when not loading', () => {
    const currentTrack = { name: 'Midnight Blues', artist: 'B.B. King' }
    const wrapper = mount(PlayerBar, {
      props: { currentTrack, metadataLoading: false, audioElement: new Audio() }
    })
    expect(wrapper.text()).toContain('Midnight Blues')
    expect(wrapper.text()).toContain('Metadati brano non disponibili su questa stazione')
  })

  it('shows "Connessione..." while metadataLoading is true and nowPlaying is null', () => {
    const wrapper = mount(PlayerBar, {
      props: { currentTrack: { name: 'KJazz 88.1', artist: 'Long Beach' }, nowPlaying: null, metadataLoading: true, audioElement: new Audio() }
    })
    expect(wrapper.text()).toContain('Connessione...')
    expect(wrapper.text()).not.toContain('Metadati brano non disponibili')
  })

  it('shows nowPlaying title even when metadataLoading is true', () => {
    const wrapper = mount(PlayerBar, {
      props: { currentTrack: { name: 'KJazz 88.1', artist: 'Long Beach' }, nowPlaying: 'B.B. King - The Thrill Is Gone', metadataLoading: true, audioElement: new Audio() }
    })
    expect(wrapper.text()).toContain('In onda: B.B. King - The Thrill Is Gone')
    expect(wrapper.text()).not.toContain('Connessione...')
  })

  it('shows podcast-specific fallback text in podcast mode', () => {
    const wrapper = mount(PlayerBar, {
      props: {
        currentTrack: { name: 'Episode One', artist: 'The Blues Kitchen' },
        playbackMode: 'podcast',
        nowPlaying: null,
        metadataLoading: false,
        audioElement: new Audio()
      }
    })

    expect(wrapper.text()).toContain('Episodio podcast pronto all\'ascolto')
    expect(wrapper.text()).not.toContain('Metadati brano non disponibili')
  })

  it('renders podcast progress time labels', () => {
    const wrapper = mount(PlayerBar, {
      props: {
        currentTrack: { name: 'Episode One', artist: 'The Blues Kitchen' },
        playbackMode: 'podcast',
        currentTime: 65,
        duration: 3661,
        audioElement: new Audio()
      }
    })

    expect(wrapper.text()).toContain('01:05')
    expect(wrapper.text()).toContain('01:01:01')
  })

  it('emits seek when podcast progress slider changes', async () => {
    const wrapper = mount(PlayerBar, {
      props: {
        playbackMode: 'podcast',
        duration: 120,
        currentTime: 10,
        audioElement: new Audio()
      }
    })

    const progressSlider = wrapper.find('input[type="range"][max="120"]')
    await progressSlider.setValue(45)

    expect(wrapper.emitted()).toHaveProperty('seek')
    expect(wrapper.emitted('seek')[0]).toEqual([45])
  })

  it('renders nowPlaying metadata when available', () => {
    const currentTrack = { name: 'Midnight Blues', artist: 'B.B. King' }
    const wrapper = mount(PlayerBar, {
      props: { currentTrack, nowPlaying: 'B.B. King - The Thrill Is Gone', audioElement: new Audio() }
    })
    expect(wrapper.text()).toContain('Midnight Blues')
    expect(wrapper.text()).toContain('In onda: B.B. King - The Thrill Is Gone')
  })

  it('shows play icon when not playing', () => {
    const wrapper = mount(PlayerBar, {
      props: { isPlaying: false, audioElement: new Audio() }
    })
    // Check for Play icon component (Lucide icons render as SVG)
    expect(wrapper.find('svg.lucide-play').exists()).toBe(true)
  })

  it('shows pause icon when playing', () => {
    const wrapper = mount(PlayerBar, {
      props: { isPlaying: true, audioElement: new Audio() }
    })
    expect(wrapper.find('svg.lucide-pause').exists()).toBe(true)
  })

  it('emits toggle-play event when play/pause button is clicked', async () => {
    const wrapper = mount(PlayerBar, {
      props: { audioElement: new Audio() }
    })
    const button = wrapper.find('button.bg-white') // The main play button
    await button.trigger('click')
    expect(wrapper.emitted()).toHaveProperty('toggle-play')
  })

  it('emits change-volume event when volume slider changes', async () => {
    const wrapper = mount(PlayerBar, {
      props: { audioElement: new Audio() }
    })
    const input = wrapper.find('input[type="range"]')
    await input.setValue(50)
    expect(wrapper.emitted()).toHaveProperty('change-volume')
    expect(wrapper.emitted('change-volume')[0]).toEqual([50])
  })

  it('renders favorite state correctly', () => {
    const wrapper = mount(PlayerBar, {
      props: { currentTrack: { id: '1', name: 'Track' }, isFavorite: true, audioElement: new Audio() }
    })
    expect(wrapper.find('button.text-red-500').exists()).toBe(true)
    expect(wrapper.find('svg.lucide-heart.fill-current').exists()).toBe(true)
  })

  it('emits toggle-favorite event', async () => {
    const wrapper = mount(PlayerBar, {
      props: { currentTrack: { id: '1', name: 'Track' }, audioElement: new Audio() }
    })
    const heartButton = wrapper.find('button.p-2') // The favorite button
    await heartButton.trigger('click')
    expect(wrapper.emitted()).toHaveProperty('toggle-favorite')
    expect(wrapper.emitted('toggle-favorite')[0]).toEqual(['1'])
  })
})
