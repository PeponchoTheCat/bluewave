import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Sidebar from '../../src/renderer/src/components/Sidebar.vue'

describe('Sidebar.vue', () => {
  it('renders all navigation items', () => {
    const wrapper = mount(Sidebar)
    const buttons = wrapper.findAll('nav button')
    expect(buttons).toHaveLength(4)
    expect(wrapper.text()).toContain('Live Radio')
    expect(wrapper.text()).toContain('Podcasts')
    expect(wrapper.text()).toContain('Favorites')
    expect(wrapper.text()).toContain('Library')
  })

  it('highlights the active item', () => {
    const wrapper = mount(Sidebar, {
      props: { activeId: 'podcasts' }
    })
    const podcastButton = wrapper.findAll('nav button').find(b => b.text().includes('Podcasts'))
    expect(podcastButton.classes()).toContain('bg-blue-600')
  })

  it('emits navigate event when an item is clicked', async () => {
    const wrapper = mount(Sidebar)
    const favoriteButton = wrapper.findAll('nav button').find(b => b.text().includes('Favorites'))
    
    await favoriteButton.trigger('click')
    
    expect(wrapper.emitted()).toHaveProperty('navigate')
    expect(wrapper.emitted('navigate')[0]).toEqual(['favorites'])
  })
})
