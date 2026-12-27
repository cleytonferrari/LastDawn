import assert from 'node:assert/strict'
import test from 'node:test'
import { Inventory } from '../src/items/inventory.ts'
import { WorldResources } from '../src/world/resources.ts'
import { createFlow } from '../src/ui/flow.ts'
import { createMenuReader } from '../src/controls/gamepad.ts'

const position = { x: 0, y: 0, z: 0 }
const world = () => new WorldResources((p) => ({ ...p, y: 0 }))

test('todo o saque do contêiner está na prateleira', () => {
  const resources = world()
  const shelf = resources.containers.get('container-storage')
  assert.equal(shelf.name, 'Prateleira')
  assert.deepEqual(
    [...resources.containers.values()].filter((storage) => storage.interior === 'container'),
    [shelf],
  )
  for (const item of ['empty-fuel-can', 'wood', 'scrap', 'empty-bottle', 'cloth'])
    assert.ok(shelf.inventory.quantity(item) > 0, item)
  assert.ok(shelf.loot.some(([item]) => item === 'canned-food'))
})

test('transferência limita a pilha selecionada, respeita mochila cheia e funciona nos dois sentidos', () => {
  const source = new Inventory(2)
  const pack = new Inventory(1)
  source.add('wood', 24)
  pack.add('wood', 19)
  assert.equal(source.transfer(1, pack, 2), 1)
  assert.equal(source.slot(0).quantity, 20)
  assert.equal(source.slot(1).quantity, 3)
  assert.equal(source.transfer(1, pack), 0)
  assert.equal(pack.transfer(0, source, 17), 17)
  assert.equal(source.slot(1).quantity, 20)
  assert.equal(source.quantity('wood') + pack.quantity('wood'), 43)
  const target = new Inventory(1)
  assert.equal(pack.transfer(0, pack), 0)
  assert.equal(pack.transfer(0, target, -1), 0)
  assert.equal(pack.transfer(0, target), 3)
  assert.equal(pack.occupied, 0)
  assert.equal(target.quantity('wood'), 3)
})

test('recipiente vazio continua descoberto e só o reset repõe a distribuição da partida', () => {
  const resources = world()
  const storage = resources.discover('truck-storage')
  const pack = new Inventory()
  const other = resources.containers.get('container-storage')
  const otherSlots = other.inventory.occupied
  for (let i = 0; i < storage.capacity; i++) storage.inventory.transfer(i, pack)
  assert.equal(resources.discover(storage.id).inventory.occupied, 0)
  assert.equal(storage.discovered, true)
  assert.equal(other.inventory.occupied, otherSlots)
  assert.ok(pack.quantity('empty-bottle'))
  resources.reset(43)
  const slots = () => Array.from({ length: storage.capacity }, (_, i) => storage.inventory.slot(i))
  const seeded = slots()
  resources.reset(43)
  assert.deepEqual(slots(), seeded)
  assert.ok(storage.inventory.occupied)
  assert.equal(storage.discovered, false)
})

test('descarte inválido conserva a pilha; descarte, agrupamento e coleta parcial conservam o total', () => {
  const resources = world()
  const initialLoose = resources.loose.size
  const pack = new Inventory(1)
  pack.add('wood', 18)
  pack.link(0, 'wood')
  assert.equal(resources.discard(pack, 0, 1), 0)
  assert.equal(resources.discard(pack, 0, 4, position), 4)
  assert.equal(resources.discard(pack, 0, 2, { ...position, z: 0.1 }), 2)
  const pile = resources.loose.get('resource-dropped-0')
  assert.equal(pile.quantity, 6)
  assert.equal(resources.loose.size, initialLoose + 1)
  assert.equal(pack.quick(0).quantity, 12)
  pack.add('wood', 5)
  assert.equal(resources.collect(pile.id, pack), 3)
  assert.equal(resources.collect(pile.id, pack), 0)
  assert.equal(pile.quantity, 3)
  pack.remove('wood', 3)
  assert.equal(resources.collect(pile.id, pack), 3)
  assert.equal(resources.collect(pile.id, pack), 0)
  assert.equal(resources.loose.has(pile.id), false)
})

test('itens da campanha sobrevivem a mochila cheia, descarte, transferência e restauração pelo F2', () => {
  const resources = world()
  const keyTray = resources.containers.get('tower-key-tray').inventory
  const truck = resources.containers.get('truck-storage').inventory
  const pack = new Inventory(1)
  pack.add('wood', 20)
  assert.equal(keyTray.transfer(0, pack), 0)
  assert.equal(keyTray.quantity('truck-key'), 1)
  assert.equal(resources.locate('truck-key'), 'na bandeja da cabine do posto de vigia')
  pack.reset()
  assert.equal(keyTray.transfer(0, pack), 1)
  assert.equal(resources.discard(pack, 0, 1), 0)
  assert.equal(resources.discard(pack, 0, 1, position), 1)
  const dropped = 'resource-dropped-0'
  pack.add('wood', 20)
  assert.equal(resources.collect(dropped, pack), 0)
  resources.reset(undefined, true)
  assert.equal(resources.loose.get(dropped).quantity, 1)
  assert.match(resources.locate('truck-key'), /no chão|no piso|no teto/)
  assert.equal(keyTray.quantity('truck-key'), 0)
  pack.reset()
  assert.equal(resources.collect(dropped, pack), 1)
  assert.equal(pack.transfer(0, truck), 1)
  resources.reset(undefined, true)
  assert.equal(truck.quantity('truck-key'), 1)
  assert.equal(resources.locate('truck-key'), 'na caçamba da caminhonete')
  assert.equal(keyTray.quantity('truck-key'), 0)
  assert.equal(resources.loose.has(dropped), false)
  resources.reset()
  assert.equal(truck.quantity('truck-key'), 0)
  assert.equal(keyTray.quantity('truck-key'), 1)
})

test('troca atômica testa espaço liberado, pilha compatível e redução do vínculo', () => {
  const pack = new Inventory(1)
  pack.add('empty-bottle', 2)
  pack.link(0, 'empty-bottle')
  assert.equal(pack.replaceOne('empty-bottle', 'water-bottle'), false)
  assert.equal(pack.quick(0).quantity, 2)
  pack.remove('empty-bottle', 1)
  assert.equal(pack.replaceOne('empty-bottle', 'water-bottle'), true)
  assert.equal(pack.quick(0), undefined)
  assert.equal(pack.quantity('water-bottle'), 1)
  assert.equal(pack.replaceOne('empty-bottle', 'water-bottle'), false)
  const split = new Inventory(2)
  split.add('empty-bottle', 6)
  assert.equal(split.replaceOne('empty-bottle', 'water-bottle'), true)
  assert.equal(split.quantity('empty-bottle'), 5)
  const full = new Inventory(2)
  full.add('empty-bottle', 3)
  full.add('water-bottle', 4)
  assert.equal(full.replaceOne('empty-bottle', 'water-bottle'), true)
  assert.equal(full.quantity('water-bottle'), 5)
})

test('transferência suspende a exploração e L1/R1 e Triângulo não repetem ao trocar de tela', () => {
  const flow = createFlow()
  flow.send('ready')
  flow.send('start')
  flow.send('transfer')
  assert.equal(flow.screen, 'transfer')
  assert.equal(flow.playing, false)
  flow.send('inventory')
  assert.equal(flow.screen, 'transfer')
  const read = createMenuReader()
  const pad = (...buttons) => [
    {
      connected: true,
      mapping: 'standard',
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })),
    },
  ]
  assert.equal(read(pad(5), false, true, true), 'quick-next')
  assert.equal(read(pad(5), false, true, true), undefined)
  assert.equal(read(pad(3), false, true, true), 'inventory')
  flow.send('back')
  assert.equal(flow.playing, true)
  assert.equal(read(pad(3), true), undefined)
  read(pad(), true)
  assert.equal(read(pad(2), true), 'alternate')
})
