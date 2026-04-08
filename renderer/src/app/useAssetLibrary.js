import { useEffect, useMemo, useState } from 'react';
import { normalizeText } from './assetUtils';

export function useAssetLibrary(options = {}) {
  const { desktopApi, onNotice } = options;

  const [assetLibrary, setAssetLibrary] = useState([]);
  const [assetLibraryWarnings, setAssetLibraryWarnings] = useState([]);
  const [assetSearchText, setAssetSearchText] = useState('');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('all');
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [assetEditorDisplayName, setAssetEditorDisplayName] = useState('');
  const [assetEditorClinicalName, setAssetEditorClinicalName] = useState('');
  const [assetEditorCategory, setAssetEditorCategory] = useState('other');
  const [assetEditorTags, setAssetEditorTags] = useState('');

  const selectedAsset = useMemo(() => {
    if (!selectedAssetId) return null;
    return assetLibrary.find((asset) => asset.assetId === selectedAssetId) || null;
  }, [assetLibrary, selectedAssetId]);

  const assetCategoryOptions = useMemo(() => (
    Array.from(new Set(assetLibrary.map((asset) => asset?.meta?.category || 'other'))).sort()
  ), [assetLibrary]);

  const filteredAssets = useMemo(() => {
    const normalizedAssetSearch = normalizeText(assetSearchText.trim());
    return assetLibrary.filter((asset) => {
      if (assetCategoryFilter !== 'all' && (asset?.meta?.category || 'other') !== assetCategoryFilter) return false;
      if (!normalizedAssetSearch) return true;
      const haystack = normalizeText([
        asset?.meta?.displayName,
        asset?.meta?.clinicalName,
        asset?.meta?.category,
        ...(Array.isArray(asset?.meta?.tags) ? asset.meta.tags : [])
      ].join(' '));
      return haystack.includes(normalizedAssetSearch);
    });
  }, [assetLibrary, assetCategoryFilter, assetSearchText]);

  function applyAssetEditorFromSelection(asset) {
    if (!asset) {
      setAssetEditorDisplayName('');
      setAssetEditorClinicalName('');
      setAssetEditorCategory('other');
      setAssetEditorTags('');
      return;
    }
    setAssetEditorDisplayName(asset?.meta?.displayName || '');
    setAssetEditorClinicalName(asset?.meta?.clinicalName || '');
    setAssetEditorCategory(asset?.meta?.category || 'other');
    setAssetEditorTags((asset?.meta?.tags || []).join(', '));
  }

  async function refreshAssetLibrary(params = {}) {
    if (!desktopApi?.listAssetLibrary) return;
    try {
      const result = await desktopApi.listAssetLibrary({
        includeThumbnailDataUrl: params.includeThumbnailDataUrl !== false
      });
      const items = Array.isArray(result?.items) ? result.items : [];
      setAssetLibrary(items);
      setAssetLibraryWarnings(Array.isArray(result?.warnings) ? result.warnings : []);
      if (selectedAssetId && !items.some((item) => item.assetId === selectedAssetId)) {
        setSelectedAssetId('');
        applyAssetEditorFromSelection(null);
      }
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo cargar la biblioteca de moléculas.');
    }
  }

  async function resolveAssetById(assetId) {
    const normalizedAssetId = String(assetId || '').trim();
    if (!normalizedAssetId) return null;
    const cached = assetLibrary.find((item) => item?.assetId === normalizedAssetId) || null;
    if (cached) return cached;
    if (!desktopApi?.loadAssetLibraryEntry) return null;
    try {
      const loaded = await desktopApi.loadAssetLibraryEntry({
        assetId: normalizedAssetId,
        includeThumbnailDataUrl: false
      });
      if (!loaded?.ok || !loaded.asset) return null;
      setAssetLibrary((prev) => {
        const map = new Map((Array.isArray(prev) ? prev : []).map((item) => [item.assetId, item]));
        map.set(loaded.asset.assetId, loaded.asset);
        return Array.from(map.values());
      });
      return loaded.asset;
    } catch (error) {
      return null;
    }
  }

  async function runAssetSearch() {
    if (!desktopApi?.searchAssetLibrary) return;
    try {
      const result = await desktopApi.searchAssetLibrary({
        query: assetSearchText,
        filters: {
          category: assetCategoryFilter
        },
        includeThumbnailDataUrl: true
      });
      setAssetLibrary(Array.isArray(result?.items) ? result.items : []);
      setAssetLibraryWarnings(Array.isArray(result?.warnings) ? result.warnings : []);
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo buscar en la biblioteca de moléculas.');
    }
  }

  function upsertAssets(nextAssets = []) {
    const normalized = Array.isArray(nextAssets) ? nextAssets.filter((item) => item?.assetId) : [];
    if (!normalized.length) return;
    setAssetLibrary((prev) => {
      const map = new Map((Array.isArray(prev) ? prev : []).map((item) => [item.assetId, item]));
      normalized.forEach((item) => map.set(item.assetId, item));
      return Array.from(map.values());
    });
  }

  function selectAsset(assetId) {
    const nextId = String(assetId || '').trim();
    setSelectedAssetId(nextId);
    if (!nextId) {
      applyAssetEditorFromSelection(null);
      return;
    }
    const asset = assetLibrary.find((item) => item.assetId === nextId) || null;
    applyAssetEditorFromSelection(asset);
  }

  useEffect(() => {
    if (!selectedAssetId) {
      applyAssetEditorFromSelection(null);
      return;
    }
    applyAssetEditorFromSelection(selectedAsset);
  }, [selectedAssetId, selectedAsset]);

  return {
    assetLibrary,
    setAssetLibrary,
    upsertAssets,
    assetLibraryWarnings,
    setAssetLibraryWarnings,
    assetSearchText,
    setAssetSearchText,
    assetCategoryFilter,
    setAssetCategoryFilter,
    selectedAssetId,
    setSelectedAssetId: selectAsset,
    selectedAsset,
    assetCategoryOptions,
    filteredAssets,
    assetEditorDisplayName,
    setAssetEditorDisplayName,
    assetEditorClinicalName,
    setAssetEditorClinicalName,
    assetEditorCategory,
    setAssetEditorCategory,
    assetEditorTags,
    setAssetEditorTags,
    applyAssetEditorFromSelection,
    refreshAssetLibrary,
    resolveAssetById,
    runAssetSearch
  };
}
