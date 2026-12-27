import assert from 'node:assert/strict'
import test from 'node:test'
import { ChapterProgress } from '../src/world/chapterProgress.ts'

test('objetivos reconhecem recuperação antecipada e refletem o estado atual', () => {
  const progress = new ChapterProgress()
  const status = {
    keyAvailable: true,
    batteryAvailable: false,
    batteryInstalled: true,
    emptyCanAvailable: false,
    fullCanAvailable: false,
    fueled: false,
  }
  assert.deepEqual(progress.objectives(status), [])
  assert.equal(progress.record('key-found'), true)
  assert.equal(progress.record('key-found'), false)
  progress.record('truck-inspected')
  assert.deepEqual(
    progress.objectives(status).map(({ complete }) => complete),
    [true, true, false],
  )
  assert.deepEqual(
    progress.objectives({ ...status, keyAvailable: false }).map(({ id }) => id),
    ['key', 'battery'],
  )
  assert.match(
    progress.objectives({ ...status, fullCanAvailable: true }).at(-1).hint,
    /galão cheio/,
  )
  assert.ok(progress.objectives({ ...status, fueled: true }).every(({ complete }) => complete))
  assert.equal(progress.has('key-found'), true)
  assert.equal(progress.discoveries.length, 1)
  progress.reset()
  assert.equal(progress.has('key-found'), false)
  assert.deepEqual(progress.discoveries, [])
  assert.deepEqual(progress.objectives(status), [])
})
