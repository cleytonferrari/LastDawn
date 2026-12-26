import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { createDoors, entrance } from '../entities/container.ts'
import { crates, lake } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions } from './interactions.ts'
import { Traversal, ladders, platforms, vaults } from './traversal.ts'
import type { Rock } from './surfaces.ts'

export function createWorldActions(
  obstacles: Obstacle[],
  batches: Batch[],
  water: Mesh,
  steps: Rock[],
) {
  const meshByName = (name: string) => batches.find((b) => b.mesh.name === name)!.mesh
  const doors = createDoors(obstacles, meshByName)
  const interactions = new Interactions()
  const searched = new Set<string>()
  const highlights = new Map<string, Mesh[]>()
  const traversal = new Traversal(obstacles, steps)
  const grounded = () => !traversal.platform && !traversal.passage
  for (const id of ['tower', 'container'] as const) {
    for (const endpoint of ['bottom', 'top'] as const) {
      const up = endpoint === 'bottom'
      const key = `${id}-${endpoint}`
      highlights.set(key, [meshByName(`${id}-ladder`)])
      interactions.register({
        id: key,
        areas: [{ ...ladders[id][endpoint], radius: 0.62, y: up ? undefined : platforms[id].y }],
        available: () => (up ? grounded() : !traversal.passage && traversal.platform === id),
        label: () => (up ? 'Subir escada' : 'Descer escada'),
        execute: () => traversal.startClimb(id),
      })
    }
  }
  for (const target of ['crate-road', 'barrier'] as const) {
    const crate = target === 'crate-road'
    vaults[target].ends.forEach((point, end) => {
      const id = crate ? `vault-${end}` : `barrier-vault-${end}`
      highlights.set(id, [meshByName(target)])
      interactions.register({
        id,
        areas: [{ ...point, radius: 0.44 }],
        available: () => grounded() && (!crate || searched.has(target)),
        label: () => (crate ? 'Transpor caixa' : 'Transpor barreira'),
        execute: () => traversal.startVault(end, target),
      })
    })
  }
  for (const { id, x, z } of crates) {
    highlights.set(id, [meshByName(id)])
    interactions.register({
      id,
      areas: [{ x, z, radius: 1.32 }],
      label: () => 'Revistar caixa',
      available: () => grounded() && !searched.has(id),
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
    available: grounded,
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
    available: () => grounded() && !doors.moving,
    execute: () => doors.toggle(),
  })
  function reset() {
    interactions.reset()
    searched.clear()
    doors.reset()
    traversal.reset()
  }
  return { interactions, highlights, doors, searched, traversal, reset }
}
