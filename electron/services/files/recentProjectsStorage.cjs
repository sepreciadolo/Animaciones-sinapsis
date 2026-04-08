const fs = require('fs');
const path = require('path');

const MAX_RECENT_PROJECTS = 10;

function nowIso() {
  return new Date().toISOString();
}

function normalizeProjectPath(projectPath) {
  if (typeof projectPath !== 'string' || !projectPath.trim()) {
    return '';
  }
  return path.resolve(projectPath.trim());
}

function getRecentProjectsFile(userDataPath) {
  if (typeof userDataPath !== 'string' || !userDataPath.trim()) {
    throw new Error('userDataPath invalido para recientes.');
  }
  return path.join(userDataPath, 'recent-projects.json');
}

async function readRecentProjects(userDataPath) {
  const storagePath = getRecentProjectsFile(userDataPath);
  if (!fs.existsSync(storagePath)) {
    return [];
  }

  try {
    const raw = await fs.promises.readFile(storagePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        projectPath: normalizeProjectPath(item.projectPath),
        lastOpenedAt: typeof item.lastOpenedAt === 'string' ? item.lastOpenedAt : null,
        lastSavedAt: typeof item.lastSavedAt === 'string' ? item.lastSavedAt : null,
        lastAccessedAt: typeof item.lastAccessedAt === 'string' ? item.lastAccessedAt : null
      }))
      .filter((item) => item.projectPath);
  } catch (error) {
    return [];
  }
}

async function writeRecentProjects(userDataPath, items) {
  const storagePath = getRecentProjectsFile(userDataPath);
  await fs.promises.mkdir(path.dirname(storagePath), { recursive: true });
  await fs.promises.writeFile(storagePath, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
}

function orderAndTrim(items, maxEntries = MAX_RECENT_PROJECTS) {
  const sorted = [...items].sort((left, right) => {
    const leftTime = Date.parse(left.lastAccessedAt || '') || 0;
    const rightTime = Date.parse(right.lastAccessedAt || '') || 0;
    return rightTime - leftTime;
  });
  return sorted.slice(0, maxEntries);
}

async function listRecentProjects(options = {}) {
  const userDataPath = options.userDataPath;
  const maxEntries = Number.isFinite(Number(options.maxEntries))
    ? Number(options.maxEntries)
    : MAX_RECENT_PROJECTS;
  const entries = await readRecentProjects(userDataPath);
  return orderAndTrim(entries, maxEntries);
}

async function addRecentProject(projectPath, options = {}) {
  const userDataPath = options.userDataPath;
  const normalizedPath = normalizeProjectPath(projectPath);
  if (!normalizedPath) {
    return [];
  }

  const now = nowIso();
  const current = await readRecentProjects(userDataPath);
  const remaining = current.filter((item) => item.projectPath.toLowerCase() !== normalizedPath.toLowerCase());
  const existing = current.find((item) => item.projectPath.toLowerCase() === normalizedPath.toLowerCase());

  const nextEntry = {
    projectPath: normalizedPath,
    lastOpenedAt: options.event === 'opened'
      ? now
      : (existing?.lastOpenedAt || null),
    lastSavedAt: options.event === 'saved'
      ? now
      : (existing?.lastSavedAt || null),
    lastAccessedAt: now
  };

  const merged = orderAndTrim([nextEntry, ...remaining], options.maxEntries || MAX_RECENT_PROJECTS);
  await writeRecentProjects(userDataPath, merged);
  return merged;
}

async function removeMissingRecentProjects(options = {}) {
  const userDataPath = options.userDataPath;
  const maxEntries = Number.isFinite(Number(options.maxEntries))
    ? Number(options.maxEntries)
    : MAX_RECENT_PROJECTS;
  const current = await readRecentProjects(userDataPath);
  const existing = current.filter((item) => fs.existsSync(item.projectPath));
  const cleaned = orderAndTrim(existing, maxEntries);
  await writeRecentProjects(userDataPath, cleaned);
  return cleaned;
}

module.exports = {
  listRecentProjects,
  addRecentProject,
  removeMissingRecentProjects
};
