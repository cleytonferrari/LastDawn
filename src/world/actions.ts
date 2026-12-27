import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { createDoors, entrance } from '../entities/container.ts'
import { container, lake } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions } from './interactions.ts'
import { Traversal, ladders, platforms, vaults } from './traversal.ts'
import type { Rock } from './surfaces.ts'
import type { Inventory } from '../items/inventory.ts'
import { catalog, type ItemId } from '../items/catalog.ts'
import { WorldResources, type LooseResource, type Storage } from './resources.ts'

export function createWorldActions(
  obstacles: Obstacle[],
  batches: Batch[],
  water: Mesh,
  steps: Rock[],
  pack: Inventory,
  createResourceMesh: (resource: LooseResource) => Mesh,
  feedback: (success: boolean) => void,
) {
  const meshByName = (name: string) => batches.find((b) => b.mesh.name === name)!.mesh
  const doors = createDoors(obstacles, meshByName)
  const interactions = new Interactions()
  const highlights = new Map<string, Mesh[]>()
  const traversal = new Traversal(obstacles, steps)
  const resources = new WorldResources((point) => traversal.resourcePosition(point))
  const resourceMeshes = new Map<string, Mesh>()
  let opened: Storage | undefined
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
        available: () => grounded() && (!crate || !!resources.containers.get(target)?.discovered),
        label: () => (crate ? 'Transpor caixa' : 'Transpor barreira'),
        execute: () => traversal.startVault(end, target),
      })
    })
  }
  for (const storage of resources.containers.values()) {
    const { id, object, name, areas } = storage
    const inside = id === 'container-storage'
    highlights.set(id, [meshByName(object)])
    interactions.register({
      id,
      areas,
      label: () =>
        `${storage.discovered ? 'Abrir' : 'Revistar'} ${name.toLocaleLowerCase('pt-BR')}`,
      available: () => grounded() && (!inside || (doors.open && !doors.moving)),
      reachable: inside
        ? (p) =>
            Math.abs(p.x - container.x) < container.width / 2 &&
            Math.abs(p.z - container.z) < container.depth / 2 - 0.1
        : undefined,
      duration: () => (storage.discovered ? 0 : 2),
      gesture: 'search',
      execute: () => {
        opened = resources.discover(id)
      },
    })
  }
  highlights.set('lake', [water])
  interactions.register({
    id: 'lake',
    areas: lake.map(({ x, z, radius }) => ({ x, z, radius: radius + 0.94 })),
    label: () => (pack.quantity('empty-bottle') ? 'Encher garrafa' : 'É preciso uma garrafa vazia'),
    available: grounded,
    duration: () => (pack.quantity('empty-bottle') ? 2 : 0),
    gesture: 'water',
    execute: () => {
      const hasBottle = pack.quantity('empty-bottle') > 0
      const filled = pack.replaceOne('empty-bottle', 'water-bottle')
      feedback(filled)
      return filled
        ? 'Garrafa preenchida'
        : hasBottle
          ? 'Mochila cheia'
          : 'É preciso uma garrafa vazia'
    },
    secondary: {
      label: () => 'Beber do lago',
      duration: 2,
      gesture: 'water',
      execute: () => 'Você bebeu do lago.',
    },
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

  function syncResources() {
    for (const [id, mesh] of resourceMeshes) {
      if (resources.loose.has(id)) continue
      mesh.dispose()
      resourceMeshes.delete(id)
      interactions.objects.delete(id)
      highlights.delete(id)
    }
    for (const resource of resources.loose.values()) {
      const { id, item, position } = resource
      if (resourceMeshes.has(id)) continue
      const mesh = createResourceMesh(resource)
      resourceMeshes.set(id, mesh)
      highlights.set(id, [mesh])
      interactions.register({
        id,
        areas: [{ ...position, radius: 0.86 }],
        label: () => `Recolher ${catalog[item].name.toLocaleLowerCase('pt-BR')}`,
        available: () => !traversal.passage,
        reachable: (from) => traversal.canReachResource(from, position),
        duration: 0.55,
        gesture: 'search',
        execute: () => {
          const added = resources.collect(id, pack)
          syncResources()
          feedback(added > 0)
          const full = resources.loose.has(id)
          return added
            ? `${catalog[item].name} +${added}${full ? ' · Mochila cheia' : ''}`
            : 'Mochila cheia'
        },
      })
    }
  }

  function restoreResources() {
    interactions.reset()
    opened = undefined
    // IDs iniciais voltam a ser usados; recrie os vínculos com os novos registros.
    for (const id of resourceMeshes.keys()) {
      resourceMeshes.get(id)!.dispose()
      interactions.objects.delete(id)
      highlights.delete(id)
    }
    resourceMeshes.clear()
    resources.reset()
    syncResources()
  }
  function reset() {
    doors.reset()
    traversal.reset()
    restoreResources()
  }
  syncResources()
  return {
    interactions,
    highlights,
    doors,
    traversal,
    resources,
    reset,
    restoreResources,
    takeOpened() {
      const storage = opened
      opened = undefined
      return storage
    },
    discard(index: number, quantity: number, position: { x: number; z: number }, yaw: number) {
      const removed = resources.discard(
        pack,
        index,
        quantity,
        traversal.dropPosition(position, yaw),
      )
      if (removed) syncResources()
      return removed
    },
    spawn(item: ItemId, quantity: number, position: { x: number; z: number }, yaw: number) {
      const point = traversal.dropPosition(position, yaw)
      if (!point || !resources.place(item, quantity, point)) return false
      syncResources()
      return true
    },
  }
}
