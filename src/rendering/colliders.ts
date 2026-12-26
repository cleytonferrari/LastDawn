import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder.js'
import type { Scene } from '@babylonjs/core/scene.js'
import { edge } from '../world/layout.ts'
import { playerRadius, type Obstacle } from '../world/movement.ts'
import type { Rock } from '../world/surfaces.ts'
import { groundHeight } from '../world/terrain.ts'

function outline(shape: Obstacle, local = false) {
  const points: Vector3[] = []
  function point(x: number, z: number) {
    points.push(new Vector3(x, local ? 0 : groundHeight(x, z), z))
  }
  const { x, z } = shape
  if ('radius' in shape) {
    for (let i = 0; i < 48; i++) {
      const angle = (i * Math.PI) / 24
      point(x + shape.radius * Math.cos(angle), z + shape.radius * Math.sin(angle))
    }
  } else {
    const w = shape.width / 2,
      d = shape.depth / 2
    for (const s of [-1, 1]) {
      point(x + s * w, z + s * d)
      point(x - s * w, z + s * d)
    }
  }
  points.push(points[0])
  return points
}

export function createColliderView(scene: Scene, obstacles: Obstacle[], steps: Rock[]) {
  function draw(name: string, lines: Vector3[][], color: string) {
    const mesh = CreateLineSystem(name, { lines }, scene)
    mesh.color = Color3.FromHexString(color)
    mesh.isPickable = false
    // Segundo grupo para enxergar as bases mesmo sob a geometria opaca.
    mesh.renderingGroupId = 1
    return mesh
  }
  const solids = obstacles.map((o) => outline(o))
  solids.push(outline({ x: 0, z: 0, width: edge * 2, depth: edge * 2 }))
  const world = draw('solids', solids, '#ff407a')
  const supports = draw(
    'steps',
    steps.map((o) => outline(o)),
    '#ffdb37',
  )
  const player = draw(
    'player-radius',
    [outline({ x: 0, z: 0, radius: playerRadius }, true)],
    '#00ffff',
  )
  return (visible: boolean, position: Vector3) => {
    world.isVisible = supports.isVisible = player.isVisible = visible
    if (visible) player.position.copyFrom(position)
  }
}
