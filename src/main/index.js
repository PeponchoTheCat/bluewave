import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import http from 'node:http'
import https from 'node:https'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

function extractIcyTitleFromStream(streamUrl, timeoutMs = 12000, maxRedirects = 5) {
  const seenUrls = new Set()

  return new Promise((resolve, reject) => {
    const requestForUrl = (targetUrl, redirectsLeft) => {
      if (seenUrls.has(targetUrl)) {
        resolve(null)
        return
      }
      seenUrls.add(targetUrl)

      const parsed = new URL(targetUrl)
      const client = parsed.protocol === 'https:' ? https : http

      let bytesUntilMeta = null
      let metaBytesRemaining = 0
      let metadataChunks = []
      let completed = false

      const finish = (value) => {
        if (completed) return
        completed = true
        resolve(value)
      }

      const req = client.get(
        targetUrl,
        {
          headers: {
            'Icy-MetaData': '1',
            'User-Agent': 'Bluewave/1.0'
          }
        },
        (res) => {
          const status = res.statusCode || 0

          if (status >= 300 && status < 400 && res.headers.location && redirectsLeft > 0) {
            const redirectUrl = new URL(res.headers.location, targetUrl).toString()
            res.destroy()
            requestForUrl(redirectUrl, redirectsLeft - 1)
            return
          }

          if (status >= 400) {
            res.destroy()
            finish(null)
            return
          }

          const metaintRaw = res.headers['icy-metaint']
          const metaint = Number.parseInt(Array.isArray(metaintRaw) ? metaintRaw[0] : metaintRaw, 10)
          if (!Number.isFinite(metaint) || metaint <= 0) {
            res.destroy()
            finish(null)
            return
          }

          bytesUntilMeta = metaint

          res.on('data', (chunk) => {
            let offset = 0

            while (offset < chunk.length) {
              if (bytesUntilMeta > 0) {
                const consumed = Math.min(bytesUntilMeta, chunk.length - offset)
                bytesUntilMeta -= consumed
                offset += consumed
                continue
              }

              if (metaBytesRemaining === 0) {
                if (offset >= chunk.length) break
                metaBytesRemaining = chunk[offset] * 16
                offset += 1

                if (metaBytesRemaining === 0) {
                  bytesUntilMeta = metaint
                  continue
                }

                metadataChunks = []
              }

              const consumed = Math.min(metaBytesRemaining, chunk.length - offset)
              metadataChunks.push(chunk.subarray(offset, offset + consumed))
              metaBytesRemaining -= consumed
              offset += consumed

              if (metaBytesRemaining === 0) {
                const metadata = Buffer.concat(metadataChunks).toString('latin1')
                const match = metadata.match(/StreamTitle='([^']*)';/i)
                if (match && match[1] && match[1].trim().length > 0) {
                  const title = match[1].trim()
                  res.destroy()
                  finish(title)
                  return
                }

                bytesUntilMeta = metaint
              }
            }
          })

          res.on('end', () => finish(null))
          res.on('error', () => finish(null))
        }
      )

      req.setTimeout(timeoutMs, () => {
        req.destroy()
        finish(null)
      })

      req.on('error', () => finish(null))
    }

    try {
      requestForUrl(streamUrl, maxRedirects)
    } catch (err) {
      reject(err)
    }
  })
}

async function fetchPodcastFeedText(feedUrl, timeoutMs = 12000) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(feedUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        'User-Agent': 'Bluewave/1.0'
      }
    })

    if (!response.ok) return null

    const text = await response.text()
    return typeof text === 'string' && text.trim().length > 0 ? text : null
  } catch {
    return null
  } finally {
    clearTimeout(timeoutId)
  }
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#020617',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      autoplayPolicy: 'no-user-gesture-required'
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.handle('audio:get-icy-title', async (_event, streamUrl) => {
    if (typeof streamUrl !== 'string' || !streamUrl.startsWith('http')) {
      return null
    }

    try {
      return await extractIcyTitleFromStream(streamUrl)
    } catch {
      return null
    }
  })

  ipcMain.handle('podcast:get-feed', async (_event, feedUrl) => {
    if (typeof feedUrl !== 'string' || !feedUrl.startsWith('http')) {
      return null
    }

    return fetchPodcastFeedText(feedUrl)
  })

  ipcMain.handle('app:get-version', () => app.getVersion())

  ipcMain.on('window:close', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.close()
  })

  ipcMain.on('window:restore', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.restore()
  })

  ipcMain.on('window:toggle-maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return

    if (window.isMaximized()) {
      window.unmaximize()
    } else {
      window.maximize()
    }
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
