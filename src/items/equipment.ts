import type { ItemId } from './catalog.ts'

type Grip = {
  hand: 'left' | 'right'
  scale: number
  // Ponto do modelo que deve coincidir com o encaixe da palma.
  point: readonly [x: number, y: number, z: number]
  yaw?: number
  pitch: number
  roll?: number
}

const definitions = {
  // A face de impacto está em +X no modelo; alinhe-a a +Z antes de animar o pulso.
  hammer: { hand: 'right', scale: 0.36, point: [0, -0.39, 0], yaw: -Math.PI / 2, pitch: -0.19 },
  crowbar: { hand: 'right', scale: 0.37, point: [-0.02, -0.21, 0], pitch: -0.32, roll: -0.45 },
  'empty-bottle': { hand: 'right', scale: 0.28, point: [-0.25, -0.16, 0], pitch: 0 },
  'water-bottle': { hand: 'right', scale: 0.28, point: [-0.25, -0.16, 0], pitch: 0 },
  'treated-water': { hand: 'right', scale: 0.28, point: [-0.25, -0.16, 0], pitch: 0 },
  'empty-fuel-can': { hand: 'left', scale: 0.36, point: [0, 0.59, 0], pitch: 0.04 },
  'filled-fuel-can': { hand: 'left', scale: 0.36, point: [0, 0.59, 0], pitch: 0.04 },
} as const satisfies Partial<Record<ItemId, Grip>>

export type EquippedItem = keyof typeof definitions
export const grips: Record<EquippedItem, Grip> = definitions
export type HandItem = EquippedItem | 'car-battery' | 'canned-food'
export const handGrips: Record<HandItem, Grip> = {
  ...grips,
  'car-battery': { hand: 'right', scale: 0.29, point: [0.52, 0.17, 0], pitch: 0 },
  'canned-food': { hand: 'right', scale: 0.26, point: [-0.34, -0.08, 0], pitch: 0 },
}
export const heldItemIds = Object.keys(handGrips) as HandItem[]

export function canEquip(id: ItemId): id is EquippedItem {
  return Object.hasOwn(grips, id)
}
