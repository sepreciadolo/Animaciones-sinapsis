import type { AssetDocument, AssetLibraryIndex, AssetLibraryItem } from './types';
import { ASSET_SCHEMA_VERSION, createEmptyAssetLibraryIndex } from './assetSchema';

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeText(value: unknown): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function toAssetLibraryItem(asset: AssetDocument): AssetLibraryItem {
  return {
    assetId: asset.assetId,
    displayName: asset.meta.displayName,
    clinicalName: asset.meta.clinicalName,
    category: asset.meta.category,
    tags: Array.isArray(asset.meta.tags) ? [...asset.meta.tags] : [],
    updatedAt: asset.meta.updatedAt,
    thumbnailPath: asset.thumbnail?.thumbnailPath || null
  };
}

export function mergeAssetIntoIndex(index: AssetLibraryIndex, asset: AssetDocument): AssetLibraryIndex {
  const source = index && typeof index === 'object' ? index : createEmptyAssetLibraryIndex();
  const nextItem = toAssetLibraryItem(asset);
  const remaining = source.items.filter((item) => item.assetId !== nextItem.assetId);
  return {
    schemaVersion: ASSET_SCHEMA_VERSION,
    updatedAt: nowIso(),
    items: [nextItem, ...remaining]
  };
}

export function removeAssetFromIndex(index: AssetLibraryIndex, assetId: string): AssetLibraryIndex {
  const source = index && typeof index === 'object' ? index : createEmptyAssetLibraryIndex();
  return {
    schemaVersion: ASSET_SCHEMA_VERSION,
    updatedAt: nowIso(),
    items: source.items.filter((item) => item.assetId !== assetId)
  };
}

export function searchAssetItems(
  items: AssetLibraryItem[],
  query = '',
  filters: { category?: string; tags?: string[] } = {}
): AssetLibraryItem[] {
  const normalizedQuery = normalizeText(query);
  const normalizedTags = Array.isArray(filters.tags)
    ? filters.tags.map((tag) => normalizeText(tag)).filter(Boolean)
    : [];

  return items.filter((item) => {
    if (filters.category && filters.category !== 'all' && item.category !== filters.category) {
      return false;
    }

    if (normalizedTags.length) {
      const itemTags = (Array.isArray(item.tags) ? item.tags : []).map((tag) => normalizeText(tag));
      const includesAllTags = normalizedTags.every((tag) => itemTags.includes(tag));
      if (!includesAllTags) return false;
    }

    if (!normalizedQuery) return true;
    const haystack = normalizeText([
      item.displayName,
      item.clinicalName,
      item.category,
      ...(Array.isArray(item.tags) ? item.tags : [])
    ].join(' '));
    return haystack.includes(normalizedQuery);
  });
}
