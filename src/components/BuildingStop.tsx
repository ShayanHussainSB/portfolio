import { content } from '../content'
import { StopSheet } from './StopSheet'
import { Strip } from './Strip'

/** A private project still being built: no link and nothing to run, so its strip plays at poster size instead. */
export function BuildingStop({ id }: { id: 'sathi' | 'kinged' }) {
  const c = content.stops[id]
  return (
    <StopSheet
      id={id}
      headline={c.headline}
      sentence={c.sentence}
      code={c.code}
      details={
        <ul>
          {c.details.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      }
      panel={
        <figure className="sheet building">
          <Strip id={id} film />
          <figcaption className="mono">{content.building.drawing}</figcaption>
        </figure>
      }
    />
  )
}
