<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  audioElement: {
    type: Object,
    required: true
  },
  isPlaying: {
    type: Boolean,
    default: false
  }
})

const canvasRef = ref(null)
let audioContext = null
let analyzer = null
let source = null
let animationId = null

const isCrossOriginSource = () => {
  const src = props.audioElement?.currentSrc || props.audioElement?.src
  if (!src) return false

  try {
    const parsed = new URL(src, window.location.href)
    return parsed.origin !== window.location.origin
  } catch {
    return false
  }
}

const initAudio = () => {
  if (audioContext) return

  // Cross-origin radio streams can be muted by Web Audio when CORS headers
  // are missing. In that case keep native media playback and skip visualizer.
  if (isCrossOriginSource()) return

  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)()
    analyzer = audioContext.createAnalyser()
    source = audioContext.createMediaElementSource(props.audioElement)
    source.connect(analyzer)
    analyzer.connect(audioContext.destination)
    analyzer.fftSize = 64
  } catch (e) {
    console.warn('Visualizer: AudioContext initialization failed', e)
  }
}

const draw = () => {
  if (!canvasRef.value || !analyzer) return

  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  const bufferLength = analyzer.frequencyBinCount
  const dataArray = new Uint8Array(bufferLength)
  const barWidth = (canvas.width / bufferLength) * 2.5

  const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0)
  gradient.addColorStop(0, '#3b82f6')
  gradient.addColorStop(1, '#06b6d4')

  ctx.shadowBlur = 15
  ctx.shadowColor = 'rgba(59, 130, 246, 0.5)'
  ctx.fillStyle = gradient

  const renderFrame = () => {
    animationId = requestAnimationFrame(renderFrame)
    analyzer.getByteFrequencyData(dataArray)

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    let x = 0
    for (let i = 0; i < bufferLength; i++) {
      const barHeight = (dataArray[i] / 255) * canvas.height
      ctx.beginPath()
      ctx.roundRect(x, canvas.height - barHeight, barWidth - 2, barHeight, 4)
      ctx.fill()
      x += barWidth + 1
    }
  }

  renderFrame()
}

watch(() => props.isPlaying, (newVal) => {
  if (newVal) {
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume()
    }
    if (!animationId) draw()
  }
})

onMounted(() => {
  // We initialize on first play interaction to satisfy browser policies
  props.audioElement.addEventListener('play', initAudio, { once: true })
})

onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
  if (source) source.disconnect()
  if (analyzer) analyzer.disconnect()
  if (audioContext) audioContext.close()
})
</script>

<template>
  <div class="w-full h-12 flex items-center overflow-hidden opacity-60">
    <canvas ref="canvasRef" width="160" height="48" class="w-full h-full"></canvas>
  </div>
</template>
