const { app, BrowserWindow, dialog, Menu, net, protocol } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const origin = 'genialme://studio';
const assets = new Map([
  ['/', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js']
]);

protocol.registerSchemesAsPrivileged([
  { scheme: 'genialme', privileges: { standard: true, secure: true } }
]);

let window;
let checking = false;
const updatesEnabled = () => app.isPackaged && process.platform === 'win32';

async function checkForUpdates(manual = false) {
  if (!updatesEnabled() || checking) return;
  checking = true;
  try {
    const result = await autoUpdater.checkForUpdates();
    if (!result?.isUpdateAvailable) {
      if (manual) await dialog.showMessageBox({ message: 'Ya tienes la versión más reciente.' });
      return;
    }
    const { response } = await dialog.showMessageBox({
      type: 'info',
      message: 'Genialme ' + result.updateInfo.version + ' está disponible.',
      detail: 'Puedes descargarla ahora y elegir cuándo reiniciar.',
      buttons: ['Descargar', 'Más tarde'],
      cancelId: 1
    });
    if (response !== 0) return;
    await autoUpdater.downloadUpdate();
    const install = await dialog.showMessageBox({
      message: 'La actualización está lista.',
      buttons: ['Instalar y reiniciar', 'Más tarde'],
      cancelId: 1
    });
    if (install.response === 0) autoUpdater.quitAndInstall(false, true);
  } catch (error) {
    console.error('Actualización de Genialme:', error);
    if (manual) await dialog.showMessageBox({
      type: 'warning',
      message: 'No se pudo comprobar o descargar la actualización.',
      detail: 'Comprueba tu conexión. Debe haber una versión publicada para Windows.'
    });
  } finally {
    checking = false;
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.whenReady().then(async () => {
    protocol.handle('genialme', (request) => {
      const url = new URL(request.url);
      const file = url.hostname === 'studio' && assets.get(url.pathname);
      if (!file) return new Response('Página no encontrada', { status: 404 });
      return net.fetch(pathToFileURL(path.join(__dirname, '../public', file)).href);
    });
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.on('error', (error) => console.error('Actualizador:', error.message));
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Edición', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }] },
      { label: 'Ayuda', submenu: [{ label: 'Buscar actualizaciones', enabled: updatesEnabled(), click: () => void checkForUpdates(true) }] }
    ]));
    window = new BrowserWindow({
      title: 'Genialme',
      width: 1280,
      height: 850,
      minWidth: 640,
      minHeight: 500,
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
    });
    window.webContents.on('will-navigate', (event) => event.preventDefault());
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    await window.loadURL(origin + '/');
    void checkForUpdates();
  }).catch((error) => {
    dialog.showErrorBox('No se pudo abrir Genialme', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
