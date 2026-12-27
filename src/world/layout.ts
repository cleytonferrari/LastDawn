// O posto permanece na origem. As dimensões são dadas no plano XZ.
export const side = 22.5
export const edge = side / 2
export const roadZ = -3.3
export const asphaltHalfWidth = 1.55
export const shoulderHalfWidth = 1.835
export const house = { x: -8.7, z: 0.45, width: 3.5, depth: 3.1 }
export const container = { x: -4.1, z: -8.4, width: 4.6, depth: 1.95 }
export const truckPosition = { x: -1.13, z: -3.56 }
export const playerStart = { x: -edge + 0.5, z: roadZ, yaw: Math.PI / 2 }
export const crates = [
  { id: 'crate-west', x: 2.85, z: 2.5 },
  { id: 'crate-east', x: 3.9, z: 2.51 },
  { id: 'crate-road', x: 3.6, z: 1.44 },
]
export const clearing = { x: 1.2, z: -8.65, width: 4.4, depth: 3.9 }

export const lake = [
  { x: 8.5, z: 3.55, radius: 2.08 },
  { x: 8.15, z: 1.85, radius: 1.48 },
  { x: 7.85, z: 5.1, radius: 1.52 },
]
export const waterY = -0.065

export function shoreDistance(x: number, z: number) {
  let distance = Infinity
  for (const part of lake)
    distance = Math.min(distance, Math.hypot(x - part.x, z - part.z) - part.radius)
  return distance
}

export const hills = [
  { x: -7.85, z: 7.85, rx: 3.4, rz: 3.35, height: 1.15 },
  { x: -3.9, z: 8.9, rx: 4.6, rz: 2.35, height: 0.68 },
  { x: 2, z: 8.85, rx: 4.2, rz: 2.4, height: 0.81 },
  { x: 7.85, z: -8.2, rx: 3.4, rz: 3.05, height: 1.05 },
  { x: -9.1, z: -8.45, rx: 2.15, rz: 2.75, height: 0.68 },
]

// Cada trecho é uma linha central; o terreno pinta as bordas da trilha.
const paths = [
  [
    [-6.45, -1.5],
    [-6.55, -0.29],
    [-6.4, 0.5],
    [-6.8, 2.4],
    [-7.75, 3.5],
    [-8.4, 5.5],
    [-7.75, 7.9],
    [-5.5, 8.7],
    [-2.2, 8.1],
    [0.25, 8.5],
    [2.5, 8.7],
    [5.1, 7.75],
    [6.55, 6.9],
  ],
  [
    [6.1, -1.5],
    [5.8, -0.25],
    [6.3, 1.1],
    [6.2, 1.75],
  ],
  [
    [-2.85, -5.1],
    [-2.6, -6.25],
    [-1.25, -7.2],
    [-1.12, -8.35],
  ],
  [
    [6.35, -5.1],
    [6.3, -6.4],
    [7.7, -8.15],
    [9.35, -8.5],
  ],
]

export function pathDistance(x: number, z: number) {
  let best = Infinity
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1]
      const dx = path[i][0] - ax,
        dz = path[i][1] - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2)
    }
  }
  return Math.sqrt(best)
}
