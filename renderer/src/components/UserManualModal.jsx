function splitMarkdownSections(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const blocks = [];
  let listBuffer = [];

  function flushList() {
    if (!listBuffer.length) return;
    blocks.push({ type: 'list', items: listBuffer });
    listBuffer = [];
  }

  lines.forEach((rawLine) => {
    const line = String(rawLine || '');
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      return;
    }
    if (trimmed.startsWith('# ')) {
      flushList();
      blocks.push({ type: 'h1', text: trimmed.slice(2).trim() });
      return;
    }
    if (trimmed.startsWith('## ')) {
      flushList();
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() });
      return;
    }
    if (trimmed.startsWith('### ')) {
      flushList();
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
      return;
    }
    if (trimmed.startsWith('- ')) {
      listBuffer.push(trimmed.slice(2).trim());
      return;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      listBuffer.push(trimmed.replace(/^\d+\.\s+/, '').trim());
      return;
    }
    if (trimmed === '---') {
      flushList();
      blocks.push({ type: 'divider' });
      return;
    }
    flushList();
    blocks.push({ type: 'p', text: trimmed });
  });

  flushList();
  return blocks;
}

function UserManualModal({
  open,
  manualMarkdown,
  onClose,
  onDownloadMarkdown,
  onDownloadHtml,
  isDownloading,
  downloadStatus
}) {
  if (!open) return null;
  const blocks = splitMarkdownSections(manualMarkdown);

  return (
    <section className="help-modal-backdrop" role="dialog" aria-modal="true">
      <article className="help-modal manual-modal">
        <div className="block-head">
          <h2>Manual de uso</h2>
          <button type="button" onClick={onClose}>Cerrar</button>
        </div>

        <div className="manual-actions">
          <button type="button" onClick={onDownloadMarkdown} disabled={isDownloading}>
            {isDownloading ? 'Guardando...' : 'Descargar manual (.md)'}
          </button>
          <button type="button" onClick={onDownloadHtml} disabled={isDownloading}>
            {isDownloading ? 'Guardando...' : 'Descargar manual (.html)'}
          </button>
        </div>

        {downloadStatus ? (
          <p className="hint">{downloadStatus}</p>
        ) : null}

        <section className="manual-content" aria-label="Contenido del manual">
          {blocks.map((block, index) => {
            if (block.type === 'h1') return <h3 key={`manual-${index}`} className="manual-h1">{block.text}</h3>;
            if (block.type === 'h2') return <h4 key={`manual-${index}`} className="manual-h2">{block.text}</h4>;
            if (block.type === 'h3') return <h5 key={`manual-${index}`} className="manual-h3">{block.text}</h5>;
            if (block.type === 'divider') return <hr key={`manual-${index}`} className="manual-divider" />;
            if (block.type === 'list') {
              return (
                <ul key={`manual-${index}`} className="manual-list">
                  {block.items.map((item, itemIndex) => (
                    <li key={`manual-item-${index}-${itemIndex}`}>{item}</li>
                  ))}
                </ul>
              );
            }
            return <p key={`manual-${index}`} className="manual-p">{block.text}</p>;
          })}
        </section>
      </article>
    </section>
  );
}

export default UserManualModal;
