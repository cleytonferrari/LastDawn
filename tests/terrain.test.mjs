import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { buildWorld } from '../src/world/world.ts'
import { cells, groundHeight } from '../src/world/terrain.ts'
import {
  clearing,
  container,
  edge,
  hills,
  house,
  lake,
  roadZ,
  shoreDistance,
  side,
  waterY,
} from '../src/world/layout.ts'
import { move, walkSpeed } from '../src/world/movement.ts'

// Monta as malhas e os colisores reais sem navegador, GPU ou ciclo de jogo.
const engine = new NullEngine()
const scene = new Scene(engine)
const obstacles = buildWorld(scene, { addShadowCaster() {} })
after(() => engine.dispose())

test('a área quase triplica e o posto e a pista conservam a altura original', () => {
  assert.ok(Math.abs(side ** 2 / 13 ** 2 - 3) < 0.01)
  assert.ok(Math.abs(groundHeight(-2, 1.55) - 0.005) < 1e-6)
  assert.ok(Math.abs(groundHeight(-1.13, -3.56) - 0.0765) < 1e-6)
  for (const x of [-edge, 0, edge]) {
    assert.ok(Math.abs(groundHeight(x, roadZ) - 0.0765) < 1e-6)
    assert.ok(Number.isFinite(groundHeight(x, edge)))
  }
})

test('a altura dos pés coincide com o centro de cada triângulo e as encostas são contínuas', () => {
  const mesh = scene.getMeshByName('terrain')
  const positions = mesh.getVerticesData('position')
  const normals = mesh.getVerticesData('normal')
  for (let i = 0; i < cells * cells * 2 * 9; i += 9) {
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
  ]) {
    assert.ok(seen.has(key(x, z)), `sem acesso a (${x}, ${z})`)
  }
  for (const building of [house, container]) {
    const { x, z, width } = building
    assert.ok(seen.has(key(x + width / 2 + 0.5, z)))
    assert.ok(!seen.has(key(x, z)))
  }
})
