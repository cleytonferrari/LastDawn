import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { buildWorld } from '../src/world/world.ts'
import { Wind } from '../src/world/wind.ts'
import { createAmbientMotion } from '../src/rendering/ambientMotion.ts'
import { createOcclusion } from '../src/rendering/occlusion.ts'
import { createShapes } from '../src/graphics/shapes.ts'
import { FrameStats } from '../src/ui/frameStats.ts'
import { createInteriorView, roomView } from '../src/rendering/interiors.ts'
import {
  playgroundSwing,
  swingSeatOffsets,
  workshop,
  workshopDoor,
  workshopFloor,
} from '../src/world/layout.ts'
import { roomDoorWidth, roomWalls, towerCabin, towerDoor } from '../src/world/roomLayout.ts'
import { platforms } from '../src/world/traversal.ts'

const engine = new NullEngine()
after(() => engine.dispose())
const scene = new Scene(engine)
const shadows = { addShadowCaster() {} }
const { batches, water, obstacles } = buildWorld(scene, shadows)
const motion = createAmbientMotion(batches, water)
const view = new Vector3(1, 1, -1).normalize()
const positions = (mesh) => Float32Array.from(mesh.getVerticesData('position'))

test('raios ortográficos detectam dois obstáculos e preservam vizinhos e material', () => {
  const shapes = createShapes(scene)
  for (const [x, y, z] of [
    [6, 2, 4],
    [7, 3, 3],
    [4, 0, 6],
    [10, 2, 4],
  ]) {
    shapes.group('test')
    shapes.box('#ffeecc', x, y, z, 0.5, 1.2, 0.5)
  }
  const meshes = shapes.bake(shadows).map((b) => b.mesh)
  const original = meshes[0].material
  const fade = createOcclusion(meshes, view)
  const player = new Vector3(5, 0, 5)
  fade(player, 0.05, true, 0.75)
  assert.ok(meshes[0].visibility > 0.25 && meshes[0].visibility < 1)
  fade(player, 1, true, 0.75)
  assert.deepEqual(
    meshes.map((m) => m.visibility),
    [0.25, 0.25, 1, 1],
  )
  assert.equal(original.alpha, 1)
  assert.equal(meshes[2].material, original)
  fade(player, 1, true, 0.5)
  assert.equal(meshes[0].visibility, 0.5)
  fade(Vector3.Zero(), 1, true, 0.5)
  assert.ok(meshes.every((m) => m.visibility === 1 && m.material === original))
})

test('a caminhonete continua opaca quando cobre apenas parte do personagem', () => {
  const copy = obstacles.map((obstacle) => ({ ...obstacle }))
  const meshes = batches.filter((b) => b.occluder).map((b) => b.mesh)
  const fade = createOcclusion(meshes, view)
  const player = new Vector3(-2.1, 0.0765, -2.2)
  fade(player, 1, true, 0.75)
  const modules = meshes.filter(({ name }) => name.startsWith('truck-'))
  assert.ok(modules.length > 1)
  assert.ok(modules.every(({ visibility }) => visibility === 1))
  assert.deepEqual(obstacles, copy)
})

test('a cabine oculta o jogador sem apagar seu piso, a escada ou os pilares', () => {
  const meshes = batches.filter((b) => b.occluder).map((b) => b.mesh)
  const fade = createOcclusion(meshes, new Vector3(0, 0.1, 1).normalize())
  const position = new Vector3(towerDoor.x, platforms.tower.y, towerDoor.z - 0.37)
  fade(position, 1, true, 0.75, 'tower-deck')
  assert.equal(scene.getMeshByName('tower-access-door').visibility, 0.25)
  for (const name of ['tower-deck', 'tower-ladder', 'tower-pillars-1']) {
    assert.equal(scene.getMeshByName(name).visibility, 1)
  }
  fade(position, 1, false, 0.75)
  assert.ok(meshes.every((m) => m.visibility === 1))
})

test('galpão e cabine preservam os rodapés nos quatro ângulos e deixam o vão ao nível do piso', () => {
  const meshes = batches.map(({ mesh }) => mesh)
  const directions = [
    new Vector3(1, 1, 1),
    new Vector3(-1, 1, 1),
    new Vector3(-1, 1, -1),
    new Vector3(1, 1, -1),
  ]
  for (const [id, room, door, floor, width, solids] of [
    ['workshop', workshop, workshopDoor, workshopFloor, 1.52, obstacles],
    ['tower', towerCabin, towerDoor, platforms.tower.y, roomDoorWidth, platforms.tower.solids],
  ]) {
    const definition = roomView(id, id, room, door, floor)
    const view = createInteriorView(scene, meshes, [], [definition])
    const base = scene.getMeshByName(`${id}-wall-base`)
    assert.equal(batches.find(({ mesh }) => mesh === base).occluder, false)
    for (const wall of Object.values(roomWalls(room, width)).flat())
      assert.ok(solids.some((solid) => Object.keys(wall).every((key) => solid[key] === wall[key])))
    const vertices = positions(base)
    const sillTop = []
    for (let i = 0; i < vertices.length; i += 3)
      if (
        Math.abs(vertices[i] - door.x) <= width / 2 + 1e-6 &&
        Math.abs(Math.abs(vertices[i + 2] - door.z) - 0.16) < 1e-5
      )
        sillTop.push(vertices[i + 1])
    assert.ok(Math.abs(Math.max(...sillTop) - floor) < 0.004)
    for (const direction of directions) {
      const inside = new Vector3(room.x, floor, room.z)
      assert.equal(view.update(inside, direction, 1), 1)
      assert.equal(view.reveal.get(scene.getMeshByName(definition.roof)), 1)
      assert.equal(
        definition.walls.filter(({ name }) => view.reveal.get(scene.getMeshByName(name)) === 1)
          .length,
        2,
      )
      assert.ok(!view.reveal.has(base) && base.visibility === 1)
      assert.equal(view.update(new Vector3(door.x, floor, door.z - 0.7), direction, 1), 0)
    }
  }
})

test('objetos só ficam transparentes quando a cobertura combinada esconde a silhueta', () => {
  const shapes = createShapes(scene)
  shapes.group('low-wall')
  shapes.box('#ffeecc', 0, 0.52, -2, 2, 1.04, 0.3)
  shapes.group('upper-wall')
  shapes.box('#ffeecc', 0.68, 1.5, -2, 0.8, 0.95, 0.3)
  const [low, upper] = shapes.bake(shadows).map(({ mesh }) => mesh)
  const fade = createOcclusion([low, upper], new Vector3(0, 0, -1))
  const player = new Vector3(0, 0, 0)
  fade(player, 1, true, 0.75)
  assert.equal(low.visibility, 1)
  assert.equal(upper.visibility, 1)
  player.x = 0.65
  fade(player, 1, true, 0.75)
  assert.equal(low.visibility, 0.25)
  assert.equal(upper.visibility, 0.25)
  player.x = 0
  fade(player, 1, true, 0.75)
  assert.equal(low.visibility, 1)
  assert.equal(upper.visibility, 1)
})

test('vento move copas, vegetação e bandeira, mantendo bases e troncos imóveis', () => {
  const wind = new Wind()
  wind.direction = 90
  assert.ok(Math.abs(wind.x) < 1e-8)
  assert.equal(wind.z, wind.strength)
  const parts = batches.filter((b) => b.anchors && b.mesh.name !== 'glints')
  const originals = parts.map((b) => positions(b.mesh))
  const counts = [scene.meshes.length, scene.materials.length]
  const swing = scene.getMeshByName('playground-swing-loose')
  motion(0.1, wind, false)
  assert.notEqual(swing.rotation.x, 0)
  parts.forEach(({ mesh, anchors }, k) => {
    const before = originals[k],
      after = positions(mesh)
    assert.ok(
      after.some((v, i) => v !== before[i]),
      mesh.name,
    )
    for (let i = 0; i < anchors.length; i++) {
      if (
        Number.isNaN(anchors[i]) ||
        (mesh.name !== 'tower-flag' && before[i * 3 + 1] <= anchors[i])
      )
        assert.equal(after[i * 3 + 2], before[i * 3 + 2])
    }
  })
  wind.enabled = false
  motion(0.1, wind, false)
  assert.equal(swing.rotation.x, 0)
  parts.forEach(({ mesh }, i) => assert.deepEqual(positions(mesh), originals[i]))
  assert.deepEqual([scene.meshes.length, scene.materials.length], counts)
})

test('água responde ao vento, move os reflexos e volta ao plano original', () => {
  const wind = new Wind()
  const glints = scene.getMeshByName('glints')
  const flat = positions(water),
    still = positions(glints)
  const height = () => Math.max(...positions(water).filter((_, i) => i % 3 === 1)) - flat[1]
  wind.intensity = 0
  motion(0.1, wind, true)
  const calm = height()
  assert.ok(calm > 0)
  wind.intensity = 1
  motion(0.1, wind, true)
  assert.ok(height() > calm * 2)
  assert.notDeepEqual(positions(glints), still)
  assert.ok(water.getVerticesData('normal').some((n, i) => i % 3 === 0 && Math.abs(n) > 0.01))
  motion(0.1, wind, false)
  assert.deepEqual(positions(water), flat)
  assert.deepEqual(positions(glints), still)
})

test('os dois assentos reagem à passagem do jogador mesmo sem vento e voltam ao repouso', () => {
  const wind = new Wind()
  wind.enabled = false
  const seats = ['playground-swing-seat', 'playground-swing-loose'].map((name) =>
    scene.getMeshByName(name),
  )
  for (const [index, seat] of seats.entries()) {
    const player = {
      x: playgroundSwing.x + swingSeatOffsets[index],
      z: playgroundSwing.z - 0.7,
      dx: 0,
      dz: 0.05,
    }
    motion(0.1, wind, false, player)
    motion(0.1, wind, false, { ...player, dz: 0 })
    assert.ok(Math.abs(seat.rotation.x) > 0.03)
    assert.equal(seats[1 - index].rotation.x, 0)
    motion(4, wind, false)
    assert.equal(seat.rotation.x, 0)
  }
})

test('FPS separa a janela de 30 quadros da média e exclui pausas e mudanças de período', () => {
  const stats = new FrameStats()
  stats.sample(0, 'day')
  stats.sample(5000, 'night')
  stats.sample(5100, 'night')
  for (let i = 1; i <= 30; i++) stats.sample(5100 + i * 20, 'night')
  assert.equal(stats.recent, 50)
  assert.deepEqual(stats.samples.get('night'), { frames: 31, ms: 700 })
  stats.interrupt()
  stats.sample(20000, 'night')
  assert.equal(stats.recent, 0)
  assert.equal(stats.samples.get('night').ms, 700)
  stats.reset()
  assert.equal(stats.samples.size, 0)
})
