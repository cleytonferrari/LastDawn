import test from 'node:test'
import assert from 'node:assert/strict'
import { createFlow } from '../src/ui/flow.ts'
import { createMenuReader } from '../src/controls/gamepad.ts'

test('carregamento bloqueia a partida e ajuda retorna ao menu de origem', () => {
  const flow = createFlow()
  for (const action of ['start', 'pause', 'help', 'resume', 'options']) flow.send(action)
  assert.equal(flow.screen, 'loading')
  flow.send('ready')
  assert.equal(flow.screen, 'menu')
  flow.send('help')
  assert.equal(flow.screen, 'help')
  assert.equal(flow.backdrop, 'menu')
  flow.send('back')
  assert.equal(flow.screen, 'menu')
  assert.equal(flow.playing, false)
})

test('pausa, ajuda e objetivos suspendem a simulação até continuar', () => {
  const flow = createFlow()
  flow.send('ready')
  flow.send('start')
  assert.equal(flow.playing, true)
  flow.send('pause')
  assert.equal(flow.playing, false)
  flow.send('help')
  assert.equal(flow.backdrop, 'world')
  assert.equal(flow.playing, false)
  flow.send('options')
  assert.equal(flow.screen, 'pause')
  flow.send('objectives')
  assert.equal(flow.screen, 'objectives')
  assert.equal(flow.backdrop, 'world')
  assert.equal(flow.playing, false)
  flow.send('back')
  assert.equal(flow.screen, 'pause')
  flow.send('resume')
  assert.equal(flow.playing, true)
  flow.send('objectives')
  assert.equal(flow.screen, 'objectives')
  assert.equal(flow.playing, false)
  flow.send('back')
  assert.equal(flow.playing, true)
  flow.send('options')
  flow.send('menu')
  flow.send('resume')
  assert.equal(flow.screen, 'menu')
  flow.send('start')
  assert.equal(flow.playing, true)
})

test('Options alterna uma vez por pressão, mesmo mantido por vários quadros', () => {
  const flow = createFlow()
  flow.send('ready')
  flow.send('start')
  const read = createMenuReader()
  const pad = { connected: true, mapping: 'standard', buttons: [], axes: [] }
  for (const pressed of [true, true, true, false, true]) {
    pad.buttons[9] = { pressed }
    const action = read([pad])
    if (action) flow.send(action)
    if (!pressed) assert.equal(flow.screen, 'pause')
  }
  assert.equal(flow.screen, 'playing')
})

test('a leitura pausa a exploração até o jogador fechar o modal', () => {
  const flow = createFlow()
  flow.send('ready')
  flow.send('story')
  assert.equal(flow.screen, 'menu')
  flow.send('start')
  flow.send('story')
  for (const action of ['inventory', 'transfer', 'objectives', 'pause', 'depart']) {
    flow.send(action)
    assert.equal(flow.screen, 'story')
    assert.equal(flow.playing, false)
  }
  flow.send('back')
  assert.equal(flow.playing, true)
  flow.send('story')
  flow.send('options')
  assert.equal(flow.playing, true)
})

test('a saída interrompe a exploração até a tela final e permite voltar ao menu', () => {
  const flow = createFlow()
  flow.send('ready')
  flow.send('start')
  flow.send('finish')
  assert.equal(flow.screen, 'playing')
  flow.send('depart')
  for (const action of ['back', 'options', 'pause', 'inventory', 'menu', 'start']) flow.send(action)
  assert.equal(flow.screen, 'departure')
  assert.equal(flow.playing, false)
  flow.send('finish')
  assert.equal(flow.screen, 'chapter-end')
  flow.send('menu')
  assert.equal(flow.screen, 'menu')
  flow.send('start')
  assert.equal(flow.screen, 'playing')
})

test('menus aceitam direcional, analógico, cruz e círculo sem duplicar comandos', () => {
  const read = createMenuReader()
  const pad = { connected: true, mapping: 'standard', buttons: [], axes: [0, 0.12] }
  assert.equal(read([pad]), undefined)
  for (const [index, action] of [
    [12, 'previous'],
    [13, 'next'],
    [0, 'confirm'],
    [1, 'back'],
  ]) {
    pad.buttons[index] = { pressed: true }
    assert.equal(read([null, pad]), action)
    assert.equal(read([pad]), undefined)
    pad.buttons[index].pressed = false
    read([pad])
  }
  pad.axes[1] = 0.8
  assert.equal(read([pad]), 'next')
  pad.axes[1] = -0.8
  assert.equal(read([pad]), 'previous')
  assert.equal(read([]), undefined)
})
