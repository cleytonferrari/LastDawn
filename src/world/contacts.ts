// Coordenadas no plano da ação: avanço a partir da base e altura no mundo.
export type Contact = { forward: number; y: number; lateral?: number }
export type ContactPose = {
  root: Contact
  hip: number
  lean: number
  feet: Contact[]
  hands: Contact[]
  vault?: { roll: number; twist: number; shift: number }
}

export const rungs = {
  tower: { first: 0.28, spacing: 0.33, count: 10, thickness: 0.075, forward: 0.33 },
  container: { first: 0.26, spacing: 0.31, count: 6, thickness: 0.07, forward: 0.33 },
  slide: { first: 0.23, spacing: 0.22, count: 5, thickness: 0.046, forward: 0.52 },
}
export const crateTop = 0.9
export const crateWidth = 0.91
const point = (forward: number, y: number): Contact => ({ forward, y })
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function ramp(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}
function between(a: Contact, b: Contact, t: number, lift = 0): Contact {
  return point(mix(a.forward, b.forward, t), mix(a.y, b.y, t) + lift * Math.sin(t * Math.PI))
}

export function ladderPose(
  id: keyof typeof rungs,
  t: number,
  base: number,
  deck: number,
  run: number,
): ContactPose {
  const r = rungs[id]
  const floor = point(0, base)
  // Um pé fica no degrau enquanto o outro avança dois degraus.
  const last = r.count - 1
  const cycle = Math.min(t / 0.73, 1) * last
  function rung(n: number, hand: boolean) {
    if (n <= 0) return floor
    const y = (id === 'slide' ? base : 0) + r.first + (n - 1) * r.spacing
    if (hand && y >= deck - 0.26) return point(r.forward + 0.11, deck + 0.052)
    return point(r.forward - (hand ? 0.025 : 0.085), y + (hand ? 0.035 : r.thickness / 2))
  }
  function limb(side: number, hand: boolean) {
    const step = Math.floor(cycle)
    const offset = hand ? 3 : 0
    const current = step % 2 === side ? step : step - 1
    const from = rung(Math.max(0, current) + offset, hand)
    if ((step + 1) % 2 !== side) return from
    const u = ramp(cycle - step, 0, 1)
    const next = rung(step + 1 + offset, hand)
    const p = between(from, next, u)
    p.forward -= 0.065 * Math.sin(u * Math.PI)
    return p
  }
  const feet = [limb(0, false), limb(1, false)]
  const hands = [limb(1, true), limb(0, true)]
  const landing = point(run, deck)
  const lead = last % 2
  const edge = r.forward + 0.12
  // Montar o primeiro pé junto à borda antes de transferir o peso para dentro.
  const plant = ramp(t, 0.73, 0.85)
  const near = point(edge + 0.1, deck)
  function overLip(from: Contact, to: Contact, u: number) {
    // Recolher a ponta da bota, passar a sola acima da borda e só então avançar.
    const tuck = ramp(u, 0, 0.24)
    const step = ramp(u, 0.52, 1)
    return point(
      mix(mix(from.forward, 0.14, tuck), to.forward, step),
      mix(from.y, to.y, ramp(u, 0.1, 0.54)) + 0.075 * Math.sin(step * Math.PI),
    )
  }
  feet[lead] = overLip(feet[lead], near, plant)
  feet[1 - lead] = overLip(feet[1 - lead], landing, ramp(t, 0.8, 0.95))
  feet[lead] = between(feet[lead], landing, ramp(t, 0.93, 1), 0.055)
  const transfer = ramp(t, 0.75, 1)
  const root = point(run * transfer, (feet[0].y + feet[1].y) / 2)
  const crouch = ramp(t, 0.64, 0.74) - ramp(t, 0.88, 0.96)
  const hip = 0.67 - 0.28 * ramp(t, 0, 0.06) - 0.14 * crouch + 0.28 * ramp(t, 0.92, 1)
  const lean = 0.18 * ramp(t, 0, 0.05) + 0.84 * ramp(t, 0.63, 0.76) - 1.02 * ramp(t, 0.85, 1)
  for (const side of [0, 1]) {
    const rest = point(root.forward + 0.07, root.y + hip - 0.04)
    hands[side] = between(rest, hands[side], ramp(t, 0, 0.045))
    hands[side] = between(hands[side], point(edge, deck + 0.05), ramp(t, 0.64, 0.74))
    hands[side] = between(hands[side], rest, ramp(t, 0.79 + side * 0.035, 0.89 + side * 0.035))
  }
  return { root, hip, lean, feet, hands }
}

export function slidePose(
  t: number,
  platform: number,
  deck: number,
  run: number,
  drop: number,
  end: number,
  ground: number,
): ContactPose {
  const slopeEnd = platform + run
  const down = Math.min(1, Math.max(0, (t - 0.23) / 0.54))
  const landing = ramp(t, 0.77, 1)
  const forward =
    mix(platform - 0.15, platform, ramp(t, 0, 0.23)) +
    run * down ** 1.45 +
    (end - slopeEnd) * landing
  const surface = (distance: number) => {
    const downhill = Math.min(1, Math.max(0, (distance - platform) / run))
    const beyond = Math.min(1, Math.max(0, (distance - slopeEnd) / (end - slopeEnd)))
    return mix(deck - drop * downhill, ground, beyond)
  }
  const sitting = ramp(t, 0, 0.23) * (1 - landing)
  const y = surface(forward)
  const hip = mix(0.67, 0.16, sitting)
  const foot = forward + 0.37 * sitting
  const hand = forward - 0.13 * sitting + 0.07
  return {
    root: point(forward, y),
    hip,
    lean: -0.26 * sitting,
    feet: [point(foot, surface(foot)), point(foot, surface(foot))],
    hands: [point(hand, y + hip - 0.045), point(hand, y + hip - 0.045)],
  }
}

export function vaultPose(
  t: number,
  ground: number,
  destination: number,
  run: number,
  surface: { top: number; width: number },
  direction: number,
): ContactPose {
  const lip = (run - surface.width) / 2
  const travel = ramp(t, 0, 1)
  const base = mix(ground, destination, travel)
  const flight = ramp(t, 0.18, 0.46) - ramp(t, 0.55, 0.89)
  const sweep = Math.sin(Math.PI * ramp(t, 0.14, 0.86))
  const root = point(run * travel, mix(base, surface.top, flight))
  const compress = ramp(t, 0, 0.14) - ramp(t, 0.14, 0.32) + ramp(t, 0.74, 0.88) - ramp(t, 0.88, 1)
  const hip = mix(0.67, 0.23, flight) - 0.14 * compress
  const lean = 0.78 * (ramp(t, 0, 0.18) - ramp(t, 0.35, 0.78))
  const vault = {
    roll: direction * 1.22 * sweep,
    twist: -direction * 0.85 * sweep,
    shift: direction * 0.2 * sweep,
  }
  const hands = [-1, 1].map((side) => {
    const supporting = side === -direction
    const grip = ramp(t, 0, 0.18) - (supporting ? ramp(t, 0.62, 0.84) : ramp(t, 0.3, 0.46))
    const release = supporting ? 0 : sweep
    return {
      forward: mix(
        root.forward + 0.06 + 0.12 * release,
        lip + surface.width * (supporting ? 0.5 : 0.16),
        grip,
      ),
      y: mix(root.y + hip - 0.03 + 0.32 * release, surface.top + 0.055, grip),
      lateral: mix(
        side * 0.284 + vault.shift - direction * 0.32 * release,
        side * 0.17 - direction * 0.1,
        grip,
      ),
    }
  })
  const feet = [-1, 1].map((side) => {
    const delay = side === direction ? 0 : 0.045
    const phase = t - delay
    const lift = ramp(phase, 0.17, 0.36) - ramp(phase, 0.66, 0.84)
    return {
      forward: run * ramp(phase, 0.18, 0.81),
      y: mix(base, surface.top + 0.08, lift) + 0.055 * sweep,
      lateral: side * 0.119 + direction * 0.56 * lift,
    }
  })
  return { root, hip, lean, vault, hands, feet }
}
