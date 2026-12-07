// NoxRay desktop app. Analiz edilen dosyalar sadece okunur; hiçbir zaman çalıştırılmaz.
const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600,
    title: 'NoxRay · Static Threat Analysis', icon: path.join(__dirname, '..', 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon.png'), backgroundColor: '#ffffff', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  // Pencereye dosya bırakılınca tarayıcı gibi o dosyayı "açmaya" çalışmasın.
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}

if (process.platform === 'win32') app.setAppUserModelId('com.eta.noxray');
app.whenReady().then(() => {
  // İnternet tamamen kapalı: analiz hiçbir veriyi dışarı göndermez, hiçbir şey indirmez.
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel: true }));
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
