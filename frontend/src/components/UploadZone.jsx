import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * Drag-and-drop and click-to-browse image uploader.
 * Preserves upload order so multi-screenshot chats stay chronological.
 */
export default function UploadZone({ files, onFilesChange, onExtract }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  // Derive thumbnail URLs from `files`, and revoke old URLs on cleanup
  // so browser memory isn't leaked when screenshots are removed or replaced.
  const previews = useMemo(
    () =>
      files.map((file) => ({
        name: file.name,
        size: file.size,
        url: URL.createObjectURL(file),
      })),
    [files],
  )

  useEffect(() => {
    return () => {
      previews.forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [previews])

  function addFiles(fileList) {
    const incoming = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/'),
    )
    if (incoming.length === 0) return
    onFilesChange([...files, ...incoming])
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer?.files?.length) {
      addFiles(event.dataTransfer.files)
    }
  }

  function handleDragOver(event) {
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(event) {
    event.preventDefault()
    setIsDragging(false)
  }

  function handleRemove(indexToRemove) {
    onFilesChange(files.filter((_, index) => index !== indexToRemove))
  }

  return (
    <section className="panel upload-panel" aria-label="Upload chat screenshots">
      <div
        className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Drop chat screenshots here or press Enter to browse"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => {
            if (event.target.files?.length) {
              addFiles(event.target.files)
              // Reset input so picking the same file again still triggers onChange
              event.target.value = ''
            }
          }}
        />

        <div className="dropzone__icon" aria-hidden="true">
          📸
        </div>
        <h2 className="dropzone__title">Drop your chat screenshots here</h2>
        <p className="dropzone__hint">
          Upload one or more screenshots in order (WhatsApp, iMessage, Instagram, etc.)
        </p>
        <span className="btn btn--ghost">Choose images</span>
      </div>

      {previews.length > 0 && (
        <div className="preview-section">
          <div className="preview-section__header">
            <span className="preview-section__count">
              {previews.length} {previews.length === 1 ? 'screenshot' : 'screenshots'} queued
            </span>
            <button
              type="button"
              className="btn-link"
              onClick={() => onFilesChange([])}
            >
              Clear all
            </button>
          </div>

          <ul className="preview-grid">
            {previews.map((item, index) => (
              <li key={`${item.name}-${index}`} className="preview-card">
                <span className="preview-card__order">{index + 1}</span>
                <img
                  src={item.url}
                  alt={`Screenshot ${index + 1}: ${item.name}`}
                  className="preview-card__img"
                />
                <button
                  type="button"
                  className="preview-card__remove"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => handleRemove(index)}
                >
                  ×
                </button>
                <span className="preview-card__name" title={item.name}>
                  {item.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="panel__actions">
        <button
          type="button"
          className="btn btn--primary"
          disabled={files.length === 0}
          onClick={onExtract}
        >
          Extract conversation
        </button>
      </div>
    </section>
  )
}
