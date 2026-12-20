const { app, BrowserWindow, net, protocol } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'vice',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
])
app.whenReady().then(() => {
  const root = path.join(app.getAppPath(), 'dist')
  protocol.handle('vice', (request) => {
    const url = new URL(request.url)
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname))
    if (url.host !== 'game' || !file.startsWith(root + path.sep))
      return new Response(null, { status: 403 })
    return net.fetch(pathToFileURL(file).href)
  })
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    autoHideMenuBar: true,
    backgroundColor: '#08051a',
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  win.loadURL('vice://game/index.html')
})
app.on('window-all-closed', () => app.quit())
