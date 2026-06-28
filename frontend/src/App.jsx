import { useEffect, useState } from 'react'
import Chat from './Chat.jsx'

const TOOLS = [
  { name: 'demo', label: 'demo test' },
  { name: 'retrieve', label: 'documenten doorzoeken' },
  { name: 'get_weather', label: 'weer ophalen' },
  { name: 'plan_route', label: 'hardlooproute plannen' },
]

function SidebarSection({ title, children }) {
  return (
    <section className="mt-4 first:mt-0">
      <h2 className="mb-2 text-sm font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  )
}

export default function App() {
  const [documents, setDocuments] = useState([])

  useEffect(() => {
    fetch('/api/documents')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setDocuments)
      .catch(() => setDocuments([]))
  }, [])

  return (
    <div className="flex h-full flex-col gap-3 bg-zinc-100 p-4 text-gray-800">
      <h1 className="text-2xl font-semibold">RunningAgent</h1>

      <div className="flex min-h-0 flex-1 flex-col gap-3 sm:flex-row">
        <aside className="w-full shrink-0 overflow-y-auto rounded-lg border border-gray-200 bg-white p-3 sm:w-56">
          <SidebarSection title="Documenten">
            <ul className="m-0 list-disc pl-5 text-sm">
              {documents.map((doc) => (
                <li key={doc} className="mt-1 first:mt-0">
                  {doc}
                </li>
              ))}
            </ul>
          </SidebarSection>

          <SidebarSection title="Tools">
            <ul className="m-0 list-disc pl-5 text-sm">
              {TOOLS.map((tool) => (
                <li key={tool.name} className="mt-1 first:mt-0">
                  <span className="font-mono">{tool.name}</span>
                  {' — '}
                  <span className="text-gray-600">{tool.label}</span>
                </li>
              ))}
            </ul>
          </SidebarSection>
        </aside>

        <main className="min-h-0 min-w-0 flex-1">
          <Chat />
        </main>
      </div>
    </div>
  )
}
