import { vi } from 'vitest'

// Mock Electron window APIs
global.window.electron = {
  ipcRenderer: {
    send: vi.fn(),
    on: vi.fn(),
    invoke: vi.fn()
  },
  process: {
    versions: {
      node: '18.0.0',
      chrome: '100.0.0',
      electron: '20.0.0'
    }
  }
}

global.window.api = {}

// Mock HTMLAudioElement
global.Audio = class {
  constructor() {
    this.volume = 1
    this.src = ''
    this.duration = 0
    this.currentTime = 0
    this.playbackRate = 1
    this.events = {}
  }
  addEventListener(event, callback) {
    this.events[event] = this.events[event] || new Set()
    this.events[event].add(callback)
  }
  removeEventListener(event, callback) {
    if (!this.events[event]) return
    if (!callback) {
      this.events[event].clear()
      return
    }
    this.events[event].delete(callback)
  }
  play() {
    this._trigger('playing')
    return Promise.resolve()
  }
  pause() {
    this._trigger('pause')
  }
  load() {}
  // Helper to trigger events in tests
  _trigger(event) {
    if (!this.events[event]) return
    for (const callback of this.events[event]) {
      callback()
    }
  }
}

// Mock localStorage
const storage = {}
global.localStorage = {
  getItem: vi.fn((key) => storage[key] || null),
  setItem: vi.fn((key, value) => { storage[key] = value.toString() }),
  removeItem: vi.fn((key) => { delete storage[key] }),
  clear: vi.fn(() => { for (const key in storage) delete storage[key] })
}

// Mock MediaSession API
global.navigator.mediaSession = {
  setActionHandler: vi.fn(),
  metadata: null,
  playbackState: 'none'
}

global.MediaMetadata = class {
  constructor(metadata) {
    Object.assign(this, metadata)
  }
}

// Mock Web Audio API
global.AudioContext = class {
  constructor() {
    this.state = 'running'
    this.destination = {}
  }
  createAnalyser() {
    return {
      connect: vi.fn(),
      disconnect: vi.fn(),
      fftSize: 2048,
      frequencyBinCount: 1024,
      getByteFrequencyData: vi.fn()
    }
  }
  createMediaElementSource() {
    return {
      connect: vi.fn(),
      disconnect: vi.fn()
    }
  }
  resume() { return Promise.resolve() }
  close() { return Promise.resolve() }
}
