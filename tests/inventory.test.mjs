import assert from 'node:assert/strict'
import test from 'node:test'
import { Inventory } from '../src/items/inventory.ts'
import { catalog, itemIds } from '../src/items/catalog.ts'
import { createFlow } from '../src/ui/flow.ts'
import { createMenuReader } from '../src/controls/gamepad.ts'

test('catálogo define pilhas e uso futuro; mochila tem 12 espaços configuráveis', () => {
  assert.equal(new Inventory().capacity, 12)
  assert.deepEqual(
    itemIds.map((id) => catalog[id].maxStack),
    [20, 20, 5, 5, 5, 20, 1, 1, 1, 1, 1, 1, 1, 1, 1, 5, 5],
  )
  assert.deepEqual(
    itemIds.filter((id) => catalog[id].usable),
    ['canned-food', 'water-bottle', 'treated-water'],
  )
  assert.equal(new Inventory(16).capacity, 16)
  for (const invalid of [0, -1, 2.5, NaN]) assert.throws(() => new Inventory(invalid), RangeError)
})

test('adiciona em pilhas compatíveis antes de ocupar novos espaços; remove quantidades exatas', () => {
  const pack = new Inventory()
  assert.deepEqual(pack.add('wood', 14), { added: 14, remaining: 0 })
  assert.deepEqual(pack.add('scrap', 1), { added: 1, remaining: 0 })
  assert.deepEqual(pack.add('wood', 18), { added: 18, remaining: 0 })
  assert.deepEqual(
    [pack.slot(0), pack.slot(2)],
    [
      { id: 'wood', quantity: 20 },
      { id: 'wood', quantity: 12 },
    ],
  )
  assert.deepEqual(pack.remove('wood', 15), { removed: 15, remaining: 0 })
  assert.equal(pack.occupied, 2)
  assert.equal(pack.quantity('wood'), 17)
  assert.deepEqual(pack.remove('wood', 500), { removed: 17, remaining: 483 })
  assert.equal(pack.occupied, 1)
  assert.equal(pack.quantity('scrap'), 1)
})

test('capacidade parcial e mochila cheia devolvem o saldo sem perder itens', () => {
  const pack = new Inventory(2)
  assert.deepEqual(pack.add('water-bottle', 8), { added: 8, remaining: 0 })
  assert.equal(pack.available('water-bottle'), 2)
  assert.equal(pack.available('cloth'), 0)
  assert.deepEqual(pack.add('water-bottle', 7), { added: 2, remaining: 5 })
  assert.deepEqual(pack.add('cloth', 10), { added: 0, remaining: 10 })
  assert.equal(pack.occupied, 2)
  assert.equal(pack.quantity('water-bottle'), 10)
})

test('move, troca, divide e junta sem duplicar nem exceder os limites', () => {
  const pack = new Inventory(4)
  pack.add('wood', 25)
  pack.add('cloth', 4)
  assert.equal(pack.move(2, 3), true)
  assert.equal(pack.move(3, 1), true)
  assert.deepEqual(pack.slot(1), { id: 'cloth', quantity: 4 })
  assert.equal(pack.split(0, 2, 9), true)
  assert.equal(pack.move(2, 0), true)
  assert.equal(pack.move(3, 0), false)
  assert.equal(pack.split(0, 2, 3), true)
  assert.equal(pack.move(3, 0), true)
  assert.deepEqual(pack.slot(3), { id: 'wood', quantity: 2 })
  assert.equal(pack.slot(0).quantity, 20)
  assert.equal(pack.quantity('wood'), 25)
  assert.equal(pack.quantity('cloth'), 4)
  assert.throws(() => {
    pack.slot(0).quantity = 99
  }, TypeError)
})

test('quantidades e índices inválidos preservam o estado', () => {
  const pack = new Inventory(3)
  pack.add('empty-bottle', 3)
  for (const invalid of [0, -1, 1.5, NaN, Infinity, 2 ** 53]) {
    assert.equal(pack.add('wood', invalid), null)
    assert.equal(pack.remove('empty-bottle', invalid), null)
    assert.equal(pack.split(0, 1, invalid), false)
  }
  assert.equal(pack.add('missing', 1), null)
  assert.equal(pack.remove('missing', 1), null)
  assert.equal(pack.move(0, 0), false)
  assert.equal(pack.move(0, 3), false)
  assert.equal(pack.move(1, 0), false)
  assert.equal(pack.move('constructor', 1), false)
  assert.equal(pack.split(0, 0, 1), false)
  assert.equal(pack.split(0, 1, 3), false)
  assert.equal(pack.split(0, -1, 1), false)
  assert.equal(pack.occupied, 1)
  assert.equal(pack.quantity('empty-bottle'), 3)
})

test('atalhos referenciam o item, seguem pilhas e somem ao remover a última unidade', () => {
  const pack = new Inventory()
  assert.equal(pack.link(0, 'cloth'), false)
  assert.equal(pack.link(4), false)
  pack.add('wood', 22)
  pack.add('cloth', 3)
  assert.equal(pack.link(0, 'wood'), true)
  assert.equal(pack.link(1, 'wood'), true)
  assert.equal(pack.move(0, 10), true)
  assert.deepEqual(pack.quick(0), { id: 'wood', quantity: 22 })
  assert.equal(pack.link(1, 'cloth'), true)
  assert.equal(pack.link(2, 'wood'), true)
  pack.remove('wood', 21)
  assert.deepEqual(pack.quick(0), { id: 'wood', quantity: 1 })
  pack.remove('wood', 1)
  assert.equal(pack.quick(0), undefined)
  assert.equal(pack.quick(2), undefined)
  pack.add('wood', 1)
  assert.equal(pack.quick(0), undefined)
  assert.equal(pack.link(1), true)
  assert.equal(pack.quick(1), undefined)
  assert.equal(pack.quantity('cloth'), 3)
})

test('equipamento acompanha o ID, requer posse e pode ser alternado por atalho', () => {
  const pack = new Inventory()
  const storage = new Inventory(1)
  pack.add('hammer', 1)
  pack.add('empty-bottle', 2)
  pack.add('car-battery', 1)
  assert.equal(pack.equip('crowbar'), false)
  assert.equal(pack.equip('car-battery'), false)
  assert.equal(pack.equip('hammer'), true)
  assert.equal(pack.move(0, 10), true)
  assert.equal(pack.equipped, 'hammer')
  pack.link(0, 'hammer')
  pack.link(1, 'empty-bottle')
  pack.link(2, 'car-battery')
  assert.equal(pack.equipQuick(0), true)
  assert.equal(pack.equipped, undefined)
  assert.equal(pack.equipQuick(0), true)
  assert.equal(pack.equipped, 'hammer')
  assert.equal(pack.equipQuick(1), true)
  assert.equal(pack.equipped, 'empty-bottle')
  assert.equal(pack.take(1, 1), 1)
  assert.equal(pack.equipped, 'empty-bottle')
  assert.equal(pack.transfer(1, storage), 1)
  assert.equal(pack.equipped, undefined)
  assert.equal(pack.quick(1), undefined)
  assert.equal(pack.equipQuick(2), true)
  assert.equal(pack.selectedQuickSlot, 2)
  assert.equal(pack.equipped, undefined)
  pack.equip('hammer')
  pack.reset()
  assert.equal(pack.equipped, undefined)
})

test('troca de materiais valida todos os insumos e conta o espaço liberado sem alterar a mochila no exame', () => {
  const pack = new Inventory(2)
  pack.add('hammer', 1)
  pack.add('wood', 2)
  pack.equip('hammer')
  pack.link(0, 'wood')
  const output = { id: 'crowbar', quantity: 1 }
  assert.equal(pack.canExchange([{ id: 'wood', quantity: 1 }], output), false)
  assert.equal(pack.exchange([{ id: 'wood', quantity: 1 }], output), false)
  assert.equal(
    pack.exchange(
      [
        { id: 'wood', quantity: 2 },
        { id: 'cloth', quantity: 1 },
      ],
      output,
    ),
    false,
  )
  assert.equal(pack.exchange([{ id: 'wood', quantity: 2 }], { ...output, quantity: 2 }), false)
  assert.equal(pack.quantity('wood'), 2)
  assert.equal(pack.quick(0).quantity, 2)
  assert.equal(pack.canExchange([{ id: 'wood', quantity: 2 }], output), true)
  assert.equal(pack.quantity('crowbar'), 0)
  assert.equal(pack.exchange([{ id: 'wood', quantity: 2 }], output), true)
  assert.equal(pack.quantity('crowbar'), 1)
  assert.equal(pack.quantity('wood'), 0)
  assert.equal(pack.quick(0), undefined)
  assert.equal(pack.equipped, 'hammer')
})

test('inventário suspende a partida e só Iniciar jogo limpa mochila e atalhos', () => {
  const flow = createFlow()
  const pack = new Inventory()
  function send(action) {
    const previous = flow.screen
    flow.send(action)
    if (previous === 'menu' && flow.playing) pack.reset()
  }
  send('ready')
  send('inventory')
  assert.equal(flow.screen, 'menu')
  send('start')
  pack.add('cloth', 4)
  pack.link(2, 'cloth')
  pack.selectQuick(2)
  send('inventory')
  assert.equal(flow.playing, false)
  assert.equal(flow.backdrop, 'world')
  send('back')
  assert.equal(flow.playing, true)
  send('pause')
  send('resume')
  assert.deepEqual(pack.quick(2), { id: 'cloth', quantity: 4 })
  send('pause')
  send('menu')
  send('start')
  assert.equal(pack.occupied, 0)
  assert.equal(pack.selectedQuickSlot, 0)
  assert.equal(pack.quick(2), undefined)
})

test('Triângulo, direcional e L1/R1 respeitam o contexto e as bordas da pressão', () => {
  const read = createMenuReader()
  const pad = (...keys) => [
    {
      connected: true,
      mapping: 'standard',
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, (_, i) => ({
        pressed: keys.includes(i),
        value: Number(keys.includes(i)),
      })),
    },
  ]
  assert.equal(read(pad(3), true), 'inventory')
  assert.equal(read(pad(3), false, true), undefined)
  assert.equal(read(pad(15), false, true), 'right')
  assert.equal(read(pad(4), false, true), undefined)
  assert.equal(read(pad(4), true), undefined)
  assert.equal(read(pad(), true), undefined)
  assert.equal(read(pad(4), true), 'quick-previous')
  assert.equal(read(pad(5), true), 'quick-next')
  assert.equal(read(pad(3), false), undefined)
})

test('o analógico navega pelos dois eixos na mochila e o direcional tem prioridade', () => {
  const read = createMenuReader()
  const pad = (x = 0, y = 0, button = -1) => [
    {
      connected: true,
      mapping: 'standard',
      axes: [x, y],
      buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === button })),
    },
  ]
  assert.equal(read(pad(0.8, 0.62), false, true), 'right')
  assert.equal(read(pad(0.8, 0.62), false, true), undefined)
  assert.equal(read(pad(0.7, 0.9), false, true), 'next')
  assert.equal(read(pad(0.8, 0), false, true), 'right')
  assert.equal(read(pad(0.8, 0, 12), false, true), 'previous')
  assert.equal(read(pad(-0.8), false, true), 'left')
  assert.equal(read(pad(), false), undefined)
  assert.equal(read(pad(0.8), false), undefined)
})
test('organizar reúne pilhas sem perder itens, atalho ou equipamento', () => {
  const pack = new Inventory(5)
  pack.add('wood', 10)
  pack.split(0, 3, 4)
  pack.add('hammer', 1)
  pack.link(2, 'hammer')
  pack.equipQuick(2)
  pack.organize()
  assert.equal(pack.occupied, 2)
  assert.equal(pack.quantity('wood'), 10)
  assert.equal(pack.equipped, 'hammer')
  assert.equal(pack.selectedQuickSlot, 2)
  assert.equal(pack.quick(2).id, 'hammer')
  assert.equal(pack.slot(2), undefined)
})
