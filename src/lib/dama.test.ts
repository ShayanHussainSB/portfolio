import { expect, test } from 'vitest'
import { perft, replay, type Board, type Side } from './dama'

// Kinged's human-reviewed perft corpus, verbatim (crates/engine/tests/fixtures/turkish_perft.ron)
const corpus: [string, number, number][] = [
  ['TURKISH:W:W40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55:B8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23', 1, 8],
  ['TURKISH:W:W27:B19', 1, 1],
  ['TURKISH:W:W27,44:B19,20,36', 1, 1],
  ['TURKISH:W:W44:B8,20,36', 2, 2],
  ['TURKISH:W:WK27:BK63', 1, 14],
  ['TURKISH:W:WK27:BK30', 1, 1],
  ['TURKISH:W:W7,17,30:B5,9,22', 1, 2],
]

function fromFen(fen: string): { b: Board; side: Side } {
  const [, turn, white, black] = fen.split(':')
  const b = new Int8Array(64)
  for (const [list, sign] of [
    [white, 1],
    [black, -1],
  ] as const)
    for (const t of list.slice(1).split(',').filter(Boolean)) b[Number(t.replace('K', ''))] = t.startsWith('K') ? 2 * sign : sign
  return { b, side: turn === 'W' ? 1 : -1 }
}

test('matches every count in Kinged’s perft corpus', () => {
  for (const [fen, depth, nodes] of corpus) {
    const { b, side } = fromFen(fen)
    expect(perft(b, side, depth), fen).toBe(nodes)
  }
})

test('the drawn game replays under the rules to a win, and no man ever steps back', () => {
  const g = replay() // throws on any illegal move, or if the record stops before the game is over
  expect(g.moves.length).toBe(101)
  expect(g.winner).toBe(1)
  g.moves.forEach((m, i) => {
    const side: Side = i % 2 ? -1 : 1
    if (Math.abs(g.boards[i][m.path[0]]) === 1)
      for (let k = 1; k < m.path.length; k++) expect(side * ((m.path[k - 1] >> 3) - (m.path[k] >> 3))).toBeGreaterThanOrEqual(0)
  })
})

test('replay refuses an illegal record', () => {
  expect(() => replay('44-28')).toThrow('illegal move 44-28 at ply 1') // a man can't move two squares
})
