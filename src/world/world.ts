import type { Scene } from '@babylonjs/core/scene'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import { createShapes } from '../graphics/shapes.ts'
import { tower } from '../entities/tower.ts'
import { createTruckView, truck } from '../entities/truck.ts'
import { pine } from '../entities/vegetation.ts'
import { createTerrainMesh } from '../graphics/terrainMesh.ts'
import { buildExpansion } from './expansion.ts'
import {
  crates,
  edge,
  mapBounds,
  mapCenterX,
  mapCenterZ,
  mapDepth,
  mapWidth,
  side,
  truckPosition,
  watchtower,
  workbench,
} from './layout.ts'
import { buildChapterExpansion } from './chapterExpansion.ts'
import { createWorldActions } from './actions.ts'
import { groundHeight } from './terrain.ts'
import { barrier, ladders, type Overhead } from './traversal.ts'
import { crateTop, crateWidth } from './contacts.ts'
import type { Obstacle } from './movement'
import { rockKind, type Rock } from './surfaces.ts'
import { asphaltDetails, dressWorld } from './setDressing.ts'
import { chip } from '../graphics/weathering.ts'
import { Inventory } from '../items/inventory.ts'
import { createItemModels, createResourceMeshes } from '../rendering/resources.ts'
import { buildCave } from '../entities/cave.ts'
import { buildPlayground } from '../entities/playground.ts'

export function buildWorld(
  scene: Scene,
  shadows: ShadowGenerator,
  pack = new Inventory(),
  resourceFeedback: (success: boolean) => void = () => {},
  barricadeSound: Parameters<typeof createWorldActions>[8] = () => {},
) {
  const shapes = createShapes(scene)
  const obstacles: Obstacle[] = []
  const overhead: Overhead[] = []
  const rocks: Rock[] = []
  const { box, cylinder } = shapes
  const wood = '#725946'
  const water = createTerrainMesh(scene, shadows)
  box('#614838', mapCenterX, -1.05, mapCenterZ, mapWidth - 0.1, 0.42, mapDepth - 0.1)
  box('#926444', mapCenterX, -0.58, mapCenterZ, mapWidth - 0.04, 0.75, mapDepth - 0.04)
  // Semente fixa para manter a mesma distribuição em cada carregamento.
  let seed = 41
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 48; i++) {
    const p = (random() - 0.5) * (side - 1)
    const y = -0.31 - random() * 0.56
    const color = i % 2 ? '#79523b' : '#ab7951'
    const stratum = 0.15 + random() * 0.59
    box(color, p, y, -edge + 0.02, stratum, 0.13, 0.02)
    box(
      color,
      mapBounds.maxX - 0.02,
      y,
      mapCenterZ + (p * mapDepth) / side,
      0.02,
      0.16,
      0.18 + random() * 0.54,
    )
    box(color, mapCenterX + (p * mapWidth) / side, y, mapBounds.maxZ - 0.02, stratum, 0.13, 0.02)
    if (i % 2 === 0) box(color, mapCenterX + side / 2 + p / 2, y, -edge + 0.02, stratum, 0.13, 0.02)
  }
  for (let i = 0; i < 30; i++) {
    const x = random() * 12 - 6
    const z = -4.6 + random() * 2.6
    const width = 0.12 + random() * 0.47
    chip(shapes, i % 3 ? '#686054' : '#554e46', x, 0.079, z, width, 0.11, 'xz', random() - 0.5)
  }
  asphaltDetails(shapes)
  tower(shapes, watchtower.x, watchtower.z)
  obstacles.push({
    x: ladders.tower.bottom.x - 0.36,
    z: ladders.tower.bottom.z,
    width: 0.09,
    depth: 0.86,
  })
  obstacles.push({ x: watchtower.x + 0.04, z: watchtower.z, width: 2.56, depth: 2.48 })
  truck(shapes, truckPosition.x, truckPosition.z)
  // Carroceria e eixos: os pneus só alargam a passagem junto às rodas.
  obstacles.push({ x: -1.305, z: -3.56, width: 4.21, depth: 1.66 })
  for (const x of [-2.5, 0]) obstacles.push({ x, z: -3.56, width: 0.81, depth: 1.89 })
  for (const [x, z, h] of [
    [-5.46, -0.29, 3.4],
    [-5.15, 2.33, 4.7],
    [-4.34, 4.85, 3.6],
    [-2.73, 7.31, 4],
    [0.02, 6.62, 3.1],
    [2.85, 5, 4.85],
    [5.21, 4.72, 3.37],
    [5.46, 2.83, 2.14],
    [-5.61, -5.68, 2.65],
    [4.97, -5.7, 2.76],
    [3.47, -5.9, 1.38],
  ]) {
    obstacles.push(pine(shapes, x, z, h))
  }
  shapes.group('grass', false)
  for (let i = 0; i < 135; i++) {
    const x = random() * 12.4 - 6.2,
      z = random() * 12.4 - 6.2
    if (
      (z > -5.15 && z < -1.42) ||
      (Math.abs(x - watchtower.x) < 2.95 && Math.abs(z - watchtower.z) < 2.3)
    )
      continue
    const y = groundHeight(x, z)
    shapes.bend()
    const tuftWidth = 0.2 + random() * 0.65
    if (i % 5 === 0) {
      const size = 0.26 + random() * 0.55
      rocks.push({ x, z, radius: size / 2 })
      cylinder('#92877a', x, y + size * 0.2, z, size, size * 0.47, size * 0.58, 6).rotation.z = 0.21
    } else {
      shapes.bend(y)
      for (const j of [-1, 0, 1])
        cylinder(
          i % 3 ? '#74784b' : '#aa9564',
          x + j * tuftWidth * 0.16,
          y + 0.1,
          z,
          0.102,
          0.18 + random() * 0.23,
          0,
          4,
        ).rotation.z = -j * 0.44
    }
  }
  for (const x of [-5, 4.3]) {
    shapes.group('pole')
    obstacles.push({ x, z: -1.15, width: 0.18, depth: 0.18 })
    const lean = x < 0 ? 0.045 : -0.024
    box(wood, x - lean * 1.93, 1.93, -1.15, 0.18, 3.86, 0.18).rotation.z = lean
    box('#3f3730', x - lean * 3.56, 3.56, -1.15, 0.16, 0.13, 1.47)
    box('#82715d', x - lean * 1.25, 1.25, -1.245, 0.033, 1.46, 0.012).rotation.z = lean
    for (const side of [-1, 1])
      cylinder('#51524a', x - lean * 3.72, 3.72, -1.15 + side * 0.52, 0.14, 0.22)
  }
  shapes.group('wires')
  for (const side of [-1, 1]) {
    const sag = (t: number) => 3.8 - (0.89 + side * 0.21) * 4 * t * (1 - t)
    for (let i = 0; i < 12; i++) {
      if (side > 0 && i >= 7 && i <= 9) continue
      const dy = sag((i + 1) / 12) - sag(i / 12)
      const step = 9.56 / 12
      box(
        '#343638',
        -5.17 + (i + 0.5) * step,
        sag(i / 12) + dy / 2,
        -1.15 + side * 0.52,
        Math.hypot(step, dy) + 0.01,
        0.036,
        0.036,
      ).rotation.z = Math.atan2(dy, step)
    }
  }
  box('#393631', 0.63, 2.29, -0.63, 0.027, 1.23, 0.027).rotation.z = 0.25
  for (const [x, z] of [
    [1.1, 0.61],
    [1.62, 1.21],
    [-3.86, -0.67],
  ]) {
    shapes.group('barrel')
    cylinder('#8c5945', x, 0.41, z, 0.59, 0.82, 0.59, 12)
    obstacles.push({ x, z, radius: 0.615 / 2 })
    for (const y of [0.17, 0.62]) cylinder('#543e32', x, y, z, 0.615, 0.065, 0.615, 12)
  }
  for (const { id, x, z } of crates) {
    shapes.group(id)
    box('#9b805b', x, crateTop / 2, z, crateWidth, crateTop, crateWidth)
    obstacles.push({ x, z, width: 0.96, depth: 0.96 })
    for (const y of [0.12, 0.8]) box(wood, x, y, z, 0.96, 0.12, 0.96)
    box(wood, x + 0.46, 0.46, z, 0.05, 0.12, 1).rotation.x = 0.65
    box(wood, x, 0.46, z - 0.46, 1, 0.12, 0.05).rotation.z = 0.65
    for (let i = -1; i <= 1; i++)
      box(i % 2 ? '#927753' : '#ad9067', x + i * 0.303, crateTop - 0.004, z, 0.291, 0.01, 0.92)
  }
  // Barreira na pista.
  shapes.group('barrier')
  // Os pés baixos da barreira não estendem a largura da travessa inteira.
  obstacles.push({ x: 3.18, z: -3.65, width: 0.26, depth: 2 })
  for (const z of [-4.35, -2.95]) {
    box(wood, 3.12, 0.52, z, 0.14, 0.94, 0.13)
    box('#543e32', 3.12, 0.15, z, 0.7, 0.14, 0.18)
  }
  box('#c2ad88', barrier.x, barrier.top - 0.19, barrier.z, barrier.width, 0.38, 2)
  for (let i = -2; i <= 2; i++)
    box(i % 2 ? '#9a624c' : '#a47657', 3.27, 0.83, -3.65 + i * 0.37, 0.03, 0.415, 0.18).rotation.x =
      -0.45
  buildExpansion(shapes, obstacles, rocks)
  dressWorld(shapes, obstacles)
  buildChapterExpansion(shapes, obstacles, overhead)
  buildCave(shapes, obstacles, overhead)
  buildPlayground(shapes, obstacles)
  const steps: Rock[] = []
  for (const rock of rocks) {
    const kind = rockKind(rock)
    if (kind === 'solid') obstacles.push(rock)
    if (kind === 'walkable') steps.push(rock)
  }
  const batches = shapes.bake(shadows)
  const truckView = createTruckView(
    batches.filter(({ mesh }) => mesh.name.startsWith('truck-')).map(({ mesh }) => mesh),
    truckPosition.x,
    truckPosition.z,
  )
  const itemModels = createItemModels(scene)
  const resourceMesh = createResourceMeshes(itemModels, shadows)
  const craftStock = resourceMesh({
    id: 'workshop-crafting-stock',
    item: 'metal-bar',
    quantity: 1,
    position: { x: workbench.x + 0.14, z: workbench.z - 0.12, y: workbench.y + 0.012 },
  })
  craftStock.unfreezeWorldMatrix()
  craftStock.rotation.y = 0.11
  craftStock.freezeWorldMatrix()
  craftStock.setEnabled(false)
  const actions = createWorldActions(
    obstacles,
    batches,
    water,
    steps,
    pack,
    resourceMesh,
    resourceFeedback,
    truckView,
    barricadeSound,
    overhead,
  )
  return { obstacles, steps, batches, water, actions, truckView, itemModels, craftStock }
}
