import { resolve } from 'path'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    globals: true,
    environment: 'jsdom',
    exclude: ['**/node_modules/**', '**/tests/e2e/**'],
    setupFiles: ['./tests/setup.js'],
    alias: {
      '@renderer': resolve(__dirname, 'src/renderer/src')
    }
  }
})
