import assert from 'node:assert/strict'
import test from 'node:test'
import { ChapterProgress } from '../src/world/chapterProgress.ts'

const missingTools = { crowbarAvailable: false, hammerAvailable: false, metalBarAvailable: false }

test('objetivos reconhecem recuperação antecipada e refletem o estado atual', () => {
  const progress = new ChapterProgress()
  const status = {
    keyAvailable: true,
    batteryAvailable: false,
    batteryInstalled: true,
    emptyCanAvailable: false,
    fullCanAvailable: false,
    fueled: false,
    ...missingTools,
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

test('pistas da oficina acompanham os materiais e a localização atual de itens conhecidos', () => {
  const progress = new ChapterProgress()
  const status = {
    keyAvailable: true,
    batteryAvailable: false,
    batteryInstalled: false,
    emptyCanAvailable: false,
    fullCanAvailable: false,
    fueled: false,
    ...missingTools,
  }
  progress.record('lock-inspected')
  assert.match(progress.objectives(status)[0].hint, /acampamento.*veículo sucateado/)
  assert.match(
    progress.objectives({ ...status, hammerAvailable: true, metalBarAvailable: true })[0].hint,
    /Você já tem o necessário/,
  )
  progress.record('metal-bar-found')
  const location = (item) => (item === 'metal-bar' ? 'na caixa da trilha' : 'no armário do posto')
  assert.match(
    progress.objectives({ ...status, hammerAvailable: true }, location)[0].hint,
    /Recupere a barra de metal na caixa da trilha/,
  )
  progress.record('truck-inspected')
  progress.record('battery-found')
  assert.equal(
    progress.objectives(status, location).at(-1).hint,
    'Recupere a bateria no armário do posto.',
  )
})
