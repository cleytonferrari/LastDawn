import type { ItemId } from '../items/catalog.ts'
import {
  bunker,
  bunkerCrate,
  chapterSites,
  container,
  crates,
  mapBounds,
  truckTailgate,
  wreck,
} from './layout.ts'
import type { Area } from './interactions.ts'
import {
  houseBench,
  houseChest,
  houseCupboard,
  houseFloor,
  towerLocker,
  towerTable,
} from './roomLayout.ts'
import { platforms } from './traversal.ts'
import { shelter } from './fieldNotes.ts'

type Loot = readonly [id: ItemId, min: number, max: number]
const crateLoot: Loot[] = [
  ['wood', 1, 4],
  ['cloth', 0, 3],
  ['canned-food', 0, 2],
]
export type StorageDefinition = {
  id: string
  object: string
  name: string
  capacity: number
  areas: Area[]
  face?: { x: number; z: number }
  stand?: { x: number; z: number }
  loot: Loot[]
  campaignItem?: ItemId
  interior?: 'container' | 'tower' | 'house' | 'bunker'
}

export const storageLayout: StorageDefinition[] = [
  ...crates.map(({ id, x, z }) => ({
    id,
    object: id,
    name: 'Caixa de madeira',
    capacity: 4,
    areas: [{ x, z, radius: 1.32 }],
    loot: crateLoot,
  })),
  {
    id: 'container-storage',
    object: 'container-shelves',
    name: 'Prateleira',
    interior: 'container',
    capacity: 8,
    campaignItem: 'empty-fuel-can',
    areas: [{ x: container.x - 1.88, z: container.z, radius: 1.2 }],
    loot: [
      ['wood', 2, 5],
      ['scrap', 2, 6],
      ['canned-food', 0, 2],
      ['empty-bottle', 1, 2],
      ['cloth', 1, 2],
    ],
  },
  {
    id: 'truck-storage',
    object: 'truck',
    name: 'Caminhonete abandonada',
    capacity: 6,
    areas: [{ x: truckTailgate.x - 0.46, z: truckTailgate.z, radius: 0.63 }],
    face: truckTailgate,
    stand: { x: truckTailgate.x - 0.46, z: truckTailgate.z },
    loot: [
      ['scrap', 1, 3],
      ['cloth', 0, 2],
      ['empty-bottle', 1, 2],
    ],
  },
  {
    id: 'tower-locker',
    object: 'tower-locker',
    name: 'Armário do posto',
    interior: 'tower',
    capacity: 4,
    areas: [{ x: towerLocker.x + 0.15, z: towerLocker.z, y: platforms.tower.y, radius: 0.87 }],
    face: towerLocker,
    loot: [['cloth', 1, 2]],
  },
  {
    id: 'house-cupboard',
    object: 'house-cupboard',
    name: 'Armário da casa',
    interior: 'house',
    capacity: 4,
    areas: [{ x: houseCupboard.x + 0.15, z: houseCupboard.z - 0.18, y: houseFloor, radius: 0.93 }],
    face: houseCupboard,
    loot: [
      ['canned-food', 1, 2],
      ['empty-bottle', 0, 1],
    ],
  },
  {
    id: 'house-chest',
    object: 'house-chest',
    name: 'Baú da casa',
    interior: 'house',
    capacity: 4,
    areas: [{ x: houseChest.x - 0.15, z: houseChest.z - 0.19, y: houseFloor, radius: 0.98 }],
    face: houseChest,
    loot: [
      ['scrap', 1, 2],
      ['wood', 1, 2],
    ],
  },
  {
    id: 'tower-key-tray',
    object: 'tower-interior-table',
    name: 'Bandeja da cabine',
    interior: 'tower',
    capacity: 4,
    areas: [{ x: towerTable.x - 0.32, z: towerTable.z - 0.2, y: platforms.tower.y, radius: 0.67 }],
    face: { x: towerTable.x - 0.16, z: towerTable.z },
    loot: [],
    campaignItem: 'truck-key',
  },
  {
    id: 'house-battery-bench',
    object: 'house-workbench',
    name: 'Bancada da casa',
    interior: 'house',
    capacity: 4,
    areas: [{ x: houseBench.x - 0.4, z: houseBench.z, y: houseFloor, radius: 0.7 }],
    face: houseBench,
    loot: [],
    campaignItem: 'car-battery',
  },
  {
    id: 'camp-supplies',
    object: 'camp-supply-crate',
    name: 'Caixote do acampamento',
    capacity: 4,
    areas: [chapterSites['camp-hammer']],
    face: { x: chapterSites['camp-hammer'].x, z: chapterSites['camp-hammer'].z + 0.71 },
    stand: chapterSites['camp-hammer'],
    loot: [],
    campaignItem: 'hammer',
  },
  {
    id: 'wreck-parts',
    object: 'salvage-wreck',
    name: 'Compartimento do veículo sucateado',
    capacity: 4,
    areas: [chapterSites['wreck-metal']],
    face: { x: wreck.x + 1.15, z: wreck.z },
    stand: chapterSites['wreck-metal'],
    loot: [],
    campaignItem: 'metal-bar',
  },
  {
    id: 'shelter-supplies',
    object: 'shelter-supplies-box',
    name: 'Caixa do abrigo',
    capacity: 4,
    areas: [{ x: shelter.x - 0.33, z: shelter.z + 0.33, radius: 0.42 }],
    face: { x: shelter.x - 0.37, z: shelter.z + 0.6 },
    loot: [
      ['canned-food', 1, 1],
      ['cloth', 1, 2],
    ],
  },
  {
    id: 'bunker-supplies',
    object: 'cave-bunker-crate',
    name: 'Caixa de peças do bunker',
    interior: 'bunker',
    capacity: 4,
    areas: [{ x: bunkerCrate.x, z: bunkerCrate.z - 0.6, radius: 0.56 }],
    face: bunkerCrate,
    loot: [['scrap', 1, 2]],
    campaignItem: 'spare-headlight',
  },
]

type LooseDefinition = { item: ItemId; quantity: number; x: number; z: number }

export const bunkerProvisions: LooseDefinition[] = [
  { item: 'water-bottle', quantity: 1, x: bunker.x - 0.95, z: mapBounds.maxZ - 0.43 },
  { item: 'canned-food', quantity: 1, x: bunker.x - 0.58, z: mapBounds.maxZ - 0.43 },
]

export const looseLayout: LooseDefinition[] = [
  { item: 'wood', quantity: 3, x: 2.82, z: 3.28 },
  { item: 'scrap', quantity: 2, x: -2.7, z: -2.32 },
  { item: 'cloth', quantity: 2, x: -6.52, z: 1.77 },
  { item: 'canned-food', quantity: 1, x: 4.7, z: 2.88 },
  { item: 'empty-bottle', quantity: 1, x: 5.85, z: 0.8 },
  ...bunkerProvisions,
]
