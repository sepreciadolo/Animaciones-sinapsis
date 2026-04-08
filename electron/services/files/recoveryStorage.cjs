const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const RECOVERY_SCHEMA_VERSION = 1;
const MAX_RECOVERY_SNAPSHOTS = 5;

function nowIso() {
  return new Date().toISOString();
}

function normalizeProjectPath(projectPath) {
  if (typeof projectPath !== 'string' || !projectPath.trim()) {
    return '';
  }
  return path.resolve(projectPath.trim());
}

function makeProjectRecoveryKey(projectPath) {
  const normalizedPath = normalizeProjectPath(projectPath);
  if (!normalizedPath) {
    throw new Error('No se puede guardar recovery sin projectPath.');
  }
  return crypto.createHash('sha1').update(normalizedPath.toLowerCase()).digest('hex');
}

function getRecoveryRoot(userDataPath) {
  if (typeof userDataPath !== 'string' || !userDataPath.trim()) {
    throw new Error('userDataPath invalido para recovery.');
  }
  return path.join(userDataPath, 'recovery');
}

function getProjectRecoveryDir(projectPath, userDataPath) {
  return path.join(getRecoveryRoot(userDataPath), makeProjectRecoveryKey(projectPath));
}

function parseProjectPayload(projectFile) {
  if (typeof projectFile === 'string') {
    return JSON.parse(projectFile);
  }
  if (!projectFile || typeof projectFile !== 'object') {
    throw new Error('ProjectFile invalido para recovery.');
  }
  return projectFile;
}

function safeSnapshotFileName(savedAt) {
  return `snapshot-${savedAt.replace(/[:.]/g, '-')}.json`;
}

async function trimSnapshots(projectDir, maxSnapshots = MAX_RECOVERY_SNAPSHOTS) {
  const entries = await fs.promises.readdir(projectDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
    .map((entry) => entry.name)
    .sort((left, right) => right.localeCompare(left));

  if (files.length <= maxSnapshots) return;

  const toDelete = files.slice(maxSnapshots);
  await Promise.all(
    toDelete.map((fileName) => fs.promises.unlink(path.join(projectDir, fileName)).catch(() => {}))
  );
}

async function saveRecoverySnapshot(projectFile, projectPath, options = {}) {
  const userDataPath = options.userDataPath;
  const projectDir = getProjectRecoveryDir(projectPath, userDataPath);
  const savedAt = nowIso();
  const normalizedProjectPath = normalizeProjectPath(projectPath);
  const parsedProject = parseProjectPayload(projectFile);

  const payload = {
    recoverySchemaVersion: RECOVERY_SCHEMA_VERSION,
    savedAt,
    projectPath: normalizedProjectPath,
    projectId: parsedProject?.project?.id || null,
    projectFile: parsedProject
  };

  await fs.promises.mkdir(projectDir, { recursive: true });

  const snapshotPath = path.join(projectDir, safeSnapshotFileName(savedAt));
  await fs.promises.writeFile(snapshotPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  await trimSnapshots(projectDir, options.maxSnapshots || MAX_RECOVERY_SNAPSHOTS);

  return {
    projectPath: normalizedProjectPath,
    snapshotPath,
    savedAt
  };
}

function normalizeRecoveryPayload(rawPayload, snapshotPath) {
  if (!rawPayload || typeof rawPayload !== 'object') {
    throw new Error('Snapshot de recovery invalido: payload no es objeto.');
  }

  const savedAt = typeof rawPayload.savedAt === 'string' && rawPayload.savedAt.trim()
    ? rawPayload.savedAt
    : null;
  if (!savedAt) {
    throw new Error('Snapshot de recovery invalido: savedAt ausente.');
  }

  if (!rawPayload.projectFile || typeof rawPayload.projectFile !== 'object') {
    throw new Error('Snapshot de recovery invalido: projectFile ausente.');
  }

  return {
    snapshotPath,
    savedAt,
    projectPath: typeof rawPayload.projectPath === 'string' ? rawPayload.projectPath : '',
    projectId: rawPayload.projectId || null,
    projectFile: rawPayload.projectFile
  };
}

async function listValidSnapshots(projectPath, userDataPath) {
  const projectDir = getProjectRecoveryDir(projectPath, userDataPath);
  const warnings = [];

  if (!fs.existsSync(projectDir)) {
    return {
      snapshots: [],
      warnings
    };
  }

  const entries = await fs.promises.readdir(projectDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
    .map((entry) => path.join(projectDir, entry.name))
    .sort((left, right) => path.basename(right).localeCompare(path.basename(left)));

  const snapshots = [];
  for (const snapshotPath of files) {
    try {
      const raw = await fs.promises.readFile(snapshotPath, 'utf8');
      const parsed = JSON.parse(raw);
      snapshots.push(normalizeRecoveryPayload(parsed, snapshotPath));
    } catch (error) {
      warnings.push(`Snapshot corrupto ignorado: ${path.basename(snapshotPath)}`);
    }
  }

  return {
    snapshots,
    warnings
  };
}

async function getLatestRecoverySnapshot(projectPath, options = {}) {
  const userDataPath = options.userDataPath;
  const normalizedProjectPath = normalizeProjectPath(projectPath);
  if (!normalizedProjectPath) {
    return {
      recovery: null,
      warnings: ['projectPath invalido para consultar recovery.']
    };
  }
  const { snapshots, warnings } = await listValidSnapshots(normalizedProjectPath, userDataPath);
  const latest = snapshots[0] || null;

  let projectMtimeMs = Number.isFinite(Number(options.projectMtimeMs))
    ? Number(options.projectMtimeMs)
    : null;

  if (projectMtimeMs === null && normalizedProjectPath && fs.existsSync(normalizedProjectPath)) {
    try {
      const stats = await fs.promises.stat(normalizedProjectPath);
      projectMtimeMs = stats.mtimeMs;
    } catch (error) {
      warnings.push('No se pudo leer la fecha del archivo principal para comparar recovery.');
    }
  }

  if (!latest) {
    return {
      recovery: null,
      warnings
    };
  }

  const recoveryTimeMs = Date.parse(latest.savedAt);
  const isNewerThanProject = Number.isFinite(recoveryTimeMs)
    ? (projectMtimeMs === null || recoveryTimeMs > projectMtimeMs)
    : false;

  return {
    recovery: {
      ...latest,
      isNewerThanProject,
      projectMtimeMs
    },
    warnings
  };
}

async function discardRecoverySnapshot(projectPath, options = {}) {
  const userDataPath = options.userDataPath;
  if (!normalizeProjectPath(projectPath)) {
    return { removed: 0 };
  }
  const projectDir = getProjectRecoveryDir(projectPath, userDataPath);

  if (!fs.existsSync(projectDir)) {
    return { removed: 0 };
  }

  const entries = await fs.promises.readdir(projectDir, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'));

  await Promise.all(
    files.map((entry) => fs.promises.unlink(path.join(projectDir, entry.name)).catch(() => {}))
  );

  await fs.promises.rm(projectDir, { recursive: true, force: true }).catch(() => {});

  return { removed: files.length };
}

module.exports = {
  saveRecoverySnapshot,
  getLatestRecoverySnapshot,
  discardRecoverySnapshot
};
