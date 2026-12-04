/**
 * Turkish Dama by Kinged's rules (crates/engine/src/turkish), small enough to play a whole game in a strip.
 * Men move and capture forward or sideways, never back. Captured pieces leave at once, the longest capture
 * is compulsory, and a man that reaches the far rank is crowned only when its turn ends. Kings slide like
 * rooks, capture from any distance, and may not turn back 180° mid-capture.
 * Squares are rank * 8 + file, rank 0 at the top. White starts on 40–55 and moves up.
 */
export type Side = 1 | -1
/** 1 white man, 2 white king, -1 black man, -2 black king, 0 empty. */
export type Board = Int8Array
export interface Move {
  path: number[]
  captured: number[]
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const // up, down, left, right: d ^ 1 is the opposite
const inside = (r: number, f: number) => r >= 0 && r < 8 && f >= 0 && f < 8
const dirs = (side: Side, king: boolean) => (king ? [0, 1, 2, 3] : [side === 1 ? 0 : 1, 2, 3])

export function initial(): Board {
  const b = new Int8Array(64)
  for (let s = 8; s <= 23; s++) b[s] = -1
  for (let s = 40; s <= 55; s++) b[s] = 1
  return b
}

function captures(b: Board, at: number, side: Side, king: boolean, path: number[], took: number[], prev: number, out: Move[]) {
  let more = false
  for (const d of dirs(side, king)) {
    if (prev >= 0 && d === (prev ^ 1)) continue
    const [dr, df] = DIRS[d]
    let r = (at >> 3) + dr,
      f = (at & 7) + df
    if (king) while (inside(r, f) && b[r * 8 + f] === 0) (r += dr), (f += df)
    if (!inside(r, f) || b[r * 8 + f] * side >= 0) continue
    const victim = r * 8 + f
    for (r += dr, f += df; inside(r, f) && b[r * 8 + f] === 0; r += dr, f += df) {
      const to = r * 8 + f
      const child = b.slice()
      child[victim] = 0
      child[to] = child[at]
      child[at] = 0
      more = true
      captures(child, to, side, king, [...path, to], [...took, victim], d, out)
      if (!king) break
    }
  }
  if (!more && took.length) out.push({ path, captured: took })
}

/** Every legal move for `side`: only the longest captures if any capture exists, else every quiet move. */
export function moves(b: Board, side: Side): Move[] {
  const caps: Move[] = []
  for (let s = 0; s < 64; s++) if (b[s] * side > 0) captures(b, s, side, Math.abs(b[s]) === 2, [s], [], -1, caps)
  const most = caps.reduce((n, m) => Math.max(n, m.captured.length), 0)
  if (most) return caps.filter((m) => m.captured.length === most)
  const quiet: Move[] = []
  for (let s = 0; s < 64; s++) {
    if (b[s] * side <= 0) continue
    const king = Math.abs(b[s]) === 2
    for (const d of dirs(side, king)) {
      const [dr, df] = DIRS[d]
      for (let r = (s >> 3) + dr, f = (s & 7) + df; inside(r, f) && b[r * 8 + f] === 0; r += dr, f += df) {
        quiet.push({ path: [s, r * 8 + f], captured: [] })
        if (!king) break
      }
    }
  }
  return quiet
}

export function play(b: Board, m: Move): Board {
  const n = b.slice(),
    from = m.path[0],
    to = m.path[m.path.length - 1]
  const piece = n[from]
  n[from] = 0
  for (const s of m.captured) n[s] = 0
  n[to] = Math.abs(piece) === 1 && to >> 3 === (piece > 0 ? 0 : 7) ? piece * 2 : piece
  return n
}

export function perft(b: Board, side: Side, depth: number): number {
  if (!depth) return 1
  return moves(b, side).reduce((n, m) => n + perft(play(b, m), -side as Side, depth - 1), 0)
}

export interface Game {
  boards: Board[]
  moves: Move[]
  /** The side that won: the loser has no legal move. */
  winner: Side
}

/** Squares joined by "-" for a quiet move or "x" for a capture, White first. Made by scripts/dama-game.ts (seed 18). */
export const GAME =
  '47-39 18-26 55-47 26-25 42-34 19-27 45-37 22-30 44-36 16-24 34-26 27-28 43-44 25x27 54-55 23-22 39-31 30-29 46-45 22-30 53-54 14-22 54-46 17-25 51-43 11-19 47-39 25-26 37-38 19-18 43-42 8-16 50-51 26-25 36-37 9-17 55-47 27-26 42-43 12-11 49-50 18-19 43-35 10-18 37-36 28-27 51-43 15-14 50-42 27-28 31-23 28-27 39-31 27-28 47-39 11-12 23-15 19-27 35x19 26-34 42x26x10 20x18 36x20x4 21-20 4x36 29-37 45x29 30x28 36x20x23 13-21 15x13 21-20 23x19 18x20 13-5 20-21 5x53 25-26 10-2 26-25 38-30 25-26 2x58 24-25 31-23 16-24 43-35 17-16 44-36 16-17 46-38 17-16 39-31 16-17 23-15 17-18 58x2 25-33 41x25 24x26 2x34'

/** Replays GAME through the rules: each move must be one of `moves()` for that position, or this throws. */
export function replay(record = GAME): Game {
  let b = initial(),
    side: Side = 1
  const g = { boards: [b], moves: [] as Move[] }
  for (const t of record.split(' ')) {
    const path = t.split(/[-x]/).map(Number)
    const m = moves(b, side).find((x) => x.path.join() === path.join() && x.captured.length > 0 === t.includes('x'))
    if (!m) throw new Error(`illegal move ${t} at ply ${g.moves.length + 1}`)
    b = play(b, m)
    g.boards.push(b)
    g.moves.push(m)
    side = -side as Side
  }
  if (moves(b, side).length) throw new Error('the record stops before the game is over')
  return { ...g, winner: -side as Side }
}
