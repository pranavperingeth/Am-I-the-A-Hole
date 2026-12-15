// Thin API client for the FastAPI backend.
// Every call goes through /api/*, which Vite proxies to http://127.0.0.1:8000.

async function parseError(response) {
  try {
    const data = await response.json()
    if (typeof data?.detail === 'string') {
      return data.detail
    }
    if (Array.isArray(data?.detail)) {
      return data.detail.map((item) => item.msg || JSON.stringify(item)).join(', ')
    }
  } catch {
    // Fall through to plain text / status message when response isn't JSON
  }

  try {
    const text = await response.text()
    if (text) return text
  } catch {
    // Ignore body read error
  }

  return `Request failed with status ${response.status}`
}

/**
 * Upload chat screenshots to POST /extract.
 * Appends each file under the "files" field name expected by FastAPI.
 */
export async function extractConversation(files) {
  const formData = new FormData()
  for (const file of files) {
    formData.append('files', file)
  }

  const response = await fetch('/api/extract', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json()
}

/**
 * Send the extracted (and optionally edited) conversation to POST /analyze.
 * Runs NLP classification + Gemini verdict generation on the backend.
 */
export async function analyzeConversation(conversation, speakers) {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation, speakers }),
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json()
}
