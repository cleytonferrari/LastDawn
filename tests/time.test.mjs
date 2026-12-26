import assert from 'node:assert/strict'
import test from 'node:test'
import { WorldTime } from '../src/world/time.ts'

function read(time) {
  return [time.day, time.hour, time.minute, time.period]
}

test('20 minutos reais por dia, independentemente da taxa de quadros', () => {
  for (const fps of [1, 30, 144]) {
    const time = new WorldTime()
    time.update(9000)
    assert.deepEqual(read(time), [1, 7, 0, 'dawn'])
    time.setPlaying(true, 9000)
    for (let i = 1; i <= 1200 * fps; i++) time.update(9000 + (1000 * i) / fps)
    assert.deepEqual(read(time), [2, 7, 0, 'dawn'])
    time.update(9000 + 4 * 1200000)
    assert.equal(time.day, 5)
  }
})

test('pausa e menus preservam o tempo parcial e a velocidade', () => {
  const time = new WorldTime(1440)
  time.setPlaying(true, 0)
  time.setSpeed(5, 500)
  time.setPlaying(false, 600)
  time.update(30000)
  assert.deepEqual(read(time), [1, 7, 1, 'dawn'])
  time.setPlaying(true, 40000)
  time.setSpeed(0, 41000)
  time.update(50000)
  assert.deepEqual(read(time), [1, 7, 6, 'dawn'])
  time.setSpeed(1, 55000)
  time.update(56000)
  assert.equal(time.minute, 7)
})

test('ajuste direto conserva o dia, e uma partida nova restaura os padrões', () => {
  const time = new WorldTime()
  time.setPlaying(true, 0)
  time.setTime(23, 59, 0)
  time.setSpeed(5, 0)
  time.update(200)
  assert.deepEqual(read(time), [2, 0, 0, 'night'])
  for (const [hour, period] of [
    [4, 'night'],
    [5, 'dawn'],
    [8, 'day'],
    [17, 'dusk'],
    [20, 'night'],
  ]) {
    time.setTime(hour, 0, 200)
    assert.deepEqual(read(time), [2, hour, 0, period])
  }
  time.reset()
  assert.deepEqual(read(time), [1, 7, 0, 'dawn'])
  assert.equal(time.speed, 1)
})

test('configurações inválidas não corrompem o relógio', () => {
  const time = new WorldTime()
  assert.throws(() => new WorldTime(0), RangeError)
  assert.throws(() => time.setSpeed(-1, 0), RangeError)
  assert.throws(() => time.setTime(24, 0, 0), RangeError)
  assert.throws(() => time.setTime(10, 60, 0), RangeError)
  assert.equal(time.decimalHour, 7)
})
