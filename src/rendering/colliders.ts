import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder.js'
import type { Scene } from '@babylonjs/core/scene.js'
import { mapCenterX, mapCenterZ, mapDepth, mapWidth } from '../world/layout.ts'
import { playerRadius, type Obstacle } from '../world/movement.ts'
import type { Rock } from '../world/surfaces.ts'
import { groundHeight } from '../world/terrain.ts'
import type { createWorldActions } from '../world/actions.ts'
import { platforms, ladders } from '../world/traversal.ts'
import { container } from '../world/layout.ts'
import type { Interaction } from '../world/interactions.ts'
import type { LinesMesh } from '@babylonjs/core/Meshes/linesMesh.js'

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

export function createColliderView(
  scene: Scene,
  obstacles: Obstacle[],
  steps: Rock[],
  actions?: ReturnType<typeof createWorldActions>,
  resourcePoints = true,
) {
  function draw(name: string, lines: Vector3[][], color: string) {
    const mesh = CreateLineSystem(name, { lines }, scene)
    mesh.color = Color3.FromHexString(color)
    mesh.isPickable = false
    // Segundo grupo para enxergar as bases mesmo sob a geometria opaca.
    mesh.renderingGroupId = 1
    return mesh
  }
  const doors = (actions?.doorways ?? []).flatMap(({ door, area }) =>
    door.leaves.flatMap(({ points }) =>
      points.map((o) => ({
        o,
        y: area.y,
        mesh: draw('door-radius', [outline({ ...o, x: 0, z: 0 }, true)], '#ff407a'),
      })),
    ),
  )
  const moving = new Set<Obstacle>(doors.map(({ o }) => o))
  const areas = new Map<Interaction, LinesMesh>()
  const normal = Color3.FromHexString('#71aaff'),
    selected = Color3.FromHexString('#68ff75')
  const solids = obstacles.filter((o) => !moving.has(o)).map((o) => outline(o))
  solids.push(outline({ x: mapCenterX, z: mapCenterZ, width: mapWidth, depth: mapDepth }))
  const world = draw('solids', solids, '#ff407a')
  const levels = draw(
    'navigation-levels',
    [
      outline(container, true).map((p) => new Vector3(p.x, 0.02, p.z)),
      ...Object.values(platforms).flatMap((deck) =>
        [deck, ...deck.solids].map((shape) =>
          outline(shape, true).map((p) => new Vector3(p.x, deck.y, p.z)),
        ),
      ),
      ...Object.entries(ladders).map(([id, { bottom, top }]) => {
        const y = platforms[id as keyof typeof platforms].y
        return [
          new Vector3(bottom.x, groundHeight(bottom.x, bottom.z), bottom.z),
          new Vector3(bottom.x, y, bottom.z),
          new Vector3(top.x, y, top.z),
        ]
      }),
    ],
    '#72f4ad',
  )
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
  return (visible: boolean, position: Vector3, showAreas = false) => {
    for (const { mesh, o, y } of doors) {
      mesh.isVisible = visible
      if (visible) mesh.position.set(o.x, y ?? groundHeight(o.x, o.z), o.z)
    }
    const objects = actions?.interactions.objects
    for (const [object, mesh] of areas) {
      if (objects?.get(object.id) === object) continue
      mesh.dispose()
      areas.delete(object)
    }
    if (showAreas)
      for (const object of objects?.values() ?? []) {
        if (
          !resourcePoints &&
          (object.id.startsWith('resource-') || actions?.resources.containers.has(object.id))
        )
          continue
        if (areas.has(object)) continue
        areas.set(
          object,
          draw(
            object.id + '-range',
            object.areas.map((area) =>
              outline(area).map((p) => new Vector3(p.x, area.y ?? p.y, p.z)),
            ),
            '#71aaff',
          ),
        )
      }
    for (const [object, mesh] of areas) {
      mesh.isVisible = showAreas && object.available()
      mesh.color = object === actions?.interactions.selected ? selected : normal
    }
    world.isVisible = supports.isVisible = player.isVisible = visible
    levels.isVisible = visible
    if (visible) player.position.copyFrom(position)
  }
}
