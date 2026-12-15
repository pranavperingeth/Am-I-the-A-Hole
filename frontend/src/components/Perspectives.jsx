/**
 * Side-by-side summary of each speaker's perspective from the LLM judge.
 */
export default function Perspectives({ perspectives }) {
  const entries = Object.entries(perspectives || {})
  if (entries.length === 0) return null

  return (
    <section className="perspectives" aria-label="Both perspectives">
      <h3 className="section-title">Both sides of the story</h3>
      <div className="perspectives__grid">
        {entries.map(([speaker, summary]) => {
          const isMe = speaker === 'Me'
          return (
            <article
              key={speaker}
              className={`perspective-card ${
                isMe ? 'perspective-card--me' : 'perspective-card--other'
              }`}
            >
              <header className="perspective-card__header">
                <span className="perspective-card__dot" aria-hidden="true" />
                <h4 className="perspective-card__speaker">
                  {isMe ? 'Me (Your side)' : `${speaker}'s side`}
                </h4>
              </header>
              <p className="perspective-card__summary">{summary}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}
