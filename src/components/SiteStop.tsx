import { content } from '../content'
import { StopSheet } from './StopSheet'
import { Strip } from './Strip'

/** An open project with its own site: its strip drawn at poster size, and a Visit button to the real thing. */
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
        <>
          <figure className="sheet drawn">
            <Strip id={id} film />
            <figcaption className="mono">{c.drawing}</figcaption>
          </figure>
          {'trailer' in c && (
            <figure className="sheet drawn trailer">
              <video src={c.trailer.src} poster={c.trailer.poster} controls preload="none" playsInline />
              <figcaption className="mono">{c.trailer.caption}</figcaption>
            </figure>
          )}
        </>
      }
    />
  )
}
