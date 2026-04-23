import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../../src/renderer/src/App.vue'
import { audioService } from '../../src/renderer/src/services/AudioService'
import { podcastService } from '../../src/renderer/src/services/PodcastService'
import { storageService } from '../../src/renderer/src/services/StorageService'

const samplePodcastFeed = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>The Blues Kitchen</title>
    <item>
      <guid>ep-1</guid>
      <title>Episode One</title>
      <pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate>
      <enclosure url="https://cdn.example.com/ep1.mp3" type="audio/mpeg" />
    </item>
  </channel>
</rss>`

afterEach(() => {
  vi.restoreAllMocks()
  podcastService.feedCache.clear()
  storageService.state.episodeResumeMap = {}
})

describe('App.vue', () => {
  it('renders the sidebar and main content', () => {
    const wrapper = mount(App)
    expect(wrapper.findComponent({ name: 'Sidebar' }).exists()).toBe(true)
    expect(wrapper.find('main').exists()).toBe(true)
  })

  it('updates the header when navigating', async () => {
    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    // Simulate navigation to podcasts
    await sidebar.vm.$emit('navigate', 'podcasts')

    const h1 = wrapper.get('h1')
    expect(h1.text()).toBe('podcasts')
  })

  it('renders the header with title and description', () => {
    const wrapper = mount(App)
    expect(wrapper.find('main header h1').exists()).toBe(true)
    expect(wrapper.find('main header p').exists()).toBe(true)
  })

  it('renders the player bar', () => {
    const wrapper = mount(App)
    expect(wrapper.findComponent({ name: 'PlayerBar' }).exists()).toBe(true)
  })

  it('toggles playback state', async () => {
    const wrapper = mount(App)
    const playerBar = wrapper.getComponent({ name: 'PlayerBar' })

    expect(playerBar.props('isPlaying')).toBe(false)

    await playerBar.vm.$emit('toggle-play')
    expect(playerBar.props('isPlaying')).toBe(true)
  })

  it('renders station list with items by default', () => {
    const wrapper = mount(App)
    const stationList = wrapper.findComponent({ name: 'StationList' })
    expect(stationList.exists()).toBe(true)
    expect(stationList.props('items').length).toBeGreaterThan(0)
  })

  it('renders podcast episodes after navigating to podcasts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => samplePodcastFeed
    }))

    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    await sidebar.vm.$emit('navigate', 'podcasts')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Episodi')
    expect(wrapper.text()).toContain('Episode One')
  })

  it('starts podcast playback when an episode is selected', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => samplePodcastFeed
    }))
    const playSpy = vi.spyOn(audioService, 'play')

    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    await sidebar.vm.$emit('navigate', 'podcasts')
    await new Promise(resolve => setTimeout(resolve, 0))

    const episodeButton = wrapper.findAll('button').find(button => button.text().includes('Episode One'))
    expect(episodeButton).toBeDefined()
    await episodeButton.trigger('click')

    expect(playSpy).toHaveBeenCalledWith(
      'https://cdn.example.com/ep1.mp3',
      expect.objectContaining({ name: 'Episode One' }),
      expect.objectContaining({ mode: 'podcast' })
    )
  })

  it('shows podcast error state when feed loading fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')))
    window.electron.ipcRenderer.invoke.mockResolvedValue(null)

    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    await sidebar.vm.$emit('navigate', 'podcasts')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Impossibile caricare il feed podcast in questo momento.')
  })

  it('keeps existing episodes visible when podcast refresh fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, text: async () => samplePodcastFeed })
      .mockRejectedValueOnce(new Error('refresh failed'))

    vi.stubGlobal('fetch', fetchMock)
    window.electron.ipcRenderer.invoke.mockResolvedValue(null)

    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    await sidebar.vm.$emit('navigate', 'podcasts')
    await new Promise((resolve) => setTimeout(resolve, 0))

    const refreshButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Aggiorna'))
    await refreshButton.trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Aggiornamento feed non riuscito. Mostro gli episodi gia disponibili.')
    expect(wrapper.text()).toContain('Episode One')
  })

  it('forwards seek event from PlayerBar to AudioService', async () => {
    const seekSpy = vi.spyOn(audioService, 'seek')
    const wrapper = mount(App)
    const playerBar = wrapper.getComponent({ name: 'PlayerBar' })

    await playerBar.vm.$emit('seek', 42)
    expect(seekSpy).toHaveBeenCalledWith(42)
  })

  it('starts podcast episode from saved resume position', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => samplePodcastFeed
    }))
    storageService.updateEpisodeResume('ep-1', 37, 120)
    const playSpy = vi.spyOn(audioService, 'play')

    const wrapper = mount(App)
    const sidebar = wrapper.getComponent({ name: 'Sidebar' })

    await sidebar.vm.$emit('navigate', 'podcasts')
    await new Promise((resolve) => setTimeout(resolve, 0))

    const episodeButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Episode One'))
    await episodeButton.trigger('click')

    expect(playSpy).toHaveBeenCalledWith(
      'https://cdn.example.com/ep1.mp3',
      expect.objectContaining({ name: 'Episode One' }),
      expect.objectContaining({ mode: 'podcast', startTime: 37 })
    )
  })
})
