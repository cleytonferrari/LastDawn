import assert from 'node:assert/strict'
import test from 'node:test'
import { direction } from '../src/controls/movement.ts'
import { mapBounds } from '../src/world/layout.ts'
import { move, playerRadius, walkSpeed } from '../src/world/movement.ts'
import { rockKind, stepOffset, walkHeight } from '../src/world/surfaces.ts'
import { groundHeight } from '../src/world/terrain.ts'

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} ≠ ${expected}`)
}

test('WASD e setas seguem os eixos da tela isométrica', () => {
  for (const [key, arrow, x, z] of [
    ['KeyW', 'ArrowUp', -1, 1],
    ['KeyD', 'ArrowRight', 1, 1],
    ['KeyS', 'ArrowDown', 1, -1],
    ['KeyA', 'ArrowLeft', -1, -1],
  ]) {
    const vector = direction(new Set([key]))
    assert.deepEqual(vector, direction(new Set([arrow])))
    assert.deepEqual(vector, direction(new Set([key, arrow])))
    close(vector.x, x * Math.SQRT1_2)
    close(vector.z, z * Math.SQRT1_2)
  }
  assert.deepEqual(direction(new Set(['KeyW', 'ArrowDown'])), { x: 0, z: 0 })
})

test('a distância por segundo é igual na diagonal e entre taxas de quadros', () => {
  for (const fps of [15, 30, 60, 144]) {
    for (const keys of [['KeyW'], ['KeyW', 'KeyD']]) {
      const pos = { x: 0, z: 0 }
      const vector = direction(new Set(keys))
      for (let i = 0; i < fps; i++) move(pos, vector, 1 / fps, [])
      close(Math.hypot(pos.x, pos.z), 2.35)
    }
  }
})

test('colisores circulares e retangulares bloqueiam a passagem nos dois sentidos', () => {
  for (const obstacle of [
    { x: 0, z: 0, radius: 0.5 },
    { x: 0, z: 0, width: 1, depth: 2 },
  ]) {
    for (const sign of [-1, 1]) {
      const pos = { x: -2 * sign, z: 0 }
      move(pos, { x: sign, z: 0 }, 2, [obstacle])
      close(pos.x, -0.81 * sign)
      move(pos, { x: -sign, z: 0 }, 0.2, [obstacle])
      close(pos.x, -1.28 * sign)
    }
  }
})

test('uma parede preserva a componente lateral do movimento', () => {
  const pos = { x: -1, z: 0 }
  move(pos, direction(new Set(['KeyD'])), 0.5, [{ x: 0, z: 0, width: 1, depth: 4 }])
  close(pos.x, -0.81)
  close(pos.z, 2.35 * 0.5 * Math.SQRT1_2)
})

test('entrada quase paralela não atravessa a parede ao virar contra ela', () => {
  const walls = [{ x: 0, z: 0, width: 1, depth: 6 }]
  const p = { x: -0.81, z: 0 }
  for (let i = 0; i < 30; i++) move(p, { x: 1e-8, z: 0.8 }, 1 / 60, walls)
  move(p, { x: 1, z: 0 }, 1, walls)
  close(p.x, -0.81)
  close(p.z, walkSpeed * 0.4)
})

test('o corpo inteiro permanece sobre o terreno nos quatro cantos', () => {
  for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
    const pos = { x: 0, z: 0 }
    const dir = direction(new Set([key]))
    move(pos, dir, 16, [])
    close(pos.x, dir.x > 0 ? mapBounds.maxX - playerRadius : mapBounds.minX + playerRadius)
    close(pos.z, dir.z > 0 ? mapBounds.maxZ - playerRadius : mapBounds.minZ + playerRadius)
  }
})

test('impacto diagonal frontal na quina não escolhe um lado nem deriva sob pressão', () => {
  const box = { x: 0, z: 0, width: 1, depth: 1 }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = { x: -sx, z: -sz }
      const dir = { x: sx * Math.SQRT1_2, z: sz * Math.SQRT1_2 }
      for (let frame = 0; frame < 180; frame++) move(p, dir, 1 / 60, [box])
      const contact = 0.5 + playerRadius * Math.SQRT1_2
      close(p.x, -sx * contact)
      close(p.z, -sz * contact)
      const before = { ...p }
      move(p, { x: 0, z: 0 }, 1, [box])
      assert.deepEqual(p, before)
    }
  }
})

test('deslizamento em círculo é simétrico e não ganha velocidade', () => {
  const obstacle = { x: 0, z: 0, radius: 0.5 }
  for (const fps of [15, 60, 144]) {
    const a = { x: -1, z: 0.4 },
      b = { x: 0.4, z: -1 }
    for (let frame = 0; frame < fps; frame++) {
      const before = { ...a }
      move(a, { x: 1, z: 0 }, 1 / fps, [obstacle])
      move(b, { x: 0, z: 1 }, 1 / fps, [obstacle])
      close(a.x, b.z)
      close(a.z, b.x)
      assert.ok(Math.hypot(a.x, a.z) >= 0.81 - 1e-8)
      assert.ok(Math.hypot(a.x - before.x, a.z - before.z) <= walkSpeed / fps + 1e-8)
    }
    assert.ok(a.x > 0.9)
    assert.ok(Math.abs(a.z - 0.81) < 0.001)
  }
})

test('duas paredes bloqueiam uma quina interna e permitem a saída imediata', () => {
  const wall = { x: 0, z: 0, width: 1, depth: 6 }
  const floor = { x: 0, z: 0, width: 6, depth: 1 }
  for (const walls of [
    [wall, floor],
    [floor, wall],
  ]) {
    const p = { x: -1.5, z: -1.5 }
    move(p, { x: 0.6, z: 0.8 }, 2, walls)
    close(p.x, -0.81)
    close(p.z, -0.81)
    move(p, { x: -0.25, z: 0 }, 0.4, walls)
    close(p.x, -0.81 - walkSpeed * 0.1)
    close(p.z, -0.81)
  }
})

test('passagem entre obstáculos adjacentes respeita o diâmetro sem prender na emenda', () => {
  for (const gap of [0.61, 0.62, 0.63]) {
    const walls = [-1, 1].flatMap((sign) =>
      [-0.5, 0.5].map((z) => ({
        x: (sign * (gap + 1)) / 2,
        z,
        width: 1,
        depth: 1,
      })),
    )
    const p = { x: 0, z: -2 }
    move(p, { x: 0, z: 1 }, 2, walls)
    close(p.x, 0)
    if (gap < 2 * playerRadius) assert.ok(p.z < -1)
    else close(p.z, -2 + 2 * walkSpeed)
  }
})

test('pedras pequenas não barram o passo; o apoio intermediário é limitado e contínuo', () => {
  const small = { x: 0, z: 0, radius: 0.18 }
  const step = { ...small, radius: 0.3 }
  const large = { ...small, radius: 0.42 }
  assert.equal(rockKind(small), 'decorative')
  assert.equal(rockKind(step), 'walkable')
  assert.equal(rockKind(large), 'solid')
  const p = { x: -1, z: 0 }
  let previous = groundHeight(p.x, p.z)
  for (let i = 0; i < 100; i++) {
    move(p, { x: 1, z: 0 }, 0.02 / walkSpeed, [])
    const height = walkHeight(p.x, p.z, [step, step])
    assert.ok(Math.abs(height - previous) < 0.02)
    assert.ok(height - groundHeight(p.x, p.z) <= stepOffset + 1e-8)
    if (i === 49) close(height - groundHeight(p.x, p.z), stepOffset)
    previous = height
  }
  close(p.x, 1)
  close(previous, groundHeight(p.x, p.z))
  move(p, { x: -1, z: 0 }, 2, [large])
  close(p.x, playerRadius + large.radius)
})
