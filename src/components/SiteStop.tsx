import { content } from '../content'
import { StopSheet } from './StopSheet'

/** A project whose live site is the demo: the real thing, framed on its sheet. */
export function SiteStop({ id }: { id: 'jhunt' | 'vigil' }) {
  const c = content.stops[id]
  return (
    <StopSheet
      id={id}
      headline={c.headline}
      sentence={c.sentence}
      code={c.code}
      visit={c.visit}
      details={
        <>
          <ul>
            {c.details.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="stop__install">
            <a href={c.repo}>{c.repoLabel}</a>
          </p>
        </>
      }
      panel={
        <div className="sheet site">
          <iframe className="site__page" src={c.visit.href} title={c.frameTitle} sandbox="allow-scripts allow-same-origin allow-popups" loading="lazy" />
        </div>
      }
    />
  )
}
