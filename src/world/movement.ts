import { mapBounds } from './layout.ts'

type Point = { x: number; z: number }
export type Obstacle = Point & ({ radius: number } | { width: number; depth: number })

export const playerRadius = 0.31
export const walkSpeed = 2.35
const epsilon = 1e-9

// Varre o centro do jogador contra as formas expandidas pelo raio do corpo.
// As quinas de um retângulo expandido são arcos, não cantos quadrados.
function advance(position: Point, dx: number, dz: number, obstacles: Obstacle[]) {
  let fraction = 1,
    nx = 0,
    nz = 0
  function hit(t: number, x: number, z: number) {
    // A tolerância é espacial, inclusive com o analógico quase paralelo à parede.
    const inward = -(dx * x + dz * z)
    if (t >= fraction || inward <= 0 || t * inward < -epsilon) return
    fraction = Math.max(0, t)
    nx = x
    nz = z
  }
  function circle(x: number, z: number, radius: number) {
    const dot = x * dx + z * dz
    if (dot >= 0) return
    const length2 = dx * dx + dz * dz
    const gap = x * x + z * z - radius * radius
    const discriminant = dot * dot - length2 * gap
    // Ignora tangências numéricas na nova varredura após o contato.
    if (discriminant <= (epsilon * radius) ** 2) return
    const t = Math.max(0, gap / (Math.sqrt(discriminant) - dot))
    if (t < fraction) hit(t, (x + t * dx) / radius, (z + t * dz) / radius)
  }

  // Reavalia o trecho tangente: uma segunda superfície pode fechar a passagem.
  let lastX = 0,
    lastZ = 0
  let remaining = 1
  const intentX = dx,
    intentZ = dz
  for (let pass = 0; pass < 4; pass++) {
    fraction = 1
    if (dx) {
      const normal = -Math.sign(dx)
      const edge = dx > 0 ? mapBounds.maxX : mapBounds.minX
      hit((edge + normal * playerRadius - position.x) / dx, normal, 0)
    }
    if (dz) {
      const normal = -Math.sign(dz)
      const edge = dz > 0 ? mapBounds.maxZ : mapBounds.minZ
      hit((edge + normal * playerRadius - position.z) / dz, 0, normal)
    }
    for (const o of obstacles) {
      const x = position.x - o.x,
        z = position.z - o.z
      const round = 'radius' in o
      const w = round ? o.radius : o.width / 2
      const d = round ? o.radius : o.depth / 2
      if (
        Math.abs(x) > w + playerRadius + Math.abs(dx) ||
        Math.abs(z) > d + playerRadius + Math.abs(dz)
      )
        continue
      if (round) {
        circle(x, z, playerRadius + o.radius)
        continue
      }
      if (dx) {
        const side = -Math.sign(dx)
        const t = (side * (w + playerRadius) - x) / dx
        if (Math.abs(z + t * dz) <= d) hit(t, side, 0)
      }
      if (dz) {
        const side = -Math.sign(dz)
        const t = (side * (d + playerRadius) - z) / dz
        if (Math.abs(x + t * dx) <= w) hit(t, 0, side)
      }
      circle(x - w, z - d, playerRadius)
      circle(x - w, z + d, playerRadius)
      circle(x + w, z - d, playerRadius)
      circle(x + w, z + d, playerRadius)
    }
    position.x += dx * fraction
    position.z += dz * fraction
    if (fraction === 1) return
    remaining *= 1 - fraction
    // Projeta a intenção original, sem normalizar ou escolher um lado por conta própria.
    const tangent = (intentZ * nx - intentX * nz) * remaining
    dx = -nz * tangent
    dz = nx * tangent
    if (Math.abs(tangent) < epsilon || (fraction <= epsilon && dx * lastX + dz * lastZ < -epsilon))
      return
    lastX = nx
    lastZ = nz
  }
}

export function move(position: Point, direction: Point, seconds: number, obstacles: Obstacle[]) {
  const magnitude = Math.hypot(direction.x, direction.z)
  if (!magnitude || seconds <= 0) return
  const distance = (walkSpeed * seconds) / Math.max(1, magnitude)
  const steps = Math.max(1, Math.ceil((distance * magnitude) / 0.025))
  for (let i = 0; i < steps; i++) {
    advance(position, (direction.x * distance) / steps, (direction.z * distance) / steps, obstacles)
  }
}
