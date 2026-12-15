import { useState } from 'react'

/**
 * Renders the reconstructed chat transcript as left/right chat bubbles.
 * - Before judging (`editable=true`), users can fix OCR text, flip speakers, or delete junk lines.
 * - After judging (`problematicMessages` provided), flagged bubbles glow crimson with tags + reasons.
 */
export default function ChatView({
  conversation,
  editable = false,
  problematicMessages = [],
  onUpdateMessage,
  onFlipSpeaker,
  onDeleteMessage,
}) {
  const [editingId, setEditingId] = useState(null)
  const [draftText, setDraftText] = useState('')

  // Index problematic messages by message_id so each bubble can look up its flags in O(1)
  const flaggedById = new Map(
    problematicMessages.map((item) => [item.message_id, item]),
  )

  function startEditing(message) {
    if (!editable) return
    setEditingId(message.id)
    setDraftText(message.text)
  }

  function saveEdit(id) {
    const trimmed = draftText.trim()
    if (trimmed) {
      onUpdateMessage?.(id, trimmed)
    }
    setEditingId(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setDraftText('')
  }

  if (conversation.length === 0) {
    return (
      <div className="chat-empty">
        <p>No messages left in the transcript. Upload a clearer screenshot or start over.</p>
      </div>
    )
  }

  return (
    <div className="chat-thread" role="log" aria-label="Extracted conversation">
      {conversation.map((msg) => {
        const isMe = msg.speaker === 'Me'
        const flagged = flaggedById.get(msg.id)
        const isLowConfidence =
          typeof msg.confidence === 'number' && msg.confidence < 0.6
        const isEditing = editingId === msg.id

        return (
          <div
            key={msg.id}
            className={`chat-row ${isMe ? 'chat-row--right' : 'chat-row--left'}`}
          >
            <article
              className={[
                'bubble',
                isMe ? 'bubble--me' : 'bubble--other',
                flagged ? 'bubble--problematic' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <header className="bubble__meta">
                <span className="bubble__id">#{msg.id}</span>
                <span className="bubble__speaker">{msg.speaker}</span>
                {isLowConfidence && (
                  <span
                    className="bubble__confidence-warn"
                    title={`OCR confidence: ${Math.round(msg.confidence * 100)}%`}
                  >
                    Low OCR confidence
                  </span>
                )}
              </header>

              {isEditing ? (
                <div className="bubble__editor">
                  <textarea
                    className="bubble__textarea"
                    value={draftText}
                    rows={3}
                    autoFocus
                    aria-label={`Edit message ${msg.id}`}
                    onChange={(event) => setDraftText(event.target.value)}
                    onBlur={() => saveEdit(msg.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        saveEdit(msg.id)
                      } else if (event.key === 'Escape') {
                        cancelEdit()
                      }
                    }}
                  />
                  <span className="bubble__editor-hint">
                    Press Enter to save, Esc to cancel
                  </span>
                </div>
              ) : (
                <p
                  className={`bubble__text ${editable ? 'bubble__text--editable' : ''}`}
                  onClick={() => startEditing(msg)}
                  title={editable ? 'Click to edit text' : undefined}
                >
                  {msg.text}
                </p>
              )}

              {editable && !isEditing && (
                <div className="bubble__actions">
                  <button
                    type="button"
                    className="bubble__action-btn"
                    onClick={() => startEditing(msg)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="bubble__action-btn"
                    onClick={() => onFlipSpeaker?.(msg.id)}
                  >
                    Flip speaker
                  </button>
                  <button
                    type="button"
                    className="bubble__action-btn bubble__action-btn--danger"
                    onClick={() => onDeleteMessage?.(msg.id)}
                    aria-label={`Delete message ${msg.id}`}
                  >
                    Delete
                  </button>
                </div>
              )}
            </article>

            {flagged && (
              <div className="flagged-note">
                <div className="flagged-note__labels">
                  {flagged.labels.map((label, idx) => (
                    <span key={`${label}-${idx}`} className="flag-chip">
                      {label}
                    </span>
                  ))}
                </div>
                <p className="flagged-note__reason">{flagged.reason}</p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
