import type { Shapes } from '../graphics/shapes'
import { container } from '../world/layout.ts'

export function shippingContainer({ box }: Shapes) {
  const { x, z, width, depth } = container
  const paint = '#b73e24',
    rust = '#893625',
    rib = '#da542b'
  const door = x + width / 2
  box(paint, x, 0.96, z, width - 0.1, 1.86, depth - 0.1)
  for (const sign of [-1, 1]) {
    const side = z + sign * (depth / 2 - 0.05)
    for (let i = -9; i <= 9; i++) {
      box(i % 5 ? rib : rust, x + i * 0.223, 0.96, side, 0.102, 1.69, 0.09)
    }
    for (const end of [-1, 1])
      box(rust, x + end * (width / 2 - 0.065), 0.965, side, 0.14, 1.93, 0.13)
    for (const y of [0.09, 1.84]) box(rust, x, y, side, width, 0.15, 0.13)
    const panel = z + sign * 0.46
    box(rust, door - 0.045, 0.96, panel, 0.08, 1.8, 0.9)
    box(paint, door, 0.96, panel, 0.056, 1.65, 0.82)
    for (const offset of [-0.24, 0.24]) {
      box('#92877a', door + 0.05, 0.95, panel + offset, 0.055, 1.81, 0.06)
      box('#343638', door + 0.08, 0.81, panel + offset, 0.06, 0.07, 0.23)
    }
  }
  for (let i = -9; i <= 9; i++) box(rib, x + i * 0.22, 1.902, z, 0.1, 0.05, depth - 0.19)
  box('#ffebbb', x - 0.94, 1.22, z - depth / 2, 0.98, 0.48, 0.04)
  for (let i = -1; i <= 1; i++)
    box('#343638', x - 0.94 + i * 0.23, 1.22, z - depth / 2 - 0.03, 0.106, 0.38, 0.03).rotation.z =
      -0.4
  box('#ebbd65', door + 0.04, 1.52, z - 0.46, 0.035, 0.23, 0.23).rotation.x = Math.PI / 4
  return container
}
