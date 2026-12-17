const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('isekaiserDesktop', {
  isDesktop: true,
  readWorkspace: () => ipcRenderer.invoke('isekaiser:read-workspace'),
  writeWorkspace: (jsonStr) => ipcRenderer.invoke('isekaiser:write-workspace', jsonStr),
  openDataFolder: () => ipcRenderer.invoke('isekaiser:open-data-folder'),
  getVersion: () => ipcRenderer.invoke('isekaiser:get-version'),
  setThemeIcon: (themeId) => ipcRenderer.invoke('plume:set-theme-icon', themeId),
  setSpellcheckLanguage: (lang) => ipcRenderer.invoke('plume:set-spellcheck-lang', lang),
});
