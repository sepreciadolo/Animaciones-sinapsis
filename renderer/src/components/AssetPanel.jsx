import { useState } from 'react';
import { ASSET_PANEL_TEXT } from './assetPanelText';

function tagsToText(tags) {
  if (!Array.isArray(tags) || !tags.length) return '';
  return tags.join(', ');
}

function textToTags(input) {
  return Array.from(new Set(
    String(input || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  ));
}

function isVariantAsset(asset) {
  return Boolean((asset?.meta?.tags || []).some((tag) => String(tag).startsWith('variant-of:')));
}

function variantParentId(asset) {
  const tag = (asset?.meta?.tags || []).find((item) => String(item).startsWith('variant-of:'));
  if (!tag) return '';
  return String(tag).slice('variant-of:'.length).trim();
}

function AssetPanel(props) {
  const {
    state = {},
    editor = {},
    scene = {},
    actions = {}
  } = props;
  const {
    isReady,
    selectedObjectId,
    assetFeedback,
    assetLibraryWarnings = [],
    assetSearchText,
    setAssetSearchText,
    assetCategoryFilter,
    setAssetCategoryFilter,
    assetCategoryOptions = [],
    filteredAssets = []
  } = state;
  const {
    selectedAsset,
    setSelectedAssetId,
    assetEditorDisplayName,
    setAssetEditorDisplayName,
    assetEditorClinicalName,
    setAssetEditorClinicalName,
    assetEditorCategory,
    setAssetEditorCategory,
    assetEditorTags,
    setAssetEditorTags
  } = editor;
  const {
    assetSceneInstances = [],
    assetSceneIssueMap,
    selectedAssetSceneIssue
  } = scene;
  const {
    onCreateAssetDraftFromSelection,
    onSaveAssetDraft,
    onRegenerateAssetDraftThumbnail,
    onRefreshLibrary,
    onRunAssetSearch,
    onImportAsset,
    onInsertAsset,
    onInsertAssetAndFocus,
    onExportAsset,
    onEditMetadata,
    onDuplicateAsset,
    onRefreshThumbnail,
    onDeleteAsset,
    onRemoveAssetInstance
  } = actions;

  const [assetDraft, setAssetDraft] = useState(null);
  const [isPreparingDraft, setIsPreparingDraft] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  const feedbackText = String(assetFeedback || '').trim();
  const feedbackIsError = /no se pudo|error|fallo/i.test(feedbackText);

  function updateDraftMetaField(field, value) {
    setAssetDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        meta: {
          ...(prev.meta || {}),
          [field]: value
        }
      };
    });
  }

  async function startDraftFlow() {
    if (!onCreateAssetDraftFromSelection) return;
    setIsPreparingDraft(true);
    try {
      const draft = await onCreateAssetDraftFromSelection();
      setAssetDraft(draft || null);
    } finally {
      setIsPreparingDraft(false);
    }
  }

  async function saveDraftFlow() {
    if (!assetDraft || !onSaveAssetDraft) return;
    setIsSavingDraft(true);
    try {
      const saved = await onSaveAssetDraft({
        ...assetDraft,
        meta: {
          ...assetDraft.meta,
          tags: textToTags(assetDraft.meta?.tags)
        }
      });
      if (saved?.assetId) {
        setAssetDraft(null);
      }
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function regenerateDraftThumbnail() {
    if (!assetDraft || !onRegenerateAssetDraftThumbnail) return;
    const updated = await onRegenerateAssetDraftThumbnail({
      ...assetDraft,
      meta: {
        ...assetDraft.meta,
        tags: textToTags(assetDraft.meta?.tags)
      }
    });
    if (updated) {
      setAssetDraft({
        ...updated,
        meta: {
          ...updated.meta,
          tags: tagsToText(updated.meta?.tags)
        }
      });
    }
  }

  return (
    <details className="panel-fold" open>
      <summary>{ASSET_PANEL_TEXT.summary}</summary>
      <div className="folded-body asset-panel-shell">
        <section className="asset-library-toolbar">
          <div className="field-row">
            <label htmlFor="asset-search">{ASSET_PANEL_TEXT.searchLabel}</label>
            <input
              id="asset-search"
              type="text"
              value={assetSearchText}
              onChange={(event) => setAssetSearchText?.(event.target.value)}
              placeholder={ASSET_PANEL_TEXT.searchPlaceholder}
            />
          </div>
          <div className="field-row">
            <label htmlFor="asset-category-filter">{ASSET_PANEL_TEXT.categoryLabel}</label>
            <select
              id="asset-category-filter"
              value={assetCategoryFilter}
              onChange={(event) => setAssetCategoryFilter?.(event.target.value)}
            >
              <option value="all">{ASSET_PANEL_TEXT.allCategories}</option>
              {assetCategoryOptions.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="asset-toolbar-actions">
            <button type="button" disabled={!isReady || !selectedObjectId || isPreparingDraft} onClick={startDraftFlow}>
              {isPreparingDraft ? ASSET_PANEL_TEXT.prepareDraft : ASSET_PANEL_TEXT.createFromSelection}
            </button>
            <button type="button" onClick={onRunAssetSearch}>
              {ASSET_PANEL_TEXT.search}
            </button>
            <button type="button" onClick={onImportAsset}>
              {ASSET_PANEL_TEXT.import}
            </button>
            <button type="button" onClick={() => onRefreshLibrary?.()}>
              {ASSET_PANEL_TEXT.reload}
            </button>
          </div>
        </section>

        {assetDraft ? (
          <section className="asset-draft-shell">
            <div className="asset-grid-head">
              <h3>{ASSET_PANEL_TEXT.draftTitle}</h3>
              <span>{ASSET_PANEL_TEXT.draftSubtitle}</span>
            </div>
            <div className="asset-draft-layout">
              <div className="asset-draft-thumb-wrap">
                {assetDraft.thumbnailDataUrl ? (
                  <img
                    className="asset-thumb"
                    src={assetDraft.thumbnailDataUrl}
                    alt="Miniatura de borrador"
                  />
                ) : (
                  <div className="asset-thumb placeholder">{ASSET_PANEL_TEXT.noThumbnail}</div>
                )}
                {assetDraft.thumbnailError ? (
                  <p className="asset-mini-error">{ASSET_PANEL_TEXT.thumbnailErrorPrefix} {assetDraft.thumbnailError}</p>
                ) : null}
              </div>
              <div className="asset-draft-fields">
                <div className="field-row">
                  <label>{ASSET_PANEL_TEXT.nameLabel}</label>
                  <input
                    type="text"
                    value={String(assetDraft?.meta?.displayName || '')}
                    onChange={(event) => updateDraftMetaField('displayName', event.target.value)}
                  />
                </div>
                <div className="field-row">
                  <label>{ASSET_PANEL_TEXT.clinicalNameLabel}</label>
                  <input
                    type="text"
                    value={String(assetDraft?.meta?.clinicalName || '')}
                    onChange={(event) => updateDraftMetaField('clinicalName', event.target.value)}
                  />
                </div>
                <div className="field-row">
                  <label>{ASSET_PANEL_TEXT.categoryLabel}</label>
                  <input
                    type="text"
                    value={String(assetDraft?.meta?.category || '')}
                    onChange={(event) => updateDraftMetaField('category', event.target.value)}
                  />
                </div>
                <div className="field-row">
                  <label>{ASSET_PANEL_TEXT.tagsLabel}</label>
                  <input
                    type="text"
                    value={String(assetDraft?.meta?.tags || '')}
                    onChange={(event) => updateDraftMetaField('tags', event.target.value)}
                  />
                </div>
                <div className="asset-editor-actions">
                  <button type="button" disabled={isSavingDraft} onClick={saveDraftFlow}>
                    {isSavingDraft ? ASSET_PANEL_TEXT.saving : ASSET_PANEL_TEXT.saveToLibrary}
                  </button>
                  <button type="button" onClick={regenerateDraftThumbnail}>
                    {ASSET_PANEL_TEXT.regenerateThumbnail}
                  </button>
                  <button type="button" onClick={() => setAssetDraft(null)}>
                    {ASSET_PANEL_TEXT.cancel}
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {feedbackText ? (
          <p className={`asset-feedback ${feedbackIsError ? 'error' : 'ok'}`}>
            {feedbackText}
          </p>
        ) : null}

        {assetLibraryWarnings.length ? (
          <p className="hint">{ASSET_PANEL_TEXT.warningsPrefix} {assetLibraryWarnings.join(' | ')}</p>
        ) : null}
        {selectedAssetSceneIssue ? (
          <p className="asset-feedback error">
            {ASSET_PANEL_TEXT.sceneStatePrefix} {selectedAssetSceneIssue}
          </p>
        ) : null}

        <section className="asset-grid-wrap">
          <div className="asset-grid-head">
            <h3>{ASSET_PANEL_TEXT.libraryTitle}</h3>
            <span>{filteredAssets.length} resultados</span>
          </div>
          <div className="asset-grid">
            {filteredAssets.map((asset) => (
              <article key={asset.assetId} className="asset-card">
                {asset.thumbnailDataUrl ? (
                  <img className="asset-thumb" src={asset.thumbnailDataUrl} alt={`Miniatura ${asset.meta.displayName}`} />
                ) : (
                  <div className="asset-thumb placeholder">{ASSET_PANEL_TEXT.noThumbnail}</div>
                )}
                <div className="asset-card-meta">
                  <p className="asset-name">{asset.meta.displayName}</p>
                  <p className="asset-category">{asset.meta.category || 'Sin categoría'}</p>
                  {isVariantAsset(asset) ? (
                    <span className="asset-badge">
                      Variante{variantParentId(asset) ? ` de ${variantParentId(asset)}` : ''}
                    </span>
                  ) : null}
                  {asset?.assetHealth?.status === 'degraded' ? (
                    <span className="asset-badge warning">{ASSET_PANEL_TEXT.degradedBadge}</span>
                  ) : null}
                </div>
                {asset?.assetHealth?.status === 'degraded' && Array.isArray(asset?.assetHealth?.issues) && asset.assetHealth.issues[0] ? (
                  <p className="asset-mini-error">{asset.assetHealth.issues[0]}</p>
                ) : null}
                <div className="asset-card-actions">
                  <button type="button" onClick={() => onInsertAsset?.(asset)}>
                    {ASSET_PANEL_TEXT.insert}
                  </button>
                  <button type="button" onClick={() => onInsertAssetAndFocus?.(asset)}>
                    {ASSET_PANEL_TEXT.insertAndFocus}
                  </button>
                  <button type="button" onClick={() => setSelectedAssetId?.(asset.assetId)}>
                    {ASSET_PANEL_TEXT.edit}
                  </button>
                  <button type="button" onClick={() => onDuplicateAsset?.(asset)}>
                    {ASSET_PANEL_TEXT.duplicate}
                  </button>
                  <button type="button" onClick={() => onRefreshThumbnail?.(asset.assetId)}>
                    {ASSET_PANEL_TEXT.thumbnail}
                  </button>
                  <button type="button" onClick={() => onExportAsset?.(asset)}>
                    {ASSET_PANEL_TEXT.export}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {filteredAssets.length === 0 ? (
            <p className="asset-empty">{ASSET_PANEL_TEXT.noResults}</p>
          ) : null}
        </section>

        <section className="asset-editor-shell">
          <div className="asset-grid-head">
            <h3>{ASSET_PANEL_TEXT.editorTitle}</h3>
            <span>{selectedAsset ? selectedAsset.assetId : ASSET_PANEL_TEXT.noSelection}</span>
          </div>
          {selectedAsset ? (
            <>
              <div className="field-row">
                <label htmlFor="asset-editor-name">{ASSET_PANEL_TEXT.nameLabel}</label>
                <input
                  id="asset-editor-name"
                  type="text"
                  value={assetEditorDisplayName}
                  onChange={(event) => setAssetEditorDisplayName?.(event.target.value)}
                />
              </div>
              <div className="field-row">
                <label htmlFor="asset-editor-clinical">{ASSET_PANEL_TEXT.clinicalNameLabel}</label>
                <input
                  id="asset-editor-clinical"
                  type="text"
                  value={assetEditorClinicalName}
                  onChange={(event) => setAssetEditorClinicalName?.(event.target.value)}
                />
              </div>
              <div className="field-row">
                <label htmlFor="asset-editor-category">{ASSET_PANEL_TEXT.categoryLabel}</label>
                <input
                  id="asset-editor-category"
                  type="text"
                  value={assetEditorCategory}
                  onChange={(event) => setAssetEditorCategory?.(event.target.value)}
                />
              </div>
              <div className="field-row">
                <label htmlFor="asset-editor-tags">{ASSET_PANEL_TEXT.tagsLabel}</label>
                <input
                  id="asset-editor-tags"
                  type="text"
                  value={assetEditorTags}
                  onChange={(event) => setAssetEditorTags?.(event.target.value)}
                />
              </div>
              {selectedAsset?.assetHealth?.status === 'degraded' && Array.isArray(selectedAsset?.assetHealth?.issues) ? (
                <p className="asset-feedback error">{ASSET_PANEL_TEXT.degradedPrefix} {selectedAsset.assetHealth.issues[0] || ASSET_PANEL_TEXT.degradedFallback}</p>
              ) : (
                <p className="asset-feedback ok">{ASSET_PANEL_TEXT.stable}</p>
              )}
              {variantParentId(selectedAsset) ? (
                <p className="hint">{ASSET_PANEL_TEXT.variantOfPrefix} {variantParentId(selectedAsset)}</p>
              ) : null}
              <div className="asset-editor-actions">
                <button type="button" onClick={onEditMetadata}>
                  {ASSET_PANEL_TEXT.saveChanges}
                </button>
                <button type="button" onClick={() => onDuplicateAsset?.(selectedAsset)}>
                  {ASSET_PANEL_TEXT.duplicate}
                </button>
                <button type="button" onClick={() => onRefreshThumbnail?.(selectedAsset.assetId)}>
                  {ASSET_PANEL_TEXT.refreshThumbnail}
                </button>
                <button type="button" onClick={() => onExportAsset?.(selectedAsset)}>
                  {ASSET_PANEL_TEXT.export}
                </button>
                <button type="button" onClick={() => onDeleteAsset?.(selectedAsset.assetId)}>
                  {ASSET_PANEL_TEXT.delete}
                </button>
                <button type="button" onClick={() => setSelectedAssetId?.('')}>
                  {ASSET_PANEL_TEXT.close}
                </button>
              </div>
            </>
          ) : (
            <p className="asset-empty">{ASSET_PANEL_TEXT.selectAssetToEdit}</p>
          )}
        </section>

        <section className="asset-instance-shell">
          <div className="asset-grid-head">
            <h3>{ASSET_PANEL_TEXT.instancesTitle}</h3>
            <span>{assetSceneInstances.length}</span>
          </div>
          <div className="saved-list">
            {assetSceneInstances.map((instance) => (
              <div key={instance.instanceId} className="saved-item">
                <p>{instance.assetId}</p>
                <p className="hint">{ASSET_PANEL_TEXT.instanceIdPrefix} {instance.instanceId}</p>
                {assetSceneIssueMap?.[instance.instanceId] ? (
                  <p className="asset-mini-error">{ASSET_PANEL_TEXT.statePrefix} {assetSceneIssueMap[instance.instanceId]}</p>
                ) : (
                  <p className="hint">{ASSET_PANEL_TEXT.statePrefix} {ASSET_PANEL_TEXT.stateOk}</p>
                )}
                <button type="button" onClick={() => onRemoveAssetInstance?.(instance.instanceId)}>
                  {ASSET_PANEL_TEXT.removeFromScene}
                </button>
              </div>
            ))}
            {assetSceneInstances.length === 0 ? (
              <p className="asset-empty">{ASSET_PANEL_TEXT.noInstances}</p>
            ) : null}
          </div>
        </section>
      </div>
    </details>
  );
}

export default AssetPanel;
