const fs = require('fs');
const path = require('path');

function normalizeTargetPath(targetPath) {
  if (typeof targetPath !== 'string' || !targetPath.trim()) {
    throw new Error('Ruta de proyecto invalida.');
  }
  return path.resolve(targetPath.trim());
}

function normalizeProjectContent(projectFile) {
  if (typeof projectFile === 'string') {
    return projectFile.endsWith('\n') ? projectFile : `${projectFile}\n`;
  }
  return `${JSON.stringify(projectFile ?? {}, null, 2)}\n`;
}

async function saveProjectToDisk(projectFile, targetPath) {
  const normalizedPath = normalizeTargetPath(targetPath);
  const directory = path.dirname(normalizedPath);
  await fs.promises.mkdir(directory, { recursive: true });

  const content = normalizeProjectContent(projectFile);
  await fs.promises.writeFile(normalizedPath, content, 'utf8');

  return {
    filePath: normalizedPath,
    bytesWritten: Buffer.byteLength(content, 'utf8')
  };
}

async function loadProjectFromDisk(targetPath) {
  const normalizedPath = normalizeTargetPath(targetPath);
  const [content, stats] = await Promise.all([
    fs.promises.readFile(normalizedPath, 'utf8'),
    fs.promises.stat(normalizedPath)
  ]);

  return {
    filePath: normalizedPath,
    content,
    stats: {
      size: stats.size,
      mtimeMs: stats.mtimeMs
    }
  };
}

module.exports = {
  saveProjectToDisk,
  loadProjectFromDisk
};
