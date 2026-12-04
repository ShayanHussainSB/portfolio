import { useEffect, useRef, useState } from 'react'
import sources from '../assets/photos/journey-sources.json'

const files = import.meta.glob('../assets/photos/journey-*-400.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
// a walk through the scene: my work's collections, mixed in with the rest of Solana's
const ORDER = [
  'madlads-10',
  'fracture-jade',
  'solpatrol-12',
  'okaybears-1623',
  'fox-3028',
  'smb-1880',
  'fracture-rose',
  'madlads-12',
  'tensorians-3163',
  'solpatrol-14',
  'froganas-105',
  'cets-4991',
]
const WORK = ['Mad Lads', 'Sol Patrol', 'The Fracture']
const gallery = ORDER.map((id) => {
  const file = `journey-${id}-400.jpg`,
    url = files[`../assets/photos/${file}`],
    source = sources.find((s) => s.file === file)
  if (!url || !source) throw new Error(`journey gallery: ${file} is missing its image or its source`)
  return { url, collection: source.collection, name: source.name, source: source.source, worked: WORK.includes(source.collection) }
})

export function JourneyGallery() {
  const [selected, setSelected] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    if (selected !== null && !el?.open) el?.showModal()
  }, [selected])
  const art = selected === null ? null : gallery[selected]
  const move = (direction: number) => setSelected((i) => (i === null ? 0 : (i + direction + gallery.length) % gallery.length))
  return (
    <>
      <div className="journey__gallery">
        {gallery.map((art, n) => (
          <button className="nft-tile" key={art.url} onClick={() => setSelected(n)} aria-label={`Inspect ${art.name}, ${art.collection}`}>
            <img src={art.url} alt="" loading="lazy" width="400" height="400" />
            <span>
              {art.collection}
              <b>↗</b>
            </span>
          </button>
        ))}
      </div>
      <p className="journey__art-credit">
        Pick one to explore. Mad Lads, Sol Patrol and The Fracture connect to my work; the rest are the wider Solana NFT scene I built in.
      </p>
      <dialog
        className="nft-viewer"
        ref={dialog}
        onClose={() => setSelected(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            move(1)
          }
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            move(-1)
          }
        }}
        aria-label="NFT artwork viewer"
      >
        {art && (
          <div className="nft-viewer__body">
            <img src={art.url} alt={art.name} />
            <div className="nft-viewer__info">
              <button className="nft-viewer__close" onClick={() => dialog.current?.close()} aria-label="Close artwork">
                Close ×
              </button>
              <p>{art.collection}</p>
              <h3>{art.name}</h3>
              <p>
                {art.worked
                  ? 'A collection connected to my Solana work. I built the systems around the assets; the artwork belongs to its creators.'
                  : 'An example from the wider Solana ecosystem. Shown for its artwork, rather than as a work credit.'}
              </p>
              <div className="nft-viewer__controls">
                <button className="btn" onClick={() => move(-1)} aria-label="Previous artwork">
                  ← Previous
                </button>
                <span>
                  {selected! + 1} / {gallery.length}
                </span>
                <button className="btn" onClick={() => move(1)} aria-label="Next artwork">
                  Next →
                </button>
              </div>
              {art.source && (
                <a href={art.source} target="_blank" rel="noopener noreferrer">
                  Original artwork ↗
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
