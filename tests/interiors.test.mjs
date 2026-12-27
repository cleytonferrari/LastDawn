import test from 'node:test'
import assert from 'node:assert/strict'
import { InteriorTransition } from '../src/world/interiors.ts'

const definition = {
  id: 'test',
  name: 'Teste',
  bounds: { minX: 0, maxX: 4, minZ: 0, maxZ: 2, minY: 0, maxY: 1 },
  entrance: { x: 4, z: 1 },
}

test('transição é reversível e conserva histerese na soleira', () => {
  const transition = new InteriorTransition(definition, 0.8)
  transition.update({ x: 3.8, y: 0, z: 1 }, 0.4)
  assert.equal(transition.state, 'entering')
  assert.equal(transition.progress, 0.5)
  transition.update({ x: 4.1, y: 0, z: 1 }, 0.4)
  assert.equal(transition.state, 'interior')
  transition.update({ x: 4.2, y: 0, z: 1 }, 0.4)
  assert.equal(transition.state, 'exiting')
  transition.update({ x: 3.8, y: 0, z: 1 }, 0.4)
  assert.equal(transition.state, 'interior')
  transition.reset()
  assert.equal(transition.state, 'exterior')
})

test('posição sobre o teto não ativa o interior', () => {
  const transition = new InteriorTransition(definition)
  transition.update({ x: 2, y: 1.9, z: 1 }, 1)
  assert.equal(transition.state, 'exterior')
})
