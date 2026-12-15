import { useEffect, useState } from 'react'

const MESSAGES_BY_MODE = {
  extracting: [
    'Scanning chat bubbles…',
    'Untangling timestamps and layout…',
    'Figuring out who sent what…',
    'Stitching multi-line messages together…',
  ],
  judging: [
    'Consulting the jury…',
    'Reading between the lines…',
    'Scoring tone and manipulation cues…',
    'Weighing both sides of the argument…',
    'Drafting the official verdict…',
  ],
}

/**
 * Themed loading indicator that cycles through status lines while OCR or LLM runs.
 */
export default function Loader({ mode = 'judging' }) {
  const lines = MESSAGES_BY_MODE[mode] || MESSAGES_BY_MODE.judging
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % lines.length)
    }, 2400)

    return () => clearInterval(timer)
  }, [lines.length])

  return (
    <div className="loader-card" role="status" aria-live="polite">
      <div className="loader-orbit" aria-hidden="true">
        <span className="loader-gavel">⚖️</span>
      </div>
      <p className="loader-message">{lines[index]}</p>
      <p className="loader-sub">
        {mode === 'extracting'
          ? 'EasyOCR is reading your screenshots'
          : 'Running local NLP classifier + Gemini judge (usually 10–25s)'}
      </p>
    </div>
  )
}
