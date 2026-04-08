const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { pathToFileURL } = require('url');
const { loadProjectFromDisk, saveProjectToDisk } = require('./services/files/projectStorage.cjs');
const {
  discardRecoverySnapshot,
  getLatestRecoverySnapshot,
  saveRecoverySnapshot
} = require('./services/files/recoveryStorage.cjs');
const {
  addRecentProject,
  listRecentProjects,
  removeMissingRecentProjects
} = require('./services/files/recentProjectsStorage.cjs');
const {
  exportCurrentViewToPng,
  exportTransparentViewToPng,
  getExportPreset,
  listExportPresets
} = require('./services/export/exportService.cjs');
const {
  captureProjectThumbnail,
  getProjectThumbnail
} = require('./services/export/thumbnailService.cjs');
const {
  deleteAsset: deleteAssetEntry,
  exportAssetToFile,
  importAssetFromFile,
  listAssets: listAssetsLibrary,
  loadAsset: loadAssetEntry,
  saveAsset: saveAssetEntry,
  searchAssets: searchAssetsLibrary,
  updateAsset: updateAssetEntry
} = require('./services/assets/assetLibraryStorage.cjs');

const APP_TITLE = 'Sinapsis 3D';
const APP_ID = 'com.sinapsis.desktop';
const APP_ROOT = path.resolve(__dirname, '..');
const APP_ICON = path.join(__dirname, 'icon.ico');
const PRELOAD_PATH = path.join(__dirname, 'preload.cjs');
const RENDERER_INDEX = path.join(APP_ROOT, 'renderer', 'dist', 'index.html');
const DEV_RENDERER_URL = process.env.ELECTRON_RENDERER_URL || '';
const IS_SMOKE_TEST = process.env.SINAPSIS_SMOKETEST === '1';
const IS_BENCHMARK = process.env.SINAPSIS_BENCHMARK === '1';
const IS_IPC_TEST = process.env.SINAPSIS_IPC_TEST === '1';

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp'
};

let staticServer;

function sendMenuActionToFocusedWindow(action) {
  const focusedWindow = BrowserWindow.getFocusedWindow();
  if (!focusedWindow || focusedWindow.isDestroyed()) {
    return false;
  }
  focusedWindow.webContents.send('desktop:menu-action', { action });
  return true;
}

app.setName(APP_TITLE);
app.setAppUserModelId(APP_ID);

try {
  const userDataPath = path.join(app.getPath('appData'), APP_TITLE);
  const sessionDataPath = path.join(userDataPath, 'SessionData');
  fs.mkdirSync(sessionDataPath, { recursive: true });
  app.setPath('userData', userDataPath);
  app.setPath('sessionData', sessionDataPath);
} catch (error) {
  console.warn('No se pudo preparar la carpeta de datos de la aplicación.', error);
}

function getContentType(filePath) {
  return CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function isPathInside(parentPath, childPath) {
  const parent = path.resolve(parentPath);
  const child = path.resolve(childPath);

  if (parent.toLowerCase() === child.toLowerCase()) {
    return true;
  }

  return child.toLowerCase().startsWith(`${parent.toLowerCase()}${path.sep}`);
}

function findDefaultHtml(rootDir) {
  const directEntries = fs.readdirSync(rootDir, { withFileTypes: true });
  const preferred = directEntries.find((entry) =>
    entry.isFile() &&
    entry.name.toLowerCase().endsWith('.html') &&
    entry.name.toLowerCase().startsWith('sinapsis')
  );
  if (preferred) {
    return path.join(rootDir, preferred.name);
  }

  const indexCandidate = path.join(rootDir, 'index.html');
  if (fs.existsSync(indexCandidate)) {
    return indexCandidate;
  }

  const queue = [rootDir];
  while (queue.length > 0) {
    const currentDir = queue.shift();
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        queue.push(fullPath);
        continue;
      }

      if (entry.isFile() && path.extname(entry.name).toLowerCase() === '.html') {
        return fullPath;
      }
    }
  }

  return null;
}

function sendResponse(res, statusCode, headers = {}, body = '') {
  res.writeHead(statusCode, headers);
  res.end(body);
}

function createStaticServer(rootDir) {
  const defaultHtml = findDefaultHtml(rootDir);
  if (!defaultHtml) {
    throw new Error('No se encontro ningun archivo HTML para abrir.');
  }

  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const relativePath = requestUrl.pathname === '/'
      ? path.relative(rootDir, defaultHtml)
      : decodeURIComponent(requestUrl.pathname).replace(/^\/+/, '');
    const normalizedPath = relativePath.split('/').join(path.sep);
    const filePath = path.resolve(rootDir, normalizedPath);

    if (!isPathInside(rootDir, filePath)) {
      sendResponse(res, 403, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Ruta fuera del proyecto.');
      return;
    }

    fs.readFile(filePath, (error, content) => {
      if (error) {
        sendResponse(
          res,
          404,
          { 'Content-Type': 'text/plain; charset=utf-8' },
          `Archivo no encontrado: ${requestUrl.pathname}`
        );
        return;
      }

      sendResponse(res, 200, { 'Content-Type': getContentType(filePath) }, content);
    });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${port}/`
      });
    });
  });
}

function resolveRendererTarget(legacyUrl) {
  if (DEV_RENDERER_URL.trim()) {
    const devUrl = new URL(DEV_RENDERER_URL.trim());
    devUrl.searchParams.set('legacyUrl', legacyUrl);
    return {
      type: 'url',
      value: devUrl.toString()
    };
  }

  if (fs.existsSync(RENDERER_INDEX)) {
    return {
      type: 'file',
      value: RENDERER_INDEX
    };
  }

  return {
    type: 'legacy',
    value: legacyUrl
  };
}

function createApplicationMenu() {
  const template = [
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Nuevo proyecto',
          accelerator: 'CommandOrControl+N',
          click: () => sendMenuActionToFocusedWindow('file:new-project')
        },
        {
          label: 'Abrir...',
          accelerator: 'CommandOrControl+O',
          click: () => sendMenuActionToFocusedWindow('file:open-project')
        },
        {
          label: 'Abrir demo didactica',
          click: () => sendMenuActionToFocusedWindow('file:open-demo')
        },
        {
          type: 'separator'
        },
        {
          label: 'Guardar',
          accelerator: 'CommandOrControl+S',
          click: () => sendMenuActionToFocusedWindow('file:save-project')
        },
        {
          label: 'Guardar como...',
          accelerator: 'CommandOrControl+Shift+S',
          click: () => sendMenuActionToFocusedWindow('file:save-project-as')
        },
        {
          type: 'separator'
        },
        {
          label: 'Exportar PNG',
          accelerator: 'CommandOrControl+E',
          click: () => sendMenuActionToFocusedWindow('file:export-png')
        },
        {
          label: 'Exportar PNG transparente',
          click: () => sendMenuActionToFocusedWindow('file:export-png-transparent')
        },
        {
          type: 'separator'
        },
        { role: 'quit', label: 'Salir' }
      ]
    },
    {
      label: 'Edición',
      submenu: [
        {
          label: 'Deshacer',
          accelerator: 'CommandOrControl+Z',
          click: () => sendMenuActionToFocusedWindow('edit:undo')
        },
        {
          label: 'Rehacer',
          accelerator: process.platform === 'darwin'
            ? 'CommandOrControl+Shift+Z'
            : 'CommandOrControl+Y',
          click: () => sendMenuActionToFocusedWindow('edit:redo')
        },
        {
          type: 'separator'
        },
        {
          label: 'Duplicar selección',
          click: () => sendMenuActionToFocusedWindow('edit:duplicate-selection')
        },
        {
          label: 'Reset instancia',
          click: () => sendMenuActionToFocusedWindow('edit:reset-instance')
        },
        {
          label: 'Bloquear / desbloquear selección',
          click: () => sendMenuActionToFocusedWindow('edit:toggle-freeze-selection')
        },
        {
          type: 'separator'
        },
        {
          label: 'Buscar en biblioteca',
          click: () => sendMenuActionToFocusedWindow('edit:find-asset')
        }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        {
          label: 'Mostrar / ocultar panel izquierdo',
          click: () => sendMenuActionToFocusedWindow('view:toggle-left-panel')
        },
        {
          label: 'Mostrar / ocultar panel derecho',
          click: () => sendMenuActionToFocusedWindow('view:toggle-right-panel')
        },
        {
          label: 'Mostrar / ocultar barra de estado',
          click: () => sendMenuActionToFocusedWindow('view:toggle-status-bar')
        },
        {
          type: 'separator'
        },
        {
          label: 'Centrar selección',
          click: () => sendMenuActionToFocusedWindow('view:center-selection')
        },
        {
          label: 'Encuadrar selección',
          click: () => sendMenuActionToFocusedWindow('view:frame-selection')
        },
        {
          type: 'separator'
        },
        {
          label: 'Mostrar / ocultar ayuda rápida',
          click: () => sendMenuActionToFocusedWindow('view:toggle-quick-help')
        },
        {
          type: 'separator'
        },
        { role: 'reload', label: 'Recargar' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom real' },
        { role: 'zoomIn', label: 'Acercar' },
        { role: 'zoomOut', label: 'Alejar' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' }
      ]
    },
    {
      label: 'Insertar',
      submenu: [
        {
          label: 'Abrir biblioteca',
          click: () => sendMenuActionToFocusedWindow('insert:open-assets-panel')
        },
        {
          label: 'Insertar molécula seleccionada',
          click: () => sendMenuActionToFocusedWindow('insert:insert-selected-asset')
        }
      ]
    },
    {
      label: 'Herramientas',
      submenu: [
        {
          label: 'Mover',
          click: () => sendMenuActionToFocusedWindow('tools:move')
        },
        {
          label: 'Rotar',
          click: () => sendMenuActionToFocusedWindow('tools:rotate')
        },
        {
          label: 'Snap on/off',
          click: () => sendMenuActionToFocusedWindow('tools:toggle-snap')
        }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Manual de uso',
          click: () => sendMenuActionToFocusedWindow('help:manual')
        },
        {
          label: 'Primer uso',
          click: () => sendMenuActionToFocusedWindow('help:onboarding')
        },
        {
          label: 'Abrir demo didáctica',
          click: () => sendMenuActionToFocusedWindow('help:open-demo')
        },
        {
          label: 'Descargar manual',
          click: () => sendMenuActionToFocusedWindow('help:download-manual')
        },
        {
          type: 'separator'
        },
        {
          label: 'Ayuda rápida',
          click: () => sendMenuActionToFocusedWindow('help:quick')
        },
        {
          label: 'Atajos de teclado',
          click: () => sendMenuActionToFocusedWindow('help:shortcuts')
        },
        {
          type: 'separator'
        },
        {
          label: 'Acerca de Sinapsis 3D Desktop',
          click: () => sendMenuActionToFocusedWindow('help:about')
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function sanitizeFileName(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildManualHtmlDocument(markdown, title = 'Manual de uso - Sinapsis 3D') {
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(markdown);
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body { margin: 0; font-family: Segoe UI, Arial, sans-serif; background: #f5f7fb; color: #1d2430; }
    main { max-width: 980px; margin: 0 auto; padding: 24px; }
    h1 { margin: 0 0 12px; }
    p.note { margin: 0 0 16px; color: #4f607a; }
    pre {
      margin: 0;
      background: white;
      border: 1px solid #d4dceb;
      border-radius: 10px;
      padding: 16px;
      white-space: pre-wrap;
      line-height: 1.45;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <main>
    <h1>${safeTitle}</h1>
    <p class="note">Documento exportado desde Sinapsis 3D Desktop.</p>
    <pre>${safeBody}</pre>
  </main>
</body>
</html>`;
}

function registerSandboxIpc() {
  ipcMain.removeHandler('sandbox:save-composition');
  ipcMain.removeHandler('sandbox:open-composition');
  ipcMain.removeHandler('sandbox:autosave-project');
  ipcMain.removeHandler('sandbox:get-latest-recovery');
  ipcMain.removeHandler('sandbox:discard-recovery');
  ipcMain.removeHandler('sandbox:list-recent-projects');
  ipcMain.removeHandler('sandbox:get-startup-recovery');
  ipcMain.removeHandler('sandbox:get-export-presets');
  ipcMain.removeHandler('sandbox:export-png');
  ipcMain.removeHandler('sandbox:export-png-transparent');
  ipcMain.removeHandler('sandbox:capture-project-thumbnail');
  ipcMain.removeHandler('sandbox:get-project-thumbnail');
  ipcMain.removeHandler('sandbox:save-asset');
  ipcMain.removeHandler('sandbox:load-asset');
  ipcMain.removeHandler('sandbox:list-assets');
  ipcMain.removeHandler('sandbox:update-asset');
  ipcMain.removeHandler('sandbox:delete-asset');
  ipcMain.removeHandler('sandbox:search-assets');
  ipcMain.removeHandler('sandbox:export-asset');
  ipcMain.removeHandler('sandbox:import-asset');
  ipcMain.removeHandler('sandbox:get-app-info');
  ipcMain.removeHandler('sandbox:save-user-manual');

  const userDataPath = app.getPath('userData');

  ipcMain.handle('sandbox:save-composition', async (_event, payload = {}) => {
    const suggestedName = sanitizeFileName(payload.defaultName || 'composicion-sinapsis');
    const requestedPath = typeof payload.filePath === 'string' && payload.filePath.trim()
      ? path.resolve(payload.filePath)
      : '';

    if (IS_IPC_TEST && requestedPath) {
      const saveResult = await saveProjectToDisk(payload.content, requestedPath);
      await addRecentProject(saveResult.filePath, { userDataPath, event: 'saved' });
      return {
        canceled: false,
        filePath: saveResult.filePath
      };
    }

    let filePath = requestedPath;
    if (!filePath) {
      filePath = (await dialog.showSaveDialog({
        title: 'Guardar proyecto',
        defaultPath: `${suggestedName || 'composicion-sinapsis'}.json`,
        filters: [
          { name: 'JSON', extensions: ['json'] }
        ]
      })).filePath;

      if (!filePath) {
        return { canceled: true };
      }
    }

    const saveResult = await saveProjectToDisk(payload.content, filePath);
    await addRecentProject(saveResult.filePath, { userDataPath, event: 'saved' });

    let thumbnail = null;
    if (typeof payload.thumbnailDataUrl === 'string' && payload.thumbnailDataUrl.trim()) {
      try {
        thumbnail = await captureProjectThumbnail(payload.projectFile || null, {
          userDataPath,
          projectPath: saveResult.filePath,
          pngDataUrl: payload.thumbnailDataUrl
        });
      } catch (error) {
        thumbnail = null;
      }
    }

    return {
      canceled: false,
      filePath: saveResult.filePath,
      bytesWritten: saveResult.bytesWritten,
      thumbnailPath: thumbnail?.thumbnailPath || null
    };
  });

  ipcMain.handle('sandbox:open-composition', async (_event, payload = {}) => {
    const requestedPath = typeof payload.filePath === 'string' && payload.filePath.trim()
      ? path.resolve(payload.filePath)
      : '';

    if (IS_IPC_TEST && requestedPath) {
      const loaded = await loadProjectFromDisk(requestedPath);
      await addRecentProject(loaded.filePath, { userDataPath, event: 'opened' });
      return {
        canceled: false,
        filePath: loaded.filePath,
        content: loaded.content
      };
    }

    const filePath = requestedPath || (await dialog.showOpenDialog({
      title: 'Abrir proyecto',
      properties: ['openFile'],
      filters: [
        { name: 'JSON', extensions: ['json'] }
      ]
    })).filePaths?.[0];

    if (!filePath) {
      return { canceled: true };
    }

    const loaded = await loadProjectFromDisk(filePath);
    await addRecentProject(loaded.filePath, { userDataPath, event: 'opened' });

    const recoveryResult = await getLatestRecoverySnapshot(loaded.filePath, {
      userDataPath,
      projectMtimeMs: loaded.stats.mtimeMs
    });

    const recovery = recoveryResult.recovery && recoveryResult.recovery.isNewerThanProject
      ? {
        available: true,
        savedAt: recoveryResult.recovery.savedAt,
        projectFile: recoveryResult.recovery.projectFile
      }
      : { available: false };

    return {
      canceled: false,
      filePath: loaded.filePath,
      content: loaded.content,
      stats: loaded.stats,
      recovery,
      warnings: recoveryResult.warnings
    };
  });

  ipcMain.handle('sandbox:autosave-project', async (_event, payload = {}) => {
    const projectPath = typeof payload.projectPath === 'string' ? payload.projectPath : '';
    const projectFile = payload.projectFile;
    const saved = await saveRecoverySnapshot(projectFile, projectPath, {
      userDataPath
    });
    return {
      ok: true,
      snapshotPath: saved.snapshotPath,
      savedAt: saved.savedAt
    };
  });

  ipcMain.handle('sandbox:get-latest-recovery', async (_event, payload = {}) => {
    const projectPath = typeof payload.projectPath === 'string' ? payload.projectPath : '';
    const projectMtimeMs = Number.isFinite(Number(payload.projectMtimeMs))
      ? Number(payload.projectMtimeMs)
      : undefined;

    const result = await getLatestRecoverySnapshot(projectPath, {
      userDataPath,
      projectMtimeMs
    });

    if (!result.recovery) {
      return {
        available: false,
        warnings: result.warnings
      };
    }

    return {
      available: result.recovery.isNewerThanProject,
      savedAt: result.recovery.savedAt,
      projectFile: result.recovery.projectFile,
      warnings: result.warnings
    };
  });

  ipcMain.handle('sandbox:discard-recovery', async (_event, payload = {}) => {
    const projectPath = typeof payload.projectPath === 'string' ? payload.projectPath : '';
    const result = await discardRecoverySnapshot(projectPath, { userDataPath });
    return {
      ok: true,
      removed: result.removed
    };
  });

  ipcMain.handle('sandbox:list-recent-projects', async () => {
    const cleaned = await removeMissingRecentProjects({ userDataPath, maxEntries: 10 });
    const recent = cleaned.length ? cleaned : await listRecentProjects({ userDataPath, maxEntries: 10 });
    const enriched = await Promise.all(
      recent.map(async (item) => {
        const thumbnail = await getProjectThumbnail(item.projectPath, {
          userDataPath,
          includeDataUrl: true
        }).catch(() => null);
        return {
          ...item,
          thumbnailPath: thumbnail?.thumbnailPath || null,
          thumbnailDataUrl: thumbnail?.thumbnailDataUrl || null
        };
      })
    );
    return {
      items: enriched
    };
  });

  ipcMain.handle('sandbox:get-startup-recovery', async () => {
    const recent = await removeMissingRecentProjects({ userDataPath, maxEntries: 10 });
    for (const entry of recent) {
      const recoveryResult = await getLatestRecoverySnapshot(entry.projectPath, { userDataPath });
      if (!recoveryResult.recovery || !recoveryResult.recovery.isNewerThanProject) {
        continue;
      }

      return {
        available: true,
        projectPath: entry.projectPath,
        savedAt: recoveryResult.recovery.savedAt,
        projectFile: recoveryResult.recovery.projectFile,
        warnings: recoveryResult.warnings
      };
    }

    return {
      available: false
    };
  });

  ipcMain.handle('sandbox:get-export-presets', async () => {
    return {
      presets: listExportPresets()
    };
  });

  ipcMain.handle('sandbox:export-png', async (_event, payload = {}) => {
    const preset = getExportPreset(payload.presetId);
    return exportCurrentViewToPng({
      ...preset,
      ...payload
    });
  });

  ipcMain.handle('sandbox:export-png-transparent', async (_event, payload = {}) => {
    const preset = getExportPreset(payload.presetId);
    return exportTransparentViewToPng({
      ...preset,
      ...payload,
      transparent: true
    });
  });

  ipcMain.handle('sandbox:capture-project-thumbnail', async (_event, payload = {}) => {
    const projectPath = typeof payload.projectPath === 'string' ? payload.projectPath : '';
    const projectFile = payload.projectFile && typeof payload.projectFile === 'object' ? payload.projectFile : null;
    const pngDataUrl = typeof payload.pngDataUrl === 'string' ? payload.pngDataUrl : '';
    const result = await captureProjectThumbnail(projectFile, {
      userDataPath,
      projectPath,
      pngDataUrl
    });
    return {
      ok: true,
      thumbnailPath: result.thumbnailPath
    };
  });

  ipcMain.handle('sandbox:get-project-thumbnail', async (_event, payload = {}) => {
    const projectPath = typeof payload.projectPath === 'string' ? payload.projectPath : '';
    const thumbnail = await getProjectThumbnail(projectPath, {
      userDataPath,
      includeDataUrl: Boolean(payload.includeDataUrl)
    });
    return {
      found: Boolean(thumbnail),
      thumbnailPath: thumbnail?.thumbnailPath || null,
      thumbnailDataUrl: thumbnail?.thumbnailDataUrl || null
    };
  });

  ipcMain.handle('sandbox:save-asset', async (_event, payload = {}) => {
    const thumbnailDataUrl = typeof payload.thumbnailDataUrl === 'string' ? payload.thumbnailDataUrl : '';
    const saved = await saveAssetEntry(payload.asset || {}, {
      userDataPath,
      thumbnailDataUrl,
      includeThumbnailDataUrl: Boolean(payload.includeThumbnailDataUrl),
      thumbnailWidth: payload.thumbnailWidth,
      thumbnailHeight: payload.thumbnailHeight
    });
    return {
      ok: true,
      asset: saved.asset,
      warnings: saved.warnings || []
    };
  });

  ipcMain.handle('sandbox:load-asset', async (_event, payload = {}) => {
    const assetId = typeof payload.assetId === 'string' ? payload.assetId : '';
    const loaded = await loadAssetEntry(assetId, {
      userDataPath,
      includeThumbnailDataUrl: Boolean(payload.includeThumbnailDataUrl)
    });
    return {
      ok: true,
      asset: loaded
    };
  });

  ipcMain.handle('sandbox:list-assets', async (_event, payload = {}) => {
    const listed = await listAssetsLibrary({
      userDataPath,
      includeThumbnailDataUrl: Boolean(payload.includeThumbnailDataUrl)
    });
    return {
      ok: true,
      items: listed.items,
      warnings: listed.warnings
    };
  });

  ipcMain.handle('sandbox:update-asset', async (_event, payload = {}) => {
    const assetId = typeof payload.assetId === 'string' ? payload.assetId : '';
    const patch = payload.patch && typeof payload.patch === 'object' ? payload.patch : {};
    const thumbnailDataUrl = typeof payload.thumbnailDataUrl === 'string' ? payload.thumbnailDataUrl : '';
    const updated = await updateAssetEntry(assetId, patch, {
      userDataPath,
      thumbnailDataUrl,
      includeThumbnailDataUrl: Boolean(payload.includeThumbnailDataUrl),
      thumbnailWidth: payload.thumbnailWidth,
      thumbnailHeight: payload.thumbnailHeight
    });
    return {
      ok: true,
      asset: updated.asset,
      warnings: updated.warnings || []
    };
  });

  ipcMain.handle('sandbox:delete-asset', async (_event, payload = {}) => {
    const assetId = typeof payload.assetId === 'string' ? payload.assetId : '';
    const deleted = await deleteAssetEntry(assetId, { userDataPath });
    return {
      ok: true,
      removed: deleted.removed
    };
  });

  ipcMain.handle('sandbox:search-assets', async (_event, payload = {}) => {
    const query = typeof payload.query === 'string' ? payload.query : '';
    const filters = payload.filters && typeof payload.filters === 'object' ? payload.filters : {};
    const searched = await searchAssetsLibrary(query, filters, {
      userDataPath,
      includeThumbnailDataUrl: Boolean(payload.includeThumbnailDataUrl)
    });
    return {
      ok: true,
      items: searched.items,
      warnings: searched.warnings
    };
  });

  ipcMain.handle('sandbox:export-asset', async (_event, payload = {}) => {
    const assetId = typeof payload.assetId === 'string' ? payload.assetId : '';
    const requestedPath = typeof payload.filePath === 'string' && payload.filePath.trim()
      ? path.resolve(payload.filePath)
      : '';

    let filePath = requestedPath;
    if (!filePath) {
      const defaultName = sanitizeFileName(payload.defaultName || `${assetId || 'molecula'}.asset.json`);
      const saveDialog = await dialog.showSaveDialog({
        title: 'Exportar molécula de biblioteca',
        defaultPath: defaultName,
        filters: [{ name: 'Molécula JSON', extensions: ['json', 'asset'] }]
      });
      if (!saveDialog.filePath) {
        return { canceled: true };
      }
      filePath = saveDialog.filePath;
    }

    const result = await exportAssetToFile(assetId, filePath, { userDataPath });
    return {
      canceled: false,
      filePath: result.filePath,
      assetId: result.assetId,
      displayName: result.displayName
    };
  });

  ipcMain.handle('sandbox:import-asset', async (_event, payload = {}) => {
    const requestedPath = typeof payload.filePath === 'string' && payload.filePath.trim()
      ? path.resolve(payload.filePath)
      : '';

    let filePath = requestedPath;
    if (!filePath) {
      const openDialog = await dialog.showOpenDialog({
        title: 'Importar molécula',
        properties: ['openFile'],
        filters: [{ name: 'Molécula JSON', extensions: ['json', 'asset'] }]
      });
      filePath = openDialog.filePaths?.[0] || '';
    }

    if (!filePath) {
      return { canceled: true };
    }

    const imported = await importAssetFromFile(filePath, { userDataPath });
    return {
      canceled: false,
      asset: imported.asset,
      warnings: imported.warnings || []
    };
  });

  ipcMain.handle('sandbox:get-app-info', async () => {
    return {
      appName: APP_TITLE,
      appVersion: typeof app.getVersion === 'function' ? app.getVersion() : 'desconocida',
      stack: 'Electron + React/Vite + Three.js',
      stage: 'Herramienta didáctica / MVP en evolución'
    };
  });

  ipcMain.handle('sandbox:save-user-manual', async (_event, payload = {}) => {
    const markdown = typeof payload.markdown === 'string' ? payload.markdown : '';
    if (!markdown.trim()) {
      throw new Error('No hay contenido de manual para guardar.');
    }

    const requestedPath = typeof payload.filePath === 'string' && payload.filePath.trim()
      ? path.resolve(payload.filePath)
      : '';
    const requestedFormat = String(payload.format || 'md').toLowerCase();
    const baseName = sanitizeFileName(payload.defaultName || 'manual-usuario-sinapsis-3d') || 'manual-usuario-sinapsis-3d';
    const preferredExt = requestedFormat === 'html' ? 'html' : 'md';

    let filePath = requestedPath;
    if (!filePath) {
      const saveDialog = await dialog.showSaveDialog({
        title: 'Guardar manual de uso',
        defaultPath: `${baseName}.${preferredExt}`,
        filters: [
          { name: 'Markdown', extensions: ['md'] },
          { name: 'HTML', extensions: ['html'] }
        ]
      });
      if (!saveDialog.filePath) {
        return { canceled: true };
      }
      filePath = saveDialog.filePath;
    }

    const extension = path.extname(filePath).toLowerCase();
    const asHtml = extension === '.html' || extension === '.htm';
    const content = asHtml
      ? buildManualHtmlDocument(markdown, payload.title || 'Manual de uso - Sinapsis 3D')
      : markdown;

    await fs.promises.writeFile(filePath, content, 'utf8');
    return {
      canceled: false,
      filePath,
      format: asHtml ? 'html' : 'md'
    };
  });
}

function roundMetric(value, digits = 2) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  const factor = 10 ** digits;
  return Math.round(numeric * factor) / factor;
}

async function runSandboxBenchmark(mainWindow) {
  const benchmarkScript = `
    (async () => {
      const CHANNEL = 'sinapsis-sandbox';
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      let sequence = 0;

      function getSandboxFrame() {
        return document.querySelector('iframe.legacy-frame') || document.querySelector('iframe');
      }

      async function callSandbox(command, payload = {}, timeoutMs = 25000) {
        const frame = getSandboxFrame();
        if (!frame || !frame.contentWindow) {
          throw new Error('No hay iframe del sandbox disponible.');
        }

        sequence += 1;
        const requestId = 'bench-' + Date.now() + '-' + sequence;

        return new Promise((resolve, reject) => {
          const timeoutId = window.setTimeout(() => {
            window.removeEventListener('message', onMessage);
            reject(new Error('Timeout en comando ' + command));
          }, timeoutMs);

          function onMessage(event) {
            const data = event.data;
            if (!data || data.channel !== CHANNEL || data.type !== 'response' || data.requestId !== requestId) {
              return;
            }

            window.clearTimeout(timeoutId);
            window.removeEventListener('message', onMessage);

            if (data.ok) {
              resolve(data.result);
            } else {
              reject(new Error(data.error || 'Error desconocido en comando ' + command));
            }
          }

          window.addEventListener('message', onMessage);
          frame.contentWindow.postMessage({
            channel: CHANNEL,
            type: 'command',
            command,
            payload,
            requestId
          }, '*');
        });
      }

      async function waitForSandboxReady(maxMs = 45000) {
        const startedAt = Date.now();
        while (Date.now() - startedAt < maxMs) {
          try {
            const snapshot = await callSandbox('getSnapshot', {}, 6000);
            if (snapshot && Array.isArray(snapshot.phases) && snapshot.phases.length) {
              return snapshot;
            }
          } catch (error) {
            // Keep polling until timeout.
          }
          await wait(400);
        }
        throw new Error('No se pudo obtener snapshot inicial del sandbox.');
      }

      const initialSnapshot = await waitForSandboxReady();
      const phases = (initialSnapshot.phases || []).map((phase) => phase.key);
      const results = [];

      for (const phaseKey of phases) {
        await callSandbox('loadPhase', { phaseKey });

        if (phaseKey === 'vesicle-detail') {
          try {
            await callSandbox('setViewMode', { mode: 'full' });
          } catch (error) {
            // Ignore; some phases can override view behavior.
          }
        }

        await wait(2200);

        const fpsSamples = [];
        const frameMsSamples = [];

        for (let index = 0; index < 8; index += 1) {
          const snapshot = await callSandbox('getSnapshot', {}, 12000);
          const perf = snapshot?.performance || {};

          if (Number.isFinite(perf.fpsAvg) && perf.fpsAvg > 0) fpsSamples.push(perf.fpsAvg);
          else if (Number.isFinite(perf.fpsNow) && perf.fpsNow > 0) fpsSamples.push(perf.fpsNow);

          if (Number.isFinite(perf.frameTimeMs) && perf.frameTimeMs > 0) frameMsSamples.push(perf.frameTimeMs);
          await wait(300);
        }

        const fpsAvg = fpsSamples.length ? fpsSamples.reduce((acc, value) => acc + value, 0) / fpsSamples.length : null;
        const frameMsAvg = frameMsSamples.length ? frameMsSamples.reduce((acc, value) => acc + value, 0) / frameMsSamples.length : null;

        results.push({
          phaseKey,
          sampleCount: fpsSamples.length,
          fpsAvg,
          fpsMin: fpsSamples.length ? Math.min(...fpsSamples) : null,
          fpsMax: fpsSamples.length ? Math.max(...fpsSamples) : null,
          frameMsAvg
        });
      }

      return {
        measuredAt: new Date().toISOString(),
        results
      };
    })();
  `;

  return mainWindow.webContents.executeJavaScript(benchmarkScript, true);
}

function saveBenchmarkReport(report) {
  const qaDir = path.join(APP_ROOT, 'qa-artifacts');
  fs.mkdirSync(qaDir, { recursive: true });
  const fileName = `fps-baseline-${new Date().toISOString().replace(/[:]/g, '-').replace(/\\..+$/, '')}.json`;
  const filePath = path.join(qaDir, fileName);

  const normalizedResults = Array.isArray(report?.results)
    ? report.results.map((entry) => ({
      phaseKey: entry.phaseKey,
      sampleCount: Number(entry.sampleCount || 0),
      fpsAvg: roundMetric(entry.fpsAvg),
      fpsMin: roundMetric(entry.fpsMin),
      fpsMax: roundMetric(entry.fpsMax),
      frameMsAvg: roundMetric(entry.frameMsAvg)
    }))
    : [];

  const payload = {
    measuredAt: report?.measuredAt || new Date().toISOString(),
    environment: {
      mode: 'electron-automated-benchmark',
      appVersion: app.getVersion ? app.getVersion() : 'unknown',
      platform: process.platform,
      arch: process.arch,
      node: process.version,
      electron: process.versions.electron
    },
    results: normalizedResults
  };

  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return filePath;
}

async function runIpcRoundtripTest(mainWindow) {
  const qaDir = path.join(APP_ROOT, 'qa-artifacts');
  fs.mkdirSync(qaDir, { recursive: true });

  const filePath = path.join(qaDir, 'ipc-roundtrip-temp.json');
  const targetFileLiteral = JSON.stringify(filePath);

  const script = `
    (async () => {
      const targetFile = ${targetFileLiteral};
      if (!window.sinapsisDesktop || typeof window.sinapsisDesktop.saveCompositionFile !== 'function') {
        throw new Error('API de desktop IPC no disponible en renderer.');
      }

      const payload = {
        version: 'ipc-test-v1',
        generatedAt: new Date().toISOString(),
        composition: {
          phaseKey: 'nanocolumn',
          viewMode: 'full',
          layerVisibility: {
            ampar: true,
            nmdar: true,
            neurexin: false
          }
        }
      };

      const content = JSON.stringify(payload, null, 2);

      const saveResult = await window.sinapsisDesktop.saveCompositionFile({
        defaultName: 'ipc-roundtrip-test',
        content,
        filePath: targetFile
      });

      if (!saveResult || saveResult.canceled) {
        throw new Error('La escritura IPC se cancelo o no devolvio resultado.');
      }

      const openResult = await window.sinapsisDesktop.openCompositionFile({ filePath: targetFile });
      if (!openResult || openResult.canceled) {
        throw new Error('La lectura IPC se cancelo o no devolvio resultado.');
      }

      const written = JSON.parse(content);
      const read = JSON.parse(openResult.content || '{}');

      return {
        measuredAt: new Date().toISOString(),
        targetFile,
        savePath: saveResult.filePath || null,
        openPath: openResult.filePath || null,
        bytesWritten: content.length,
        bytesRead: String(openResult.content || '').length,
        samePayload: JSON.stringify(written) === JSON.stringify(read),
        phaseKeyRead: read?.composition?.phaseKey || null
      };
    })();
  `;

  return mainWindow.webContents.executeJavaScript(script, true);
}

function saveIpcReport(report) {
  const qaDir = path.join(APP_ROOT, 'qa-artifacts');
  fs.mkdirSync(qaDir, { recursive: true });

  const reportPath = path.join(qaDir, 'ipc-roundtrip-latest.json');
  const payload = {
    measuredAt: report?.measuredAt || new Date().toISOString(),
    environment: {
      mode: 'electron-automated-ipc-roundtrip',
      appVersion: app.getVersion ? app.getVersion() : 'unknown',
      platform: process.platform,
      arch: process.arch,
      node: process.version,
      electron: process.versions.electron
    },
    result: {
      targetFile: report?.targetFile || null,
      savePath: report?.savePath || null,
      openPath: report?.openPath || null,
      bytesWritten: Number(report?.bytesWritten || 0),
      bytesRead: Number(report?.bytesRead || 0),
      samePayload: Boolean(report?.samePayload),
      phaseKeyRead: report?.phaseKeyRead || null
    }
  };

  fs.writeFileSync(reportPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return reportPath;
}

async function createMainWindow() {
  const { server, url: legacyUrl } = await createStaticServer(APP_ROOT);
  staticServer = server;

  const rendererTarget = resolveRendererTarget(legacyUrl);
  const allowedOrigins = new Set([new URL(legacyUrl).origin]);

  if (rendererTarget.type === 'url') {
    allowedOrigins.add(new URL(rendererTarget.value).origin);
  }

  const rendererFilePrefix = rendererTarget.type === 'file'
    ? pathToFileURL(rendererTarget.value).toString()
    : '';

  const mainWindow = new BrowserWindow({
    title: APP_TITLE,
    icon: APP_ICON,
    width: 1480,
    height: 940,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0b1736',
    autoHideMenuBar: false,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: PRELOAD_PATH,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    try {
      const parsedUrl = new URL(targetUrl);
      if (allowedOrigins.has(parsedUrl.origin)) {
        return { action: 'allow' };
      }
    } catch (error) {
      // Ignore parse errors and block navigation below.
    }

    shell.openExternal(targetUrl);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (rendererFilePrefix && targetUrl.startsWith(rendererFilePrefix)) {
      return;
    }

    try {
      const parsedUrl = new URL(targetUrl);
      if (allowedOrigins.has(parsedUrl.origin)) {
        return;
      }
    } catch (error) {
      // Ignore parse errors and block navigation below.
    }

    event.preventDefault();
    shell.openExternal(targetUrl);
  });

  if (IS_SMOKE_TEST || IS_BENCHMARK || IS_IPC_TEST) {
    mainWindow.webContents.once('did-finish-load', async () => {
      if (IS_BENCHMARK) {
        try {
          const report = await runSandboxBenchmark(mainWindow);
          const filePath = saveBenchmarkReport(report);
          console.log(`SINAPSIS_BENCHMARK_REPORT ${filePath}`);
          console.log(`SINAPSIS_BENCHMARK_JSON ${JSON.stringify(report)}`);
        } catch (error) {
          console.error(`SINAPSIS_BENCHMARK_ERROR ${error.message}`);
          app.exitCode = 1;
        } finally {
          setTimeout(() => {
            app.quit();
          }, 500);
        }
        return;
      }

      if (IS_IPC_TEST) {
        try {
          const report = await runIpcRoundtripTest(mainWindow);
          const reportPath = saveIpcReport(report);
          console.log(`SINAPSIS_IPC_REPORT ${reportPath}`);
          console.log(`SINAPSIS_IPC_JSON ${JSON.stringify(report)}`);
          if (!report.samePayload) {
            throw new Error('El payload leido no coincide con el payload escrito.');
          }
        } catch (error) {
          console.error(`SINAPSIS_IPC_ERROR ${error.message}`);
          app.exitCode = 1;
        } finally {
          setTimeout(() => {
            app.quit();
          }, 500);
        }
        return;
      }

      console.log('SINAPSIS_SMOKETEST_READY');
      setTimeout(() => {
        app.quit();
      }, 1200);
    });
  }

  if (rendererTarget.type === 'url') {
    await mainWindow.loadURL(rendererTarget.value);
    return;
  }

  if (rendererTarget.type === 'file') {
    await mainWindow.loadFile(rendererTarget.value, {
      query: { legacyUrl }
    });
    return;
  }

  await mainWindow.loadURL(rendererTarget.value);
}

app.whenReady().then(async () => {
  createApplicationMenu();
  registerSandboxIpc();

  try {
    await createMainWindow();
  } catch (error) {
    dialog.showErrorBox(
      APP_TITLE,
      `No se pudo iniciar la aplicación.\n\n${error.message}`
    );
    app.quit();
    return;
  }

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (staticServer) {
    staticServer.close();
    staticServer = null;
  }
});
