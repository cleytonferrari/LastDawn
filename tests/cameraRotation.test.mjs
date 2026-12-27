import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CameraRotation } from '../src/camera/rotation.ts'
import { direction } from '../src/controls/movement.ts'

test('rotação interpola, aceita novo destino e restaura a orientação', () => {
  const camera = new CameraRotation()
  camera.turn(1)
  camera.update(0.175)
  assert.ok(Math.abs(camera.angle - Math.PI / 4) < 1e-10)
  camera.update(0.175)
  assert.ok(Math.abs(camera.angle - Math.PI / 2) < 1e-10)
  camera.setTarget(Math.PI)
  camera.update(0.35)
  assert.equal(camera.angle, Math.PI)
  camera.reset()
  assert.equal(camera.angle, 0)
})

test('movimento acompanha o ângulo contínuo sem alterar a velocidade', () => {
  const keys = new Set(['KeyW'])
  for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const movement = direction(keys, undefined, angle)
    assert.ok(Math.abs(Math.hypot(movement.x, movement.z) - 1) < 1e-10)
  }
})
