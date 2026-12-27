import assert from 'node:assert/strict'
import test from 'node:test'
import { Interactions } from '../src/world/interactions.ts'
import { createMenuReader } from '../src/controls/gamepad.ts'

const origin = { x: 0, z: 0 }
function object(id, x, z) {
  return {
    id,
    areas: [{ x, z, radius: 1.5 }],
    available: () => true,
    label: () => id,
    execute: () => id,
  }
}

test('alcance inclusivo, direção, distância e desempate estável escolhem uma única ação', () => {
  const system = new Interactions()
  const a = object('a', -1, 0)
  system.register(a)
  assert.throws(() => system.register(a), /duplicado/)
  system.register(object('b', 1, 0))
  const press = (x, yaw) => system.update({ x, z: 0 }, yaw, false, true, 0)
  assert.equal(press(0, 0), 'a')
  assert.equal(press(0, Math.PI / 2), 'b')
  assert.equal(press(-0.49, Math.PI / 2), 'a')
  assert.equal(press(2.5, 0), 'b')
  assert.equal(press(2.51, 0), undefined)
  assert.equal(system.selected, undefined)
})

test('movimento e perda de alcance cancelam; tempo suspenso e novas pressões preservam progresso', () => {
  const system = new Interactions()
  system.register({ ...object('busca', 1, 0), duration: 2 })
  const update = (seconds, pressed = false, moving = false) =>
    system.update(origin, 0, moving, pressed, seconds)
  update(0, true)
  update(1)
  update(0, true)
  assert.equal(system.progress, 0.5)
  assert.equal(update(1, false, true), undefined)
  assert.equal(system.progress, null)
  update(0, true)
  system.update({ x: 4, z: 0 }, 0, false, false, 1)
  assert.equal(system.progress, null)
  update(0, true)
  assert.equal(update(1.99), undefined)
  assert.equal(update(0.01), 'busca')
  assert.equal(update(2), undefined)
})

test('Cruz mantida ao entrar no jogo só interage após soltar e pressionar novamente', () => {
  const read = createMenuReader()
  const pads = [
    { connected: true, mapping: 'standard', buttons: [{ pressed: true }], axes: [0, 0] },
  ]
  assert.equal(read(pads), 'confirm')
  assert.equal(read(pads, true), undefined)
  pads[0].buttons[0].pressed = false
  read(pads, true)
  pads[0].buttons[0].pressed = true
  assert.equal(read(pads, true), 'confirm')
  assert.equal(read(pads, true), undefined)
})

test('Quadrado e Triângulo mantidos na troca de tela não transferem por acidente', () => {
  const read = createMenuReader()
  const buttons = Array.from({ length: 4 }, () => ({ pressed: false }))
  const pads = [{ connected: true, mapping: 'standard', buttons, axes: [0, 0] }]
  buttons[2].pressed = true
  assert.equal(read(pads, true), 'alternate')
  assert.equal(read(pads, false, true, true), undefined)
  buttons[2].pressed = false
  read(pads, false, true, true)
  buttons[2].pressed = true
  assert.equal(read(pads, false, true, true), 'alternate')
  assert.equal(read(pads, false, true, true), undefined)
  buttons[2].pressed = false
  buttons[3].pressed = true
  assert.equal(read(pads, false, true, true), 'inventory')
  assert.equal(read(pads, true), undefined)
})
