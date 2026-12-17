const { app, BrowserWindow, ipcMain, nativeImage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

let mainWindow = null;

function getStorageDirs() {
  const docs = app.getPath('documents');
  const baseDir = path.join(docs, 'Plume Writer');
  const projectsDir = path.join(baseDir, 'projects');
  const workspaceFile = path.join(baseDir, 'workspace.json');
  return { baseDir, projectsDir, workspaceFile };
}

function ensureStorageDirs() {
  const { baseDir, projectsDir } = getStorageDirs();
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  if (!fs.existsSync(projectsDir)) {
    fs.mkdirSync(projectsDir, { recursive: true });
  }
}

function resolveThemeIconPath(themeId) {
  const allowed = new Set(['coffee', 'dark', 'light', 'sepia', 'nord', 'catppuccin']);
  const safeTheme = allowed.has(themeId) ? themeId : 'coffee';
  const themed = path.join(__dirname, 'resources', 'icons', `icon-${safeTheme}.png`);
  if (fs.existsSync(themed)) return themed;
  return path.join(__dirname, 'resources', 'icon.png');
}

function registerIpcHandlers() {
  ipcMain.handle('isekaiser:read-workspace', async () => {
    try {
      ensureStorageDirs();
      const { workspaceFile } = getStorageDirs();
      const targetFile = fs.existsSync(workspaceFile) ? workspaceFile : null;
      if (!targetFile) {
        return null;
      }
      const raw = fs.readFileSync(targetFile, 'utf-8');
      return JSON.parse(raw);
    } catch (err) {
      console.error('[Electron Storage] Error leyendo workspace:', err);
      return null;
    }
  });

  ipcMain.handle('isekaiser:write-workspace', async (_event, jsonStr) => {
    try {
      ensureStorageDirs();
      const { projectsDir, workspaceFile } = getStorageDirs();
      const payloadString = typeof jsonStr === 'string' ? jsonStr : JSON.stringify(jsonStr);
      const parsed = JSON.parse(payloadString);

      fs.writeFileSync(workspaceFile, JSON.stringify(parsed, null, 2), 'utf-8');

      if (Array.isArray(parsed.projects)) {
        for (const p of parsed.projects) {
          const safeId = path.basename(String(p.id || 'project')).replace(/[^a-zA-Z0-9_-]/g, '_');
          const pFile = path.join(projectsDir, `${safeId}.json`);
          fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf-8');
        }
      }
      return { success: true };
    } catch (err) {
      console.error('[Electron Storage] Error escribiendo workspace:', err);
      return { success: false, error: String(err) };
    }
  });

  ipcMain.handle('isekaiser:open-data-folder', async () => {
    ensureStorageDirs();
    const { baseDir } = getStorageDirs();
    return shell.openPath(baseDir);
  });

  ipcMain.handle('isekaiser:get-version', async () => {
    return app.getVersion();
  });

  ipcMain.handle('plume:set-theme-icon', async (_event, themeId) => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      const iconPath = resolveThemeIconPath(themeId);
      if (!fs.existsSync(iconPath)) return false;
      const image = nativeImage.createFromPath(iconPath);
      if (!image.isEmpty()) {
        mainWindow.setIcon(image);
        return true;
      }
      return false;
    } catch (err) {
      console.error('[Electron Icon] Error actualizando icono por tema:', err);
      return false;
    }
  });

  ipcMain.handle('plume:set-spellcheck-lang', async (_event, appLang) => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      const ses = mainWindow.webContents.session;
      const available = ses.availableSpellCheckerLanguages || [];
      const preferredMap = {
        en: ['en-US', 'en-GB', 'en'],
        es: ['es-ES', 'es-419', 'es-MX', 'es'],
        fr: ['fr-FR', 'fr'],
        it: ['it-IT', 'it'],
        pt: ['pt-BR', 'pt-PT', 'pt'],
      };
      const candidates = preferredMap[appLang] || preferredMap.en;
      const match = candidates.find((c) => available.includes(c)) || available.find((a) => a.startsWith(appLang || 'en'));
      if (match) {
        ses.setSpellCheckerLanguages([match]);
        return true;
      }
      return false;
    } catch (err) {
      console.error('[Electron Spellcheck] Error updating spellcheck language:', err);
      return false;
    }
  });
}

function createMainWindow() {
  const iconPath = path.join(__dirname, 'resources', 'icon.png');
  const win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'Plume Writer',
    backgroundColor: '#1B1714',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow = win;

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const existing = BrowserWindow.getAllWindows()[0];
    if (existing) {
      if (existing.isMinimized()) existing.restore();
      existing.focus();
    }
  });

  app.whenReady().then(() => {
    ensureStorageDirs();
    registerIpcHandlers();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
