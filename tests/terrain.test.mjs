import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { createColliderView } from '../src/rendering/colliders.ts'
import { createPlayer } from '../src/entities/player.ts'
import { buildWorld } from '../src/world/world.ts'
import { cells, cellsX, groundHeight } from '../src/world/terrain.ts'
import {
  asphaltHalfWidth,
  bunkerBackpack,
  bunkerCrate,
  bunkerDoor,
  bunkerFloor,
  campFire,
  caveEntrance,
  chapterExit,
  chapterSites,
  clearing,
  container,
  destinationSign,
  edge,
  hills,
  house,
  lake,
  mapBounds,
  mapDepth,
  mapWidth,
  northTrails,
  roadZ,
  serviceGate,
  serviceGateStand,
  serviceTrail,
  shoreDistance,
  side,
  slideExit,
  slideLadder,
  truckPosition,
  truckTailgate,
  waterY,
  watchtower,
  workshop,
  workshopFloor,
} from '../src/world/layout.ts'
import { move, walkSpeed, playerRadius } from '../src/world/movement.ts'
import { walkHeight } from '../src/world/surfaces.ts'
import {
  barrier,
  platforms,
  ladders,
  Traversal,
  vaults,
  vaultCrate,
} from '../src/world/traversal.ts'
import { houseDoor, houseFloor, towerDoor } from '../src/world/roomLayout.ts'
import { backpackCapacity, Inventory, pocketCapacity } from '../src/items/inventory.ts'
import { truckAccess } from '../src/world/truck.ts'
import { chapterHandoff, departureDuration, departureFrame } from '../src/world/chapterDeparture.ts'
import { bunkerFamilyPhoto, fieldNotes, playgroundNote, shelter } from '../src/world/fieldNotes.ts'
import { readCheckpoint, writeCheckpoint } from '../src/world/checkpoint.ts'
import { facingYaw } from '../src/world/interactions.ts'
import { WorldTime } from '../src/world/time.ts'

// Monta as malhas e os colisores reais sem navegador, GPU ou ciclo de jogo.
const engine = new NullEngine()
const scene = new Scene(engine)
const backpack = new Inventory()
const boardSounds = []
const shadows = { addShadowCaster() {} }
const { obstacles, steps, batches, actions, truckView, itemModels, craftStock } = buildWorld(
  scene,
  shadows,
  backpack,
  undefined,
  (sound, point) => boardSounds.push([sound, point.name]),
)
after(() => engine.dispose())

function updateInteraction(p, yaw, pressed, alternate = false) {
  const { interactions, traversal } = actions
  const update = (press, secondary) =>
    interactions.update(p, yaw, false, press, 1 / 60, secondary, (stand) =>
      traversal.approach(p, stand, 1 / 60),
    )
  let message = update(pressed, alternate)
  for (let frame = 0; interactions.aligning && frame < 120; frame++) {
    yaw = interactions.facing ?? yaw
    message = update(false, false)
  }
  assert.equal(interactions.aligning, false)
  return message
}

for (const [id, { bottom, top }] of Object.entries(ladders)) {
  test(`${id}: alinhar, parar, inverter, caminhar no alto e desembarcar no solo`, () => {
    actions.reset()
    const { traversal, interactions } = actions
    const p = { ...bottom, y: traversal.groundY(bottom) }
    if (id === 'container') p.z -= 0.4
    else p.z += 0.12
    const still = { x: 0, z: 0 }
    const up = { x: -Math.SQRT1_2, z: Math.SQRT1_2 }
    const down = { x: -up.x, z: -up.z }
    const frames = (input, count) => {
      for (let i = 0; i < count; i++) traversal.update(p, input, 1 / 60)
    }
    interactions.update(p, 0, false, true, 0)
    assert.equal(traversal.passage?.kind, 'climb')
    assert.equal(interactions.selected, undefined)
    frames(still, 30)
    assert.ok(Math.hypot(p.x - bottom.x, p.z - bottom.z) < 1e-5)
    frames(up, 40)
    const midway = { ...p }
    frames({ x: 0.7, z: 0.7 }, 10)
    assert.deepEqual(p, midway)
    frames(down, 10)
    assert.ok(p.y < midway.y && p.y > traversal.groundY(bottom))
    for (let i = 0; i < 300 && traversal.passage; i++) frames(up, 1)
    assert.equal(traversal.platform, id)
    assert.ok(Math.hypot(p.x - top.x, p.z - top.z) < 1e-8)
    assert.ok(p.y - traversal.groundY(p) > 1.8)
    if (id === 'container') assert.equal(traversal.groundY(p), 0.02)
    if (id === 'tower') {
      frames({ x: -1, z: 0 }, 120)
      assert.ok(
        p.x >= platforms.tower.x + platforms.tower.solids[0].width / 2 + playerRadius - 1e-8,
      )
    }
    frames({ x: 1, z: 0 }, 240)
    assert.ok(p.x <= platforms[id].x + platforms[id].width / 2 - playerRadius + 1e-8)
    assert.equal(p.y, platforms[id].y)
    Object.assign(p, top)
    interactions.update(p, 0, false, true, 0)
    assert.equal(traversal.passage?.kind, 'climb')
    for (let i = 0; i < 300 && traversal.passage; i++) frames(down, 1)
    assert.equal(traversal.platform, undefined)
    assert.equal(traversal.passage, undefined)
    assert.equal(p.y, traversal.groundY(bottom))
    actions.reset()
  })
}

test('transposição exige destino livre e exclui caminhada, escalada e outras ações', () => {
  actions.reset()
  const { traversal, interactions } = actions
  const vaultEnds = vaults['crate-road'].ends
  const p = { ...vaultEnds[0], y: traversal.groundY(vaultEnds[0]) }
  const press = () => interactions.update(p, 0, false, true, 0)
  actions.resources.discover(vaultCrate.id)
  const blocker = { ...vaultEnds[1], radius: 0.2 }
  obstacles.push(blocker)
  try {
    assert.equal(press(), 'Destino bloqueado.')
    assert.equal(traversal.passage, undefined)
  } finally {
    obstacles.pop()
  }
  press()
  assert.equal(traversal.passage?.kind, 'vault')
  traversal.startClimb('tower')
  traversal.update(p, { x: 0, z: 1 }, 0.53)
  assert.equal(p.z, vaultCrate.z)
  assert.ok(p.y >= 0.9)
  traversal.update(p, { x: 0, z: 1 }, 0.7)
  assert.equal(traversal.passage, undefined)
  assert.equal(p.x, vaultEnds[1].x)
  press()
  actions.reset()
  assert.equal(traversal.passage, undefined)
})

test('a barreira continua sólida a pé e permite transposição nos dois sentidos', () => {
  actions.reset()
  const { ends } = vaults.barrier
  const { interactions, traversal } = actions
  const p = { ...ends[0], y: traversal.groundY(ends[0]) }
  for (const end of [0, 1]) {
    const heading = end === 0 ? 1 : -1
    move(p, { x: heading, z: 0 }, 1, obstacles)
    assert.ok((p.x - 3.2) * heading < 0)
    interactions.update(p, (heading * Math.PI) / 2, false, true, 0)
    assert.equal(traversal.passage.id, 'barrier')
    for (let i = 0; i < 120 && traversal.passage; i++) traversal.update(p, { x: 0, z: 0 }, 1 / 60)
    assert.equal(traversal.passage, undefined)
    assert.ok(Math.abs(p.x - ends[1 - end].x) < 1e-8)
  }
  actions.reset()
})

test('busca interrompida não descobre a caixa; reabrir preserva o saque e reiniciar restaura', () => {
  const { interactions } = actions
  const initialLoose = actions.resources.loose.size
  const west = { x: 2.05, z: 2.5 }
  const press = () => updateInteraction(west, 0, true)
  press()
  interactions.update(west, 0, true, false, 2)
  assert.equal(actions.takeOpened(), undefined)
  assert.equal(actions.resources.containers.get('crate-west').discovered, false)
  press()
  interactions.update(west, 0, false, false, 2)
  const storage = actions.takeOpened()
  assert.equal(storage.id, 'crate-west')
  assert.ok(storage.discovered)
  const initialWood = storage.inventory.quantity('wood')
  assert.ok(initialWood)
  storage.inventory.transfer(0, backpack, 1)
  press()
  assert.equal(interactions.progress, null)
  assert.equal(actions.takeOpened().inventory.quantity('wood'), initialWood - 1)
  assert.equal(actions.resources.containers.get('crate-east').discovered, false)
  actions.reset()
  backpack.reset()
  assert.equal(storage.inventory.quantity('wood'), initialWood)
  assert.equal(storage.discovered, false)
  assert.equal(actions.resources.loose.size, initialLoose)
})

test('saque da caminhonete só inicia atrás, aproxima sem salto e aguarda a orientação', () => {
  actions.reset()
  const { interactions, traversal } = actions
  const target = interactions.objects.get('truck-storage')
  assert.equal(target.reachable({ x: truckPosition.x, z: truckPosition.z + 1.2 }), false)
  assert.equal(target.reachable({ x: truckPosition.x + 2.3, z: truckPosition.z }), false)
  const p = new Vector3(truckTailgate.x - 0.72, 0, truckTailgate.z + 0.24)
  const before = p.clone()
  const update = (yaw, pressed, seconds = 1 / 60) =>
    interactions.update(p, yaw, false, pressed, seconds, false, (stand) =>
      traversal.approach(p, stand, seconds),
    )
  update(-Math.PI / 2, true)
  assert.equal(interactions.selected.id, target.id)
  assert.ok(Vector3.Distance(p, before) < 0.1 && p.x > before.x)
  assert.equal(interactions.progress, null)
  for (let frame = 0; frame < 60; frame++) update(-Math.PI / 2, false)
  assert.equal(interactions.progress, null)
  assert.ok(Math.abs(p.z - truckTailgate.z) < 1e-5)
  update(interactions.facing, false)
  assert.equal(interactions.progress, 0)
  update(Math.PI / 2, false, 2)
  assert.equal(actions.takeOpened()?.id, target.id)
  p.x = truckTailgate.x - 1
  const blockedAt = p.x
  obstacles.push({ x: truckTailgate.x - 0.46, z: p.z, radius: 0.1 })
  try {
    assert.match(update(Math.PI / 2, true), /Não há espaço/)
    assert.equal(p.x, blockedAt)
    assert.equal(actions.takeOpened(), undefined)
  } finally {
    obstacles.pop()
  }
  actions.reset()
})

test('garrafa só é preenchida ao concluir; beber é independente da mochila', () => {
  const { interactions } = actions
  const shore = { x: 8, z: 0 }
  const press = () => updateInteraction(shore, 0, true)
  const finish = () => interactions.update(shore, 0, false, false, 2)
  assert.match(press(), /garrafa vazia/)
  backpack.add('empty-bottle', 1)
  press()
  assert.equal(interactions.activeAction.gesture, 'fill-bottle')
  interactions.update({ x: 8, z: -0.75 }, 0, false, false, 2)
  assert.equal(backpack.quantity('empty-bottle'), 1)
  press()
  assert.equal(finish(), 'Garrafa preenchida')
  updateInteraction(shore, 0, false, true)
  assert.equal(finish(), 'Você bebeu do lago.')
  assert.equal(backpack.quantity('water-bottle'), 1)
  assert.equal(backpack.quantity('empty-bottle'), 0)
  backpack.reset()
  actions.reset()
})

test('encher e beber preservam o atalho da garrafa, devolvendo o recipiente vazio', () => {
  const { interactions } = actions
  const shore = { x: 8, z: 0 }
  backpack.add('empty-bottle', 1)
  backpack.link(0, 'empty-bottle')
  backpack.equipQuick(0)
  updateInteraction(shore, 0, true)
  assert.equal(backpack.equipped, 'empty-bottle')
  assert.equal(interactions.update(shore, 0, false, false, 2), 'Garrafa preenchida')
  assert.equal(backpack.equipped, 'water-bottle')
  assert.equal(backpack.quick(0).id, 'water-bottle')
  updateInteraction(shore, 0, false, true)
  assert.equal(interactions.activeAction.gesture, 'drink-water')
  assert.equal(interactions.update(shore, 0, false, false, 2), 'Você bebeu da garrafa.')
  assert.equal(backpack.quantity('water-bottle'), 0)
  assert.equal(backpack.equipped, 'empty-bottle')
  assert.equal(backpack.quick(0).id, 'empty-bottle')
  backpack.reset()
  actions.reset()
})

test('consumo pessoal pode ser cancelado e devolve no chão a garrafa que não cabe', (t) => {
  const { interactions, survival } = actions
  function reset() {
    actions.reset()
    backpack.reset()
  }
  reset()
  t.after(reset)
  const p = { x: -9.8, z: roadZ }
  survival.hydration = 10
  survival.energy = 10
  backpack.add('water-bottle', 2)
  backpack.add('canned-food', 1)
  backpack.add('wood', backpack.available('wood'))
  assert.equal(backpack.occupied, backpack.capacity)
  assert.equal(actions.useItem('water-bottle', p, 0), undefined)
  interactions.update(p, 0, true, false, 3)
  assert.equal(backpack.quantity('water-bottle'), 2)
  assert.equal(survival.hydration, 10)

  assert.equal(actions.useItem('water-bottle', p, 0), undefined)
  assert.match(interactions.update(p, 0, false, false, 2), /garrafa vazia ficou no chão/)
  assert.equal(backpack.quantity('water-bottle'), 1)
  assert.equal(survival.hydration, 52)
  assert.ok(
    [...actions.resources.loose.values()].some(
      ({ id, item, position }) =>
        id.startsWith('resource-dropped-') &&
        item === 'empty-bottle' &&
        actions.traversal.canReachResource(p, position),
    ),
  )
  assert.equal(actions.useItem('canned-food', p, 0), undefined)
  assert.equal(interactions.update(p, 0, false, false, 2.2), 'Você comeu e recuperou energia.')
  assert.equal(backpack.quantity('canned-food'), 0)
  assert.equal(survival.energy, 58)
})

test('filtro permanece na mochila, e a lenha da bancada permite usar a fogueira', (t) => {
  const { interactions, survival } = actions
  function reset() {
    actions.reset()
    backpack.reset()
  }
  reset()
  t.after(reset)
  backpack.add('wood', 3)
  backpack.add('cloth', 3)
  backpack.add('scrap', 2)
  const bench = { ...chapterSites['workshop-bench'] }
  for (const id of ['field-filter', 'kindling']) {
    assert.equal(actions.startCraft(id, bench, 0), undefined)
    updateInteraction(bench, 0, false)
    interactions.update(bench, 0, false, false, 3)
  }
  assert.equal(backpack.quantity('hammer'), 0)
  assert.equal(backpack.quantity('water-filter'), 1)
  assert.equal(backpack.quantity('kindling'), 1)
  assert.equal(backpack.quantity('cloth'), 0)
  const shore = { x: 8, z: 0 }
  backpack.add('empty-bottle', 1)
  updateInteraction(shore, 0, true)
  assert.match(interactions.update(shore, 0, false, false, 2), /água tratada/)
  assert.equal(backpack.quantity('treated-water'), 1)
  assert.equal(backpack.quantity('water-filter'), 1)

  survival.energy = 30
  const p = { x: campFire.x, z: campFire.z - 0.6 }
  updateInteraction(p, 0, true)
  assert.equal(interactions.activeAction.gesture, 'camp-rest')
  interactions.update(p, 0, false, false, 3)
  assert.equal(survival.energy, 65)
  assert.equal(backpack.quantity('kindling'), 0)
  assert.ok(scene.getMeshByName('camp-fire-lit').isEnabled())
  actions.updateSurvival(46, 0)
  assert.ok(!scene.getMeshByName('camp-fire-lit').isEnabled())
})

test('o abrigo só permite a entrada agachado; o bilhete é opcional e fica no diário', (t) => {
  actions.reset()
  t.after(() => actions.reset())
  const { traversal, chapter, interactions } = actions
  const note = fieldNotes.find(({ id }) => id === 'shelter-note')
  const p = { x: note.stand.x, z: shelter.z - 1.32, y: 0 }
  p.y = traversal.groundY(p)
  const north = { x: 0, z: 1 }
  traversal.update(p, north, 1)
  assert.ok(p.z < shelter.z - shelter.depth / 2)
  assert.equal(interactions.objects.get(note.id).reachable(p), false)
  assert.ok(traversal.toggleCrouch(p))
  traversal.update(p, north, (note.stand.z - p.z) / walkSpeed)
  assert.ok(Math.abs(p.z - note.stand.z) < 1e-5)
  assert.equal(traversal.toggleCrouch(p), false)
  assert.equal(updateInteraction(p, 0, true), undefined)
  assert.equal(actions.takeStory(), note)
  assert.equal(actions.takeStory(), undefined)
  assert.ok(chapter.discoveries.some((line) => line.includes('Vila Nova')))
  assert.equal(chapter.has('truck-inspected'), false)
  traversal.update(p, { x: 0, z: -1 }, 1)
  assert.ok(traversal.toggleCrouch(p))
})

test('save local reconstrói as portas, os recursos e o veículo e rejeita dados incompatíveis', (t) => {
  function reset() {
    actions.reset()
    backpack.reset()
  }
  reset()
  t.after(reset)
  const { traversal, chapter, interactions, truck, survival } = actions
  const gate = { x: -1.13, z: container.z }
  openWithCrowbar(gate)
  actions.doors.update(1)
  const inside = { x: container.x - 1, z: container.z }
  updateInteraction(inside, 0, true)
  interactions.update(inside, 0, false, false, 2)
  const prateleira = actions.takeOpened()
  assert.ok(prateleira.discovered)
  backpack.add('truck-key', 1)
  backpack.add('water-bottle', 1)
  backpack.link(1, 'water-bottle')
  backpack.equipQuick(1)
  backpack.add('car-battery', 1)
  assert.ok(truck.installBattery(backpack))
  assert.ok(actions.spawn('cloth', 1, gate, 0))
  assert.ok(actions.resources.collect('resource-initial-0', backpack))
  const dropped = [...actions.resources.loose.values()].find(({ id }) =>
    id.startsWith('resource-dropped-'),
  )
  chapter.readNote('workshop-log')
  survival.hydration = 36
  survival.warmUp()
  const player = { ...gate, y: traversal.groundY(gate), yaw: 0, level: null, crouched: false }
  const snapshot = {
    player,
    totalMinutes: 1762,
    inventory: backpack.snapshot(),
    world: actions.checkpoint(),
  }
  let raw = null
  const storage = {
    getItem: () => raw,
    setItem: (_key, value) => {
      raw = value
    },
  }
  assert.equal(writeCheckpoint(storage, snapshot), true)
  const good = raw
  const { state } = readCheckpoint(storage, backpack.capacity)
  assert.deepEqual(state, snapshot)
  reset()
  assert.ok(actions.resources.loose.has('resource-initial-0'))
  assert.ok(!actions.doors.open && !truck.batteryInstalled)
  actions.loadCheckpoint(state.world)
  backpack.restore(state.inventory)
  const time = new WorldTime()
  time.restore(state.totalMinutes)
  assert.equal(time.day, 2)
  assert.equal(time.totalMinutes, 1762)
  assert.ok(actions.doors.open && !actions.doors.moving)
  assert.ok(!actions.doorways.find(({ id }) => id === 'container').lock.state.locked)
  assert.ok(truck.batteryInstalled && scene.getMeshByName('truck-battery').isEnabled())
  assert.equal(backpack.equipped, 'water-bottle')
  assert.equal(backpack.quick(1).quantity, 1)
  assert.deepEqual(actions.resources.loose.get(dropped.id), dropped)
  assert.ok(!actions.resources.loose.has('resource-initial-0'))
  assert.equal(survival.hydration, 36)
  assert.ok(chapter.discoveries.some((line) => line.includes('Registro da oficina')))
  assert.ok(actions.resources.containers.get('container-storage').discovered)
  assert.ok(actions.spawn('cloth', 1, player, Math.PI))
  assert.ok(actions.resources.loose.has('resource-dropped-1'))
  assert.equal(
    writeCheckpoint(storage, { ...state, player: { ...state.player, x: Infinity } }),
    false,
  )
  assert.equal(raw, good)
  const edited = JSON.parse(good)
  edited.state.inventory.slots[0].quantity = 1000
  raw = JSON.stringify(edited)
  assert.equal(readCheckpoint(storage, backpack.capacity).state, undefined)
  raw = JSON.stringify({ ...JSON.parse(good), version: 0 })
  assert.equal(readCheckpoint(storage, backpack.capacity).state, undefined)
  raw = '{'
  assert.equal(readCheckpoint(storage, backpack.capacity).state, undefined)
})

test('a trilha pelos fundos libera um atalho físico sem ligar a energia', (t) => {
  actions.reset()
  t.after(() => actions.reset())
  for (const name of ['service-fence', 'service-gate', 'service-gate-canopy'])
    assert.equal(batches.find(({ mesh }) => mesh.name === name).occluder, false)
  const { traversal } = actions
  const gate = actions.doorways.find(({ id }) => id === 'service-gate').door
  const outside = { x: serviceGate.x, z: serviceGate.z - 0.6 }
  assert.equal(traversal.canWalkGround(outside, serviceGateStand), false)
  updateInteraction(outside, 0, true)
  assert.equal(gate.open, false)

  const gateIndex = serviceTrail.findIndex(([x, z]) => x === serviceGate.x && z === serviceGate.z)
  const trail = serviceTrail.slice(0, gateIndex).map(([x, z]) => ({ x, z }))
  for (let i = 1; i < trail.length; i++)
    assert.ok(traversal.canWalkGround(trail[i - 1], trail[i]), `Trecho da trilha: ${i}`)

  const inside = { ...serviceGateStand }
  assert.match(updateInteraction(inside, Math.PI, true), /Portão aberto/)
  assert.ok(gate.update(1, inside))
  assert.ok(traversal.canWalkGround(inside, outside))
  const road = { x: serviceGate.x, z: roadZ }
  const toStation = [
    outside,
    ...serviceTrail.slice(gateIndex + 1).map(([x, z]) => ({ x, z })),
    road,
    { x: 19.8, z: -5.5 },
    { x: 19.25, z: -6.35 },
    chapterSites['station-pump'],
  ]
  for (let i = 1; i < toStation.length; i++) {
    assert.ok(traversal.canWalkGround(toStation[i - 1], toStation[i]), `Acesso ao posto: ${i}`)
    assert.equal(traversal.ducking({ ...toStation[i], y: 0 }), 0)
  }
  assert.deepEqual(actions.checkpoint().service, { powered: false, gateOpen: true })
})

test('o sobrevivente começa de costas, se vira e empurra o portão de frente', (t) => {
  actions.reset()
  const player = createPlayer(scene, shadows, itemModels)
  t.after(() => {
    actions.reset()
    scene.getTransformNodeByName('survivor').dispose()
  })
  const { interactions, traversal } = actions
  const gate = actions.doorways.find(({ id }) => id === 'service-gate')
  player.reset({ ...serviceGateStand, y: traversal.groundY(serviceGateStand), yaw: 0 })
  const { position } = player
  const seconds = 1 / 60
  const update = (pressed) =>
    interactions.update(position, player.yaw, false, pressed, seconds, false, (stand) =>
      traversal.approach(position, stand, seconds),
    )
  update(true)
  assert.ok(!gate.door.open)
  for (let frame = 0; frame < 60 && !gate.door.open; frame++) {
    player.animate(0, 0, seconds, undefined, 0, interactions.facing)
    update(false)
  }
  assert.ok(gate.door.open && gate.door.moving)
  for (let frame = 0; frame < 18; frame++) {
    assert.ok(gate.door.update(seconds, position))
    const yaw = facingYaw(position, gate.face ?? gate.area, player.yaw)
    player.animate(0, 0, seconds, 'door', gate.door.progress, yaw)
    assert.ok(Math.cos(player.yaw - Math.PI) > 0.99)
  }
  for (const name of ['hand-left', 'hand-right']) {
    const hand = scene.getTransformNodeByName(name)
    hand.computeWorldMatrix(true)
    assert.ok(hand.getAbsolutePosition().z < position.z - 0.25)
  }
})

test('o circuito liga luz e bomba, e a partida salva preserva o quadro e o portão', (t) => {
  actions.reset()
  backpack.reset()
  t.after(() => {
    actions.reset()
    backpack.reset()
  })
  backpack.add('empty-fuel-can', 1)
  const pump = { ...chapterSites['station-pump'] }
  assert.match(updateInteraction(pump, Math.PI, true), /Bomba sem energia/)
  assert.equal(backpack.quantity('empty-fuel-can'), 1)
  assert.match(
    updateInteraction({ ...chapterSites['workshop-power'] }, Math.PI, true),
    /Energia restaurada/,
  )
  const lamp = scene.getLightByName('workshop-service-light')
  assert.ok(lamp.isEnabled())
  assert.ok(scene.getMeshByName('fuel-pump-lit').isEnabled())
  updateInteraction(pump, Math.PI, true)
  assert.equal(actions.interactions.activeAction.gesture, 'fill-fuel-can')
  assert.equal(actions.interactions.update(pump, Math.PI, false, false, 2.4), 'Galão abastecido.')
  assert.equal(backpack.quantity('filled-fuel-can'), 1)
  const inside = { ...serviceGateStand }
  updateInteraction(inside, Math.PI, true)
  actions.doorways.find(({ id }) => id === 'service-gate').door.update(1, inside)

  let raw
  const storage = { getItem: () => raw, setItem: (_, value) => (raw = value) }
  const snapshot = {
    player: {
      ...pump,
      y: groundHeight(pump.x, pump.z),
      yaw: Math.PI,
      level: null,
      crouched: false,
    },
    totalMinutes: 510,
    inventory: backpack.snapshot(),
    world: actions.checkpoint(),
  }
  assert.ok(writeCheckpoint(storage, snapshot))
  const saved = readCheckpoint(storage, backpack.capacity).state
  assert.deepEqual(saved.world.service, { powered: true, gateOpen: true })
  actions.reset()
  assert.ok(!lamp.isEnabled())
  actions.loadCheckpoint(saved.world)
  assert.ok(lamp.isEnabled())
  assert.ok(actions.traversal.canWalkGround(inside, { ...inside, z: serviceGate.z - 0.6 }))

  const legacy = JSON.parse(raw)
  const provisions = legacy.state.world.resources.loose.filter(
    ({ position }) => position.z === mapBounds.maxZ - 0.43,
  )
  assert.equal(provisions.length, 2)
  legacy.state.world.resources.loose = legacy.state.world.resources.loose.filter(
    (resource) => !provisions.includes(resource),
  )
  legacy.version = 3
  raw = JSON.stringify(legacy)
  const migrated = readCheckpoint(storage, backpack.capacity).state
  for (const { id, item } of provisions)
    assert.equal(migrated.world.resources.loose.find((resource) => resource.id === id).item, item)
  legacy.version = 1
  delete legacy.state.world.service
  delete legacy.state.world.truck.spareHeadlightInstalled
  legacy.state.world.doors = legacy.state.world.doors.filter(({ id }) => id !== 'bunker-door')
  legacy.state.world.resources.containers = legacy.state.world.resources.containers.filter(
    ({ id }) => id !== 'bunker-supplies',
  )
  legacy.state.player = {
    ...legacy.state.player,
    x: -2,
    z: 1.55,
    y: platforms.tower.y,
    level: 'tower',
  }
  raw = JSON.stringify(legacy)
  const restored = readCheckpoint(storage, backpack.capacity).state
  assert.deepEqual(restored.world.service, { powered: false, gateOpen: false })
  assert.equal(restored.player.x, watchtower.x)
  assert.equal(restored.player.z, watchtower.z)
  actions.loadCheckpoint(restored.world)
  assert.equal(
    actions.resources.containers.get('bunker-supplies').inventory.quantity('spare-headlight'),
    1,
  )
})

test('a entrada baixa protege o bunker e o farol reserva pode ser levado à caminhonete', (t) => {
  actions.reset()
  backpack.reset()
  t.after(() => {
    actions.reset()
    backpack.reset()
  })
  const { interactions, traversal, truck } = actions
  for (const route of northTrails) {
    const points = route.map(([x, z]) => ({ x, z }))
    for (let i = 1; i < points.length; i++)
      assert.ok(
        traversal.canWalkGround(points[i - 1], points[i]),
        `Trilha norte: ${points[i].x}, ${points[i].z}`,
      )
  }
  const mouth = { x: caveEntrance.x, z: caveEntrance.z - 1 }
  const tunnel = { x: caveEntrance.x, z: caveEntrance.z + 1.3 }
  assert.equal(traversal.canWalkGround(mouth, tunnel), false)
  const blocked = { ...mouth, y: traversal.groundY(mouth) }
  traversal.update(blocked, { x: 0, z: 1 }, 0.6)
  assert.ok(blocked.z < caveEntrance.z)
  assert.equal(traversal.ducking(blocked), 0)
  assert.ok(traversal.toggleCrouch({ ...mouth, y: traversal.groundY(mouth) }))
  assert.ok(traversal.canWalkGround(mouth, tunnel))
  assert.ok(traversal.toggleCrouch({ ...tunnel, y: traversal.groundY(tunnel) }))

  const approach = { x: bunkerDoor.x, z: bunkerDoor.z - 0.64 }
  const through = { x: bunkerDoor.x + 0.15, z: bunkerDoor.z + 0.7 }
  const crate = { x: bunkerCrate.x, z: bunkerCrate.z - 0.6 }
  const storage = interactions.objects.get('bunker-supplies')
  assert.equal(batches.find(({ mesh }) => mesh.name === 'bunker-wall-base').occluder, false)
  assert.equal(traversal.groundY(crate), bunkerFloor)
  assert.ok(traversal.canWalkGround(tunnel, approach))
  assert.equal(traversal.canWalkGround(approach, through), false)
  assert.equal(storage.available(), false)
  assert.equal(interactions.objects.get(bunkerFamilyPhoto.id).available(), false)
  assert.match(updateInteraction(approach, 0, true), /exige uma senha/)
  const marta = fieldNotes.find(({ id }) => id === 'grave-marta')
  updateInteraction({ ...marta.stand }, 0, true)
  assert.equal(actions.takeStory(), marta)
  assert.ok(actions.chapter.hasReadNote(marta.id))
  assert.match(updateInteraction(approach, 0, true), /passagem para o bunker/)
  const door = actions.doorways.find(({ id }) => id === 'bunker-door').door
  assert.ok(door.update(1, approach))
  assert.ok(traversal.canWalkGround(approach, through))
  assert.ok(traversal.canWalkGround(through, crate))
  const storeroom = { x: through.x, z: through.z + 0.81 }
  assert.ok(traversal.canWalkGround(through, storeroom))
  for (const item of ['water-bottle', 'canned-food']) {
    const resource = [...actions.resources.loose.values()].find(
      (entry) => entry.item === item && entry.position.z === mapBounds.maxZ - 0.43,
    )
    const from = { x: resource.position.x, z: resource.position.z - 0.59, y: bunkerFloor }
    assert.ok(traversal.canWalkGround(storeroom, from))
    updateInteraction(from, 0, true)
    interactions.update(from, 0, false, false, 0.55)
    assert.equal(backpack.quantity(item), 1)
    assert.equal(actions.resources.loose.has(resource.id), false)
  }
  const photo = bunkerFamilyPhoto
  const nearPhoto = [
    { x: photo.point.x - 0.42, z: photo.point.z },
    { x: photo.point.x - 0.36, z: photo.point.z - 0.29 },
    { x: photo.point.x - 0.99, z: photo.point.z - 0.13 },
  ]
  for (const [index, point] of nearPhoto.entries()) {
    const yaw = (index * Math.PI) / 2
    assert.ok(traversal.canWalkGround(through, point))
    interactions.update(point, yaw, false, false, 0)
    assert.equal(interactions.selected?.id, photo.id)
    assert.equal(updateInteraction(point, yaw, true), undefined)
    assert.equal(actions.takeStory(), photo)
  }
  assert.ok(actions.chapter.discoveries.some((line) => line.includes(bunkerFamilyPhoto.text)))
  updateInteraction(crate, 0, true)
  interactions.update(crate, 0, false, false, 2)
  const loot = actions.takeOpened()
  assert.equal(loot.id, 'bunker-supplies')
  const index = loot.inventory
    .snapshot()
    .slots.findIndex((stack) => stack?.id === 'spare-headlight')
  assert.equal(loot.inventory.transfer(index, backpack, 1), 1)

  const front = { ...truckAccess.headlight }
  updateInteraction(front, 0, true)
  interactions.update(front, 0, true, false, 2.4)
  assert.equal(backpack.quantity('spare-headlight'), 1)
  assert.equal(truck.spareHeadlightInstalled, false)
  updateInteraction(front, 0, true)
  assert.match(interactions.update(front, 0, false, false, 2.4), /Farol reserva instalado/)
  assert.equal(backpack.quantity('spare-headlight'), 0)
  assert.ok(truck.spareHeadlightInstalled)
  assert.ok(scene.getMeshByName('truck-spare-headlight').isEnabled())
  const saved = actions.checkpoint()
  actions.loadCheckpoint(saved)
  assert.ok(door.open && truck.spareHeadlightInstalled)
  assert.equal(actions.resources.containers.get(loot.id).inventory.quantity('spare-headlight'), 0)
  truckView.beginDeparture()
  truckView.drive(departureFrame(1.2))
  assert.ok(scene.getMeshByName('truck-headlight-lit').isEnabled())
  assert.ok(scene.getMeshByName('truck-spare-headlight-lit').isEnabled())
})

test('a mochila do bunker aumenta os bolsos cheios sem ocupar um espaço e o save preserva a capacidade', (t) => {
  backpack.reset(pocketCapacity)
  actions.reset()
  t.after(() => {
    backpack.reset(backpackCapacity)
    actions.reset()
  })
  const mesh = scene.getMeshByName('cave-bunker-backpack')
  assert.ok(mesh.isEnabled())
  for (const item of ['wood', 'cloth', 'hammer', 'truck-key'])
    assert.equal(backpack.add(item, 1).added, 1)
  assert.equal(backpack.add('scrap', 1).added, 0)
  const pocketSlots = backpack.snapshot().slots
  let raw
  const storage = { getItem: () => raw, setItem: (_, value) => (raw = value) }
  const stand = { x: bunkerBackpack.x, z: bunkerBackpack.z - 0.47 }
  const snapshot = () => ({
    player: { ...stand, y: bunkerFloor, yaw: 0, level: null, crouched: false },
    totalMinutes: 510,
    inventory: backpack.snapshot(),
    world: actions.checkpoint(),
  })
  assert.ok(writeCheckpoint(storage, snapshot()))
  assert.equal(
    readCheckpoint(storage, backpackCapacity).state.inventory.slots.length,
    pocketCapacity,
  )

  actions.chapter.readNote('grave-marta')
  const entry = { x: bunkerDoor.x, z: bunkerDoor.z - 0.64 }
  updateInteraction(entry, 0, true)
  actions.doorways.find(({ id }) => id === 'bunker-door').door.update(1, entry)
  assert.ok(
    actions.traversal.canWalkGround({ x: bunkerDoor.x + 0.15, z: bunkerDoor.z + 1.4 }, stand),
  )
  assert.match(updateInteraction(stand, 0, true), /Mochila equipada/)
  assert.equal(backpack.capacity, backpackCapacity)
  assert.deepEqual(backpack.snapshot().slots.slice(0, pocketCapacity), pocketSlots)
  assert.equal(backpack.occupied, pocketCapacity)
  assert.equal(mesh.isEnabled(), false)
  assert.ok(writeCheckpoint(storage, snapshot()))
  const saved = readCheckpoint(storage, backpackCapacity).state
  assert.equal(saved.inventory.slots.length, backpackCapacity)
  actions.loadCheckpoint(saved.world)
  assert.ok(actions.chapter.hasReadNote('grave-marta'))
  assert.ok(actions.doorways.find(({ id }) => id === 'bunker-door').door.open)
})

test('as botas agachadas ficam sobre o asfalto, em repouso e durante a caminhada', (t) => {
  const player = createPlayer(scene, shadows, itemModels)
  t.after(() => scene.getTransformNodeByName('survivor').dispose())
  const floor = groundHeight(0, roadZ)
  player.reset({ x: 0, z: roadZ, y: floor, yaw: Math.PI / 2 })
  const boots = player.meshes.filter((mesh) => mesh.name === 'ankle')
  assert.equal(boots.length, 2)
  for (let frame = 0; frame < 72; frame++) {
    const dx = frame < 24 ? 0 : 0.024
    player.position.x += dx
    player.animate(
      dx,
      0,
      1 / 60,
      undefined,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      1,
      undefined,
      0,
      undefined,
      true,
    )
    if (frame < 12) continue
    for (const boot of boots) {
      boot.computeWorldMatrix(true)
      const sole = boot.getBoundingInfo().boundingBox.minimumWorld.y
      assert.ok(sole >= floor - 0.01 && sole <= floor + 0.06, `sola em ${sole}; piso em ${floor}`)
    }
  }
})

test('as duas lápides podem ser lidas e guardam histórias distintas no diário', (t) => {
  actions.reset()
  t.after(() => actions.reset())
  const inscriptions = fieldNotes.filter((note) => 'headstone' in note)
  assert.equal(inscriptions.length, 2)
  for (const note of inscriptions) {
    const approach = { x: note.stand.x, z: note.stand.z - 1 }
    assert.ok(actions.traversal.canWalkGround(approach, note.stand))
    assert.equal(updateInteraction({ ...note.stand }, 0, true), undefined)
    assert.equal(actions.takeStory(), note)
    assert.ok(actions.chapter.discoveries.some((line) => line.includes(note.text)))
  }
})

test('a inscrição do balanço abre a lembrança do aniversário e fica no diário', (t) => {
  actions.reset()
  t.after(() => actions.reset())
  const player = { ...playgroundNote.area }
  assert.equal(updateInteraction(player, 0, true), undefined)
  assert.equal(actions.takeStory(), playgroundNote)
  assert.ok(actions.chapter.discoveries.some((line) => line.includes(playgroundNote.text)))
})

test('o escorregador desembarca no chão e o sobrevivente dá joia para a câmera antes de voltar a andar', (t) => {
  actions.reset()
  const player = createPlayer(scene, shadows, itemModels)
  t.after(() => {
    actions.reset()
    scene.getTransformNodeByName('survivor').dispose()
  })
  const { traversal, interactions } = actions
  player.reset({ ...slideLadder, y: traversal.groundY(slideLadder), yaw: Math.PI })
  const { position } = player
  const thumb = scene.getMeshByName('player-thumbs-up')
  assert.ok(traversal.canWalkGround(position, position))
  assert.equal(traversal.canWalkGround(position, slideExit), false)
  updateInteraction(position, Math.PI, false)
  assert.equal(interactions.selected.id, 'playground-slide')
  updateInteraction(position, Math.PI, true)
  assert.equal(traversal.passage.kind, 'slide')
  const slide = traversal.passage
  const cameraYaw = Math.PI / 4
  let cheered = false
  let height = position.y
  let previousZ = position.z
  for (let i = 0; i < 360 && traversal.passage; i++) {
    traversal.update(position, { x: 1, z: 1 }, 1 / 60)
    assert.ok(position.z <= previousZ + 1e-9)
    assert.equal(position.x, slideLadder.x)
    previousZ = position.z
    height = Math.max(height, position.y)
    const celebrating = slide.cheer !== undefined && !traversal.pose
    player.animate(
      0,
      0,
      1 / 60,
      celebrating ? 'thumbs-up' : 'slide',
      slide.cheer ?? slide.progress,
      celebrating ? cameraYaw : slide.yaw,
      traversal.pose,
    )
    if (thumb.isEnabled()) {
      cheered = true
      assert.ok(Math.cos(player.yaw - cameraYaw) > 0.99)
      assert.equal(position.y, traversal.groundY(slideExit))
      assert.ok(Math.abs(position.z - slideExit.z) < 1e-9)
      const up = Vector3.TransformNormal(Vector3.Up(), thumb.computeWorldMatrix(true))
      assert.ok(up.y > 0.99)
      assert.ok(thumb.getBoundingInfo().boundingBox.maximumWorld.y > position.y + 1.05)
      if (slide.cheer > 0.4 && slide.cheer < 0.75)
        assert.ok(thumb.getAbsolutePosition().y > position.y + 1.15)
    }
  }
  assert.ok(height > 1.1)
  assert.ok(cheered && !thumb.isEnabled())
  assert.equal(traversal.passage, undefined)
  assert.ok(Math.abs(position.z - slideExit.z) < 1e-9)
  assert.equal(position.y, traversal.groundY(slideExit))
  assert.ok(traversal.canWalkGround(position, { x: position.x, z: position.z - 0.6 }))
})

test('o rig reutiliza os modelos nas palmas e guarda o equipamento nas ações contextuais', () => {
  const player = createPlayer(scene, shadows, itemModels)
  const hammer = scene.getMeshByName('held-hammer')
  const crowbar = scene.getMeshByName('held-crowbar')
  const can = scene.getMeshByName('held-filled-fuel-can')
  const empty = scene.getMeshByName('held-empty-bottle')
  const water = scene.getMeshByName('held-water-bottle')
  const pose = (equipped, gesture, progress) =>
    player.animate(0, 0, 0, gesture, progress, 0, undefined, equipped)
  assert.equal(hammer.parent.name, 'hand-right')
  assert.equal(can.parent.name, 'hand-left')
  assert.equal(hammer.geometry, itemModels.get('hammer').geometry)
  pose('hammer')
  assert.ok(hammer.isEnabled())
  const strikingFace = () =>
    Vector3.TransformNormal(Vector3.Right(), hammer.computeWorldMatrix(true)).normalize()
  assert.ok(strikingFace().z > 0.9, 'a face aponta para frente ao empunhar o martelo')
  for (const gesture of ['climb', 'vault', 'search', 'door']) {
    pose('hammer', gesture, 0.5)
    assert.ok(!hammer.isEnabled())
  }
  pose('filled-fuel-can')
  assert.ok(can.isEnabled())
  pose('filled-fuel-can', 'fill-bottle', 0.5)
  assert.ok(empty.isEnabled() && !can.isEnabled())
  pose('filled-fuel-can', 'drink-water', 0.5)
  assert.ok(!water.isEnabled() && !empty.isEnabled())
  pose('water-bottle', 'drink-water', 0.5)
  assert.ok(water.isEnabled())
  const bench = chapterSites['workshop-bench']
  player.position.set(bench.x, workshopFloor, bench.z - 0.08)
  pose('filled-fuel-can', 'craft', 0.12 + 0.18 * 2)
  assert.ok(hammer.isEnabled() && !water.isEnabled() && !can.isEnabled())
  assert.ok(strikingFace().y < -0.99, 'a face aponta para o tampo no impacto')
  const impact = Vector3.TransformCoordinates(new Vector3(0.4, 0.59, 0), hammer.getWorldMatrix())
  const bar = craftStock.getBoundingInfo().boundingBox
  assert.ok(Math.abs(impact.y - bar.maximumWorld.y) < 0.025, 'a face chega à altura da barra')
  pose('crowbar', 'pry', 0.55)
  assert.ok(crowbar.isEnabled() && !hammer.isEnabled())
  player.reset()
  assert.ok(!crowbar.isEnabled())
  scene.getTransformNodeByName('survivor').dispose()
})

test('a coleta física cancela ao mover e registra novamente um descarte recuperável', () => {
  const { interactions, traversal, resources } = actions
  const resource = resources.loose.get('resource-initial-4')
  const p = { x: resource.position.x, z: resource.position.z - 0.36 }
  const press = () => updateInteraction(p, 0, true)
  press()
  assert.equal(interactions.selected.id, resource.id)
  interactions.update(p, 0, true, false, 1)
  assert.equal(backpack.quantity(resource.item), 0)
  press()
  assert.equal(interactions.update(p, 0, false, false, 1), 'Garrafa vazia +1')
  assert.equal(scene.getMeshByName(resource.id), null)
  assert.equal(interactions.objects.has(resource.id), false)
  assert.equal(actions.discard(0, 1, p, 0), 1)
  const dropped = resources.loose.get('resource-dropped-0')
  assert.equal(backpack.occupied, 0)
  assert.ok(scene.getMeshByName(dropped.id))
  assert.equal(dropped.position.y, traversal.groundY(dropped.position))
  press()
  interactions.update(p, 0, false, false, 1)
  assert.equal(backpack.quantity(resource.item), 1)
  backpack.reset()
  actions.reset()
  assert.equal(resources.loose.has(resource.id), true)
  assert.equal(resources.loose.has(dropped.id), false)
})

test('descartes na varanda e no teto respeitam o nível e a borda', () => {
  const { traversal, resources } = actions
  for (const level of ['tower', 'container']) {
    traversal.platform = level
    backpack.add('wood', 1)
    assert.equal(actions.discard(0, 1, ladders[level].top, 0), 1)
    const resource = [...resources.loose.values()].at(-1)
    const deck = platforms[level]
    assert.equal(resource.position.y, deck.y)
    assert.equal(resource.position.level, level)
    assert.ok(Math.abs(resource.position.x - deck.x) < deck.width / 2)
    assert.ok(Math.abs(resource.position.z - deck.z) < deck.depth / 2)
    assert.ok(traversal.canReachResource(ladders[level].top, resource.position))
    traversal.platform = undefined
    assert.equal(traversal.canReachResource(ladders[level].top, resource.position), false)
  }
  actions.reset()
})

function openWithCrowbar(p) {
  backpack.add('crowbar', 1)
  backpack.equip('crowbar')
  updateInteraction(p, 0, true)
  assert.equal(actions.interactions.activeAction?.gesture, 'pry')
  actions.interactions.update(p, 0, false, false, 3.3)
  backpack.remove('crowbar', 1)
}

test('a primeira tábua cai e continua removida ao cancelar; a segunda libera a porta', () => {
  actions.reset()
  boardSounds.length = 0
  backpack.add('crowbar', 1)
  backpack.equip('crowbar')
  const { interactions } = actions
  const { door, lock } = actions.doorways.find(({ id }) => id === 'house-entry')
  const p = new Vector3(houseDoor.x + 0.16, 0, houseDoor.z - 0.62)
  const [upper, lower] = [0, 1].map((index) => scene.getMeshByName(`house-barricade-${index}`))
  updateInteraction(p, Math.PI, true)
  assert.ok(Math.abs(p.x - houseDoor.x) < 1e-5)
  interactions.update(p, 0, false, false, 1.3)
  actions.syncLocks()
  assert.ok(upper.isEnabled() && upper.position.z < 0)
  interactions.update(p, 0, false, false, 0.4)
  interactions.update(p, 0, true, false, 0.1)
  actions.restoreResources()
  actions.syncLocks()
  assert.ok(!upper.isEnabled() && lower.isEnabled() && lock.state.locked && !door.open)
  updateInteraction(p, 0, true)
  assert.equal(interactions.update(p, 0, false, false, 1.65), lock.released)
  assert.ok(!lower.isEnabled() && !lock.state.locked && door.open)
  assert.deepEqual(boardSounds, [
    ['board-strain', upper.name],
    ['board-release', upper.name],
    ['board-strain', lower.name],
    ['board-release', lower.name],
  ])
  actions.reset()
  assert.ok(upper.isEnabled() && lower.isEnabled() && !door.open)
  backpack.reset()
})

for (const { id, point, intactName, damagedName } of [
  {
    id: 'container',
    point: { x: -1.13, z: container.z },
    intactName: 'container-padlock-locked',
    damagedName: 'container-padlock-broken',
  },
  {
    id: 'house-entry',
    point: { x: houseDoor.x + 0.1, z: houseDoor.z - 0.52 },
    damagedName: 'house-latch-damaged',
  },
]) {
  test(`${id}: exige a ferramenta nas mãos, cancela sem destrancar e só retranca numa nova partida`, () => {
    actions.reset()
    backpack.reset()
    const { interactions } = actions
    const { door, lock } = actions.doorways.find((entry) => entry.id === id)
    const intact = intactName && scene.getMeshByName(intactName)
    const damaged = scene.getMeshByName(damagedName)
    assert.ok(lock.state.locked && !damaged.isEnabled())
    if (intact) assert.ok(intact.isEnabled())
    assert.equal(damaged.parent, door.leaves[0].mesh)
    const detailPosition = () =>
      Vector3.TransformCoordinates(
        damaged.getBoundingInfo().boundingBox.center,
        damaged.computeWorldMatrix(true),
      )
    const beforeSwing = detailPosition()
    const press = () => updateInteraction(point, 0, true)
    const finish = () => interactions.update(point, 0, false, false, 3.3)
    assert.match(press(), /É preciso um pé de cabra/)
    backpack.add('crowbar', 1)
    assert.match(press(), /Equipe o pé de cabra/)
    backpack.equip('crowbar')
    press()
    assert.equal(interactions.activeAction.gesture, 'pry')
    interactions.update(point, 0, true, false, 2)
    assert.ok(lock.state.locked && !door.open)
    press()
    backpack.equip()
    finish()
    assert.equal(interactions.progress, null)
    assert.ok(lock.state.locked && !damaged.isEnabled())
    backpack.equip('crowbar')
    press()
    interactions.update({ x: 0, z: 0 }, 0, false, false, 2)
    assert.ok(lock.state.locked && !door.open)
    press()
    assert.equal(finish(), lock.released)
    assert.ok(!lock.state.locked && door.open && damaged.isEnabled())
    if (intact) assert.ok(!intact.isEnabled())
    assert.equal(backpack.equipped, 'crowbar')
    assert.equal(backpack.quantity('crowbar'), 1)
    door.update(1, point)
    assert.ok(Vector3.Distance(beforeSwing, detailPosition()) > 0.1)
    backpack.equip()
    press()
    door.update(1, point)
    assert.ok(!door.open && !lock.state.locked && damaged.isEnabled())
    actions.restoreResources()
    assert.ok(!lock.state.locked && damaged.isEnabled())
    press()
    assert.ok(door.open)
    actions.reset()
    assert.ok(lock.state.locked && !door.open && !damaged.isEnabled())
    if (intact) assert.ok(intact.isEnabled())
    backpack.reset()
  })
}

test('portas articuladas acompanham os colisores e interrompem o giro diante do jogador', () => {
  const { doors } = actions
  const p = { x: -1, z: container.z }
  const press = () => updateInteraction(p, 0, true)
  const enter = () => move(p, { x: -1, z: 0 }, 1, obstacles)
  enter()
  assert.ok(p.x > -1.5)
  openWithCrowbar(p)
  assert.equal(doors.open, true)
  doors.update(0.3, p)
  assert.equal(doors.moving, true)
  for (const { mesh, points, x, z, dx, dz } of doors.leaves) {
    const tip = points.at(-1)
    const local = new Vector3(x + dx * tip.offset, 0, z + dz * tip.offset)
    const actual = Vector3.TransformCoordinates(local, mesh.getWorldMatrix())
    assert.ok(Math.hypot(actual.x - tip.x, actual.z - tip.z) < 1e-5)
  }
  doors.update(0.4, p)
  assert.equal(doors.moving, false)
  enter()
  assert.ok(p.x < -3)
  p.x = -2.3
  press()
  assert.equal(doors.update(1, p), false)
  assert.equal(doors.moving, true)
  p.x = -3.5
  assert.equal(doors.update(1, p), true)
  assert.equal(doors.open, false)
  move(p, { x: 1, z: 0 }, 1, obstacles)
  assert.ok(p.x < -2.1)
  press()
  actions.reset()
  assert.equal(doors.open, false)
  assert.equal(doors.moving, false)
})

test('busca da prateleira exige portas abertas e acesso pelo interior', () => {
  const { doors, interactions } = actions
  const inside = { x: container.x - 1, z: container.z }
  const outside = { x: container.x, z: container.z + container.depth / 2 + 0.35 }
  const press = (p) => updateInteraction(p, 0, true)
  press(inside)
  assert.notEqual(interactions.selected?.id, 'container-storage')
  openWithCrowbar({ x: -1, z: container.z })
  assert.equal(doors.open, true)
  press(inside)
  assert.notEqual(interactions.selected?.id, 'container-storage')
  doors.update(1)
  press(outside)
  assert.notEqual(interactions.selected?.id, 'container-storage')
  press(inside)
  assert.equal(interactions.selected.id, 'container-storage')
  assert.equal(actions.takeOpened(), undefined)
  assert.equal(
    interactions.update(inside, 0, false, false, 2),
    'Encontrou um galão vazio na prateleira.',
  )
  const opened = actions.takeOpened()
  assert.equal(opened.id, 'container-storage')
  assert.equal(opened.inventory.quantity('empty-fuel-can'), 1)
  assert.ok(actions.chapter.has('container-opened'))
  assert.ok(actions.chapter.has('fuel-can-found'))
  assert.equal(press(inside), undefined)
  assert.equal(actions.takeOpened(), opened)
  actions.reset()
  assert.deepEqual(actions.chapter.discoveries, [])
})

for (const { id, entrance, floor, containerId, level, mission, item, approach } of [
  {
    id: 'tower-access',
    entrance: towerDoor,
    floor: platforms.tower.y,
    containerId: 'tower-locker',
    level: 'tower',
    mission: 'tower-key-tray',
    item: 'truck-key',
    approach: { x: towerDoor.x + 0.08, z: towerDoor.z + 1.16 },
  },
  {
    id: 'house-entry',
    entrance: houseDoor,
    floor: houseFloor,
    containerId: 'house-cupboard',
    mission: 'house-battery-bench',
    item: 'car-battery',
    approach: { x: house.x + 0.31, z: house.z - 0.62 },
  },
]) {
  test(`${id}: a soleira bloqueia fechada, libera passagem aberta e preserva o nível`, () => {
    actions.reset()
    const { traversal, interactions } = actions
    const { door, lock } = actions.doorways.find((entry) => entry.id === id)
    traversal.platform = level
    const p = { x: entrance.x + 0.08, y: floor, z: entrance.z - 0.55 }
    const walk = (z, seconds) => traversal.update(p, { x: 0, z }, seconds)
    walk(1, 0.4)
    assert.ok(p.z < entrance.z)
    interactions.update(p, 0, false, false, 0)
    assert.equal(interactions.selected?.id, id)
    if (lock) openWithCrowbar(p)
    else updateInteraction(p, 0, true)
    assert.ok(door.update(1, p))
    assert.equal(door.open, true)
    walk(1, 0.63)
    assert.ok(p.z > entrance.z + 0.8)
    assert.equal(p.y, floor)
    const storage = interactions.objects.get(containerId)
    assert.ok(storage.available())
    assert.ok(storage.reachable(p))
    const drop = traversal.dropPosition(p, 0)
    assert.equal(drop.y, floor)
    assert.equal(drop.level, level)
    walk(-1, 0.75)
    assert.ok(p.z < entrance.z)
    actions.reset()
    assert.equal(door.open, false)
  })

  test(`${mission}: o item da campanha pode ser revistado a partir do piso do interior`, () => {
    actions.reset()
    const { traversal, interactions } = actions
    const { door, lock } = actions.doorways.find((entry) => entry.id === id)
    const target = interactions.objects.get(mission)
    if (level) assert.equal(target.available(), false)
    traversal.platform = level
    const p = { x: entrance.x + 0.08, y: floor, z: entrance.z - 0.55 }
    assert.equal(target.reachable(p), false)
    if (lock) openWithCrowbar(p)
    else door.toggle()
    assert.ok(door.update(1, p))
    traversal.update(p, { x: 0, z: 1 }, (approach.z - p.z) / walkSpeed)
    if (approach.x > p.x) traversal.update(p, { x: 1, z: 0 }, (approach.x - p.x) / walkSpeed)
    assert.ok(Math.hypot(p.x - approach.x, p.z - approach.z) < 1e-6)
    updateInteraction(p, Math.PI / 2, true)
    interactions.update(p, Math.PI / 2, false, false, 2)
    const opened = actions.takeOpened()
    assert.equal(opened?.id, mission)
    assert.equal(opened.inventory.quantity(item), 1)
    actions.reset()
  })
}

test('a classificação no mapa distingue tronco, pedra decorativa, apoio e rocha sólida', () => {
  const at = (x, z) => obstacles.find((o) => o.x === x && o.z === z)
  assert.equal(at(-5.46, -0.29).radius, (3.4 * 0.093) / 2)
  assert.equal(at(-6.93, 6.23), undefined)
  assert.equal(walkHeight(-6.93, 6.23, steps), groundHeight(-6.93, 6.23))
  assert.equal(at(6.64, 3.81), undefined)
  assert.ok(walkHeight(6.64, 3.81, steps) > groundHeight(6.64, 3.81))
  assert.equal(at(-6.42, 6.8).radius, 0.91 / 2)
})

test('a visualização acompanha os pés e reutiliza as linhas ao ligar e desligar', () => {
  const view = createColliderView(scene, obstacles, steps)
  const count = scene.meshes.length
  const player = scene.getMeshByName('player-radius')
  const position = new Vector3(2, 0.1, 3)
  view(true, position)
  assert.ok(player.position.equals(position))
  assert.ok(Math.abs(player.getVerticesData('position')[0] - playerRadius) < 1e-6)
  view(false, position)
  for (const name of ['solids', 'steps', 'player-radius'])
    assert.equal(scene.getMeshByName(name).isVisible, false)
  position.x++
  view(true, position)
  assert.ok(player.position.equals(position))
  assert.equal(scene.meshes.length, count)
})

test('F2 distingue a área selecionada e mantém disponível a caixa já revistada', () => {
  const view = createColliderView(scene, obstacles, steps, actions)
  const p = new Vector3(2.05, 0, 2.5)
  actions.interactions.update(p, 0, false, true, 0)
  view(false, p, true)
  const west = scene.getMeshByName('crate-west-range')
  const east = scene.getMeshByName('crate-east-range')
  assert.ok(west.isVisible && east.isVisible)
  assert.ok(!west.color.equals(east.color))
  actions.interactions.update(p, 0, false, false, 2)
  view(false, p, true)
  assert.ok(west.isVisible && east.isVisible)
  view(false, p, false)
  assert.ok(!east.isVisible)
  actions.reset()
})

test('as expansões preservam a largura, a origem da pista e a altura da torre', () => {
  assert.equal(mapWidth, side * 1.5)
  assert.equal(mapDepth, side + 5)
  assert.ok(Math.abs(groundHeight(watchtower.x, watchtower.z) - 0.005) < 1e-6)
  assert.ok(Math.abs(groundHeight(-1.13, -3.56) - 0.0765) < 1e-6)
  for (const x of [-edge, 0, edge, mapBounds.maxX]) {
    assert.ok(Math.abs(groundHeight(x, roadZ) - 0.0765) < 1e-6)
    assert.ok(Number.isFinite(groundHeight(x, mapBounds.maxZ)))
  }
})

test('a altura dos pés coincide com o centro de cada triângulo e as encostas são contínuas', () => {
  const mesh = scene.getMeshByName('terrain')
  const positions = mesh.getVerticesData('position')
  const normals = mesh.getVerticesData('normal')
  for (let i = 0; i < cellsX * cells * 2 * 9; i += 9) {
    const x = (positions[i] + positions[i + 3] + positions[i + 6]) / 3
    const y = (positions[i + 1] + positions[i + 4] + positions[i + 7]) / 3
    const z = (positions[i + 2] + positions[i + 5] + positions[i + 8]) / 3
    assert.ok(Math.abs(groundHeight(x, z) - y) < 1e-6)
    assert.ok(normals[i + 1] > 0.85, 'inclinação acima de 32 graus')
  }
  for (const hill of hills) {
    assert.ok(groundHeight(hill.x, hill.z) > 0.65)
    assert.ok(groundHeight(hill.x + hill.rx * 0.5, hill.z) < groundHeight(hill.x, hill.z))
  }
})

test('a água fica dentro dos bloqueios mesmo em passos longos e diagonais', () => {
  const barriers = obstacles.filter((o) => lake.some((p) => p.x === o.x && p.z === o.z))
  assert.equal(barriers.length, lake.length)
  for (const part of lake) {
    assert.ok(groundHeight(part.x, part.z) < waterY)
  }
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16
    const dir = { x: Math.cos(angle), z: Math.sin(angle) }
    const point = { x: 8.4 - 4 * dir.x, z: 3.55 - 4 * dir.z }
    move(point, dir, 1.7, barriers)
    assert.ok(shoreDistance(point.x, point.z) >= 0.31)
    assert.ok(groundHeight(point.x, point.z) > waterY)
  }
})

test('a clareira é plana e comporta o personagem até nos cantos', () => {
  const { x, z, width, depth } = clearing
  for (let i = 0; i <= 22; i++) {
    for (let j = 0; j <= 20; j++) {
      const px = x + width * (i / 22 - 0.5),
        pz = z + depth * (j / 20 - 0.5)
      assert.equal(groundHeight(px, pz), groundHeight(0, 0))
      for (const o of obstacles) {
        const gap =
          'radius' in o
            ? Math.hypot(px - o.x, pz - o.z) - o.radius
            : Math.hypot(
                Math.max(0, Math.abs(px - o.x) - o.width / 2),
                Math.max(0, Math.abs(pz - o.z) - o.depth / 2),
              )
        assert.ok(gap >= 0.31)
      }
    }
  }
})

test('há caminhos transitáveis do posto aos morros, construções e margens', () => {
  const step = 0.2
  const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`
  const queue = [{ x: 0, z: 0 }]
  const seen = new Set([key(0, 0)])
  const directions = [
    { x: 1, z: 0 },
    { x: -1, z: 0 },
    { x: 0, z: 1 },
    { x: 0, z: -1 },
  ]
  for (const start of queue) {
    for (const dir of directions) {
      const x = start.x + dir.x * step,
        z = start.z + dir.z * step
      if (seen.has(key(x, z))) continue
      const end = { ...start }
      move(end, dir, step / walkSpeed, obstacles)
      if (Math.hypot(end.x - x, end.z - z) > 1e-6) continue
      seen.add(key(x, z))
      queue.push(end)
    }
  }
  for (const { x, z } of [
    ...hills,
    clearing,
    { x: 6.2, z: 1.6 },
    { x: 6.4, z: 6.4 },
    { x: 8, z: 0 },
    workshop,
    chapterExit,
    ...Object.values(chapterSites),
  ]) {
    assert.ok(seen.has(key(x, z)), `sem acesso a (${x}, ${z})`)
  }
  for (const building of [house, container]) {
    const { x, z, width } = building
    assert.ok(seen.has(key(x + width / 2 + 0.5, z)))
    assert.ok(!seen.has(key(x, z)))
  }
})

test('a estrada passa pelo limite antigo e o descarte usa o novo apoio do galpão', () => {
  const p = { x: edge - 0.5, z: roadZ }
  move(p, { x: 1, z: 0 }, 10, obstacles)
  assert.ok(Math.abs(p.x - (mapBounds.maxX - playerRadius)) < 1e-6)
  const { traversal } = actions
  const inside = { x: workshop.x, z: workshop.z }
  assert.equal(traversal.groundY(inside), workshopFloor)
  assert.equal(traversal.dropPosition(inside, Math.PI)?.y, workshopFloor)
})

test('a placa permite abaixar entre os postes, com espaço real para a malha do sobrevivente', () => {
  const { traversal } = actions
  const player = createPlayer(scene, shadows, itemModels)
  const panel = {
    ...destinationSign,
    z: destinationSign.z - 0.087,
    width: 1.93,
    depth: 0.065,
    bottom: 1.3,
  }
  const p = player.position
  const vertex = Vector3.Zero()
  for (const side of [-1, 1]) {
    assert.equal(
      traversal.ducking({ ...panel, x: panel.x + side * (panel.width / 2 + 0.01), y: 0 }),
      0,
    )
    assert.equal(traversal.ducking({ ...panel, z: panel.z + side * 0.6, y: 0 }), 0)
  }
  let peak = 0
  for (const approach of [-1, 1]) {
    player.reset()
    p.set(panel.x, 0, panel.z + approach * 1.7)
    player.animate(0, 0, 0, undefined, 0, approach < 0 ? 0 : Math.PI)
    for (let frame = 0; frame < 100; frame++) {
      const lastZ = p.z
      traversal.update(p, { x: 0, z: -approach }, 1 / 60)
      const duck = traversal.ducking(p)
      peak = Math.max(peak, duck)
      player.animate(
        0,
        p.z - lastZ,
        1 / 60,
        undefined,
        0,
        undefined,
        undefined,
        undefined,
        undefined,
        false,
        duck,
      )
      if (Math.abs(p.z - panel.z) > 1.2) continue
      for (const mesh of player.meshes.filter((mesh) => mesh.isEnabled())) {
        const positions = mesh.getVerticesData('position')
        const matrix = mesh.computeWorldMatrix(true)
        for (let i = 0; i < positions.length; i += 3) {
          vertex.set(positions[i], positions[i + 1], positions[i + 2])
          Vector3.TransformCoordinatesToRef(vertex, matrix, vertex)
          if (Math.abs(vertex.z - panel.z) <= panel.depth / 2)
            assert.ok(vertex.y <= panel.bottom, `altura ${vertex.y}; z=${p.z}; flexão=${duck}`)
        }
      }
    }
    assert.ok((p.z - panel.z) * approach < -1)
    assert.equal(traversal.ducking(p), 0)
  }
  assert.ok(peak > 0.7)
  scene.getTransformNodeByName('survivor').dispose()
  const blocked = { x: panel.x + 0.72, y: 0, z: panel.z - 1 }
  traversal.update(blocked, { x: 0, z: 1 }, 1)
  assert.ok(Math.abs(blocked.z - (-1.06 - 0.13 / 2 - playerRadius)) < 1e-6)
  const tooLow = new Traversal([], [], [{ ...panel, bottom: 0.9 }])
  const pLow = { x: panel.x, y: 0, z: panel.z - 1 }
  tooLow.update(pLow, { x: 0, z: 1 }, 1)
  assert.ok(pLow.z < panel.z - playerRadius)
})

test('os trechos expostos do eletroduto não cruzam o asfalto', () => {
  const cable = scene.getMeshByName('service-conduit')
  const vertices = cable.getVerticesData('position')
  const indices = cable.getIndices()
  for (let i = 0; i < indices.length; i += 3) {
    const z = [indices[i], indices[i + 1], indices[i + 2]].map((index) => vertices[index * 3 + 2])
    assert.ok(
      z.every((value) => value > roadZ + asphaltHalfWidth) ||
        z.every((value) => value < roadZ - asphaltHalfWidth),
    )
  }
})

test('a bancada fabrica somente ao concluir e preserva o martelo, mesmo com a mochila cheia', () => {
  const { interactions } = actions
  actions.reset()
  backpack.reset()
  const near = chapterSites['workshop-bench']
  const away = { x: near.x, z: -1.55 }
  const recipe = 'improvised-crowbar'
  const press = (point) => updateInteraction(point, 0, true)
  const make = () => {
    const blocker = actions.startCraft(recipe, near, 0)
    if (!blocker) updateInteraction(near, 0, false)
    return blocker
  }
  press(away)
  assert.equal(actions.takeCraftingRequest(), false)
  press(near)
  assert.equal(interactions.selected.id, 'workshop-bench')
  assert.equal(actions.takeCraftingRequest(), true)
  assert.equal(actions.takeCraftingRequest(), false)
  assert.match(make(), /materiais/)
  backpack.add('metal-bar', 1)
  assert.match(make(), /ferramenta/)
  backpack.add('hammer', 1)
  backpack.add('wood', backpack.available('wood'))
  assert.equal(backpack.occupied, backpack.capacity)
  assert.match(actions.startCraft(recipe, away, 0), /Aproxime-se/)
  assert.equal(make(), undefined)
  assert.ok(make())
  interactions.update(near, 0, false, false, 1.4)
  assert.equal(interactions.activeAction.gesture, 'craft')
  assert.equal(backpack.quantity('metal-bar'), 1)
  assert.equal(backpack.quantity('crowbar'), 0)
  interactions.update(near, 0, true, false, 4)
  assert.equal(interactions.progress, null)
  assert.equal(backpack.quantity('metal-bar'), 1)
  assert.equal(make(), undefined)
  backpack.remove('hammer', 1)
  assert.match(interactions.update(near, 0, false, false, 4), /ferramenta/)
  assert.equal(backpack.quantity('metal-bar'), 1)
  backpack.add('hammer', 1)
  assert.equal(make(), undefined)
  assert.equal(interactions.update(near, 0, false, false, 3.6), 'Pé de cabra +1')
  assert.equal(interactions.update(near, 0, false, false, 4), undefined)
  assert.equal(backpack.quantity('metal-bar'), 0)
  assert.equal(backpack.quantity('hammer'), 1)
  assert.equal(backpack.quantity('crowbar'), 1)
  assert.equal(backpack.occupied, backpack.capacity)
  backpack.reset()
  actions.reset()
})

test('os componentes visuais da caminhonete são independentes do saque e dos colisores', () => {
  const battery = scene.getMeshByName('truck-battery')
  const tray = scene.getMeshByName('truck-battery-tray')
  const hood = scene.getMeshByName('truck-hood')
  const fuel = scene.getMeshByName('truck-fuel-flap')
  const loot = actions.resources.containers.get('truck-storage').inventory
  const initial = loot.slot(0)
  const colliders = [...obstacles]
  assert.equal(battery.isEnabled(), false)
  truckView.setBatteryInstalled(true)
  truckView.setHood('open')
  truckView.setFuelPortOpen(true)
  assert.ok(battery.isEnabled() && tray.isEnabled() && hood.isEnabled())
  assert.ok(hood.rotation.z > 0 && fuel.rotation.y > 0)
  truckView.setHood('missing')
  truckView.setFuelPortOpen(false)
  assert.equal(hood.isEnabled(), false)
  assert.ok(battery.isEnabled())
  truckView.reset()
  assert.ok(!battery.isEnabled() && hood.isEnabled())
  assert.equal(hood.rotation.z, 0)
  assert.equal(loot.slot(0), initial)
  assert.deepEqual(obstacles, colliders)
})

test('a cabine tem porta articulada, entrada, diagnóstico e saída validada', () => {
  const { truck, driverDoor, interactions, traversal } = actions
  actions.reset()
  backpack.reset()
  const p = new Vector3(
    truckAccess.step.x,
    traversal.groundY(truckAccess.step),
    truckAccess.step.z + 0.025,
  )
  const press = (alternate = false) => updateInteraction(p, Math.PI, !alternate, alternate)
  interactions.update(p, Math.PI, false, false, 0)
  assert.equal(interactions.selected.id, 'truck-driver-door')
  press()
  assert.equal(driverDoor.open, true)
  const latch = driverDoor.leaves[0].points.at(-1)
  const closedZ = latch.z
  assert.equal(truck.cabin, 'entering')
  truck.updateCabin(p, 0.5, driverDoor)
  assert.equal(truck.seating, 0)
  assert.ok(driverDoor.update(1, p))
  assert.ok(latch.z > closedZ + 0.8)
  truck.updateCabin(p, 0.825, driverDoor)
  assert.equal(p.y, truckAccess.board.y)
  truck.updateCabin(p, 0.825, driverDoor)
  assert.equal(driverDoor.open, false)
  assert.equal(truck.cabin, 'entering')
  driverDoor.update(1)
  truck.updateCabin(p, 0, driverDoor)
  assert.equal(truck.cabin, 'seated')
  assert.ok(
    Math.hypot(p.x - truckAccess.seat.x, p.y - truckAccess.seat.y, p.z - truckAccess.seat.z) < 1e-8,
  )
  assert.equal(actions.chapter.has('truck-inspected'), false)
  assert.equal(press(), 'Falta a chave da caminhonete.')
  assert.equal(actions.chapter.has('truck-inspected'), true)
  backpack.add('truck-key', 1)
  assert.equal(press(), 'Falta a bateria da caminhonete.')
  assert.equal(actions.discard(0, 1, p, 0), 0)
  obstacles.push({ ...truckAccess.step, radius: 0.38 })
  assert.equal(press(true), 'Não há espaço para sair da cabine.')
  obstacles.pop()
  press(true)
  assert.equal(truck.cabin, 'exiting')
  assert.equal(driverDoor.open, true)
  driverDoor.update(1)
  truck.updateCabin(p, 2, driverDoor)
  assert.equal(driverDoor.open, false)
  assert.ok(driverDoor.update(1, p))
  truck.updateCabin(p, 0, driverDoor)
  assert.equal(truck.cabin, 'outside')
  assert.equal(p.z, truckAccess.step.z)
  assert.ok(traversal.canWalkGround(p, p))
  backpack.reset()
  actions.reset()
  assert.equal(driverDoor.open, false)
})

test('instalação e abastecimento são canceláveis, atômicos e independentes da ordem do diagnóstico', () => {
  const { truck, interactions, traversal } = actions
  actions.reset()
  backpack.reset()
  backpack.add('car-battery', 1)
  backpack.add('empty-fuel-can', 1)
  backpack.link(0, 'empty-fuel-can')
  backpack.equipQuick(0)
  backpack.add('wood', backpack.available('wood'))
  const press = (p, yaw = 0) => updateInteraction(p, yaw, true)
  const finish = (p, yaw = 0) => interactions.update(p, yaw, false, false, 2.4)
  const source = chapterSites['station-fuel']
  press(source)
  assert.equal(interactions.activeAction.gesture, 'fill-fuel-can')
  interactions.update(source, 0, true, false, 2.4)
  assert.equal(backpack.quantity('empty-fuel-can'), 1)
  assert.equal(backpack.quantity('filled-fuel-can'), 0)
  press(source)
  assert.equal(finish(source), 'Galão abastecido.')
  assert.equal(backpack.quantity('empty-fuel-can'), 0)
  assert.equal(backpack.quick(0).id, 'filled-fuel-can')
  assert.equal(backpack.occupied, backpack.capacity)
  press(truckAccess.battery)
  assert.equal(interactions.activeAction.gesture, 'install-battery')
  interactions.update(truckAccess.battery, 0, true, false, 2.4)
  assert.equal(backpack.quantity('car-battery'), 1)
  assert.equal(truck.batteryInstalled, false)
  press(truckAccess.battery)
  assert.equal(finish(truckAccess.battery), 'Bateria instalada.')
  assert.equal(backpack.quantity('car-battery'), 0)
  assert.ok(scene.getMeshByName('truck-battery').isEnabled())
  backpack.add('truck-key', 1)
  assert.equal(truck.diagnose(backpack), 'Falta combustível.')
  press(truckAccess.fuel)
  assert.equal(interactions.activeAction.gesture, 'refuel-truck')
  interactions.update(truckAccess.fuel, 0, true, false, 2.4)
  assert.equal(backpack.quantity('filled-fuel-can'), 1)
  assert.equal(truck.fueled, false)
  press(truckAccess.fuel)
  assert.equal(finish(truckAccess.fuel), 'Caminhonete abastecida. Galão vazio devolvido.')
  assert.equal(truck.diagnose(backpack), 'A caminhonete está pronta para partir.')
  assert.equal(backpack.quantity('filled-fuel-can'), 0)
  assert.equal(backpack.quantity('empty-fuel-can'), 1)
  assert.equal(backpack.quick(0).id, 'empty-fuel-can')
  assert.equal(backpack.quantity('truck-key'), 1)
  assert.equal(truck.refuel(backpack), false)
  assert.equal(backpack.quantity('empty-fuel-can'), 1)
  actions.restoreResources()
  assert.ok(truck.batteryInstalled && truck.fueled)
  const step = { ...truckAccess.step, y: traversal.groundY(truckAccess.step) }
  step.z += 0.025
  assert.equal(truck.startEngine(backpack), false)
  press(step, Math.PI)
  actions.driverDoor.update(1, step)
  truck.updateCabin(step, 2, actions.driverDoor)
  actions.driverDoor.update(1)
  truck.updateCabin(step, 0, actions.driverDoor)
  backpack.remove('truck-key', 1)
  assert.equal(press(step), 'Falta a chave da caminhonete.')
  assert.equal(truck.engineRunning, false)
  backpack.add('truck-key', 1)
  assert.equal(press(step), 'Motor ligado.')
  assert.equal(truck.engineRunning, true)
  assert.equal(actions.driverDoor.open, false)
  assert.equal(truck.startEngine(backpack), false)
  truck.exit(0)
  assert.equal(truck.cabin, 'seated')

  const lamp = scene.getMeshByName('truck-headlight-lit')
  assert.equal(lamp.isEnabled(), false)
  assert.equal(scene.getLightByName('truck-headlight-beam').isEnabled(), false)
  truckView.beginDeparture()
  const parked = departureFrame(1.2)
  truckView.drive(parked)
  assert.equal(lamp.isEnabled(), true)
  assert.equal(scene.getLightByName('truck-headlight-beam').isEnabled(), true)
  const front = scene.getMeshByName('truck-front-frame')
  const anchor = new Vector3(truckPosition.x, 0, truckPosition.z)
  const mid = departureFrame(4)
  truckView.drive(mid)
  const moved = Vector3.TransformCoordinates(anchor, front.computeWorldMatrix(true))
  assert.ok(Vector3.Distance(moved, new Vector3(mid.x, mid.y, mid.z)) < 1e-5)
  const exit = departureFrame(departureDuration)
  truckView.drive(exit)
  const result = chapterHandoff(exit, { totalMinutes: 487 }, backpack, truck)
  assert.deepEqual(result.player, exit.driver)
  assert.equal(result.totalMinutes, 487)
  assert.equal(result.truck.engineRunning, true)
  assert.equal(result.inventory.shortcuts[0], 'empty-fuel-can')
  assert.equal(result.inventory.equipped, 'empty-fuel-can')
  backpack.reset()
  actions.reset()
  assert.ok(result.inventory.slots.some((stack) => stack?.id === 'truck-key'))
  assert.equal(truck.engineRunning, false)
  assert.equal(lamp.isEnabled(), false)
  assert.equal(scene.getLightByName('truck-headlight-beam').isEnabled(), false)
  assert.ok(
    Vector3.Distance(Vector3.TransformCoordinates(anchor, front.getWorldMatrix()), anchor) < 1e-6,
  )
  assert.ok(
    !truck.batteryInstalled && !truck.fueled && !scene.getMeshByName('truck-battery').isEnabled(),
  )
})

test('a saída cinematográfica passa pela barreira móvel e pelos sólidos da estrada', () => {
  const ahead = obstacles.filter(
    ({ x, z }) => x > truckPosition.x + 1.8 && !(Math.abs(x - barrier.x) < 0.03 && z === barrier.z),
  )
  let previousX = truckPosition.x
  for (let i = 0; i <= 540; i++) {
    const frame = departureFrame((departureDuration * i) / 540)
    assert.ok(frame.x >= previousX)
    previousX = frame.x
    const cos = Math.cos(frame.yaw)
    const sin = Math.sin(frame.yaw)
    for (const obstacle of ahead) {
      const dx = obstacle.x - frame.x
      const dz = obstacle.z - frame.z
      const forward = Math.abs(dx * cos - dz * sin)
      const lateral = Math.abs(dx * sin + dz * cos)
      const length = 1.87
      const width = 0.99
      const blocked =
        'radius' in obstacle
          ? Math.hypot(Math.max(0, forward - length), Math.max(0, lateral - width)) <
            obstacle.radius
          : Math.abs(dx) < obstacle.width / 2 + length * cos + width * Math.abs(sin) &&
            Math.abs(dz) < obstacle.depth / 2 + length * Math.abs(sin) + width * cos &&
            forward < length + (obstacle.width * cos + obstacle.depth * Math.abs(sin)) / 2 &&
            lateral < width + (obstacle.width * Math.abs(sin) + obstacle.depth * cos) / 2
      assert.ok(
        !blocked,
        `caminhonete em (${frame.x}, ${frame.z}); sólido ${JSON.stringify(obstacle)}`,
      )
    }
  }
  const end = departureFrame(departureDuration)
  const contact = departureFrame(4.2)
  assert.equal(contact.barrierPush, 0)
  assert.ok(contact.x + 1.87 < barrier.x)
  assert.ok(departureFrame(4.7).barrierPush > 0)
  assert.equal(departureFrame(5.25).barrierPush, 1)
  assert.equal(end.x, chapterExit.x)
  assert.equal(end.z, chapterExit.z)
  assert.equal(end.fade, 1)
  assert.equal(end.complete, true)
})

test('o martelo e a barra usam busca e transferência nas aproximações da faixa leste', () => {
  actions.reset()
  for (const [id, item, site] of [
    ['camp-supplies', 'hammer', chapterSites['camp-hammer']],
    ['wreck-parts', 'metal-bar', chapterSites['wreck-metal']],
  ]) {
    updateInteraction(site, 0, true)
    actions.interactions.update(site, 0, false, false, 2)
    const opened = actions.takeOpened()
    assert.equal(opened?.id, id)
    assert.equal(opened.inventory.quantity(item), 1)
  }
  actions.reset()
})

// Os deslocamentos entre locais são abreviados. A partida e o saque são contínuos.
for (const earlyFuel of [false, true]) {
  test(`capítulo 01: do saque à saída, ${earlyFuel ? 'combustível primeiro' : 'diagnóstico primeiro'}`, (t) => {
    const { interactions, traversal, truck, driverDoor, chapter } = actions
    function reset() {
      backpack.reset()
      actions.reset()
    }
    reset()
    t.after(reset)

    function act(p, yaw = 0) {
      updateInteraction(p, yaw, true)
      return interactions.update(p, yaw, false, false, 4)
    }
    function collect(p, item, yaw = 0) {
      act({ ...p }, yaw)
      const storage = actions.takeOpened()
      assert.equal(storage?.campaignItem, item)
      const source = storage.inventory
      const index = Array.from({ length: source.capacity }, (_, i) => i).find(
        (i) => source.slot(i)?.id === item,
      )
      assert.equal(source.transfer(index, backpack), 1)
      assert.equal(source.quantity(item), 0)
      assert.equal(backpack.quantity(item), 1)
    }
    function open(id, point) {
      const { door } = actions.doorways.find((entry) => entry.id === id)
      act(point)
      door.update(1, point)
      assert.ok(door.open && !door.moving, id)
    }
    function enterOrExit(p, exit) {
      updateInteraction(p, Math.PI, !exit, exit)
      driverDoor.update(1, p)
      truck.updateCabin(p, 2, driverDoor)
      driverDoor.update(1)
      truck.updateCabin(p, 0, driverDoor)
      assert.equal(truck.cabin, exit ? 'outside' : 'seated')
    }
    function ignition(expected) {
      const p = { ...truckAccess.step, y: traversal.groundY(truckAccess.step) }
      p.z += 0.025
      enterOrExit(p, false)
      assert.equal(updateInteraction(p, Math.PI, true), expected)
      if (!truck.engineRunning) enterOrExit(p, true)
    }
    function key() {
      traversal.platform = 'tower'
      const y = platforms.tower.y
      open('tower-access', { x: towerDoor.x + 0.08, y, z: towerDoor.z - 0.55 })
      collect({ x: towerDoor.x + 0.08, y, z: towerDoor.z + 1.16 }, 'truck-key', Math.PI / 2)
      traversal.platform = undefined
    }
    function fuel() {
      open('container', { x: -1.13, z: container.z })
      collect({ x: container.x - 1, z: container.z }, 'empty-fuel-can')
      act({ ...chapterSites['station-fuel'] })
      assert.equal(backpack.quantity('filled-fuel-can'), 1)
      act({ ...truckAccess.fuel })
      assert.ok(truck.fueled)
      assert.equal(backpack.quantity('empty-fuel-can'), 1)
    }

    if (!earlyFuel) {
      ignition('Falta a chave da caminhonete.')
      key()
      ignition('Falta a bateria da caminhonete.')
    }
    collect(chapterSites['camp-hammer'], 'hammer')
    collect(chapterSites['wreck-metal'], 'metal-bar')
    const bench = { ...chapterSites['workshop-bench'] }
    act(bench)
    assert.ok(actions.takeCraftingRequest())
    assert.equal(actions.startCraft('improvised-crowbar', bench, 0), undefined)
    updateInteraction(bench, 0, false)
    interactions.update(bench, 0, false, false, 4)
    assert.ok(chapter.has('crowbar-made'))
    assert.equal(backpack.quantity('metal-bar'), 0)
    backpack.equip('crowbar')
    if (earlyFuel) fuel()
    open('house-entry', { x: houseDoor.x + 0.1, z: houseDoor.z - 0.52 })
    collect({ x: house.x + 0.31, y: houseFloor, z: house.z - 0.62 }, 'car-battery', Math.PI / 2)
    act({ ...truckAccess.battery })
    assert.ok(truck.batteryInstalled)
    assert.equal(backpack.quantity('car-battery'), 0)
    if (earlyFuel) {
      assert.equal(chapter.has('truck-inspected'), false)
      key()
    } else {
      ignition('Falta combustível.')
      fuel()
    }
    ignition('Motor ligado.')
    const end = departureFrame(departureDuration)
    const result = chapterHandoff(end, { totalMinutes: 540 }, backpack, truck)
    assert.equal(result.destination, 'Vila Nova')
    assert.ok(result.truck.engineRunning && result.truck.fueled && result.truck.batteryInstalled)
    assert.deepEqual(
      result.inventory.slots
        .filter(Boolean)
        .map((s) => s.id)
        .sort(),
      ['crowbar', 'empty-fuel-can', 'hammer', 'truck-key'],
    )
  })
}
