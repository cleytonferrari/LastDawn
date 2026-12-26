import { edge } from './layout.ts'

type Point = { x: number; z: number }
export type Obstacle = Point & ({ radius: number } | { width: number; depth: number })

const radius = 0.31
const limit = edge - radius
export const walkSpeed = 2.35

// Resolve um eixo de cada vez para deslizar pelas laterais sem atravessar cantos.
function advance(position: Point, axis: 'x' | 'z', delta: number, obstacles: Obstacle[]) {
  if (!delta) return
  const other = axis === 'x' ? 'z' : 'x'
  let next = Math.max(-limit, Math.min(limit, position[axis] + delta))
  for (const obstacle of obstacles) {
    const round = 'radius' in obstacle
    const reach = round ? radius + obstacle.radius : radius
    const halfWidth = round ? 0 : obstacle.width / 2
    const halfDepth = round ? 0 : obstacle.depth / 2
    const side = axis === 'x' ? halfDepth : halfWidth
    const gap = Math.max(0, Math.abs(position[other] - obstacle[other]) - side)
    if (gap >= reach) continue
    const extent = (axis === 'x' ? halfWidth : halfDepth) + Math.sqrt(reach * reach - gap * gap)
    const contact = obstacle[axis] - Math.sign(delta) * extent
    if (delta > 0 && position[axis] <= contact + 1e-8) next = Math.min(next, contact)
    if (delta < 0 && position[axis] >= contact - 1e-8) next = Math.max(next, contact)
  }
  position[axis] = next
}

export function move(position: Point, direction: Point, seconds: number, obstacles: Obstacle[]) {
  if (!direction.x && !direction.z) return
  const distance = walkSpeed * seconds
  const steps = Math.max(1, Math.ceil(distance / 0.05))
  for (let i = 0; i < steps; i++) {
    advance(position, 'x', (direction.x * distance) / steps, obstacles)
    advance(position, 'z', (direction.z * distance) / steps, obstacles)
  }
}
