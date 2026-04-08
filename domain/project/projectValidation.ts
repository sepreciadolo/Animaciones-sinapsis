import { migrateSceneDocument } from '../scene/sceneSchema';
import { PROJECT_SCHEMA_VERSION } from './projectDefaults';
import type { ProjectFile } from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidIsoDate(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false;
  return Number.isFinite(Date.parse(value));
}

export function validateProject(project: unknown): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!isPlainObject(project)) {
    return { ok: false, issues: ['ProjectFile invalido: no es un objeto.'] };
  }

  if (Number(project.schemaVersion) !== PROJECT_SCHEMA_VERSION) {
    issues.push(`schemaVersion invalido o no soportado. Esperado: ${PROJECT_SCHEMA_VERSION}.`);
  }

  if (typeof project.appVersion !== 'string' || !project.appVersion.trim()) {
    issues.push('appVersion es requerido.');
  }

  if (!isPlainObject(project.project)) {
    issues.push('project metadata es requerido.');
  } else {
    if (typeof project.project.id !== 'string' || !project.project.id.trim()) {
      issues.push('project.id es requerido.');
    }
    if (typeof project.project.name !== 'string' || !project.project.name.trim()) {
      issues.push('project.name es requerido.');
    }
    if (!isValidIsoDate(project.project.createdAt)) {
      issues.push('project.createdAt debe ser fecha ISO valida.');
    }
    if (!isValidIsoDate(project.project.updatedAt)) {
      issues.push('project.updatedAt debe ser fecha ISO valida.');
    }
  }

  const sceneResult = migrateSceneDocument(project.scene);
  if (sceneResult.issues.length) {
    issues.push(...sceneResult.issues.map((issue) => `scene: ${issue}`));
  }

  if (!Array.isArray(project.assets)) {
    issues.push('assets debe ser un arreglo.');
  }
  if (!Array.isArray(project.savedCameras)) {
    issues.push('savedCameras debe ser un arreglo.');
  }
  if (!Array.isArray(project.presets)) {
    issues.push('presets debe ser un arreglo.');
  }
  if (!Array.isArray(project.animations)) {
    issues.push('animations debe ser un arreglo.');
  }
  if (!isPlainObject(project.history) || !Array.isArray(project.history.checkpoints)) {
    issues.push('history.checkpoints debe ser un arreglo.');
  }

  return {
    ok: issues.length === 0,
    issues
  };
}

export const validateProjectFile = validateProject;

export function assertValidProjectFile(project: ProjectFile): void {
  const validation = validateProject(project);
  if (!validation.ok) {
    throw new Error(`ProjectFile invalido: ${validation.issues.join(' | ')}`);
  }
}
