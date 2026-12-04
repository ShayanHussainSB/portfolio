/**
 * The live strip under each project name: one looping scene per project, acting out what it does.
 * Every scene is a pure function of time t (seconds), so a frame can be drawn at any t: reduced motion
 * draws one still frame, and nothing carries state between frames.
 */
import { replay, type Game } from './dama'

export interface Ink {
  paper: string
  accent: string
  fault: string
  mono: string
}
type G = CanvasRenderingContext2D
type Scene = (g: G, w: number, h: number, t: number, ink: Ink) => void

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => clamp(x) * clamp(x) * (3 - 2 * clamp(x))
const dot = (g: G, x: number, y: number, r: number) => {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
const line = (g: G, x1: number, y1: number, x2: number, y2: number) => {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.stroke()
}
const label = (g: G, ink: Ink, text: string, x: number, y: number, align: CanvasTextAlign = 'left') => {
  g.font = `10px ${ink.mono}`
  g.textAlign = align
  g.fillText(text, x, y)
}

/** hitlimit: requests reach a gate; a fixed window admits 5, then the rest bounce off until it resets. */
const hitlimit: Scene = (g, w, h, t, ink) => {
  const GAP = 0.42,
    TRAVEL = 1.4,
    WINDOW = 3.2,
    LIMIT = 5,
    CYCLE = 40
  const gate = w * 0.56,
    y = h / 2
  const at = (k: number) => k * GAP + TRAVEL + rand(k) * 0.3 // when request k reaches the gate
  // replay a cycle's arrivals through the window (it opens on the first request after the last one expired)
  const replay = (c: number, until: number) => {
    let start = -Infinity,
      count = 0
    const ok = new Map<number, boolean>()
    for (let k = c * CYCLE; k < (c + 1) * CYCLE && at(k) <= until; k++) {
      if (at(k) - start >= WINDOW) (start = at(k)), (count = 0)
      ok.set(k, ++count <= LIMIT)
    }
    return { ok, start, count }
  }
  const now = replay(Math.floor(Math.max(0, t - TRAVEL) / GAP / CYCLE), t)
  const n = Math.floor(t / GAP)
  g.lineWidth = 1.5
  g.strokeStyle = ink.paper
  line(g, gate, 6, gate, h - 6)
  // the window: five slots, and how much of it is left
  const open = t - now.start < WINDOW
  for (let i = 0; i < LIMIT; i++) {
    g.fillStyle = ink.accent
    g.strokeStyle = ink.paper
    g.globalAlpha = 0.9
    const sx = gate + 10 + i * 11,
      sy = 8
    if (open && i < now.count) g.fillRect(sx, sy, 8, 8)
    else g.strokeRect(sx + 0.5, sy + 0.5, 7, 7)
  }
  g.globalAlpha = 0.5
  if (open) line(g, gate + 10, 22, gate + 10 + 52 * (1 - (t - now.start) / WINDOW), 22)
  for (let k = Math.max(0, n - 10); k <= n; k++) {
    const s = t - k * GAP
    const reach = at(k) - k * GAP
    if (s < reach) {
      g.globalAlpha = 0.9
      g.fillStyle = ink.paper
      dot(g, (s / reach) * gate, y + (rand(k + 7) - 0.5) * h * 0.4 * (1 - s / reach), 3)
      continue
    }
    const after = s - reach
    if (replay(Math.floor(k / CYCLE), at(k)).ok.get(k)) {
      g.globalAlpha = clamp(1 - after / 1.6)
      g.fillStyle = ink.paper
      dot(g, gate + after * (gate / reach), y, 3)
    } else {
      g.globalAlpha = clamp(1 - after / 0.9)
      g.fillStyle = ink.fault
      dot(g, gate - after * 26, y + after * after * 90, 3)
    }
  }
  g.globalAlpha = 1
}

/** bunWay: each request picks up headers (ticks in its hue) as it passes the four middleware films. */
const bunway: Scene = (g, w, h, t, ink) => {
  const films = [0.3, 0.42, 0.54, 0.66].map((f) => f * w)
  g.strokeStyle = ink.paper
  g.fillStyle = ink.paper
  for (const fx of films) {
    g.globalAlpha = 0.08
    g.fillRect(fx - 5, 6, 10, h - 12)
    g.globalAlpha = 0.6
    g.lineWidth = 1
    g.strokeRect(fx - 5.5, 6.5, 11, h - 13)
  }
  const GAP = 1.1,
    TRAVEL = 4.2
  for (let k = Math.floor((t - TRAVEL) / GAP); k <= Math.floor(t / GAP); k++) {
    const x = ((t - k * GAP) / TRAVEL) * (w + 60) - 30
    const y = h / 2 + (rand(k) - 0.5) * h * 0.36
    const passed = films.filter((fx) => fx < x).length
    g.globalAlpha = 1
    g.strokeStyle = ink.accent
    g.lineWidth = 2
    for (let i = 0; i < passed; i++) line(g, x - 9 - i * 5, y - 4, x - 9 - i * 5, y + 4)
    g.fillStyle = ink.paper
    dot(g, x, y, 3.5)
  }
}

/** Honeycomb: 16 leaves hash up to one root; each cycle one leaf's proof climbs, siblings marked. */
const state: Scene = (g, w, h, t, ink) => {
  const DEPTH = 4,
    CYCLE = 3.6
  const c = Math.floor(t / CYCLE),
    u = (t % CYCLE) / CYCLE
  const leaf = Math.floor(rand(c) * 16)
  const span = Math.min(w - 48, 520),
    x0 = (w - span) / 2
  const pos = (L: number, i: number) => {
    const n = 1 << L
    return { x: x0 + (span * (i * n + (n - 1) / 2)) / 15, y: h - 8 - (L * (h - 18)) / DEPTH }
  }
  g.strokeStyle = ink.paper
  g.lineWidth = 1
  for (let L = 0; L < DEPTH; L++)
    for (let i = 0; i < 16 >> L; i++) {
      const a = pos(L, i),
        b = pos(L + 1, i >> 1)
      g.globalAlpha = 0.22
      line(g, a.x, a.y, b.x, b.y)
    }
  g.fillStyle = ink.paper
  for (let i = 0; i < 16; i++) {
    g.globalAlpha = 0.35 + 0.5 * rand(i + Math.floor(t * 6) * 16)
    const p = pos(0, i)
    dot(g, p.x, p.y, 2.2)
  }
  const reached = u * (DEPTH + 1.4)
  for (let L = 0; L < DEPTH && L < reached; L++) {
    const a = pos(L, leaf >> L),
      b = pos(L + 1, leaf >> (L + 1)),
      sib = pos(L, (leaf >> L) ^ 1)
    const part = clamp(reached - L)
    g.globalAlpha = 1
    g.strokeStyle = ink.accent
    g.lineWidth = 2
    line(g, a.x, a.y, a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part)
    g.strokeStyle = ink.paper
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(sib.x, sib.y, 3.5, 0, Math.PI * 2)
    g.stroke()
  }
  const root = pos(DEPTH, 0)
  const lit = reached >= DEPTH
  g.globalAlpha = 1
  g.fillStyle = lit ? ink.accent : ink.paper
  const r = 6 + (lit ? 2 * Math.sin(clamp(reached - DEPTH) * Math.PI) : 0)
  g.beginPath()
  for (let k = 0; k < 6; k++) g.lineTo(root.x + r * Math.cos((k * Math.PI) / 3 + Math.PI / 6), root.y + r * Math.sin((k * Math.PI) / 3 + Math.PI / 6))
  g.closePath()
  g.fill()
  g.fillStyle = ink.accent
  dot(g, pos(0, leaf).x, pos(0, leaf).y, 3.2)
}

/** kaput: traffic flows into the server; SIGTERM closes the gate, in-flight work finishes, exit 0, dropped 0. */
const kaput: Scene = (g, w, h, t, ink) => {
  const CYCLE = 8,
    SIG = 4.6,
    CLOSE = SIG + 2.8,
    GAP = 0.22
  const gate = w * 0.32,
    bx = w * 0.6,
    bw = Math.min(140, w * 0.2),
    by = 8,
    bh = h - 16
  const u = t % CYCLE
  const closed = u >= SIG
  g.lineWidth = closed ? 3 : 1.5
  g.strokeStyle = closed ? ink.fault : ink.paper
  g.globalAlpha = 1
  line(g, gate, 6, gate, h - 6)
  g.lineWidth = 1.5
  g.strokeStyle = ink.paper
  g.globalAlpha = u >= CLOSE ? 0.35 : 0.9
  g.strokeRect(bx + 0.5, by + 0.5, bw, bh)
  g.fillStyle = ink.paper
  g.globalAlpha = 0.8
  if (closed) label(g, ink, 'SIGTERM', gate + 6, 16)
  if (u >= CLOSE) {
    g.fillStyle = ink.accent
    g.globalAlpha = 1
    label(g, ink, 'exit 0 · dropped 0', bx + bw + 10, h / 2 + 3)
  }
  for (let k = Math.floor((t - 4) / GAP); k <= Math.floor(t / GAP); k++) {
    const s = k * GAP,
      c = Math.floor(s / CYCLE),
      us = s - c * CYCLE,
      ru = t - c * CYCLE
    if (us >= CLOSE - 0.6) continue // the restart: nothing sent while the server is down
    const age = ru - us
    const y = h / 2 + (rand(k) - 0.5) * (h - 26)
    const work = 0.6 + rand(k + 3) * 1.4
    g.fillStyle = ink.paper
    if (age < 0.8) {
      g.globalAlpha = 0.9
      dot(g, (age / 0.8) * gate, y, 2.6)
    } else if (us + 0.8 >= SIG) {
      g.globalAlpha = clamp(1 - (age - 0.8) / 0.5) * 0.6 // refused at the balancer, never dropped
      dot(g, gate - 4, y, 2.6)
    } else if (age < 1.4) {
      g.globalAlpha = 0.9
      dot(g, gate + ((age - 0.8) / 0.6) * (bx + 8 - gate), y, 2.6)
    } else if (age < 1.4 + work) {
      g.globalAlpha = 1
      g.fillStyle = ink.accent
      dot(g, bx + 8 + rand(k + 9) * (bw - 16), y, 2.6)
    } else if (age < 2 + work) {
      g.globalAlpha = clamp(1 - (age - 1.4 - work) / 0.6)
      dot(g, bx + bw + ((age - 1.4 - work) / 0.6) * (w - bx - bw), y, 2.6)
    }
  }
  g.globalAlpha = 1
}

/** scroller: a strip of panels glides, eases to a rest and glides on, like the extension's ramp. */
const scroller: Scene = (g, w, h, t, ink) => {
  const CYCLE = 4.4,
    GLIDE = 3.2,
    STEP = 240
  const c = Math.floor(t / CYCLE),
    u = t % CYCLE
  const moving = u < GLIDE
  const pos = c * STEP + STEP * smooth(u / GLIDE)
  const widths = Array.from({ length: 12 }, (_, i) => 70 + rand(i + 40) * 90)
  const total = widths.reduce((a, b) => a + b + 12, 0)
  let x = -(pos % total)
  g.strokeStyle = ink.paper
  g.lineWidth = 1.5
  const top = 8,
    ph = h - 16
  for (let pass = 0; x < w; pass++)
    for (let i = 0; i < widths.length && x < w; i++) {
      const pw = widths[i]
      if (x + pw > 0) {
        g.globalAlpha = 0.85
        g.strokeRect(x + 0.5, top + 0.5, pw, ph)
        g.globalAlpha = 0.45
        g.lineWidth = 1
        if (i % 2) line(g, x + 6, top + ph * 0.65, x + pw - 6, top + ph * 0.65)
        else {
          g.beginPath()
          g.arc(x + pw * (0.3 + rand(i + 2) * 0.4), top + ph * 0.45, ph * 0.18, 0, Math.PI * 2)
          g.stroke()
        }
        g.lineWidth = 1.5
      }
      x += pw + 12
    }
  // the extension's pill: a red dot while it scrolls (scroller's hue is that red)
  const pw = 92,
    px = w - pw - 10,
    py = h / 2 - 11
  g.globalAlpha = 1
  g.fillStyle = '#000'
  g.beginPath()
  g.roundRect(px, py, pw, 22, 11)
  g.fill()
  g.fillStyle = moving ? ink.accent : ink.paper
  g.globalAlpha = moving ? 0.6 + 0.4 * Math.sin(t * 6) : 0.5
  dot(g, px + 12, h / 2, 3)
  g.globalAlpha = 1
  g.fillStyle = '#fff' // on the pill's black, whatever the ground is
  label(g, ink, moving ? '120 px/s' : 'paused', px + 22, h / 2 + 3.5)
}

/** Usher: tickets fill seats one by one; every fourth tries a seat that's already sold and bounces. */
const usher: Scene = (g, w, h, t, ink) => {
  const N = 16,
    CYCLE = 13,
    GAP = 0.7,
    FLY = 0.5
  const c = Math.floor(t / CYCLE),
    u = t % CYCLE
  const size = Math.min(18, (w - 80) / 19),
    gap = size * 0.3
  const rowW = N * size + (N - 1) * gap + size
  const sx = (i: number) => (w - rowW) / 2 + i * (size + gap) + (i >= N / 2 ? size : 0)
  const sy = h * 0.22
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => rand(c * 100 + a) - rand(c * 100 + b))
  const filled = new Set<number>()
  const attempts: { seat: number; ok: boolean; at: number }[] = []
  for (let j = 0, sold = 0; j * GAP < CYCLE - 1.5 && sold < N; j++) {
    const double = j % 4 === 3 && attempts.length > 0
    const seat = double ? attempts[attempts.length - 1].seat : order[sold++]
    attempts.push({ seat, ok: !double, at: j * GAP })
  }
  for (const a of attempts) if (a.ok && u >= a.at + FLY) filled.add(a.seat)
  // the screen
  g.strokeStyle = ink.paper
  g.globalAlpha = 0.6
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(w / 2 - rowW * 0.4, 5)
  g.quadraticCurveTo(w / 2, 9, w / 2 + rowW * 0.4, 5)
  g.stroke()
  for (let i = 0; i < N; i++) {
    g.globalAlpha = 0.9
    g.fillStyle = ink.accent
    g.strokeStyle = ink.paper
    g.beginPath()
    g.roundRect(sx(i), sy, size, size, [3, 3, 6, 6])
    if (filled.has(i)) g.fill()
    else g.stroke()
  }
  for (const a of attempts) {
    const s = u - a.at
    if (s < 0) continue
    const tx = sx(a.seat) + size / 2,
      ty = sy + size / 2
    const fx = w / 2,
      fy = h + 4
    if (s < FLY) {
      g.globalAlpha = 1
      g.fillStyle = a.ok ? ink.paper : ink.fault
      dot(g, fx + (tx - fx) * smooth(s / FLY), fy + (ty - fy) * smooth(s / FLY), 3)
    } else if (!a.ok && s < FLY + 0.8) {
      const b = s - FLY
      g.globalAlpha = clamp(1 - b / 0.8)
      g.strokeStyle = ink.fault
      g.lineWidth = 2
      const cx = tx,
        cy = ty + size + 4 + b * 10
      line(g, cx - 4, cy - 4, cx + 4, cy + 4)
      line(g, cx + 4, cy - 4, cx - 4, cy + 4)
    }
  }
  g.globalAlpha = 1
}

/** Quarry: a sweep scores map dots (Hot, Warm, Cold); dots it already knows are reused, not fetched again. */
const quarry: Scene = (g, w, h, t, ink) => {
  const CYCLE = 5,
    SWEEP = 3.2
  const c = Math.floor(t / CYCLE),
    u = t % CYCLE,
    round = c % 3
  const present = 30 + 8 * round
  const known = round === 0 ? 0 : 30 + 8 * (round - 1)
  const sweep = (u / SWEEP) * (w + 20) - 10
  let fetched = 0
  for (let i = 0; i < present; i++) {
    const x = 16 + rand(i) * (w - 120),
      y = 8 + rand(i + 500) * (h - 16)
    const score = rand(i + 900)
    const scored = i < known || x <= sweep
    if (!scored) {
      g.globalAlpha = 0.3
      g.fillStyle = ink.paper
      dot(g, x, y, 1.6)
      continue
    }
    if (i >= known) {
      fetched++
      const since = (sweep - x) / ((w + 20) / SWEEP)
      if (since < 0.45) {
        g.globalAlpha = 1 - since / 0.45
        g.strokeStyle = ink.paper
        g.lineWidth = 1
        g.beginPath()
        g.arc(x, y, 3 + since * 22, 0, Math.PI * 2)
        g.stroke()
      }
    }
    g.globalAlpha = 1
    if (score > 0.62) {
      g.fillStyle = ink.accent
      dot(g, x, y, 3.2)
    } else if (score > 0.3) {
      g.strokeStyle = ink.paper
      g.lineWidth = 1.2
      g.beginPath()
      g.arc(x, y, 3, 0, Math.PI * 2)
      g.stroke()
    } else {
      g.globalAlpha = 0.35
      g.fillStyle = ink.paper
      dot(g, x, y, 2)
    }
  }
  if (u < SWEEP) {
    g.globalAlpha = 0.5
    g.strokeStyle = ink.paper
    g.lineWidth = 1
    line(g, sweep, 2, sweep, h - 2)
  }
  g.globalAlpha = 0.9
  g.fillStyle = ink.paper
  label(g, ink, `fetched ${fetched}`, w - 10, h / 2 - 4, 'right')
  label(g, ink, `reused ${known}`, w - 10, h / 2 + 10, 'right')
  g.globalAlpha = 1
}

/** jhunt: postings stream in and pass a scoring gate; weak fits drop away, strong ones are kept and filled in. */
const jhunt: Scene = (g, w, h, t, ink) => {
  const GAP = 0.55,
    SPEED = 70
  const gate = w * 0.45,
    y = h / 2
  g.lineWidth = 1.5
  g.strokeStyle = ink.paper
  g.globalAlpha = 0.7
  line(g, gate, 6, gate, h - 6)
  let last = 0
  for (let k = Math.max(0, Math.floor((t - (w + 40) / SPEED) / GAP)); k <= Math.floor(t / GAP); k++) {
    const x = -14 + (t - k * GAP) * SPEED
    const fit = 1 + Math.floor(rand(k) * 9) // 1 to 9: a script never gives 10
    const row = y - 6 + (rand(k + 40) - 0.5) * (h - 30)
    if (x > gate) last = fit
    const past = Math.max(0, x - gate)
    const drop = fit < 5 ? past * 0.6 : 0
    g.globalAlpha = fit < 5 ? clamp(1 - past / 70) : 1
    if (g.globalAlpha <= 0) continue
    g.fillStyle = ink.accent
    g.strokeStyle = ink.paper
    g.lineWidth = 1.2
    if (x > gate && fit >= 7) g.fillRect(x, row + drop, 16, 11)
    else g.strokeRect(x + 0.5, row + drop + 0.5, 15, 10)
  }
  g.globalAlpha = 0.9
  g.fillStyle = ink.paper
  if (last) label(g, ink, `fit ${last}/10`, gate - 8, h - 8, 'right')
  g.globalAlpha = 1
}

/** Mission Vigil: sols pass over a Mars base; a leak drains the air, and the crew tops it back up. */
const vigil: Scene = (g, w, h, t, ink) => {
  const SOL = 4,
    sol = Math.floor(t / SOL) % 5,
    u = (t % SOL) / SOL
  const ground = h - 14
  g.strokeStyle = ink.paper
  g.lineWidth = 1.2
  g.globalAlpha = 0.7
  // dunes on the horizon
  g.beginPath()
  for (let x = 0; x <= w; x += 6) g.lineTo(x, ground - 4 - (Math.sin(x / 37) + Math.sin(x / 13 + 2) * 0.4 + 1) * Math.min(6, h * 0.06))
  g.stroke()
  line(g, 0, ground, w, ground)
  // the sun crosses once a sol
  g.globalAlpha = Math.sin(u * Math.PI) * 0.9
  g.fillStyle = ink.accent
  dot(g, w * 0.1 + u * w * 0.8, ground - Math.sin(u * Math.PI) * (h - 26), 4)
  // the base: a dome and a hatch
  const bx = w * 0.5,
    dome = Math.max(14, Math.min(28, h * 0.22))
  g.globalAlpha = 1
  g.lineWidth = 1.5
  g.beginPath()
  g.arc(bx, ground, dome, Math.PI, 0)
  g.stroke()
  g.strokeRect(bx + dome, ground - dome * 0.5, dome * 0.85, dome * 0.5)
  // two solar panels, tilted to the sun; dust makes one dimmer each sol
  for (const [i, px] of [bx - dome * 2.6, bx - dome * 1.6].entries()) {
    g.globalAlpha = i === sol % 2 ? 0.45 : 1
    g.fillStyle = ink.accent
    g.save()
    g.translate(px, ground - dome * 0.45)
    g.rotate(-0.5 + u)
    g.fillRect(-dome * 0.4, -2, dome * 0.8, 4)
    g.restore()
    g.globalAlpha = 1
    line(g, px, ground - dome * 0.45, px, ground)
  }
  // air: a sawtooth leak, topped up twice a sol
  const air = 0.45 + 0.5 * (1 - ((u * 2) % 1) * 0.6)
  g.globalAlpha = 0.9
  g.fillStyle = ink.accent
  g.fillRect(w - 70, 10, 50 * air, 6)
  g.strokeRect(w - 70.5, 9.5, 51, 7)
  g.fillStyle = ink.paper
  label(g, ink, 'air', w - 76, 17, 'right')
  label(g, ink, `sol ${sol + 1}/5`, 10, 17)
  g.globalAlpha = 1
}

/** Sathi: a request drops onto the city; only workers whose own radius reaches it light up and connect. */
const sathi: Scene = (g, w, h, t, ink) => {
  const CYCLE = 3.6,
    c = Math.floor(t / CYCLE),
    u = (t % CYCLE) / CYCLE
  const rx = 30 + rand(c * 7 + 1) * (w - 60),
    ry = 12 + rand(c * 7 + 2) * (h - 24)
  let near = 0
  for (let i = 0; i < Math.max(14, Math.round((w * h) / 1400)); i++) {
    const x = 10 + rand(i + 300) * (w - 20),
      y = 8 + rand(i + 700) * (h - 16)
    const r = 26 + rand(i + 1100) * 44
    const reach = Math.hypot(x - rx, y - ry) <= r
    const lit = reach && u > 0.25
    if (lit) {
      near++
      g.globalAlpha = 0.25
      g.strokeStyle = ink.accent
      g.lineWidth = 1
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.stroke()
      g.globalAlpha = 0.8
      g.strokeStyle = ink.paper
      line(g, x, y, x + (rx - x) * smooth((u - 0.25) * 3), y + (ry - y) * smooth((u - 0.25) * 3))
    }
    g.globalAlpha = lit ? 1 : 0.35
    g.fillStyle = lit ? ink.accent : ink.paper
    dot(g, x, y, lit ? 3 : 2)
  }
  g.globalAlpha = 1
  g.strokeStyle = ink.paper
  g.lineWidth = 1.5
  g.beginPath()
  g.arc(rx, ry, 3 + (1 - smooth(u * 4)) * 10, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = ink.paper
  if (u > 0.25) label(g, ink, `${near} nearby`, w - 10, h - 8, 'right')
}

/** Kinged: a whole game of Turkish Dama, replayed move by move under the real rules (lib/dama.ts), until White wins. */
let dama: { game: Game; start: number[]; end: number } | null = null
const damaTimeline = () => {
  if (dama) return dama
  const game = replay(),
    start: number[] = []
  let at = 0
  for (const m of game.moves) start.push(at), (at += (m.captured.length ? 0.35 + 0.4 * (m.path.length - 1) : 0.5) + 0.3)
  return (dama = { game, start, end: at + 3.4 })
}
const kinged: Scene = (g, w, h, t, ink) => {
  const { game, start, end } = damaTimeline()
  const u = t % end
  let k = start.length - 1
  while (k > 0 && start[k] > u) k--
  const m = game.moves[k],
    over = u >= start[k] + (m.captured.length ? 0.35 + 0.4 * (m.path.length - 1) : 0.5) + 0.3 && k === start.length - 1
  const legs = m.path.length - 1,
    span = m.captured.length ? 0.35 + 0.4 * legs : 0.5,
    p = clamp((u - start[k]) / span) // how far along this move
  // a strip lays the board out beside its caption; a poster stacks them
  const wide = w > h * 2.2
  const size = wide ? h - 8 : Math.min(h - 30, w - 20),
    cell = size / 8,
    x0 = wide ? 10 : (w - size) / 2,
    y0 = wide ? 4 : 6
  const cx = (s: number) => x0 + (s & 7) * cell + cell / 2,
    cy = (s: number) => y0 + (s >> 3) * cell + cell / 2
  g.strokeStyle = ink.paper
  g.lineWidth = 1
  g.globalAlpha = 0.28
  for (let i = 1; i < 8; i++) {
    line(g, x0 + i * cell, y0, x0 + i * cell, y0 + size)
    line(g, x0, y0 + i * cell, x0 + size, y0 + i * cell)
  }
  g.globalAlpha = 0.9
  g.lineWidth = 1.5
  g.strokeRect(x0, y0, size, size)
  // the move's trail
  g.globalAlpha = 0.55 * (1 - clamp((u - start[k] - span) / 0.3) * 0.5)
  g.setLineDash([2, 3])
  g.beginPath()
  m.path.forEach((s, i) => (i ? g.lineTo(cx(s), cy(s)) : g.moveTo(cx(s), cy(s))))
  g.stroke()
  g.setLineDash([])
  const before = game.boards[k],
    after = game.boards[k + 1],
    from = m.path[0]
  const piece = (v: number, x: number, y: number) => {
    if (!v) return
    const r = cell * 0.36
    g.globalAlpha = 1
    g.lineWidth = Math.max(1.2, cell * 0.08)
    if (v > 0) {
      g.fillStyle = ink.accent
      dot(g, x, y, r)
    } else {
      g.strokeStyle = ink.paper
      g.beginPath()
      g.arc(x, y, r - g.lineWidth / 2, 0, Math.PI * 2)
      g.stroke()
    }
    if (Math.abs(v) === 2) {
      g.strokeStyle = ink.paper
      g.lineWidth = Math.max(1, cell * 0.06)
      g.beginPath()
      g.arc(x, y, r * 0.5, 0, Math.PI * 2)
      g.stroke()
    }
  }
  // which leg the mover is on, and which victims it has already passed
  const along = p * legs,
    leg = Math.min(legs - 1, Math.floor(along)),
    f = smooth(along - leg)
  const mx = cx(m.path[leg]) + (cx(m.path[leg + 1]) - cx(m.path[leg])) * f,
    my = cy(m.path[leg]) + (cy(m.path[leg + 1]) - cy(m.path[leg])) * f
  for (let s = 0; s < 64; s++) {
    if (s === from) continue
    const victim = m.captured.indexOf(s)
    if (victim < 0) piece(p >= 1 ? after[s] : before[s], cx(s), cy(s))
    else if (along < victim + 1) piece(before[s], cx(s), cy(s))
    else {
      // taken: a flash, then gone
      const gone = clamp((along - victim - 1) * 2.5)
      g.globalAlpha = 1 - gone
      g.strokeStyle = ink.fault
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(cx(s), cy(s), cell * (0.3 + gone * 0.5), 0, Math.PI * 2)
      g.stroke()
    }
  }
  const to = m.path[legs]
  if (p < 1) piece(before[from], mx, my)
  else {
    piece(after[to], cx(to), cy(to))
    if (Math.abs(after[to]) === 2 && Math.abs(before[from]) === 1) {
      const c = clamp((u - start[k] - span) / 0.3)
      g.globalAlpha = 1 - c
      g.strokeStyle = ink.accent
      g.lineWidth = 2
      g.beginPath()
      g.arc(cx(to), cy(to), cell * (0.4 + c * 0.6), 0, Math.PI * 2)
      g.stroke()
    }
  }
  // caption: the move in Kinged's square numbers, the material, and the result
  const count = (b: Int8Array, side: number) => b.reduce((n, v) => n + (v * side > 0 ? 1 : 0), 0)
  const now = p >= 1 ? after : before
  g.globalAlpha = 0.9
  g.fillStyle = ink.paper
  const text = [`${k + 1}. ${k % 2 ? 'black' : 'white'}  ${m.path.join(m.captured.length ? 'x' : '-')}`, `white ${count(now, 1)} · black ${count(now, -1)}`]
  if (over) text[1] = `white wins in ${game.moves.length} moves`
  if (wide) text.forEach((l, i) => label(g, ink, l, x0 + size + 14, y0 + 14 + i * 14))
  else label(g, ink, `${text[0]}   ${text[1]}`, w / 2, y0 + size + 17, 'center')
  g.globalAlpha = 1
}

export const SCENES = { hitlimit, bunway, state, kaput, scroller, usher, quarry, jhunt, vigil, sathi, kinged }
