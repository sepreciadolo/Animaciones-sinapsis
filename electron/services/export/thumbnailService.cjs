const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { parsePngDataUrl } = require('./exportService.cjs');

const THUMBNAIL_INDEX_VERSION = 1;

function normalizeProjectPath(projectPath) {
  if (typeof projectPath !== 'string' || !projectPath.trim()) {
    return '';
  }
  return path.resolve(projectPath.trim());
}

function getThumbnailCacheRoot(userDataPath) {
  if (typeof userDataPath !== 'string' || !userDataPath.trim()) {
    throw new Error('userDataPath invalido para miniaturas.');
  }
  return path.join(userDataPath, 'thumbnails');
}

function normalizeAssetId(assetId) {
  return String(assetId || '').trim().toLowerCase();
}

function getAssetThumbnailRoot(userDataPath) {
  return path.join(getThumbnailCacheRoot(userDataPath), 'assets');
}

function getThumbnailIndexPath(userDataPath) {
  return path.join(getThumbnailCacheRoot(userDataPath), 'index.json');
}

async function readThumbnailIndex(userDataPath) {
  const indexPath = getThumbnailIndexPath(userDataPath);
  if (!fs.existsSync(indexPath)) {
    return {
      version: THUMBNAIL_INDEX_VERSION,
      items: {}
    };
  }

  try {
    const raw = await fs.promises.readFile(indexPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { version: THUMBNAIL_INDEX_VERSION, items: {} };
    }
    const items = parsed.items && typeof parsed.items === 'object' ? parsed.items : {};
    return {
      version: THUMBNAIL_INDEX_VERSION,
      items
    };
  } catch (error) {
    return {
      version: THUMBNAIL_INDEX_VERSION,
      items: {}
    };
  }
}

async function writeThumbnailIndex(userDataPath, indexPayload) {
  const cacheRoot = getThumbnailCacheRoot(userDataPath);
  const indexPath = getThumbnailIndexPath(userDataPath);
  await fs.promises.mkdir(cacheRoot, { recursive: true });
  await fs.promises.writeFile(indexPath, `${JSON.stringify(indexPayload, null, 2)}\n`, 'utf8');
}

function buildThumbnailKey(projectPath, projectFile) {
  const normalized = normalizeProjectPath(projectPath).toLowerCase();
  const projectId = projectFile?.project?.id ? String(projectFile.project.id) : 'no-project-id';
  return crypto.createHash('sha1').update(`${normalized}::${projectId}`).digest('hex');
}

async function captureProjectThumbnail(projectFile, options = {}) {
  const userDataPath = options.userDataPath;
  const projectPath = normalizeProjectPath(options.projectPath);
  const pngDataUrl = options.pngDataUrl;
  if (!projectPath) {
    throw new Error('projectPath invalido para miniatura.');
  }
  if (typeof pngDataUrl !== 'string' || !pngDataUrl.trim()) {
    throw new Error('pngDataUrl invalido para miniatura.');
  }

  const pngBuffer = parsePngDataUrl(pngDataUrl);
  const cacheRoot = getThumbnailCacheRoot(userDataPath);
  await fs.promises.mkdir(cacheRoot, { recursive: true });

  const key = buildThumbnailKey(projectPath, projectFile);
  const thumbnailPath = path.join(cacheRoot, `${key}.png`);
  await fs.promises.writeFile(thumbnailPath, pngBuffer);

  const indexPayload = await readThumbnailIndex(userDataPath);
  const normalizedKey = projectPath.toLowerCase();
  indexPayload.items[normalizedKey] = {
    projectPath,
    projectId: projectFile?.project?.id || null,
    thumbnailPath,
    updatedAt: new Date().toISOString()
  };
  await writeThumbnailIndex(userDataPath, indexPayload);

  return {
    projectPath,
    thumbnailPath
  };
}

async function getProjectThumbnail(projectPath, options = {}) {
  const userDataPath = options.userDataPath;
  const normalized = normalizeProjectPath(projectPath);
  if (!normalized) return null;

  const indexPayload = await readThumbnailIndex(userDataPath);
  const record = indexPayload.items[normalized.toLowerCase()];
  if (!record || typeof record.thumbnailPath !== 'string') {
    return null;
  }

  const thumbnailPath = path.resolve(record.thumbnailPath);
  if (!fs.existsSync(thumbnailPath)) {
    delete indexPayload.items[normalized.toLowerCase()];
    await writeThumbnailIndex(userDataPath, indexPayload);
    return null;
  }

  let thumbnailDataUrl = null;
  if (options.includeDataUrl) {
    const binary = await fs.promises.readFile(thumbnailPath);
    thumbnailDataUrl = `data:image/png;base64,${binary.toString('base64')}`;
  }

  return {
    thumbnailPath,
    thumbnailDataUrl
  };
}

async function captureAssetThumbnail(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const normalizedAssetId = normalizeAssetId(assetId);
  if (!normalizedAssetId) {
    throw new Error('assetId invalido para miniatura de asset.');
  }
  if (typeof options.pngDataUrl !== 'string' || !options.pngDataUrl.trim()) {
    throw new Error('pngDataUrl invalido para miniatura de asset.');
  }

  const pngBuffer = parsePngDataUrl(options.pngDataUrl);
  const assetRoot = getAssetThumbnailRoot(userDataPath);
  await fs.promises.mkdir(assetRoot, { recursive: true });

  const thumbnailPath = path.join(assetRoot, `${normalizedAssetId}.png`);
  await fs.promises.writeFile(thumbnailPath, pngBuffer);
  return {
    assetId: normalizedAssetId,
    thumbnailPath
  };
}

async function getAssetThumbnail(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const normalizedAssetId = normalizeAssetId(assetId);
  if (!normalizedAssetId) return null;
  const thumbnailPath = path.join(getAssetThumbnailRoot(userDataPath), `${normalizedAssetId}.png`);
  if (!fs.existsSync(thumbnailPath)) return null;

  let thumbnailDataUrl = null;
  if (options.includeDataUrl) {
    const binary = await fs.promises.readFile(thumbnailPath);
    thumbnailDataUrl = `data:image/png;base64,${binary.toString('base64')}`;
  }

  return {
    thumbnailPath,
    thumbnailDataUrl
  };
}

async function deleteAssetThumbnail(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const normalizedAssetId = normalizeAssetId(assetId);
  if (!normalizedAssetId) return { removed: false };
  const thumbnailPath = path.join(getAssetThumbnailRoot(userDataPath), `${normalizedAssetId}.png`);
  if (!fs.existsSync(thumbnailPath)) return { removed: false };
  await fs.promises.unlink(thumbnailPath).catch(() => {});
  return { removed: true };
}

module.exports = {
  captureProjectThumbnail,
  getProjectThumbnail,
  getThumbnailCacheRoot,
  captureAssetThumbnail,
  getAssetThumbnail,
  deleteAssetThumbnail
};
