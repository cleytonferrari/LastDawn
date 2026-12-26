import assert from 'node:assert/strict'
import test from 'node:test'
import { readGamepads } from '../src/controls/gamepad.ts'
import { direction } from '../src/controls/movement.ts'
import { move } from '../src/world/movement.ts'

function pad(axes = [0, 0], values = {}) {
  const buttons = Array.from({ length: 17 }, (_, index) => {
    const value = values[index] ?? 0
    return { pressed: value > 0.5, value }
  })
  return { connected: true, mapping: 'standard', axes, buttons }
}

const idle = { connected: false, right: 0, forward: 0, zoom: 0 }

test('conecta, desconecta e aceita controle ativo em outro índice', () => {
  const device = pad([1, 0])
  assert.deepEqual(readGamepads([null]), idle)
  assert.deepEqual(readGamepads([null, pad(), device]), { ...idle, connected: true, right: 1 })
  device.connected = false
  assert.deepEqual(readGamepads([null, device]), idle)
  assert.deepEqual(readGamepads([{ ...pad(), mapping: '' }]), idle)
})

test('deadzone radial configurável elimina deriva e reescala o curso restante', () => {
  const centered = { ...idle, connected: true }
  assert.deepEqual(readGamepads([pad([0.1, -0.1])]), centered)
  assert.deepEqual(readGamepads([pad([0.25, 0])], 0.25), centered)
  assert.deepEqual(readGamepads([pad()], 0), centered)
  assert.throws(() => readGamepads([], 1), RangeError)
  assert.ok(readGamepads([pad([0.15, 0.15])], 0.2).right > 0)
  const half = readGamepads([pad([0, -0.625])], 0.25)
  const pos = { x: 0, z: 0 }
  move(pos, direction(new Set(), half), 1, [])
  assert.ok(Math.abs(Math.hypot(pos.x, pos.z) - 2.35 / 2) < 1e-8)
})

test('analógico e direcional seguem WASD sem acelerar nas diagonais', () => {
  for (const [axes, index, key] of [
    [[0, -1], 12, 'KeyW'],
    [[0, 1], 13, 'KeyS'],
    [[-1, 0], 14, 'KeyA'],
    [[1, 0], 15, 'KeyD'],
  ]) {
    const expected = direction(new Set([key]))
    assert.deepEqual(direction(new Set(), readGamepads([pad(axes)])), expected)
    assert.deepEqual(
      direction(new Set(), readGamepads([pad([0.4, 0.7], { [index]: 1 })])),
      expected,
    )
  }
  for (const device of [pad([1, -1]), pad([0, 0], { 12: 1, 15: 1 })]) {
    const { x, z } = direction(new Set(), readGamepads([device]))
    assert.ok(Math.abs(Math.hypot(x, z) - 1) < 1e-8)
  }
})

test('teclado tem prioridade e soltar a tecla devolve o movimento ao controle', () => {
  const keys = new Set(['KeyA'])
  const input = readGamepads([pad([1, 0])])
  assert.deepEqual(direction(keys, input), direction(keys))
  keys.clear()
  assert.deepEqual(direction(keys, input), direction(new Set(['KeyD'])))
  assert.deepEqual(direction(keys, readGamepads([])), { x: 0, z: 0 })
})

test('L2 afasta, R2 aproxima e pressões iguais se cancelam', () => {
  assert.equal(readGamepads([pad([], { 6: 0.75 })]).zoom, -0.75)
  assert.equal(readGamepads([pad([], { 7: 0.5 })]).zoom, 0.5)
  assert.equal(readGamepads([pad([], { 6: 1, 7: 1 })]).zoom, 0)
})
