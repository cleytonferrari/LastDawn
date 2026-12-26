import type { Shapes } from '../graphics/shapes'
import { house } from '../world/layout.ts'

export function abandonedHouse({ box }: Shapes) {
  const { x, z, width, depth } = house
  const stone = '#92877a',
    timber = '#543e32',
    plaster = '#ebbe80',
    roof = '#34545a',
    wood = '#b87b48'
  box(stone, x, 0.19, z, width, 0.38, depth)
  box(plaster, x, 1.35, z, width, 2.04, depth)
  const front = z - depth / 2
  const end = x + width / 2
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      box(
        timber,
        x + side * (width / 2 - 0.05),
        1.34,
        z + sign * (depth / 2 - 0.05),
        0.14,
        2.11,
        0.14,
      )
    }
    // Tábuas reaproveitadas cobrem as janelas.
    const wx = x + sign * 1.08
    box('#282c30', wx, 1.4, front, 0.77, 0.91, 0.06)
    box(wood, wx, 0.93, front - 0.06, 0.91, 0.09, 0.16)
    box(wood, wx, 1.54, front - 0.08, 0.98, 0.145, 0.09).rotation.z = sign * 0.36
    box('#845133', wx, 1.23, front - 0.09, 0.95, 0.13, 0.09).rotation.z = -sign * 0.18
    box(timber, x, 2.34, z + sign * 1.62, 3.98, 0.17, 0.16)
    // Telhas ausentes deixam o madeiramento exposto.
    box(timber, x, 2.69, z + sign * 0.87, 3.96, 0.15, 1.98).rotation.x = sign * 0.45
    for (let i = -5; i <= 5; i++) {
      if (sign < 0 && (i === 2 || i === 3)) continue
      box(
        i % 3 ? roof : '#466563',
        x + i * 0.36,
        2.78,
        z + sign * 0.88,
        0.354,
        0.105,
        1.98,
      ).rotation.x = sign * 0.45
    }
  }
  for (let i = 0; i < 8; i++) box(plaster, x, 2.405 + i * 0.1, z, width, 0.1, 3.1 - i * 0.39)
  box(roof, x, 3.23, z, 4.06, 0.16, 0.19)
  box(timber, x, 0.98, front - 0.03, 0.83, 1.92, 0.07)
  box('#282c30', x, 1, front - 0.09, 0.66, 1.74, 0.09)
  box(wood, x, 1.02, front - 0.16, 1.07, 0.18, 0.08).rotation.z = -0.51
  box(timber, end, 1.41, z, 0.09, 1.05, 1.28)
  box('#282c30', end + 0.05, 1.41, z, 0.07, 0.87, 1.12)
  for (const sign of [-1, 1]) {
    box(wood, end + 0.11, 1.41, z, 0.075, 0.16, 1.56).rotation.x = sign * 0.55
  }
  box(timber, end + 0.04, 2.62, z, 0.08, 0.52, 0.52).rotation.x = Math.PI / 4
  box('#a54c26', x - 1.12, 3.07, z + 0.61, 0.52, 1.35, 0.52)
  box(timber, x - 1.12, 3.76, z + 0.61, 0.64, 0.14, 0.64)
  box('#282c30', x - 1.12, 3.84, z + 0.61, 0.4, 0.04, 0.4)
  return house
}
