import { useState } from 'react'
import { analyzeConversation, extractConversation } from './api'
import ChatView from './components/ChatView'
import Loader from './components/Loader'
import Perspectives from './components/Perspectives'
import UploadZone from './components/UploadZone'
import VerdictCard from './components/VerdictCard'

// Flow: upload -> extracting -> review -> judging -> verdict
export default function App() {
  const [step, setStep] = useState('upload')
  const [files, setFiles] = useState([])
  const [conversation, setConversation] = useState([])
  const [speakers, setSpeakers] = useState([])
  const [metadata, setMetadata] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  async function handleExtract() {
    if (files.length === 0) return
    setError(null)
    setStep('extracting')

    try {
      const data = await extractConversation(files)
      setConversation(data.conversation || [])
      setSpeakers(data.speakers || [])
      setMetadata(data.metadata || null)
      setStep('review')
    } catch (err) {
      setError(err.message || 'Could not extract text from screenshots.')
      setStep('upload')
    }
  }

  async function handleAnalyze() {
    if (conversation.length === 0) return
    setError(null)
    setStep('judging')

    // Recompute unique speakers from the current (possibly edited) conversation
    // so flipped or deleted messages don't leave stale speaker names behind.
    const activeSpeakers = Array.from(
      new Set(conversation.map((msg) => msg.speaker)),
    )
    setSpeakers(activeSpeakers)

    try {
      const verdictData = await analyzeConversation(conversation, activeSpeakers)
      setResult(verdictData)
      setStep('verdict')
    } catch (err) {
      setError(err.message || 'Failed to generate verdict. Please try again.')
      setStep('review')
    }
  }

  function handleUpdateMessage(id, newText) {
    setConversation((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, text: newText } : msg)),
    )
  }

  function handleFlipSpeaker(id) {
    setConversation((prev) =>
      prev.map((msg) => {
        if (msg.id !== id) return msg
        const nextSpeaker = msg.speaker === 'Me' ? 'Other' : 'Me'
        return { ...msg, speaker: nextSpeaker }
      }),
    )
  }

  function handleDeleteMessage(id) {
    setConversation((prev) => prev.filter((msg) => msg.id !== id))
  }

  function handleStartOver() {
    setStep('upload')
    setFiles([])
    setConversation([])
    setSpeakers([])
    setMetadata(null)
    setResult(null)
    setError(null)
  }

  function handleRetry() {
    if (step === 'upload') {
      handleExtract()
    } else if (step === 'review') {
      handleAnalyze()
    }
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero__title-row">
          <span className="hero__scale" aria-hidden="true">
            ⚖️
          </span>
          <h1 className="hero__title">Am I the A-hole?</h1>
        </div>
        <p className="hero__tagline">
          Drop your chat screenshots. EasyOCR reconstructs the argument, an NLP
          classifier flags toxic patterns, and Gemini delivers the verdict.
        </p>

        <nav className="stepper" aria-label="Progress">
          <span className={`stepper__item ${step === 'upload' || step === 'extracting' ? 'is-active' : 'is-done'}`}>
            1. Upload
          </span>
          <span className="stepper__sep" aria-hidden="true">/</span>
          <span className={`stepper__item ${step === 'review' || step === 'judging' ? 'is-active' : step === 'verdict' ? 'is-done' : ''}`}>
            2. Review chat
          </span>
          <span className="stepper__sep" aria-hidden="true">/</span>
          <span className={`stepper__item ${step === 'verdict' ? 'is-active' : ''}`}>
            3. Verdict
          </span>
        </nav>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-banner" role="alert">
            <div className="error-banner__body">
              <strong>Something went wrong:</strong> {error}
            </div>
            <div className="error-banner__actions">
              {(step === 'upload' && files.length > 0) ||
              (step === 'review' && conversation.length > 0) ? (
                <button
                  type="button"
                  className="btn btn--small btn--ghost"
                  onClick={handleRetry}
                >
                  Retry
                </button>
              ) : null}
              <button
                type="button"
                className="btn-link"
                onClick={() => setError(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {step === 'upload' && (
          <UploadZone
            files={files}
            onFilesChange={setFiles}
            onExtract={handleExtract}
          />
        )}

        {(step === 'extracting' || step === 'judging') && (
          <Loader key={step} mode={step} />
        )}

        {step === 'review' && (
          <section className="panel" aria-label="Review extracted conversation">
            <div className="panel__header">
              <div>
                <h2 className="panel__title">Review extracted chat</h2>
                <p className="panel__subtitle">
                  Click any bubble to fix OCR typos, flip who sent it, or delete UI junk before judging.
                </p>
              </div>
              {metadata && (
                <div className="meta-pills">
                  <span className="meta-pill">
                    {metadata.screenshot_count}{' '}
                    {metadata.screenshot_count === 1 ? 'screenshot' : 'screenshots'}
                  </span>
                  <span className="meta-pill">
                    {conversation.length}{' '}
                    {conversation.length === 1 ? 'message' : 'messages'}
                  </span>
                </div>
              )}
            </div>

            <ChatView
              conversation={conversation}
              editable
              onUpdateMessage={handleUpdateMessage}
              onFlipSpeaker={handleFlipSpeaker}
              onDeleteMessage={handleDeleteMessage}
            />

            <div className="panel__actions panel__actions--split">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setError(null)
                  setStep('upload')
                }}
              >
                Back to upload
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={conversation.length === 0}
                onClick={handleAnalyze}
              >
                Judge me ⚖️
              </button>
            </div>
          </section>
        )}

        {step === 'verdict' && result && (
          <div className="verdict-layout">
            <VerdictCard
              verdict={result.verdict}
              explanation={result.explanation}
            />

            <Perspectives perspectives={result.perspectives} />

            <section className="panel" aria-label="Annotated transcript">
              <div className="panel__header">
                <div>
                  <h3 className="panel__title">Annotated transcript</h3>
                  <p className="panel__subtitle">
                    {result.problematic_messages?.length
                      ? `${result.problematic_messages.length} problematic ${
                          result.problematic_messages.length === 1
                            ? 'message flagged'
                            : 'messages flagged'
                        } below.`
                      : 'No individual messages were flagged as problematic.'}
                  </p>
                </div>
                <span className="meta-pill">
                  Speakers: {speakers.join(', ')}
                </span>
              </div>

              <ChatView
                conversation={conversation}
                problematicMessages={result.problematic_messages || []}
              />

              <div className="panel__actions panel__actions--split">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setStep('review')}
                >
                  Edit transcript &amp; re-judge
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleStartOver}
                >
                  Start over
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
