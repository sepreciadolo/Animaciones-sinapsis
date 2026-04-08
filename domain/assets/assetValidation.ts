import type { AssetDocument } from './types';

const ASSET_SCHEMA_VERSION = 1;

export function validateAsset(input: unknown): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, issues: ['Asset invalido: no es objeto.'] };
  }

  const asset = input as AssetDocument;
  if (Number(asset.schemaVersion) !== ASSET_SCHEMA_VERSION) {
    issues.push(`schemaVersion invalido. Esperado ${ASSET_SCHEMA_VERSION}.`);
  }

  if (typeof asset.assetId !== 'string' || !asset.assetId.trim()) {
    issues.push('assetId es requerido.');
  }

  if (!asset.meta || typeof asset.meta !== 'object') {
    issues.push('meta es requerido.');
  } else {
    if (!asset.meta.displayName?.trim()) issues.push('meta.displayName es requerido.');
    if (!asset.meta.clinicalName?.trim()) issues.push('meta.clinicalName es requerido.');
    if (!asset.meta.category?.trim()) issues.push('meta.category es requerido.');
    if (!Array.isArray(asset.meta.tags)) issues.push('meta.tags debe ser arreglo.');
  }

  if (!asset.source || typeof asset.source !== 'object') {
    issues.push('source es requerido.');
  }

  if (!asset.defaultTransform || typeof asset.defaultTransform !== 'object') {
    issues.push('defaultTransform es requerido.');
  }

  if (!asset.pivot || typeof asset.pivot !== 'object') {
    issues.push('pivot es requerido.');
  }

  return {
    ok: issues.length === 0,
    issues
  };
}
