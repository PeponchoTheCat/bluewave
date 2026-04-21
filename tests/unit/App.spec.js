import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../../src/renderer/src/App.vue'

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
})
