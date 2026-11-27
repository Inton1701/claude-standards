// Design mocks: /mocks lists every wireframe and variant; /mocks/<feature>/<name> shows one full-size,
// so it can be compared at 375 and 1280 like a real screen. Files: src/mocks/<feature>/<name>.tsx,
// each exporting a default component and `note` (one line on what makes it different).
import type { ComponentType } from 'react'
import { PageHeader } from '../components/ui'

type Mock = { default: ComponentType; note?: string }
const files = import.meta.glob<Mock>('./*/*.tsx', { eager: true })
const mocks = Object.entries(files).map(([file, mod]) => ({ id: file.slice(2, -4), ...mod }))

export default function Mocks() {
  const id = location.pathname.replace(/^\/mocks\/?/, '').replace(/\/$/, '')
  const mock = mocks.find((m) => m.id === id)
  if (mock) {
    const View = mock.default
    return (
      <>
        <p className="border-b border-border bg-surface px-4 text-xs text-muted">
          <a href="/mocks" className="inline-flex min-h-10 min-w-10 items-center underline">Mocks</a> / {mock.id}{mock.note ? ` — ${mock.note}` : ''}
        </p>
        <View />
      </>
    )
  }
  const features = [...new Set(mocks.map((m) => m.id.split('/')[0]))]
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <PageHeader title="Mocks" description="Wireframes and variants to compare before building." />
      {features.map((f) => (
        <section key={f} className="mt-6">
          <h2 className="text-sm font-semibold">{f}</h2>
          <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-surface">
            {mocks.filter((m) => m.id.startsWith(`${f}/`)).map((m) => (
              <li key={m.id} className="text-sm">
                <a href={`/mocks/${m.id}`} className="block px-4 py-3">
                  <span className="font-medium underline">{m.id.split('/')[1]}</span>
                  {m.note && <span className="block text-muted">{m.note}</span>}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
