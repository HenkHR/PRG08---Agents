import { useState, useRef, useEffect } from 'react'

const USER_ID_KEY = 'runningagent-user-id'

function getUserId() {
  let id = localStorage.getItem(USER_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(USER_ID_KEY, id)
  }
  return id
}

function bubbleClass(role) {
  const base = 'max-w-[80%] rounded-lg px-3 py-2'
  if (role === 'user') return `${base} self-end bg-blue-600 text-white`
  if (role === 'error') return `${base} self-start bg-red-100 text-red-800`
  return `${base} self-start bg-gray-200 text-gray-900`
}

function Bubble({ message }) {
  const isUser = message.role === 'user'
  const hasMeta =
    !isUser && (message.toolsUsed?.length > 0 || message.documentsUsed?.length > 0)

  return (
    <div className={bubbleClass(message.role)}>
      <div className="whitespace-pre-wrap">{message.content}</div>
      {hasMeta && (
        <div className="mt-2 border-t border-black/10 pt-1 text-xs opacity-80">
          {message.toolsUsed?.length > 0 && (
            <p className="mt-1 first:mt-0">
              <strong>Tools:</strong> {message.toolsUsed.join(', ')}
            </p>
          )}
          {message.documentsUsed?.length > 0 && (
            <p className="mt-1 first:mt-0">
              <strong>Documenten:</strong> {message.documentsUsed.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, error])

  async function handleSubmit(e) {
    e.preventDefault()
    const prompt = input.trim()
    if (!prompt || loading) return

    setInput('')
    setError(null)
    setMessages((prev) => [...prev, { role: 'user', content: prompt }])
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, userId: getUserId() }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Er ging iets mis. Probeer het opnieuw.')
      }

      const data = await response.json()
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.message,
          toolsUsed: data.toolsUsed ?? [],
          documentsUsed: data.documentsUsed ?? [],
        },
      ])
    } catch (err) {
      setError(err.message || 'Verbinding mislukt. Controleer of de server draait.')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-3">
        {messages.length === 0 && !loading && (
          <p className="text-sm text-gray-600">
            Stel een vraag over je training, het weer of een hardlooproute. RunningAgent helpt je
            verder.
          </p>
        )}

        {messages.map((msg, i) => (
          <Bubble key={i} message={msg} />
        ))}

        {loading && (
          <div className={bubbleClass('assistant')} aria-live="polite" aria-busy="true">
            …
          </div>
        )}

        {error && (
          <div className={bubbleClass('error')} role="alert">
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Bericht aan RunningAgent
        </label>
        <input
          ref={inputRef}
          id="chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Stel je vraag…"
          disabled={loading}
          autoComplete="off"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          Verstuur
        </button>
      </form>
    </div>
  )
}
