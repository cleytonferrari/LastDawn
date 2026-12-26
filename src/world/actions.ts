import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { createDoors, entrance } from '../entities/container.ts'
import { crates, lake } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions } from './interactions.ts'

export function createWorldActions(obstacles: Obstacle[], batches: Batch[], water: Mesh) {
  const meshByName = (name: string) => batches.find((b) => b.mesh.name === name)!.mesh
  const doors = createDoors(obstacles, meshByName)
  const interactions = new Interactions()
  const searched = new Set<string>()
  const highlights = new Map<string, Mesh[]>()
  for (const { id, x, z } of crates) {
    highlights.set(id, [meshByName(id)])
    interactions.register({
      id,
      areas: [{ x, z, radius: 1.32 }],
      label: () => 'Revistar caixa',
      available: () => !searched.has(id),
      duration: 2,
      execute: () => {
        searched.add(id)
        return 'Caixa revistada.'
      },
    })
  }
  highlights.set('lake', [water])
  interactions.register({
    id: 'lake',
    areas: lake.map(({ x, z, radius }) => ({ x, z, radius: radius + 0.94 })),
    label: () => 'Coletar água',
    available: () => true,
    duration: 2,
    execute: () => 'Água coletada.',
  })
  highlights.set(
    'container',
    doors.leaves.map((leaf) => leaf.mesh),
  )
  interactions.register({
    id: 'container',
    areas: [entrance],
    label: () => (doors.open ? 'Fechar contêiner' : 'Abrir contêiner'),
    available: () => !doors.moving,
    execute: () => doors.toggle(),
  })
  function reset() {
    interactions.reset()
    searched.clear()
    doors.reset()
  }
  return { interactions, highlights, doors, searched, reset }
}
