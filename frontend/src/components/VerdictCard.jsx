const VERDICT_META = {
  NTA: {
    label: 'Not the A-hole',
    tone: 'nta',
    subtitle: 'You acted reasonably — the other side crossed the line.',
  },
  YTA: {
    label: "You're the A-hole",
    tone: 'yta',
    subtitle: 'Your messages carried the blame in this exchange.',
  },
  ESH: {
    label: 'Everyone Sucks Here',
    tone: 'esh',
    subtitle: 'Both sides escalated and behaved poorly.',
  },
  NAH: {
    label: 'No A-holes Here',
    tone: 'nah',
    subtitle: 'Nobody crossed a line — just a tough misunderstanding.',
  },
}

/**
 * Displays the AI judge's final verdict stamp and full explanation.
 */
export default function VerdictCard({ verdict, explanation }) {
  const meta = VERDICT_META[verdict] || {
    label: verdict,
    tone: 'nah',
    subtitle: '',
  }

  return (
    <section
      className={`verdict-card verdict-card--${meta.tone}`}
      aria-label={`Verdict: ${verdict} — ${meta.label}`}
    >
      <div className="verdict-card__top">
        <div className="verdict-stamp">{verdict}</div>
        <div className="verdict-card__heading">
          <h2 className="verdict-card__title">{meta.label}</h2>
          {meta.subtitle && (
            <p className="verdict-card__subtitle">{meta.subtitle}</p>
          )}
        </div>
      </div>

      <p className="verdict-card__explanation">{explanation}</p>
    </section>
  )
}
