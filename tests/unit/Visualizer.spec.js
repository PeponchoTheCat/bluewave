import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Visualizer from '../../src/renderer/src/components/Visualizer.vue'

describe('Visualizer.vue', () => {
  it('renders the canvas element', () => {
    const audio = new Audio()
    const wrapper = mount(Visualizer, {
      props: { audioElement: audio, isPlaying: false }
    })
    expect(wrapper.find('canvas').exists()).toBe(true)
  })

  it('sets correct dimensions', () => {
    const audio = new Audio()
    const wrapper = mount(Visualizer, {
      props: { audioElement: audio, isPlaying: false }
    })
    const canvas = wrapper.find('canvas').element
    expect(canvas.width).toBe(160)
    expect(canvas.height).toBe(48)
  })
})
