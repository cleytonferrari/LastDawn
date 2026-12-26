import type { Shapes } from '../graphics/shapes'
import { chip, pick, seededRandom } from '../graphics/weathering.ts'
import { house } from '../world/layout.ts'

export function abandonedHouse(shapes: Shapes) {
  const { box, facet } = shapes
  const random = seededRandom(1789)
  const { x, z, width, depth } = house
  const stone = '#837e6e',
    timber = '#504238',
    plaster = '#b4a184',
    roof = '#645951',
    wood = '#8e7558'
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
    const wx = x + sign * 1.08
    box('#3f3b34', wx, 1.4, front - 0.016, 0.77, 0.91, 0.044)
    box(wood, wx, 0.93, front - 0.06, 0.91, 0.09, 0.16)
    box(wood, wx, 1.85, front - 0.058, 0.88, 0.065, 0.12)
    for (const offset of [-0.4, 0.4])
      box(timber, wx + offset, 1.41, front - 0.062, 0.075, 0.9, 0.12)
    chip(shapes, '#7b8277', wx - 0.25, 1.68, front - 0.041, 0.19, 0.25, 'xy', -0.65)
    chip(shapes, '#68716a', wx + 0.22, 1.08, front - 0.041, 0.23, 0.15, 'xy', 0.75)
    box(wood, wx, 1.46, front - 0.095, 0.96, 0.118, 0.078).rotation.z = sign * 0.36
    if (sign > 0) box('#746047', wx, 1.15, front - 0.091, 0.71, 0.1, 0.076).rotation.z = -0.18
    box(timber, x, 2.34, z + sign * 1.62, 3.98, 0.17, 0.16)
    // Caibros e ripas continuam atravessando os vãos deixados pelas telhas.
    for (let i = -3; i <= 3; i++)
      box(timber, x + i * 0.61, 2.72, z + sign * 0.86, 0.093, 0.116, 1.98).rotation.x = sign * 0.45
    for (let i = 0; i < 4; i++)
      box(wood, x, 3.09 - i * 0.232, z + sign * (0.12 + i * 0.48), 3.94, 0.064, 0.08)
    for (let i = -5; i <= 5; i++) {
      for (let row = 0; row < 3; row++) {
        if (
          sign < 0 &&
          ((i === 2 && row !== 0) || (i === 3 && row !== 2) || (i === 4 && row === 1))
        )
          continue
        const shingle = box(
          pick([roof, '#776354', '#866c58', '#655d53', '#685f4c'], random()),
          x + i * 0.36,
          3.09 - row * 0.286,
          z + sign * (0.29 + row * 0.59),
          0.348,
          0.074,
          0.669,
        )
        shingle.rotation.x = sign * (0.45 + (random() - 0.5) * 0.07)
        shingle.rotation.y = (random() - 0.5) * 0.075
      }
    }
  }
  for (const side of [-1, 1]) {
    const ex = x + (side * width) / 2
    const gable = [ex, 2.36, z - 1.55, ex, 3.14, z, ex, 2.36, z + 1.55]
    facet(plaster, [...gable, ...gable], [0, 1, 2, 5, 4, 3])
  }
  box(roof, x - 0.45, 3.209, z, 3.1, 0.11, 0.17)
  box('#866c58', x + 1.51, 3.19, z - 0.03, 0.65, 0.11, 0.16).rotation.y = 0.1
  box(timber, x, 0.98, front - 0.03, 0.83, 1.92, 0.07)
  box('#3c3830', x, 1, front - 0.09, 0.66, 1.74, 0.09)
  box(wood, x, 1.02, front - 0.16, 1.07, 0.18, 0.08).rotation.z = -0.51
  box(timber, end, 1.41, z, 0.09, 1.05, 1.28)
  box('#3b3933', end + 0.05, 1.41, z, 0.07, 0.87, 1.12)
  chip(shapes, '#787d70', end + 0.089, 1.68, z + 0.29, 0.36, 0.23, 'yz', 0.6)
  chip(shapes, '#686e65', end + 0.09, 1.06, z - 0.26, 0.26, 0.19, 'yz', -0.5)
  for (const sign of [-1, 1]) {
    box(wood, end + 0.11, 1.41, z, 0.075, 0.16, 1.56).rotation.x = sign * 0.55
  }
  box(timber, end + 0.04, 2.62, z, 0.08, 0.52, 0.52).rotation.x = Math.PI / 4
  box('#835e4d', x - 1.12, 3.07, z + 0.61, 0.52, 1.35, 0.52)
  box(timber, x - 1.12, 3.76, z + 0.61, 0.64, 0.14, 0.64)
  box('#282c30', x - 1.12, 3.84, z + 0.61, 0.4, 0.04, 0.4)
  for (let i = 0; i < 25; i++) {
    const atEnd = i % 2 === 0
    const shift = random() - 0.5
    const height = 0.45 + random() ** 2 * 0.73
    const stain = pick(['#8f8169', '#9b9175', '#a39174', '#87826a'], random())
    chip(
      shapes,
      stain,
      atEnd ? end + 0.004 : x + shift * 3.15,
      height,
      atEnd ? z + shift * 2.72 : front - 0.004,
      0.1 + random() * 0.49,
      0.08 + random() * 0.5,
      atEnd ? 'yz' : 'xy',
      random() - 0.5,
    )
  }
  return house
}
