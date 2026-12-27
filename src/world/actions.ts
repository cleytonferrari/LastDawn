import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { containerLatch, createDoors, createHingedDoors, entrance } from '../entities/container.ts'
import { chapterSites, container, house, lake, workbench, workshop } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions, type Area } from './interactions.ts'
import { Traversal, ladders, platforms, vaults } from './traversal.ts'
import type { Rock } from './surfaces.ts'
import type { Inventory } from '../items/inventory.ts'
import { catalog, type ItemId } from '../items/catalog.ts'
import { craftBlocker, recipes, type RecipeId } from '../items/crafting.ts'
import { WorldResources, type LooseResource, type Storage } from './resources.ts'
import {
  houseDoor,
  houseFloor,
  houseLatch,
  roomDoorWidth,
  towerCabin,
  towerDoor,
} from './roomLayout.ts'
import { ToolLock } from './toolLock.ts'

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
  let craftingRequested = false
  const grounded = () => !traversal.platform && !traversal.passage
  const onTower = () => traversal.platform === 'tower' && !traversal.passage
  const containerLock = new ToolLock('crowbar')
  const houseLock = new ToolLock('crowbar')
  function singleDoor(target: string, area: Area, solids: Obstacle[]) {
    return createHingedDoors(solids, [
      {
        mesh: meshByName(target),
        x: area.x - roomDoorWidth / 2,
        z: area.z,
        dx: 1,
        dz: 0,
        sign: -1,
      },
    ])
  }
  const doorways: {
    id: string
    name: string
    door: ReturnType<typeof createHingedDoors>
    area: Area
    onLevel: () => boolean
    lock?: {
      state: ToolLock
      point: { x: number; y: number; z: number }
      blocked: string
      prompt: string
      released: string
    }
  }[] = [
    {
      id: 'container',
      name: 'contêiner',
      door: doors,
      area: entrance,
      onLevel: grounded,
      lock: {
        state: containerLock,
        point: containerLatch,
        blocked: 'Contêiner trancado',
        prompt: 'Romper cadeado',
        released: 'Cadeado rompido.',
      },
    },
    {
      id: 'tower-access',
      name: 'cabine',
      door: singleDoor('tower-access-door', towerDoor, traversal.towerSolids),
      area: { ...towerDoor, y: platforms.tower.y },
      onLevel: onTower,
    },
    {
      id: 'house-entry',
      name: 'porta da casa',
      door: singleDoor('house-entry-door', houseDoor, obstacles),
      area: { ...houseDoor, y: houseFloor },
      onLevel: grounded,
      lock: {
        state: houseLock,
        point: houseLatch,
        blocked: 'Porta da casa trancada',
        prompt: 'Forçar porta da casa',
        released: 'Porta da casa destrancada.',
      },
    },
  ]
  const lockDetails = [
    {
      state: containerLock,
      leaf: meshByName('door--1'),
      mesh: meshByName('container-padlock-locked'),
      locked: true,
    },
    {
      state: containerLock,
      leaf: meshByName('door--1'),
      mesh: meshByName('container-padlock-broken'),
      locked: false,
    },
    {
      state: houseLock,
      leaf: meshByName('house-entry-door'),
      mesh: meshByName('house-latch-damaged'),
      locked: false,
    },
  ]
  for (const { mesh, leaf } of lockDetails) {
    mesh.unfreezeWorldMatrix()
    mesh.parent = leaf
  }
  function syncLocks() {
    for (const { state, leaf, mesh, locked } of lockDetails) {
      const visible = state.locked === locked
      if (mesh.isEnabled() !== visible) mesh.setEnabled(visible)
      if (!visible) continue
      mesh.visibility = leaf.visibility
      mesh.material = leaf.material
    }
  }
  syncLocks()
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
    const { id, object, name, areas, interior } = storage
    highlights.set(
      id,
      object === 'truck'
        ? batches.filter(({ mesh }) => mesh.name.startsWith('truck-')).map(({ mesh }) => mesh)
        : [meshByName(object)],
    )
    interactions.register({
      id,
      areas,
      label: () =>
        `${storage.discovered ? 'Abrir' : 'Revistar'} ${name.toLocaleLowerCase('pt-BR')}`,
      available: () =>
        (interior === 'tower' ? onTower() : grounded()) &&
        (interior !== 'container' || (!containerLock.locked && doors.open && !doors.moving)) &&
        (interior !== 'house' || !houseLock.locked),
      reachable: interior
        ? (p) => {
            const room =
              interior === 'tower' ? towerCabin : interior === 'house' ? house : container
            return (
              Math.abs(p.x - room.x) < room.width / 2 &&
              Math.abs(p.z - room.z) < room.depth / 2 - 0.1
            )
          }
        : undefined,
      duration: () => (storage.discovered ? 0 : 2),
      gesture: 'search',
      execute: () => {
        opened = resources.discover(id)
      },
    })
  }
  const benchId = 'workshop-bench'
  highlights.set(benchId, [meshByName(benchId)])
  interactions.register({
    id: benchId,
    areas: [{ ...chapterSites[benchId], z: workbench.z - workbench.depth / 2 }],
    available: grounded,
    reachable: ({ x, z }) =>
      Math.abs(x - workshop.x) < workshop.width / 2 &&
      z > workshop.z - workshop.depth / 2 &&
      z < workbench.z,
    label: () => 'Usar bancada de manutenção',
    execute: () => {
      craftingRequested = true
    },
  })
  function startCraft(id: RecipeId, position: { x: number; z: number }, yaw: number) {
    if (!Object.hasOwn(recipes, id)) return 'Receita indisponível.'
    const recipe = recipes[id]
    const blocker = craftBlocker(pack, recipe)
    if (blocker) return blocker
    const started = interactions.start(
      benchId,
      {
        label: () => `Fabricando: ${recipe.name.toLocaleLowerCase('pt-BR')}`,
        duration: recipe.duration,
        gesture: 'craft',
        execute: () => {
          const blocker = craftBlocker(pack, recipe)
          const made = !blocker && pack.exchange(recipe.materials, recipe.output)
          feedback(made)
          return made
            ? `${catalog[recipe.output.id].name} +${recipe.output.quantity}`
            : (blocker ?? 'Fabricação interrompida.')
        },
      },
      position,
      yaw,
    )
    if (!started) return 'Aproxime-se da bancada de manutenção.'
  }

  highlights.set('lake', [water])
  interactions.register({
    id: 'lake',
    areas: lake.map(({ x, z, radius }) => ({ x, z, radius: radius + 0.94 })),
    label: () => (pack.quantity('empty-bottle') ? 'Encher garrafa' : 'É preciso uma garrafa vazia'),
    available: grounded,
    duration: () => (pack.quantity('empty-bottle') ? 2 : 0),
    gesture: 'fill-bottle',
    execute: () => {
      const hasBottle = pack.quantity('empty-bottle') > 0
      const hadEquippedBottle = pack.equipped === 'empty-bottle'
      const quick = pack.selectedQuickSlot
      const followBottle = pack.quick(quick)?.id === 'empty-bottle'
      const filled = pack.replaceOne('empty-bottle', 'water-bottle')
      if (filled && hadEquippedBottle) {
        pack.equip('water-bottle')
        if (followBottle) pack.link(quick, 'water-bottle')
      }
      feedback(filled)
      return filled
        ? 'Garrafa preenchida'
        : hasBottle
          ? 'Mochila cheia'
          : 'É preciso uma garrafa vazia'
    },
    secondary: {
      label: () => (pack.equipped === 'water-bottle' ? 'Beber da garrafa' : 'Beber do lago'),
      duration: 2,
      gesture: 'drink-water',
      execute: () =>
        pack.equipped === 'water-bottle' ? 'Você bebeu da garrafa.' : 'Você bebeu do lago.',
    },
  })
  for (const { id, name, door, area, onLevel, lock } of doorways) {
    const details = lockDetails.filter(({ state }) => state === lock?.state)
    highlights.set(id, [
      ...door.leaves.map((leaf) => leaf.mesh),
      ...details.map(({ mesh }) => mesh),
    ])
    const tool = lock && catalog[lock.state.tool].name.toLocaleLowerCase('pt-BR')
    interactions.register({
      id,
      areas: [area],
      face: lock?.point,
      label: () => {
        if (lock?.state.locked)
          return lock.state.canUnlock(pack.equipped) ? lock.prompt : lock.blocked
        return `${door.open ? 'Fechar' : 'Abrir'} ${name}`
      },
      available: () => onLevel() && !door.moving,
      reachable: (p) =>
        !lock?.state.locked || Math.hypot(p.x - lock.point.x, p.z - lock.point.z) <= 0.91,
      duration: () => (lock?.state.canUnlock(pack.equipped) ? 2 : 0),
      gesture: lock ? 'pry' : undefined,
      canContinue: lock && (() => lock.state.canUnlock(pack.equipped)),
      execute: () => {
        if (!lock?.state.locked) {
          door.toggle()
          return
        }
        if (!lock.state.unlock(pack.equipped))
          return pack.quantity(lock.state.tool)
            ? `Equipe o ${tool} para abrir.`
            : `Trancado. É preciso um ${tool}.`
        syncLocks()
        door.toggle()
        return lock.released
      },
    })
  }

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

  function restoreResources(preserveCampaign: boolean) {
    interactions.reset()
    opened = undefined
    craftingRequested = false
    // IDs iniciais voltam a ser usados; recrie os vínculos com os novos registros.
    for (const id of resourceMeshes.keys()) {
      resourceMeshes.get(id)!.dispose()
      interactions.objects.delete(id)
      highlights.delete(id)
    }
    resourceMeshes.clear()
    resources.reset(undefined, preserveCampaign)
    syncResources()
  }
  function reset() {
    for (const { door, lock } of doorways) {
      door.reset()
      lock?.state.reset()
    }
    syncLocks()
    traversal.reset()
    restoreResources(false)
  }
  syncResources()
  return {
    interactions,
    highlights,
    doors,
    doorways,
    traversal,
    resources,
    reset,
    syncLocks,
    restoreResources: () => restoreResources(true),
    startCraft,
    takeCraftingRequest() {
      const requested = craftingRequested
      craftingRequested = false
      return requested
    },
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
