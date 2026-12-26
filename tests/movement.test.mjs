import assert from 'node:assert/strict'
import test from 'node:test'
import { direction } from '../src/controls/movement.ts'
import { move } from '../src/world/movement.ts'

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

test('o corpo inteiro permanece sobre o terreno nos quatro cantos', () => {
  for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
    const pos = { x: 0, z: 0 }
    move(pos, direction(new Set([key])), 8, [])
    close(Math.abs(pos.x), 10.94)
    close(Math.abs(pos.z), 10.94)
  }
})
