// Coordenadas no plano da ação: avanço a partir da base e altura no mundo.
export type Contact = { forward: number; y: number }
export type ContactPose = {
  root: Contact
  hip: number
  lean: number
  feet: Contact[]
  hands: Contact[]
}

export const rungs = {
  tower: { first: 0.28, spacing: 0.33, count: 10, thickness: 0.075, forward: 0.33 },
  container: { first: 0.26, spacing: 0.31, count: 6, thickness: 0.07, forward: 0.33 },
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
    const y = r.first + (n - 1) * r.spacing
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

export function vaultPose(
  t: number,
  ground: number,
  destination: number,
  run: number,
): ContactPose {
  const lip = (run - crateWidth) / 2
  const near = point(lip + 0.12, crateTop),
    far = point(run - lip - 0.13, crateTop)
  // Aproximação e impulso: as mãos já estão no tampo quando o último pé sai do solo.
  const up = ramp(t, 0.17, 0.45),
    across = ramp(t, 0.42, 0.68),
    down = ramp(t, 0.66, 0.91)
  const root = point(
    near.forward * up + (far.forward - near.forward) * across + (run - far.forward) * down,
    mix(mix(ground, crateTop, up), destination, down),
  )
  const low = ramp(t, 0, 0.22) - ramp(t, 0.89, 1)
  const hip = 0.67 - 0.37 * low
  const lean = 0.78 * (ramp(t, 0, 0.15) - ramp(t, 0.45, 0.67))
  function boot(lead: boolean) {
    const rise = ramp(t, lead ? 0.17 : 0.24, lead ? 0.39 : 0.49)
    const drop = ramp(t, lead ? 0.67 : 0.74, lead ? 0.84 : 0.94)
    const lift = ramp(rise, 0, 0.7)
    const step = ramp(t, lead ? 0.49 : 0.58, lead ? 0.58 : 0.67)
    const forward =
      near.forward * ramp(rise, 0.42, 1) +
      (far.forward - near.forward) * step +
      (run - far.forward) * ramp(drop, 0, 0.58)
    return point(
      forward,
      mix(mix(ground, crateTop, lift), destination, ramp(drop, 0.36, 1)) +
        0.075 * (Math.sin(rise * Math.PI) + Math.sin(drop * Math.PI) + Math.sin(step * Math.PI)),
    )
  }
  const hands = [0, 1].map((side) => {
    const rest = point(root.forward + 0.06, root.y + hip - 0.03)
    const palm = point(
      mix(lip + 0.045, run - lip - 0.045, ramp(t, 0.4 + side * 0.07, 0.56 + side * 0.07)),
      crateTop + 0.055,
    )
    const push = ramp(t, 0, 0.16) - ramp(t, 0.31, 0.42)
    const lower = ramp(t, 0.71 + side * 0.02, 0.77) - ramp(t, 0.85, 0.97)
    return between(rest, palm, push + lower)
  })
  return { root, hip, lean, hands, feet: [boot(true), boot(false)] }
}
