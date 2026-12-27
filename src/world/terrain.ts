import {
  asphaltHalfWidth,
  edge,
  hills,
  mapBounds,
  mapDepth,
  mapWidth,
  roadZ,
  shoreDistance,
  shoulderHalfWidth,
  waterY,
} from './layout.ts'

const step = 0.25
export const cells = mapDepth / step
export const cellsX = mapWidth / step
export const columns = cellsX + 1
export const gridX = (i: number) => i * step + mapBounds.minX
// Alinha os vértices à pista e aos acostamentos originais.
export function gridZ(i: number) {
  const z = i * step - edge
  if (z === -5.25) return roadZ - shoulderHalfWidth
  if (z === -5) return roadZ - asphaltHalfWidth
  if (z === -1.5) return roadZ + shoulderHalfWidth
  return z
}

function elevation(x: number, z: number) {
  const road = Math.abs(z - roadZ)
  if (road <= asphaltHalfWidth + 1e-6) return 0.0765
  if (road <= shoulderHalfWidth + 1e-6) return 0.0295
  const distance = shoreDistance(x, z)
  if (distance < 0.4) return Math.min(0.005, waterY + Math.max(-0.12, distance * 0.21))
  let y = 0.005
  for (const hill of hills) {
    const r = Math.hypot((x - hill.x) / hill.rx, (z - hill.z) / hill.rz)
    if (r < 1) y += hill.height * (1 - r * r * (3 - 2 * r))
  }
  return y
}

// Esta tabela é compartilhada pela malha e pela simulação. Não há raycasts por quadro.
export const heights = Float32Array.from({ length: columns * (cells + 1) }, (_, i) =>
  elevation(gridX(i % columns), gridZ(Math.floor(i / columns))),
)

export function groundHeight(x: number, z: number) {
  const u = Math.min(cellsX, Math.max(0, (x - mapBounds.minX) / step))
  const col = Math.min(cellsX - 1, Math.floor(u))
  const clampedZ = Math.min(mapBounds.maxZ, Math.max(mapBounds.minZ, z))
  let row = Math.min(cells - 1, Math.floor((clampedZ + edge) / step))
  if (clampedZ < gridZ(row)) row--
  const a = row * columns + col
  const b = a + 1,
    c = a + columns,
    d = c + 1
  const fx = u - col
  const fz = (clampedZ - gridZ(row)) / (gridZ(row + 1) - gridZ(row))
  // Mesma diagonal B–C usada nos dois triângulos da célula.
  if (fx + fz <= 1)
    return heights[a] + fx * (heights[b] - heights[a]) + fz * (heights[c] - heights[a])
  return heights[d] + (1 - fx) * (heights[c] - heights[d]) + (1 - fz) * (heights[b] - heights[d])
}
