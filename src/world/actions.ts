import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { PointLight } from '@babylonjs/core/Lights/pointLight.js'
import { containerLatch, createDoors, createHingedDoors, entrance } from '../entities/container.ts'
import type { createTruckView } from '../entities/truck.ts'
import {
  bunker,
  bunkerBackpack,
  bunkerDoor,
  bunkerKeypad,
  campFire,
  chapterSites,
  container,
  crates,
  fuelPump,
  fuelTank,
  house,
  lake,
  serviceGate,
  serviceGateStand,
  slideLadder,
  truckPosition,
  truckTailgate,
  workbench,
  workshop,
  workshopPanel,
} from './layout.ts'
import type { Obstacle } from './movement.ts'
import { Interactions, type Area, type InteractionGesture } from './interactions.ts'
import { Traversal, ladders, platforms, vaults, type Overhead } from './traversal.ts'
import type { Rock } from './surfaces.ts'
import { backpackCapacity, type Inventory } from '../items/inventory.ts'
import { catalog, type ItemId } from '../items/catalog.ts'
import { craftBlocker, recipes, type RecipeId } from '../items/crafting.ts'
import { WorldResources, type LooseResource, type Storage } from './resources.ts'
import {
  boardPryTiming,
  houseBoards,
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
import { Survival } from './survival.ts'
import { fieldNotes, type StoryText } from './fieldNotes.ts'
import { crateWidth } from './contacts.ts'
import { playerRadius } from './movement.ts'

type BarricadeSound = 'board-strain' | 'board-release'

const campaignDiscoveries: Partial<Record<ItemId, readonly [ChapterFact, string]>> = {
  'truck-key': ['key-found', 'Encontrou a chave da caminhonete.'],
  'car-battery': ['battery-found', 'Encontrou uma bateria na bancada.'],
  'empty-fuel-can': ['fuel-can-found', 'Encontrou um galão vazio na prateleira.'],
  hammer: ['hammer-found', 'Encontrou um martelo no acampamento.'],
  'metal-bar': ['metal-bar-found', 'Encontrou uma barra de metal no veículo sucateado.'],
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
  barricadeSound: (effect: BarricadeSound, point: (typeof houseBoards)[number]) => void,
  overhead: Overhead[],
) {
  const meshByName = (name: string) => batches.find((b) => b.mesh.name === name)!.mesh
  const doors = createDoors(obstacles, meshByName)
  const interactions = new Interactions()
  const highlights = new Map<string, Mesh[]>()
  const traversal = new Traversal(obstacles, steps, overhead)
  const resources = new WorldResources((point) => traversal.resourcePosition(point))
  const resourceMeshes = new Map<string, Mesh>()
  let opened: Storage | undefined
  let craftingRequested = false
  let story: StoryText | undefined
  const truck = new TruckRecovery()
  const chapter = new ChapterProgress()
  const survival = new Survival()
  const grounded = () => !traversal.platform && !traversal.passage && truck.cabin === 'outside'
  const onTower = () => traversal.platform === 'tower' && !traversal.passage
  const containerLock = new ToolLock('crowbar')
  const houseLock = new ToolLock('crowbar')
  const boards = houseBoards.map((point) => {
    const mesh = meshByName(point.name)
    mesh.unfreezeWorldMatrix()
    mesh.setPivotPoint(new Vector3(point.x, point.y, point.z))
    return { mesh, point }
  })
  let boardsRemoved = 0
  let firstBoard = 0
  let boardWork = 0
  const driverDoor = createHingedDoors(obstacles, [
    {
      mesh: meshByName('truck-door-driver'),
      x: truckPosition.x + truckParts.driverHinge.x,
      z: truckPosition.z + truckParts.driverHinge.z,
      dx: -1,
      dz: 0,
      sign: 1,
      length: 1.14,
    },
  ])
  const driverArea = { x: truckAccess.door.x, z: truckAccess.door.z, radius: 1.24 }
  const serviceDoor = createHingedDoors(obstacles, [
    {
      mesh: meshByName('service-gate'),
      x: serviceGate.x - serviceGate.width / 2,
      z: serviceGate.z,
      dx: 1,
      dz: 0,
      sign: 1,
      length: serviceGate.width,
    },
  ])
  const bunkerLeaf = createHingedDoors(obstacles, [
    {
      mesh: meshByName('cave-bunker-door'),
      x: bunkerDoor.x - bunkerDoor.width / 2,
      z: bunkerDoor.z,
      dx: 1,
      dz: 0,
      sign: -1,
      length: bunkerDoor.width,
    },
  ])
  const bunkerStand = { x: bunkerDoor.x, z: bunkerDoor.z - 0.64, radius: 0.78 }
  const powerIndicators = ['workshop-power-lit', 'workshop-lamp-lit', 'fuel-pump-lit'].map(
    meshByName,
  )
  const workshopLight = new PointLight(
    'workshop-service-light',
    new Vector3(workbench.x, 2.03, workbench.z - 0.44),
    water.getScene(),
  )
  workshopLight.diffuse = Color3.FromHexString('#ffdb9d')
  workshopLight.specular = Color3.Black()
  workshopLight.range = 3.5
  workshopLight.intensity = 0.95
  workshopLight.includedOnlyMeshes = batches
    .map(({ mesh }) => mesh)
    .filter(({ name }) => /^workshop-(floor|bench|cabinet|wall-)/.test(name))
  let powered = false
  function setServicePower(on: boolean) {
    powered = on
    workshopLight.setEnabled(on)
    for (const mesh of powerIndicators) mesh.setEnabled(on)
  }
  setServicePower(false)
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
    face?: { x: number; z: number }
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
        blocked: 'Porta da casa barricada',
        prompt: 'Remover tábuas da porta',
        released: 'Tábuas removidas. Porta da casa liberada.',
      },
    },
    {
      id: 'truck-driver-door',
      name: 'porta do motorista',
      door: driverDoor,
      area: driverArea,
      onLevel: grounded,
    },
    {
      id: 'service-gate',
      name: 'portão de serviço',
      door: serviceDoor,
      area: serviceGateStand,
      face: serviceGate,
      onLevel: grounded,
    },
    {
      id: 'bunker-door',
      name: 'porta do bunker',
      door: bunkerLeaf,
      area: bunkerStand,
      face: bunkerDoor,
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
    for (const [index, { mesh }] of boards.entries()) {
      mesh.setEnabled(index >= boardsRemoved)
      const fall =
        index === boardsRemoved &&
        interactions.activeAction?.gesture === 'pry' &&
        interactions.selected?.id === 'house-entry'
          ? Math.max(0, (boardWork - index - boardPryTiming.release) / (1 - boardPryTiming.release))
          : 0
      mesh.position.set(0.22 * fall, -0.65 * fall ** 2, -0.3 * fall)
      mesh.rotation.set(-0.7 * fall, -0.36 * fall, -0.58 * fall)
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
  highlights.set('playground-slide', [meshByName('playground-slide')])
  interactions.register({
    id: 'playground-slide',
    areas: [{ ...slideLadder, radius: 0.62 }],
    available: grounded,
    align: () => ({ face: { x: slideLadder.x, z: slideLadder.z - 0.5 }, stand: slideLadder }),
    label: () => 'Subir e escorregar',
    execute: () => traversal.startSlide(),
  })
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
    const crate = crates.find((point) => point.id === id)
    highlights.set(
      id,
      object === 'truck'
        ? [meshByName('truck-bed'), meshByName('truck-bumper-rear')]
        : [meshByName(object)],
    )
    interactions.register({
      id,
      areas,
      align: (p, area) => {
        if (!crate) return { face: storage.face ?? area, stand: storage.stand }
        const dx = p.x - crate.x
        const dz = p.z - crate.z
        const alongX = Math.abs(dx) >= Math.abs(dz)
        const distance = crateWidth / 2 + playerRadius + 0.04
        return {
          face: crate,
          stand: {
            x: alongX ? crate.x + Math.sign(dx) * distance : crate.x,
            z: alongX ? crate.z : crate.z + Math.sign(dz) * distance,
          },
        }
      },
      label: () => {
        const target = name.toLocaleLowerCase('pt-BR')
        if (!storage.discovered) return `Revistar ${target}`
        return `Abrir ${target}${storage.inventory.occupied === 0 ? ' (sem itens)' : ''}`
      },
      available: () =>
        (interior === 'tower' ? onTower() : grounded()) &&
        (interior !== 'container' || (!containerLock.locked && doors.open && !doors.moving)) &&
        (interior !== 'house' || !houseLock.locked) &&
        (interior !== 'bunker' || (bunkerLeaf.open && !bunkerLeaf.moving)) &&
        (id !== 'shelter-supplies' || traversal.crouched),
      reachable: interior
        ? (p) => {
            const room = { tower: towerCabin, house, container, bunker }[interior]
            return (
              Math.abs(p.x - room.x) < room.width / 2 &&
              Math.abs(p.z - room.z) < room.depth / 2 - 0.1
            )
          }
        : object === 'truck'
          ? ({ x, z }) => x < truckTailgate.x && Math.abs(z - truckTailgate.z) <= 0.66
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
    align: () => ({ face: workbench, stand: chapterSites[benchId] }),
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
        gesture: id === 'improvised-crowbar' ? 'craft' : 'assemble',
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

  const canConsume = () => !traversal.passage && truck.cabin === 'outside'
  function useItem(item: ItemId, position: { x: number; z: number }, yaw: number) {
    if (!catalog[item].usable || !pack.quantity(item)) return 'Selecione um consumível na mochila.'
    if (!canConsume()) return 'Encontre um lugar firme fora da cabine.'
    if (item === 'canned-food' && survival.energy >= 100)
      return 'Você já está com energia suficiente.'
    if ((item === 'water-bottle' || item === 'treated-water') && survival.hydration >= 100)
      return 'Você já está bem hidratado.'
    const action =
      item === 'canned-food'
        ? {
            label: () => 'Comendo',
            duration: 2.2,
            gesture: 'eat' as const,
            heldItem: item,
            execute: () => {
              if (survival.energy >= 100) return 'Você já está com energia suficiente.'
              if (!pack.remove(item, 1)?.removed) return 'Não há alimento na mochila.'
              survival.eat(48)
              feedback(true)
              return 'Você comeu e recuperou energia.'
            },
          }
        : item === 'water-bottle' || item === 'treated-water'
          ? bottleAction(item, yaw)
          : undefined
    if (
      !action ||
      !interactions.startPersonal(
        { ...action, available: canConsume, canContinue: () => pack.quantity(item) > 0 },
        position,
      )
    )
      return 'Termine a ação atual primeiro.'
  }

  function bottleAction(item: 'water-bottle' | 'treated-water', yaw: number) {
    return {
      label: () => 'Beber da garrafa',
      duration: 2,
      gesture: 'drink-water' as const,
      heldItem: item,
      canContinue: () => pack.quantity(item) > 0,
      execute: (position: { x: number; z: number }) => {
        if (survival.hydration >= 100) return 'Você já está bem hidratado.'
        let leftOnGround = false
        if (!pack.replaceHeldOne(item, 'empty-bottle')) {
          const drop = traversal.dropPosition(position, yaw)
          if (!pack.quantity(item) || !drop || !resources.place('empty-bottle', 1, drop))
            return 'Libere espaço para a garrafa vazia.'
          pack.remove(item, 1)
          syncResources()
          leftOnGround = true
        }
        survival.drink(item === 'treated-water' ? 66 : 42)
        feedback(true)
        return leftOnGround
          ? 'Você bebeu. A garrafa vazia ficou no chão.'
          : 'Você bebeu da garrafa.'
      },
    }
  }

  highlights.set('lake', [water])
  interactions.register({
    id: 'lake',
    areas: lake.map(({ x, z, radius }) => ({ x, z, radius: radius + 0.94 })),
    label: () => (pack.quantity('water-filter') ? 'Encher com água tratada' : 'Encher garrafa'),
    align: (_p, area) => ({ face: area }),
    available: grounded,
    duration: () => (pack.quantity('empty-bottle') ? 2 : 0),
    gesture: 'fill-bottle',
    execute: () => {
      const hasBottle = pack.quantity('empty-bottle') > 0
      const treated = pack.quantity('water-filter') > 0
      const filled = pack.replaceHeldOne('empty-bottle', treated ? 'treated-water' : 'water-bottle')
      feedback(filled)
      return filled
        ? treated
          ? 'Garrafa preenchida com água tratada.'
          : 'Garrafa preenchida'
        : hasBottle
          ? 'Mochila cheia'
          : 'É preciso uma garrafa vazia'
    },
    get secondary() {
      const equipped = pack.equipped
      if (equipped === 'water-bottle' || equipped === 'treated-water')
        return bottleAction(equipped, 0)
      return {
        label: () => 'Beber do lago',
        duration: 2,
        gesture: 'drink-water' as const,
        execute: () => {
          if (survival.hydration >= 100) return 'Você já está bem hidratado.'
          survival.drink(24)
          return 'Você bebeu do lago.'
        },
      }
    },
  })
  const fireMesh = meshByName('camp-fire-lit')
  fireMesh.setEnabled(false)
  highlights.set('camp-fire', [meshByName('camp-fire-ring')])
  interactions.register({
    id: 'camp-fire',
    areas: [{ ...campFire, radius: 0.86 }],
    available: grounded,
    align: () => ({ face: campFire }),
    label: () => 'Aquecer-se na fogueira',
    duration: () =>
      pack.quantity('kindling') && survival.energy < 100 && survival.fireSeconds <= 0 ? 3 : 0,
    gesture: 'camp-rest',
    execute: () => {
      if (survival.fireSeconds > 0) return 'A fogueira ainda está acesa.'
      if (survival.energy >= 100) return 'Você já está com energia suficiente.'
      if (!pack.remove('kindling', 1)?.removed)
        return 'Prepare lenha na bancada para acender a fogueira.'
      survival.warmUp()
      fireMesh.setEnabled(true)
      feedback(true)
      return 'Você se aqueceu e recuperou energia.'
    },
  })
  for (const note of fieldNotes) {
    const inHouse = 'insideHouse' in note
    const inBunker = 'insideBunker' in note
    const room = inHouse ? house : inBunker ? bunker : undefined
    highlights.set(note.id, [meshByName(inHouse ? 'house-chest' : note.id)])
    interactions.register({
      id: note.id,
      areas: ['area' in note ? note.area : { ...note.stand, radius: 0.47 }],
      align: () => ({ face: note.point }),
      available: () =>
        grounded() &&
        (!inHouse || !houseLock.locked) &&
        (!inBunker || (bunkerLeaf.open && !bunkerLeaf.moving)),
      reachable: (p) =>
        room
          ? Math.abs(p.x - room.x) < room.width / 2 && Math.abs(p.z - room.z) < room.depth / 2
          : note.id !== 'shelter-note' || traversal.crouched,
      label: () => `${inBunker ? 'Examinar' : 'Ler:'} ${note.title}`,
      execute: () => {
        chapter.readNote(note.id)
        story = note
      },
    })
  }
  for (const { id, name, door, area, onLevel, lock } of doorways) {
    if (door === driverDoor || door === serviceDoor || door === bunkerLeaf) continue
    const details = lockDetails.filter(({ state }) => state === lock?.state)
    const barricaded = lock?.state === houseLock
    highlights.set(id, [
      ...door.leaves.map((leaf) => leaf.mesh),
      ...details.map(({ mesh }) => mesh),
      ...(barricaded ? boards.map(({ mesh }) => mesh) : []),
    ])
    const tool = lock && catalog[lock.state.tool].name.toLocaleLowerCase('pt-BR')
    interactions.register({
      id,
      areas: [area],
      align: (p) => {
        if (lock?.state.locked && lock.state.canUnlock(pack.equipped)) {
          if (barricaded)
            return { face: houseBoards[0], stand: { x: houseDoor.x, z: houseDoor.z - 0.49 } }
          return { face: lock.point, stand: { x: area.x + 0.57, z: lock.point.z } }
        }
        if (lock?.state.locked) return { face: p }
        // Para fechar, mantenha a posição atual e deixe o pivô verificar a passagem.
        if (door === doors || door.open) return { face: area }
        const side = p.z < area.z ? -1 : 1
        return { face: area, stand: { x: area.x, z: area.z + 0.49 * side } }
      },
      label: () => {
        if (lock?.state.locked)
          return lock.state.canUnlock(pack.equipped) ? lock.prompt : lock.blocked
        return `${door.open ? 'Fechar' : 'Abrir'} ${name}`
      },
      available: () => onLevel() && !door.moving,
      reachable: (p) =>
        !lock?.state.locked ||
        (barricaded
          ? p.z < houseDoor.z
          : Math.hypot(p.x - lock.point.x, p.z - lock.point.z) <= 0.91),
      duration: () => {
        if (!lock?.state.canUnlock(pack.equipped)) return 0
        if (!barricaded) return 2
        firstBoard = boardsRemoved
        boardWork = firstBoard
        return (boards.length - firstBoard) * boardPryTiming.duration
      },
      gesture: lock ? 'pry' : undefined,
      canContinue: lock && (() => lock.state.canUnlock(pack.equipped)),
      onProgress: barricaded
        ? (progress) => {
            const next = firstBoard + progress * (boards.length - firstBoard)
            for (const [index, { point }] of boards.entries()) {
              if (
                boardWork < index + boardPryTiming.strain &&
                next >= index + boardPryTiming.strain
              )
                barricadeSound('board-strain', point)
              if (
                boardWork < index + boardPryTiming.release &&
                next >= index + boardPryTiming.release
              )
                barricadeSound('board-release', point)
            }
            boardWork = next
            boardsRemoved = Math.floor(next + 1e-9)
          }
        : undefined,
      execute: () => {
        if (!lock?.state.locked) {
          door.toggle()
          return
        }
        if (!lock.state.unlock(pack.equipped)) {
          if (!pack.quantity(lock.state.tool) && chapter.record('lock-inspected'))
            return `É preciso um ${tool}. A bancada do galpão pode ajudar.`
          return pack.quantity(lock.state.tool)
            ? `Equipe o ${tool} para abrir.`
            : `É preciso um ${tool}.`
        }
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
    align: () => ({
      face: truckAccess.door,
      stand: truckAccess.step,
    }),
    available: () => grounded() && !driverDoor.moving,
    reachable: ({ z }) => z > truckAccess.door.z,
    label: () => 'Entrar na cabine',
    execute: (position) => {
      const step = truckAccess.step
      if (!traversal.canWalkGround(position, step))
        return 'A passagem para a cabine está bloqueada.'
      truck.enter({ x: position.x, y: traversal.groundY(position), z: position.z })
      driverDoor.toggle()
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
        driverDoor.toggle()
      },
    },
  })

  highlights.set('service-gate', [meshByName('service-gate')])
  interactions.register({
    id: 'service-gate',
    areas: [serviceGateStand],
    available: () => grounded() && !serviceDoor.open,
    reachable: ({ z }) => z > serviceGate.z,
    align: () => ({ face: serviceGate, stand: serviceGateStand }),
    label: () => 'Destravar portão de serviço',
    execute: () => {
      serviceDoor.toggle()
      return 'Portão aberto. Agora há passagem para a estrada e o posto.'
    },
  })
  const keypad = meshByName('cave-bunker-keypad')
  highlights.set('bunker-door', [keypad, meshByName('cave-bunker-door')])
  const knowsBunkerCode = () => chapter.hasReadNote('grave-marta')
  interactions.register({
    id: 'bunker-door',
    areas: [bunkerStand],
    available: () => grounded() && !bunkerLeaf.open,
    reachable: ({ z }) => z < bunkerDoor.z,
    align: () => ({ face: bunkerKeypad, stand: bunkerStand }),
    label: () => (knowsBunkerCode() ? 'Digitar senha memorizada' : 'Inspecionar teclado do bunker'),
    execute: () => {
      if (!knowsBunkerCode())
        return 'A porta exige uma senha. Uma etiqueta no teclado traz o nome de Marta.'
      bunkerLeaf.toggle()
      return 'Senha aceita. A passagem para o bunker está aberta.'
    },
  })
  const backpack = meshByName('cave-bunker-backpack')
  const canTakeBackpack = () => pack.capacity < backpackCapacity
  function syncBackpack() {
    backpack.setEnabled(canTakeBackpack())
  }
  syncBackpack()
  highlights.set('bunker-backpack', [backpack])
  interactions.register({
    id: 'bunker-backpack',
    areas: [{ x: bunkerBackpack.x, z: bunkerBackpack.z - 0.38, radius: 0.55 }],
    available: () => grounded() && bunkerLeaf.open && !bunkerLeaf.moving && canTakeBackpack(),
    reachable: ({ z }) => z > bunkerDoor.z,
    align: () => ({ face: bunkerBackpack }),
    label: () => 'Vestir mochila',
    execute: () => {
      if (!pack.expandTo(backpackCapacity)) return
      syncBackpack()
      feedback(true)
      return `Mochila equipada. Agora você tem ${pack.capacity} espaços.`
    },
  })
  highlights.set('workshop-power', [meshByName('workshop-power')])
  interactions.register({
    id: 'workshop-power',
    areas: [chapterSites['workshop-power']],
    available: () => grounded(),
    reachable: ({ z }) => z > workshopPanel.z,
    align: () => ({ face: workshopPanel, stand: chapterSites['workshop-power'] }),
    label: () => (powered ? 'Inspecionar quadro elétrico' : 'Religar circuito de serviço'),
    execute: () => {
      if (powered) return 'A oficina e a bomba do posto já estão energizadas.'
      setServicePower(true)
      feedback(true)
      return 'Energia restaurada na oficina e na bomba do posto.'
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
    blocked?: () => string | undefined
    blockedLabel?: string
    apply: () => boolean
  }) {
    const {
      id,
      area,
      face,
      mesh,
      required,
      prompt,
      message,
      gesture,
      ready,
      blocked,
      blockedLabel,
      apply,
    } = service
    const hasItem = () => pack.quantity(required) > 0
    const missing = `Necessário na mochila: ${catalog[required].name.toLocaleLowerCase('pt-BR')}.`
    highlights.set(id, [meshByName(mesh)])
    interactions.register({
      id,
      areas: [area],
      align: (p) => (hasItem() && !blocked?.() ? { face, stand: area } : { face: p }),
      available: () => grounded() && (ready?.() ?? true),
      label: () => (blockedLabel && blocked?.() ? blockedLabel : prompt),
      duration: () => (hasItem() && !blocked?.() ? 2.4 : 0),
      gesture,
      canContinue: () => hasItem() && !blocked?.(),
      execute: () => {
        const reason = blocked?.()
        if (reason) return reason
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
    id: 'truck-spare-headlight',
    area: { ...truckAccess.headlight, radius: 0.57 },
    face: { x: truckPosition.x + 1.846, z: truckPosition.z - 0.59 },
    mesh: 'truck-lamps--1',
    required: 'spare-headlight',
    prompt: 'Instalar farol reserva',
    message: 'Farol reserva instalado.',
    gesture: 'assemble',
    ready: () => !truck.spareHeadlightInstalled,
    apply: () => {
      if (!truck.installHeadlight(pack)) return false
      truckView.setSpareHeadlightInstalled(true)
      return true
    },
  })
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
    prompt: 'Encher galão pela torneira',
    message: 'Galão abastecido.',
    gesture: 'fill-fuel-can',
    apply: () => pack.replaceHeldOne('empty-fuel-can', 'filled-fuel-can'),
  })
  vehicleService({
    id: 'station-pump',
    area: chapterSites['station-pump'],
    face: fuelPump,
    mesh: 'fuel-pump',
    required: 'empty-fuel-can',
    prompt: 'Encher galão pela bomba',
    message: 'Galão abastecido.',
    gesture: 'fill-fuel-can',
    blocked: () =>
      powered ? undefined : 'Bomba sem energia. Siga o cabo até o quadro atrás da oficina.',
    blockedLabel: 'Inspecionar bomba apagada',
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
        align: () => ({ face: position }),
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

  function restoreResources(
    preserveCampaign: boolean,
    saved?: ReturnType<WorldResources['snapshot']>,
  ) {
    interactions.reset()
    opened = undefined
    craftingRequested = false
    story = undefined
    // IDs iniciais voltam a ser usados; recrie os vínculos com os novos registros.
    for (const id of resourceMeshes.keys()) {
      resourceMeshes.get(id)!.dispose()
      interactions.objects.delete(id)
      highlights.delete(id)
    }
    resourceMeshes.clear()
    if (saved) resources.restore(saved)
    else resources.reset(undefined, preserveCampaign)
    syncResources()
  }
  function reset(savedResources?: ReturnType<WorldResources['snapshot']>) {
    boardsRemoved = firstBoard = boardWork = 0
    for (const { door, lock } of doorways) {
      door.reset()
      lock?.state.reset()
    }
    syncLocks()
    traversal.reset()
    truck.reset()
    chapter.reset()
    survival.reset()
    setServicePower(false)
    fireMesh.setEnabled(false)
    truckView.reset()
    restoreResources(false, savedResources)
    syncBackpack()
  }
  function checkpoint() {
    return {
      chapter: chapter.snapshot(),
      resources: resources.snapshot(),
      doors: doorways
        .filter(({ door }) => door !== driverDoor && door !== serviceDoor)
        .map(({ id, door }) => ({ id, open: door.open })),
      houseLocked: houseLock.locked,
      containerLocked: containerLock.locked,
      boardsRemoved,
      service: { powered, gateOpen: serviceDoor.open },
      truck: {
        batteryInstalled: truck.batteryInstalled,
        fueled: truck.fueled,
        spareHeadlightInstalled: truck.spareHeadlightInstalled,
      },
      survival: {
        hydration: survival.hydration,
        energy: survival.energy,
        fireSeconds: survival.fireSeconds,
      },
    }
  }
  function loadCheckpoint(saved: ReturnType<typeof checkpoint>) {
    reset(saved.resources)
    if (!saved.houseLocked) houseLock.unlock(houseLock.tool)
    if (!saved.containerLocked) containerLock.unlock(containerLock.tool)
    boardsRemoved = firstBoard = boardWork = saved.boardsRemoved
    for (const { id, open } of saved.doors) {
      if (!open) continue
      const { door } = doorways.find((entry) => entry.id === id)!
      door.toggle()
      door.update(1)
    }
    syncLocks()
    setServicePower(saved.service.powered)
    if (saved.service.gateOpen) {
      serviceDoor.toggle()
      serviceDoor.update(1)
    }
    truck.restore(saved.truck)
    truckView.setBatteryInstalled(saved.truck.batteryInstalled)
    truckView.setSpareHeadlightInstalled(saved.truck.spareHeadlightInstalled)
    chapter.restore(saved.chapter)
    Object.assign(survival, saved.survival)
    fireMesh.setEnabled(survival.fireSeconds > 0)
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
    survival,
    updateSurvival(seconds: number, distance: number) {
      survival.update(seconds, distance)
      if (survival.fireSeconds <= 0 && fireMesh.isEnabled()) fireMesh.setEnabled(false)
    },
    useItem,
    driverDoor,
    resources,
    reset,
    checkpoint,
    loadCheckpoint,
    syncLocks,
    syncBackpack,
    get boardGesture() {
      if (
        interactions.selected?.id !== 'house-entry' ||
        interactions.activeAction?.gesture !== 'pry'
      )
        return
      return { progress: boardWork - boardsRemoved, height: houseBoards[boardsRemoved]?.y }
    },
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
    takeStory() {
      const current = story
      story = undefined
      return current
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
