import { test, expect, _electron as electron } from '@playwright/test'

test('should launch the electron app', async () => {
  const electronApp = await electron.launch({ args: ['.'] })
  
  // Wait for the first window to open
  const window = await electronApp.firstWindow()
  
  // Check the title
  const title = await window.title()
  expect(title).toBe('Electron') // Default title in index.html

  // Check if our App.vue content is rendered
  const h1 = await window.textContent('h1')
  expect(h1).toContain('Bluewave Music Player')

  await electronApp.close()
})
