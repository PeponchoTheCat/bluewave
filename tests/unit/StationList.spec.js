import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import StationList from '../../src/renderer/src/components/StationList.vue'

const mockItems = [
  { id: '1', name: 'Test Station', artist: 'Test Artist', tags: ['Tag1'], description: 'Desc' },
  { id: '2', name: 'Other Station', artist: 'Other Artist', tags: ['Tag2'], description: 'Desc' }
]

describe('StationList.vue', () => {
  it('renders all provided items', () => {
    const wrapper = mount(StationList, {
      props: { items: mockItems }
    })
    const cards = wrapper.findAll('.group')
    expect(cards).toHaveLength(2)
    expect(wrapper.text()).toContain('Test Station')
    expect(wrapper.text()).toContain('Other Station')
  })

  it('highlights the active station', () => {
    const wrapper = mount(StationList, {
      props: { items: mockItems, activeId: '1' }
    })
    const activeCard = wrapper.find('.border-blue-500\\/50')
    expect(activeCard.exists()).toBe(true)
    expect(activeCard.text()).toContain('Test Station')
  })

  it('emits select event when a station is clicked', async () => {
    const wrapper = mount(StationList, {
      props: { items: mockItems }
    })
    await wrapper.find('.group').trigger('click')
    expect(wrapper.emitted()).toHaveProperty('select')
    expect(wrapper.emitted('select')[0]).toEqual([mockItems[0]])
  })

  it('highlights favorited items', () => {
    const wrapper = mount(StationList, {
      props: { items: mockItems, favorites: ['1'] }
    })
    const favoriteButton = wrapper.find('button.text-red-500')
    expect(favoriteButton.exists()).toBe(true)
    expect(favoriteButton.find('svg.lucide-heart.fill-current').exists()).toBe(true)
  })

  it('emits toggleFavorite event when heart is clicked', async () => {
    const wrapper = mount(StationList, {
      props: { items: mockItems }
    })
    const heartButton = wrapper.find('button')
    await heartButton.trigger('click')
    expect(wrapper.emitted()).toHaveProperty('toggleFavorite')
    expect(wrapper.emitted('toggleFavorite')[0]).toEqual(['1'])
  })
})
