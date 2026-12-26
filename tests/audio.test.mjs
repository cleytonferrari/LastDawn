import test from 'node:test'
import assert from 'node:assert/strict'
import { daylight, spatial, surfaceAt } from '../src/audio/model.ts'
import { container, roadZ } from '../src/world/layout.ts'

test('superfícies consideram plataformas, estrada, contêiner e pedras', () => {
  assert.equal(surfaceAt({ x: 0, y: 0, z: roadZ }, undefined, []), 'asphalt')
  assert.equal(surfaceAt({ x: 0, y: 3, z: 0 }, 'tower', []), 'wood')
  assert.equal(surfaceAt({ x: 0, y: 2, z: 0 }, 'container', []), 'metal')
  assert.equal(surfaceAt({ ...container, y: 0 }, undefined, []), 'metal')
  assert.equal(surfaceAt({ x: 0, y: 0, z: 0 }, undefined, [{ x: 0, z: 0, radius: 0.5 }]), 'stone')
})

test('transições diurnas são contínuas e periódicas', () => {
  assert.equal(daylight(0), daylight(24))
  assert.equal(daylight(7), 2 / 3)
  assert.equal(daylight(12), 1)
  assert.equal(daylight(20), 0)
  assert.ok(Math.abs(daylight(20 - 1e-6) - daylight(20)) < 1e-5)
})

test('atenuação diminui com distância e pan distingue os lados', () => {
  const listener = { x: 0, y: 0, z: 0 }
  assert.ok(
    spatial({ x: 1, y: 0, z: 0 }, listener).gain > spatial({ x: 8, y: 0, z: 0 }, listener).gain,
  )
  assert.ok(spatial({ x: 1, y: 0, z: 0 }, listener).pan > 0)
  assert.ok(spatial({ x: -1, y: 0, z: 0 }, listener).pan < 0)
})
