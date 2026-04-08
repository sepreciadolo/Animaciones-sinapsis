export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function normalizeAssetTags(value) {
  if (!value) return [];
  const source = Array.isArray(value) ? value : String(value).split(',');
  return Array.from(new Set(source.map((tag) => String(tag || '').trim()).filter(Boolean)));
}

export function buildAssetSceneInstance(asset) {
  const instanceId = `asset-inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    instanceId,
    assetId: asset.assetId,
    layerId: asset?.source?.layerKey || null,
    visible: true,
    locked: false,
    transform: {
      position: {
        x: Number(asset?.defaultTransform?.position?.x || 0),
        y: Number(asset?.defaultTransform?.position?.y || 0),
        z: Number(asset?.defaultTransform?.position?.z || 0)
      },
      rotation: {
        x: Number(asset?.defaultTransform?.rotation?.x || 0),
        y: Number(asset?.defaultTransform?.rotation?.y || 0),
        z: Number(asset?.defaultTransform?.rotation?.z || 0)
      },
      scale: {
        x: Number(asset?.defaultTransform?.scale?.x || 1),
        y: Number(asset?.defaultTransform?.scale?.y || 1),
        z: Number(asset?.defaultTransform?.scale?.z || 1)
      }
    }
  };
}
