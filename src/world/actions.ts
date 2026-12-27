import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { containerLatch, createDoors, createHingedDoors, entrance } from '../entities/container.ts'
import type { createTruckView } from '../entities/truck.ts'
import {
  chapterSites,
  container,
  fuelTank,
  house,
  lake,
  truckPosition,
  workbench,
  workshop,
} from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions, type Area, type InteractionGesture } from './interactions.ts'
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
import { TruckRecovery, truckAccess, truckParts } from './truck.ts'
import { ChapterProgress, type ChapterFact } from './chapterProgress.ts'

const campaignDiscoveries: Partial<Record<ItemId, readonly [ChapterFact, string]>> = {
  'truck-key': ['key-found', 'Encontrou a chave da caminhonete.'],
  'car-battery': ['battery-found', 'Encontrou uma bateria na bancada.'],
  'empty-fuel-can': ['fuel-can-found', 'Encontrou um galão vazio na prateleira.'],
}

export function createWorldActions(
  obstacles: Obstacle[],
  batches: Batch[],
  water: Mesh,
  steps: Rock[],
  pack: Inventory,
  createResourceMesh: (resource: LooseResource) => Mesh,
  feedback: (success: boolean) => void,
  truckView: ReturnType<typeof createTruckView>,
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
  const truck = new TruckRecovery()
  const chapter = new ChapterProgress()
  const grounded = () => !traversal.platform && !traversal.passage && truck.cabin === 'outside'
  const onTower = () => traversal.platform === 'tower' && !traversal.passage
  const containerLock = new ToolLock('crowbar')
  const houseLock = new ToolLock('crowbar')
  const driverDoor = createHingedDoors(obstacles, [
    {
      mesh: meshByName('truck-door-driver'),
      x: truckPosition.x + truckParts.driverHinge.x,
      z: truckPosition.z + truckParts.driverHinge.z,
      dx: -1,
      dz: 0,
      sign: -1,
      length: 1.14,
    },
  ])
  const driverArea = { x: truckAccess.door.x, z: truckAccess.door.z, radius: 1.24 }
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
    {
      id: 'truck-driver-door',
      name: 'porta do motorista',
      door: driverDoor,
      area: driverArea,
      onLevel: grounded,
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
        : object === 'truck'
          ? ({ x, z }) => z >= truckAccess.door.z || Math.abs(x - truckAccess.step.x) > 0.42
          : undefined,
      duration: () => (storage.discovered ? 0 : 2),
      gesture: 'search',
      execute: () => {
        opened = resources.discover(id)
        const item = storage.campaignItem
        const discovery = item && storage.inventory.quantity(item) && campaignDiscoveries[item]
        if (discovery) {
          const [fact, message] = discovery
          if (chapter.record(fact)) return message
        }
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
          if (made && recipe.output.id === 'crowbar') chapter.record('crowbar-made')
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
      const filled = pack.replaceHeldOne('empty-bottle', 'water-bottle')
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
    if (door === driverDoor) continue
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
        chapter.record(lock.state === containerLock ? 'container-opened' : 'house-opened')
        return lock.released
      },
    })
  }

  highlights.set('truck-driver-door', [meshByName('truck-door-driver')])
  interactions.register({
    id: 'truck-driver-door',
    areas: [driverArea],
    available: grounded,
    reachable: ({ z }) => z < truckAccess.door.z,
    label: () => {
      if (driverDoor.moving) return driverDoor.open ? 'Abrindo porta' : 'Fechando porta'
      return driverDoor.open ? 'Entrar na cabine' : 'Abrir porta do motorista'
    },
    execute: (position) => {
      if (driverDoor.moving) return 'Afaste-se se estiver no caminho da porta.'
      if (!driverDoor.open) {
        driverDoor.toggle()
        return
      }
      const step = truckAccess.step
      if (!traversal.canWalkGround(position, step))
        return 'A passagem para a cabine está bloqueada.'
      truck.enter(
        { x: position.x, y: traversal.groundY(position), z: position.z },
        traversal.groundY(step),
      )
    },
    secondary: {
      available: () => driverDoor.open && !driverDoor.moving,
      label: () => 'Fechar porta do motorista',
      execute: () => driverDoor.toggle(),
    },
  })
  highlights.set('truck-ignition', [meshByName('truck-ignition')])
  interactions.register({
    id: 'truck-ignition',
    areas: [{ ...truckAccess.seat, radius: 0.3 }],
    available: () => truck.cabin === 'seated' && !truck.engineRunning,
    label: () => 'Tentar dar partida',
    execute: () => {
      chapter.record('truck-inspected')
      if (truck.startEngine(pack)) {
        if (driverDoor.open) driverDoor.toggle()
        return 'Motor ligado.'
      }
      return truck.diagnose(pack)
    },
    secondary: {
      label: () => 'Sair da cabine',
      execute: () => {
        const step = truckAccess.step
        if (!traversal.canWalkGround(step, step)) return 'Não há espaço para sair da cabine.'
        truck.exit(traversal.groundY(step))
      },
    },
  })

  function vehicleService(service: {
    id: string
    area: Area
    face: { x: number; z: number }
    mesh: string
    required: ItemId
    prompt: string
    message: string
    gesture: InteractionGesture
    ready?: () => boolean
    apply: () => boolean
  }) {
    const { id, area, face, mesh, required, prompt, message, gesture, ready, apply } = service
    const hasItem = () => pack.quantity(required) > 0
    const missing = `Necessário na mochila: ${catalog[required].name.toLocaleLowerCase('pt-BR')}.`
    highlights.set(id, [meshByName(mesh)])
    interactions.register({
      id,
      areas: [area],
      face,
      available: () => grounded() && (ready?.() ?? true),
      label: () => (hasItem() ? prompt : missing),
      duration: () => (hasItem() ? 2.4 : 0),
      gesture,
      canContinue: hasItem,
      execute: () => {
        if (!hasItem()) {
          feedback(false)
          return missing
        }
        const success = apply()
        feedback(success)
        return success ? message : 'Não foi possível concluir.'
      },
    })
  }

  vehicleService({
    id: 'truck-battery',
    area: { ...truckAccess.battery, radius: 0.47 },
    face: {
      x: truckPosition.x + truckParts.batteryBay.x,
      z: truckPosition.z + truckParts.batteryBay.z,
    },
    mesh: 'truck-battery-tray',
    required: 'car-battery',
    prompt: 'Instalar bateria',
    message: 'Bateria instalada.',
    gesture: 'install-battery',
    ready: () => !truck.batteryInstalled,
    apply: () => {
      if (!truck.installBattery(pack)) return false
      truckView.setBatteryInstalled(true)
      return true
    },
  })
  vehicleService({
    id: 'station-fuel',
    area: chapterSites['station-fuel'],
    face: { x: fuelTank.x + 0.42, z: fuelTank.z },
    mesh: 'fuel-reservoir',
    required: 'empty-fuel-can',
    prompt: 'Encher galão com combustível',
    message: 'Galão abastecido.',
    gesture: 'fill-fuel-can',
    apply: () => pack.replaceHeldOne('empty-fuel-can', 'filled-fuel-can'),
  })
  vehicleService({
    id: 'truck-fuel',
    area: { ...truckAccess.fuel, radius: 0.49 },
    face: {
      x: truckPosition.x + truckParts.fuelHinge.x,
      z: truckPosition.z + truckParts.fuelHinge.z,
    },
    mesh: 'truck-fuel-flap',
    required: 'filled-fuel-can',
    prompt: 'Abastecer caminhonete',
    message: 'Caminhonete abastecida. Galão vazio devolvido.',
    gesture: 'refuel-truck',
    ready: () => !truck.fueled,
    apply: () => truck.refuel(pack),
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
    truck.reset()
    chapter.reset()
    truckView.reset()
    restoreResources(false)
  }
  syncResources()
  return {
    interactions,
    highlights,
    doors,
    doorways,
    traversal,
    truck,
    chapter,
    driverDoor,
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
      if (truck.cabin !== 'outside') return 0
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
      if (truck.cabin !== 'outside') return false
      const point = traversal.dropPosition(position, yaw)
      if (!point || !resources.place(item, quantity, point)) return false
      syncResources()
      return true
    },
  }
}
