// Plays Turkish Dama games between two two-ply players and prints one as a GAME record for src/lib/dama.ts.
//   bun scripts/dama-game.ts [seed]
import { initial, moves, play, type Board, type Move, type Side } from '../src/lib/dama'

const noise = (n: number) => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453
  return x - Math.floor(x)
}
// material from `s`'s side: a king is worth three men
const material = (b: Board, s: Side) => b.reduce((n, p) => n + Math.sign(p * s) * (Math.abs(p) === 2 ? 3 : 1), 0)

const seed = Number(process.argv[2] ?? 18)
let b = initial(),
  side: Side = 1
const record: string[] = []
for (let ply = 0; ply < 300; ply++) {
  const legal = moves(b, side)
  if (!legal.length) break
  let best: Move = legal[0],
    top = -Infinity
  legal.forEach((m, i) => {
    const next = play(b, m)
    // assume the best reply for them, then add a nudge forward for men and a little noise
    const worst = moves(next, -side as Side).reduce((w, r) => Math.min(w, material(play(next, r), side)), 99)
    const [from, to] = [m.path[0] >> 3, m.path[m.path.length - 1] >> 3]
    const ahead = Math.abs(b[m.path[0]]) === 1 ? (from - to) * side : 0
    const score = worst + ahead * 0.15 + noise(seed * 977 + ply * 31 + i) * 0.9
    if (score > top) (top = score), (best = m)
  })
  record.push(best.path.join(best.captured.length ? 'x' : '-'))
  b = play(b, best)
  side = -side as Side
}
console.log(record.join(' '))
