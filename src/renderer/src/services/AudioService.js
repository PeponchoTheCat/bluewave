import { reactive } from 'vue'

class AudioService {
  constructor() {
    this.audio = new Audio()
    // Default to CORS mode for live streams; podcast mode can opt out.
    this.audio.crossOrigin = 'anonymous'
    this.metadataAbortController = null
    this.metadataPollTimer = null
    this.metadataPolling = false
    this.metadataMonitorId = 0
    this.metadataMissCount = 0
    this.pendingSeekTime = null
    this.state = reactive({
      isPlaying: false,
      isBuffering: false,
      volume: 80,
      currentUrl: null,
      playbackMode: 'radio',
      currentTime: 0,
      duration: 0,
      playbackRate: 1,
      episodeId: null,
      nowPlaying: null,
      metadataLoading: false,
      error: null
    })

    this.audio.volume = this.state.volume / 100
    this.audio.playbackRate = this.state.playbackRate

    // Event Listeners
    this.audio.addEventListener('playing', () => {
      this.state.isPlaying = true
      this.state.isBuffering = false
      console.log('[Audio] playing — src:', this.audio.src, 'volume:', this.audio.volume)
      this.updateMediaSessionState('playing')

      // If playback resumes after pause, ensure metadata polling is active again.
      if (this.state.playbackMode === 'radio' && this.state.currentUrl && !this.metadataPollTimer && !this.metadataPolling) {
        this.startMetadataMonitor(this.state.currentUrl)
      }
    })

    this.audio.addEventListener('canplay', () => {
      console.log('[Audio] canplay — pronto per la riproduzione')
    })

    this.audio.addEventListener('waiting', () => {
      this.state.isBuffering = true
      console.log('[Audio] waiting — buffering...')
    })

    this.audio.addEventListener('pause', () => {
      this.state.isPlaying = false
      this.updateMediaSessionState('paused')
    })

    this.audio.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0
      this.state.duration = duration > 0 ? duration : 0

      if (this.pendingSeekTime !== null) {
        this.seek(this.pendingSeekTime)
        this.pendingSeekTime = null
      }
    })

    this.audio.addEventListener('timeupdate', () => {
      const currentTime = Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0
      this.state.currentTime = currentTime > 0 ? currentTime : 0
    })

    this.audio.addEventListener('ratechange', () => {
      const playbackRate = Number.isFinite(this.audio.playbackRate) ? this.audio.playbackRate : 1
      this.state.playbackRate = playbackRate
    })

    this.audio.addEventListener('ended', () => {
      this.state.isPlaying = false
      this.state.currentTime = this.state.duration || this.state.currentTime
    })

    this.audio.addEventListener('error', () => {
      const err = this.audio.error
      this.state.error = 'Failed to load stream'
      this.state.isPlaying = false
      this.state.isBuffering = false
      console.error('[Audio] ERROR code:', err?.code, '| message:', err?.message)
    })

    this.initMediaSession()
  }

  initMediaSession() {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => this.toggle())
      navigator.mediaSession.setActionHandler('pause', () => this.toggle())
      navigator.mediaSession.setActionHandler('stop', () => this.pause())
    }
  }

  updateMetadata(trackInfo) {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: trackInfo.name,
        artist: trackInfo.artist,
        album: 'Bluewave Blues',
        artwork: [
          { src: 'https://placehold.co/512x512/0f172a/3b82f6?text=Bluewave', sizes: '512x512', type: 'image/png' }
        ]
      })
    }
  }

  updateMediaSessionState(state) {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = state
    }
  }

  stopMetadataMonitor() {
    this.metadataMonitorId += 1

    if (this.metadataPollTimer) {
      clearTimeout(this.metadataPollTimer)
      this.metadataPollTimer = null
    }

    if (this.metadataAbortController) {
      this.metadataAbortController.abort()
      this.metadataAbortController = null
    }

    this.metadataPolling = false
    this.state.metadataLoading = false
  }

  extractStreamTitleFromChunk(textChunk) {
    const match = textChunk.match(/StreamTitle='([^']*)';/i)
    if (!match || !match[1]) return null
    const value = match[1].trim()
    return value.length > 0 ? value : null
  }

  async probeIcyStreamTitle(url) {
    if (window?.electron?.ipcRenderer?.invoke) {
      try {
        const title = await window.electron.ipcRenderer.invoke('audio:get-icy-title', url)
        if (typeof title === 'string' && title.trim().length > 0) {
          return title.trim()
        }
      } catch {
        // Fall back to renderer probing below.
      }
    }

    if (typeof fetch !== 'function' || typeof AbortController !== 'function') return null

    this.metadataAbortController = new AbortController()
    const timeoutId = setTimeout(() => this.metadataAbortController?.abort(), 12000)

    try {
      const response = await fetch(url, {
        headers: { 'Icy-MetaData': '1' },
        signal: this.metadataAbortController.signal
      })

      if (!response.ok || !response.body) return null

      const reader = response.body.getReader()
      const decoder = new TextDecoder('latin1')
      let buffered = ''

      // Read just enough data to find the first metadata block.
      for (let i = 0; i < 80; i++) {
        const { value, done } = await reader.read()
        if (done) break
        if (!value) continue

        buffered += decoder.decode(value, { stream: true })
        if (buffered.length > 100000) {
          buffered = buffered.slice(-50000)
        }

        const streamTitle = this.extractStreamTitleFromChunk(buffered)
        if (streamTitle) {
          await reader.cancel()
          return streamTitle
        }
      }

      await reader.cancel()
      return null
    } catch {
      return null
    } finally {
      clearTimeout(timeoutId)
      this.metadataAbortController = null
    }
  }

  startMetadataMonitor(url, trackInfo = null, options = { reset: false }) {
    this.stopMetadataMonitor()
    const monitorId = this.metadataMonitorId
    this.metadataMissCount = 0

    if (options.reset) {
      this.state.nowPlaying = null
      this.state.metadataLoading = Boolean(url)
    }

    if (!url) {
      this.state.metadataLoading = false
      return
    }

    const poll = async () => {
      if (monitorId !== this.metadataMonitorId) return

      this.metadataPolling = true
      let title = null
      let isStaleMonitor = false

      try {
        title = await this.probeIcyStreamTitle(url)
      } catch {
        title = null
      } finally {
        if (monitorId !== this.metadataMonitorId) {
          isStaleMonitor = true
        }
        this.metadataPolling = false
        this.state.metadataLoading = false
      }

      if (isStaleMonitor) return

      if (title) {
        this.state.nowPlaying = title
        this.metadataMissCount = 0

        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title,
            artist: trackInfo?.name || 'Bluewave Radio',
            album: 'Bluewave Blues',
            artwork: [
              { src: 'https://placehold.co/512x512/0f172a/3b82f6?text=Bluewave', sizes: '512x512', type: 'image/png' }
            ]
          })
        }
      } else {
        this.metadataMissCount += 1
        // Avoid keeping stale song titles forever if metadata disappears.
        if (this.metadataMissCount >= 2) {
          this.state.nowPlaying = null
        }
      }

      if (monitorId !== this.metadataMonitorId) return
      this.metadataPollTimer = setTimeout(poll, 15000)
    }

    poll()
  }

  play(url, trackInfo = null, options = {}) {
    console.log('[Audio] play() chiamato — url:', url)
    const playbackMode = options.mode === 'podcast' ? 'podcast' : 'radio'
    this.state.playbackMode = playbackMode
    this.state.episodeId = playbackMode === 'podcast' ? (options.episodeId || null) : null
    this.state.currentTime = 0
    this.state.duration = 0
    this.pendingSeekTime = Number.isFinite(options.startTime) ? options.startTime : null

    // Some podcast CDNs do not send CORS headers: avoid forcing CORS mode,
    // otherwise Chromium may reject a valid MP3 as unsupported source.
    this.audio.crossOrigin = playbackMode === 'radio' ? 'anonymous' : null
    this.audio.playbackRate = this.state.playbackRate

    if (this.state.currentUrl !== url) {
      this.state.currentUrl = url
      this.audio.src = url
      this.audio.load()
    }

    if (trackInfo) {
      this.updateMetadata(trackInfo)
    }

    if (playbackMode === 'radio') {
      this.startMetadataMonitor(url, trackInfo, { reset: true })
    } else {
      this.stopMetadataMonitor()
      this.state.nowPlaying = null
      this.state.metadataLoading = false
    }

    this.audio.play()
      .then(() => console.log('[Audio] play() promise risolta — audio in riproduzione'))
      .catch(err => {
        this.state.error = 'Playback failed'
        console.error('[Audio] play() ERRORE:', err.name, err.message)
      })
  }

  pause() {
    this.stopMetadataMonitor()
    this.audio.pause()
  }

  toggle() {
    if (this.state.isPlaying) {
      this.pause()
    } else if (this.state.currentUrl) {
      if (this.state.playbackMode === 'radio') {
        this.startMetadataMonitor(this.state.currentUrl)
      }
      this.audio.play()
    }
  }

  setVolume(val) {
    const volume = Math.max(0, Math.min(100, val))
    this.state.volume = volume
    this.audio.volume = volume / 100
  }

  seek(seconds) {
    if (!Number.isFinite(seconds)) return

    const maxDuration = Number.isFinite(this.audio.duration) && this.audio.duration > 0
      ? this.audio.duration
      : this.state.duration
    const upperBound = Number.isFinite(maxDuration) && maxDuration > 0 ? maxDuration : Number.MAX_SAFE_INTEGER
    const clamped = Math.max(0, Math.min(seconds, upperBound))

    this.audio.currentTime = clamped
    this.state.currentTime = clamped
  }

  setPlaybackRate(rate) {
    if (!Number.isFinite(rate)) return

    const clamped = Math.max(0.5, Math.min(2, rate))
    this.state.playbackRate = clamped
    this.audio.playbackRate = clamped
  }
}

export const audioService = new AudioService()
