const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sinapsisDesktop', {
  isDesktop: true,
  saveCompositionFile: (payload) => ipcRenderer.invoke('sandbox:save-composition', payload),
  openCompositionFile: (payload) => ipcRenderer.invoke('sandbox:open-composition', payload),
  autosaveProjectRecovery: (payload) => ipcRenderer.invoke('sandbox:autosave-project', payload),
  getLatestRecoverySnapshot: (payload) => ipcRenderer.invoke('sandbox:get-latest-recovery', payload),
  discardRecoverySnapshot: (payload) => ipcRenderer.invoke('sandbox:discard-recovery', payload),
  listRecentProjects: () => ipcRenderer.invoke('sandbox:list-recent-projects'),
  getStartupRecoveryCandidate: () => ipcRenderer.invoke('sandbox:get-startup-recovery'),
  getExportPresets: () => ipcRenderer.invoke('sandbox:get-export-presets'),
  exportCurrentViewPng: (payload) => ipcRenderer.invoke('sandbox:export-png', payload),
  exportTransparentViewPng: (payload) => ipcRenderer.invoke('sandbox:export-png-transparent', payload),
  captureProjectThumbnail: (payload) => ipcRenderer.invoke('sandbox:capture-project-thumbnail', payload),
  getProjectThumbnail: (payload) => ipcRenderer.invoke('sandbox:get-project-thumbnail', payload),
  saveAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:save-asset', payload),
  loadAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:load-asset', payload),
  listAssetLibrary: (payload) => ipcRenderer.invoke('sandbox:list-assets', payload),
  updateAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:update-asset', payload),
  deleteAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:delete-asset', payload),
  searchAssetLibrary: (payload) => ipcRenderer.invoke('sandbox:search-assets', payload),
  exportAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:export-asset', payload),
  importAssetLibraryEntry: (payload) => ipcRenderer.invoke('sandbox:import-asset', payload),
  getAppInfo: () => ipcRenderer.invoke('sandbox:get-app-info'),
  saveUserManualFile: (payload) => ipcRenderer.invoke('sandbox:save-user-manual', payload),
  onDesktopMenuAction: (listener) => {
    if (typeof listener !== 'function') {
      return () => {};
    }
    const handler = (_event, payload) => listener(payload);
    ipcRenderer.on('desktop:menu-action', handler);
    return () => ipcRenderer.removeListener('desktop:menu-action', handler);
  }
});
