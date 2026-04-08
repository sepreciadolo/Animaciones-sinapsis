import { createAssetDocument, createAssetId } from '../../../domain/assets/assetSchema';
import { buildAssetSceneInstance, normalizeAssetTags } from './assetUtils';

export function useAssetActions(options = {}) {
  const {
    desktopApi,
    snapshot,
    getSelectedObjectInfo,
    getLayerByKey,
    captureEnginePng,
    assetThumbnailWidth = 640,
    assetThumbnailHeight = 640,
    selectedAssetId = '',
    assetEditorDisplayName = '',
    assetEditorClinicalName = '',
    assetEditorCategory = 'other',
    assetEditorTags = '',
    assetSceneInstances = [],
    refreshAssetLibrary,
    setSelectedAssetId,
    rebuildProjectDraftWithAssetInstances,
    hydrateSceneInstancesInViewport,
    runCommand,
    onNotice
  } = options;

  function normalizeMetaInput(inputMeta = {}, fallbackName = 'Asset') {
    const displayName = String(inputMeta?.displayName || '').trim() || fallbackName;
    const clinicalName = String(inputMeta?.clinicalName || '').trim() || displayName;
    const category = String(inputMeta?.category || '').trim() || 'other';
    const tags = normalizeAssetTags(inputMeta?.tags || []);
    return {
      displayName,
      clinicalName,
      category,
      tags
    };
  }

  function validateAssetMetaInput(metaInput) {
    const issues = [];
    if (!metaInput.displayName) issues.push('Nombre');
    if (!metaInput.clinicalName) issues.push('Nombre clínico');
    if (!metaInput.category) issues.push('Categoría');
    if (issues.length) {
      onNotice?.(`Completa campos requeridos: ${issues.join(', ')}.`);
      return false;
    }
    return true;
  }

  function mergeWarningsToNotice(baseMessage, warnings = []) {
    const list = Array.isArray(warnings)
      ? warnings.map((item) => String(item || '').trim()).filter(Boolean)
      : [];
    if (!list.length) return baseMessage;
    return `${baseMessage} Avisos: ${list[0]}`;
  }

  async function captureAssetThumbnail(params = {}) {
    try {
      const capture = await captureEnginePng?.({
        width: assetThumbnailWidth,
        height: assetThumbnailHeight,
        transparent: true
      });
      const dataUrl = String(capture?.dataUrl || '').trim();
      if (!dataUrl) {
        throw new Error('No se recibió imagen de miniatura.');
      }
      return {
        dataUrl,
        width: Number(capture?.width || assetThumbnailWidth),
        height: Number(capture?.height || assetThumbnailHeight),
        error: '',
        usedFallback: false
      };
    } catch (error) {
      const fallbackDataUrl = String(params.fallbackDataUrl || '').trim();
      if (fallbackDataUrl) {
        return {
          dataUrl: fallbackDataUrl,
          width: Number(params.fallbackWidth || assetThumbnailWidth),
          height: Number(params.fallbackHeight || assetThumbnailHeight),
          error: '',
          usedFallback: true
        };
      }
      return {
        dataUrl: '',
        width: assetThumbnailWidth,
        height: assetThumbnailHeight,
        error: error?.message || 'No se pudo capturar miniatura.',
        usedFallback: false
      };
    }
  }

  async function createAssetDraftFromSelection() {
    if (!desktopApi?.saveAssetLibraryEntry) {
      onNotice?.('La biblioteca de moléculas solo está disponible en escritorio.');
      return null;
    }
    const selected = getSelectedObjectInfo?.();
    if (!selected?.id) {
      onNotice?.('Selecciona una molécula para iniciar el borrador.');
      return null;
    }

    const layer = getLayerByKey?.(selected.layerKey) || null;
    const fallbackName = selected.label || layer?.label || 'Asset';
    const thumbnail = await captureAssetThumbnail();
    const meta = normalizeMetaInput({
      displayName: fallbackName,
      clinicalName: layer?.clinicalName || fallbackName,
      category: layer?.category || 'other',
      tags: normalizeAssetTags(layer?.tags || [])
    }, fallbackName);

    if (thumbnail.error) {
      onNotice?.(`Error de miniatura: ${thumbnail.error}`);
    }

    return {
      meta,
      source: {
        type: 'phase-object',
        phaseKey: snapshot?.phaseKey || null,
        objectId: selected.sourceObjectId || selected.id,
        layerKey: selected.layerKey || null,
        elementId: layer?.elementId || null,
        elementFile: layer?.elementFile || null
      },
      defaultTransform: {
        position: {
          x: Number(selected?.offset?.x || 0),
          y: Number(selected?.offset?.y || 0),
          z: Number(selected?.offset?.z || 0)
        },
        rotation: {
          x: Number(selected?.rotation?.x || 0),
          y: Number(selected?.rotation?.y || 0),
          z: Number(selected?.rotation?.z || 0)
        },
        scale: { x: 1, y: 1, z: 1 }
      },
      pivot: { x: 0, y: 0, z: 0 },
      thumbnailDataUrl: thumbnail.dataUrl,
      thumbnailWidth: thumbnail.width,
      thumbnailHeight: thumbnail.height,
      thumbnailError: thumbnail.error,
      thumbnailUsedFallback: thumbnail.usedFallback
    };
  }

  async function regenerateAssetDraftThumbnail(draft) {
    const normalizedDraft = draft && typeof draft === 'object' ? draft : null;
    if (!normalizedDraft) return null;

    const thumbnail = await captureAssetThumbnail({
      fallbackDataUrl: normalizedDraft?.thumbnailDataUrl || '',
      fallbackWidth: normalizedDraft?.thumbnailWidth || assetThumbnailWidth,
      fallbackHeight: normalizedDraft?.thumbnailHeight || assetThumbnailHeight
    });
    if (thumbnail.error) {
      onNotice?.(`Error de miniatura: ${thumbnail.error}`);
    } else if (thumbnail.usedFallback) {
      onNotice?.('No se pudo recapturar; se mantuvo la miniatura previa.');
    } else {
      onNotice?.('Miniatura del borrador actualizada.');
    }
    return {
      ...normalizedDraft,
      thumbnailDataUrl: thumbnail.dataUrl,
      thumbnailWidth: thumbnail.width,
      thumbnailHeight: thumbnail.height,
      thumbnailError: thumbnail.error,
      thumbnailUsedFallback: thumbnail.usedFallback
    };
  }

  async function saveAssetDraft(draft) {
    if (!desktopApi?.saveAssetLibraryEntry) {
      onNotice?.('La biblioteca de moléculas solo está disponible en escritorio.');
      return null;
    }
    const normalizedDraft = draft && typeof draft === 'object' ? draft : null;
    if (!normalizedDraft) {
      onNotice?.('No hay borrador para guardar.');
      return null;
    }

    const normalizedMeta = normalizeMetaInput(normalizedDraft?.meta || {}, 'Asset');
    if (!validateAssetMetaInput(normalizedMeta)) {
      return null;
    }

    const assetDoc = createAssetDocument({
      meta: normalizedMeta,
      source: normalizedDraft?.source || {},
      defaultTransform: normalizedDraft?.defaultTransform || {},
      pivot: normalizedDraft?.pivot || { x: 0, y: 0, z: 0 }
    });

    try {
      const result = await desktopApi.saveAssetLibraryEntry({
        asset: assetDoc,
        thumbnailDataUrl: String(normalizedDraft.thumbnailDataUrl || ''),
        includeThumbnailDataUrl: false,
        thumbnailWidth: Number(normalizedDraft.thumbnailWidth || assetThumbnailWidth),
        thumbnailHeight: Number(normalizedDraft.thumbnailHeight || assetThumbnailHeight)
      });
      if (!result?.ok || !result?.asset) {
        throw new Error('No se pudo guardar la molécula.');
      }
      setSelectedAssetId?.(result.asset.assetId);
      await refreshAssetLibrary?.();
      onNotice?.(mergeWarningsToNotice(`Molécula guardada: ${result.asset.meta.displayName}.`, result?.warnings));
      return result.asset;
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo guardar en la biblioteca.');
      return null;
    }
  }

  async function saveSelectedObjectAsAsset() {
    const draft = await createAssetDraftFromSelection();
    if (!draft) return;
    await saveAssetDraft(draft);
  }

  async function saveAssetMetadataEdits() {
    if (!selectedAssetId || !desktopApi?.updateAssetLibraryEntry) {
      onNotice?.('Selecciona una molécula para editar sus datos.');
      return;
    }
    try {
      const nextMeta = normalizeMetaInput({
        displayName: assetEditorDisplayName,
        clinicalName: assetEditorClinicalName,
        category: assetEditorCategory,
        tags: assetEditorTags
      }, 'Asset');
      if (!validateAssetMetaInput(nextMeta)) {
        return;
      }

      const result = await desktopApi.updateAssetLibraryEntry({
        assetId: selectedAssetId,
        patch: {
          meta: nextMeta
        }
      });
      if (!result?.ok) {
        throw new Error('No se pudo actualizar la molécula.');
      }
      await refreshAssetLibrary?.();
      onNotice?.(mergeWarningsToNotice('Datos de la molécula actualizados.', result?.warnings));
    } catch (error) {
      onNotice?.(error?.message || 'No se pudieron editar los datos de la molécula.');
    }
  }

  async function duplicateAssetVariant(asset) {
    if (!asset?.assetId || !desktopApi?.saveAssetLibraryEntry) {
      onNotice?.('Selecciona una molécula válida para duplicar.');
      return;
    }

    const baseDisplayName = String(asset?.meta?.displayName || asset.assetId).trim();
    const baseClinicalName = String(asset?.meta?.clinicalName || baseDisplayName).trim();
    const variantName = `${baseDisplayName} (variante)`;
    const variantClinicalName = `${baseClinicalName} variante`;
    const nextTags = normalizeAssetTags([
      ...(Array.isArray(asset?.meta?.tags) ? asset.meta.tags : []),
      `variant-of:${asset.assetId}`
    ]);

    const variantDoc = createAssetDocument({
      assetId: createAssetId('asset'),
      meta: {
        displayName: variantName,
        clinicalName: variantClinicalName,
        category: String(asset?.meta?.category || 'other'),
        tags: nextTags
      },
      source: asset?.source || {},
      defaultTransform: asset?.defaultTransform || {},
      pivot: asset?.pivot || { x: 0, y: 0, z: 0 },
      thumbnail: null
    });

    try {
      const result = await desktopApi.saveAssetLibraryEntry({
        asset: variantDoc,
        thumbnailDataUrl: asset?.thumbnailDataUrl || '',
        includeThumbnailDataUrl: false,
        thumbnailWidth: Number(asset?.thumbnail?.width || assetThumbnailWidth),
        thumbnailHeight: Number(asset?.thumbnail?.height || assetThumbnailHeight)
      });
      if (!result?.ok || !result?.asset) {
        throw new Error('No se pudo crear la variante de la molécula.');
      }
      await refreshAssetLibrary?.();
      setSelectedAssetId?.(result.asset.assetId);
      onNotice?.(mergeWarningsToNotice(`Variante creada: ${result.asset.meta.displayName}.`, result?.warnings));
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo duplicar la molécula como variante.');
    }
  }

  async function refreshAssetThumbnail(assetId) {
    const targetId = String(assetId || selectedAssetId || '').trim();
    if (!targetId) {
      onNotice?.('Selecciona una molécula para actualizar miniatura.');
      return;
    }
    if (!desktopApi?.updateAssetLibraryEntry) {
      onNotice?.('No se pudo acceder al servicio de biblioteca.');
      return;
    }

    try {
      const existing = await desktopApi.loadAssetLibraryEntry?.({
        assetId: targetId,
        includeThumbnailDataUrl: true
      });
      const capture = await captureAssetThumbnail({
        fallbackDataUrl: existing?.asset?.thumbnailDataUrl || '',
        fallbackWidth: existing?.asset?.thumbnail?.width || assetThumbnailWidth,
        fallbackHeight: existing?.asset?.thumbnail?.height || assetThumbnailHeight
      });
      if (capture.error) {
        throw new Error(capture.error);
      }
      const result = await desktopApi.updateAssetLibraryEntry({
        assetId: targetId,
        patch: {},
        thumbnailDataUrl: capture?.dataUrl || '',
        includeThumbnailDataUrl: false,
        thumbnailWidth: Number(capture?.width || assetThumbnailWidth),
        thumbnailHeight: Number(capture?.height || assetThumbnailHeight)
      });
      if (!result?.ok) {
        throw new Error('No se pudo actualizar la miniatura de la molécula.');
      }
      await refreshAssetLibrary?.();
      if (capture.usedFallback) {
        onNotice?.('No se pudo recapturar; se conservó la miniatura previa.');
      } else {
        onNotice?.(mergeWarningsToNotice('Miniatura de molécula actualizada.', result?.warnings));
      }
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo actualizar miniatura de la molécula.');
    }
  }

  async function deleteAssetFromLibrary(assetId) {
    if (!assetId || !desktopApi?.deleteAssetLibraryEntry) return;
    try {
      const result = await desktopApi.deleteAssetLibraryEntry({ assetId });
      if (!result?.ok) {
        throw new Error('No se pudo eliminar la molécula.');
      }
      const nextInstances = assetSceneInstances.filter((item) => item.assetId !== assetId);
      const nextDraft = rebuildProjectDraftWithAssetInstances?.(nextInstances, true);
      const sceneInstances = Array.isArray(nextDraft?.scene?.instances) ? nextDraft.scene.instances : nextInstances;
      await hydrateSceneInstancesInViewport?.(sceneInstances, {
        selectedInstanceId: ''
      });
      if (selectedAssetId === assetId) {
        setSelectedAssetId?.('');
      }
      await refreshAssetLibrary?.();
      onNotice?.('Molécula eliminada de biblioteca.');
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo eliminar de la biblioteca.');
    }
  }

  async function exportAssetFromLibrary(asset) {
    const target = (typeof asset === 'string'
      ? { assetId: asset }
      : (asset && typeof asset === 'object' ? asset : null));
    const assetId = String(target?.assetId || selectedAssetId || '').trim();
    if (!assetId) {
      onNotice?.('Selecciona una molécula para exportarla.');
      return;
    }
    if (!desktopApi?.exportAssetLibraryEntry) {
      onNotice?.('Exportar moléculas solo está disponible en escritorio.');
      return;
    }

    try {
      const defaultLabel = String(target?.meta?.displayName || assetId).trim() || assetId;
      const result = await desktopApi.exportAssetLibraryEntry({
        assetId,
        defaultName: `${defaultLabel}.asset.json`
      });
      if (!result || result.canceled) return;
      onNotice?.(`Molécula exportada: ${result.displayName || assetId}.`);
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo exportar la molécula.');
    }
  }

  async function importAssetIntoLibrary() {
    if (!desktopApi?.importAssetLibraryEntry) {
      onNotice?.('Importar moléculas solo está disponible en escritorio.');
      return null;
    }

    try {
      const result = await desktopApi.importAssetLibraryEntry({});
      if (!result || result.canceled) {
        return null;
      }
      if (!result.asset?.assetId) {
        throw new Error('La importación no devolvió una molécula válida.');
      }
      await refreshAssetLibrary?.();
      setSelectedAssetId?.(result.asset.assetId);
      onNotice?.(mergeWarningsToNotice(
        `Molécula importada: ${result.asset?.meta?.displayName || result.asset.assetId}.`,
        result?.warnings
      ));
      return result.asset;
    } catch (error) {
      onNotice?.(error?.message || 'No se pudo importar la molécula.');
      return null;
    }
  }

  async function insertAssetIntoScene(asset, params = {}) {
    if (!asset?.assetId) return null;
    const nextInstance = buildAssetSceneInstance(asset);
    const nextInstances = [...assetSceneInstances, nextInstance];
    const nextDraft = rebuildProjectDraftWithAssetInstances?.(nextInstances, true);
    const sceneInstances = Array.isArray(nextDraft?.scene?.instances) ? nextDraft.scene.instances : nextInstances;
    const hydration = await hydrateSceneInstancesInViewport?.(sceneInstances, {
      selectedInstanceId: nextInstance.instanceId
    });

    if (params.focus === true && hydration?.result?.selectedObject?.id) {
      await runCommand?.('focusSelectedObject', {}, '', {
        trackHistory: false,
        markProjectDirty: false
      });
    }

    const label = asset.meta?.displayName || asset.assetId;
    if (hydration?.warnings?.length) {
      onNotice?.(`Molécula insertada (${label}) con avisos: ${hydration.warnings[0]}`);
    } else if (params.focus === true && !hydration?.result?.selectedObject?.id) {
      onNotice?.(`Molécula insertada (${label}), pero no se pudo enfocar en el visor 3D.`);
    } else if (params.focus === true) {
      onNotice?.(`Molécula insertada y enfocada: ${label}`);
    } else {
      onNotice?.(`Molécula insertada en escena: ${label}`);
    }

    return nextInstance;
  }

  async function insertAssetIntoSceneAndFocus(asset) {
    await insertAssetIntoScene(asset, { focus: true });
  }

  async function removeAssetInstance(instanceId) {
    const nextInstances = assetSceneInstances.filter((instance) => instance.instanceId !== instanceId);
    const nextDraft = rebuildProjectDraftWithAssetInstances?.(nextInstances, true);
    const sceneInstances = Array.isArray(nextDraft?.scene?.instances) ? nextDraft.scene.instances : nextInstances;
    const hydration = await hydrateSceneInstancesInViewport?.(sceneInstances, {
      selectedInstanceId: ''
    });
    if (hydration?.warnings?.length) {
      onNotice?.(`Instancia retirada con avisos: ${hydration.warnings[0]}`);
    }
  }

  return {
    createAssetDraftFromSelection,
    saveAssetDraft,
    regenerateAssetDraftThumbnail,
    saveSelectedObjectAsAsset,
    saveAssetMetadataEdits,
    duplicateAssetVariant,
    refreshAssetThumbnail,
    deleteAssetFromLibrary,
    exportAssetFromLibrary,
    importAssetIntoLibrary,
    insertAssetIntoScene,
    insertAssetIntoSceneAndFocus,
    removeAssetInstance
  };
}
