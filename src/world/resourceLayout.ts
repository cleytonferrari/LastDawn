import type { ItemId } from '../items/catalog.ts'
import { container, crates, truckPosition } from './layout.ts'
import type { Area } from './interactions.ts'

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
    object: 'container-deck',
    name: 'Contêiner',
    capacity: 8,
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
]

export const looseLayout: { item: ItemId; quantity: number; x: number; z: number }[] = [
  { item: 'wood', quantity: 3, x: 2.82, z: 3.28 },
  { item: 'scrap', quantity: 2, x: -2.7, z: -2.32 },
  { item: 'cloth', quantity: 2, x: -6.52, z: 1.77 },
  { item: 'canned-food', quantity: 1, x: 4.7, z: 2.88 },
  { item: 'empty-bottle', quantity: 1, x: 5.85, z: 0.8 },
]
