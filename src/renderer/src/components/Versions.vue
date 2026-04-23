<script setup>
import { onMounted, reactive, ref } from 'vue'

const versions = reactive({ ...(window.electron?.process?.versions ?? {}) })
const appVersion = ref('-.--.-')

onMounted(async () => {
  try {
    const version = await Promise.resolve(window.electron?.ipcRenderer?.invoke?.('app:get-version'))
    if (typeof version === 'string' && version.trim().length > 0) {
      appVersion.value = version
    }
  } catch {
    // Keep fallback version when IPC is unavailable.
  }
})
</script>

<template>
  <ul class="versions">
    <li class="app-version">Bluewave v{{ appVersion }}</li>
    <li class="electron-version">Electron v{{ versions.electron }}</li>
    <li class="chrome-version">Chromium v{{ versions.chrome }}</li>
    <li class="node-version">Node v{{ versions.node }}</li>
  </ul>
</template>
