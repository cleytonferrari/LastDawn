import type { ItemId } from '../items/catalog.ts'
import { chapterSites, container, crates, truckPosition } from './layout.ts'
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
  loot: Loot[]
  campaignItem?: ItemId
  interior?: 'container' | 'tower' | 'house'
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
    name: 'Contêiner',
    interior: 'container',
    capacity: 8,
    campaignItem: 'empty-fuel-can',
    areas: [{ x: container.x, z: container.z, radius: 1.65 }],
    loot: [
      ['wood', 2, 5],
      ['scrap', 1, 4],
      ['canned-food', 0, 2],
      ['empty-bottle', 1, 2],
    ],
  },
  {
    id: 'truck-storage',
    object: 'truck',
    name: 'Caminhonete abandonada',
    capacity: 6,
    areas: [
      { x: truckPosition.x + 0.9, z: truckPosition.z, radius: 1.56 },
      { x: truckPosition.x - 0.9, z: truckPosition.z, radius: 1.56 },
    ],
    loot: [
      ['scrap', 1, 3],
      ['cloth', 0, 2],
      ['empty-bottle', 1, 2],
    ],
  },
  {
    id: 'container-supply-box',
    object: 'container-supply-box',
    name: 'Caixa de suprimentos',
    interior: 'container',
    capacity: 4,
    areas: [{ x: container.x - 1.88, z: container.z - 0.45, radius: 0.93 }],
    loot: [['cloth', 1, 2]],
  },
  {
    id: 'container-parts-tin',
    object: 'container-parts-tin',
    name: 'Estojo de peças',
    interior: 'container',
    capacity: 4,
    areas: [{ x: container.x - 1.88, z: container.z + 0.48, radius: 0.93 }],
    loot: [['scrap', 1, 2]],
  },
  {
    id: 'tower-locker',
    object: 'tower-locker',
    name: 'Armário do posto',
    interior: 'tower',
    capacity: 4,
    areas: [{ x: towerLocker.x + 0.15, z: towerLocker.z, y: platforms.tower.y, radius: 0.87 }],
    loot: [['cloth', 1, 2]],
  },
  {
    id: 'house-cupboard',
    object: 'house-cupboard',
    name: 'Armário da casa',
    interior: 'house',
    capacity: 4,
    areas: [{ x: houseCupboard.x + 0.15, z: houseCupboard.z - 0.18, y: houseFloor, radius: 0.93 }],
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
    loot: [],
    campaignItem: 'car-battery',
  },
  {
    id: 'camp-supplies',
    object: 'camp-supply-crate',
    name: 'Caixote do acampamento',
    capacity: 4,
    areas: [chapterSites['camp-hammer']],
    loot: [],
    campaignItem: 'hammer',
  },
  {
    id: 'wreck-parts',
    object: 'salvage-wreck',
    name: 'Compartimento do veículo sucateado',
    capacity: 4,
    areas: [chapterSites['wreck-metal']],
    loot: [],
    campaignItem: 'metal-bar',
  },
]

export const looseLayout: { item: ItemId; quantity: number; x: number; z: number }[] = [
  { item: 'wood', quantity: 3, x: 2.82, z: 3.28 },
  { item: 'scrap', quantity: 2, x: -2.7, z: -2.32 },
  { item: 'cloth', quantity: 2, x: -6.52, z: 1.77 },
  { item: 'canned-food', quantity: 1, x: 4.7, z: 2.88 },
  { item: 'empty-bottle', quantity: 1, x: 5.85, z: 0.8 },
]
