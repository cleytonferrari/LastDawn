import type { Shapes } from '../graphics/shapes'

export function truck({ box, cylinder }: Shapes, x: number, z: number) {
  const paint = '#e7952d',
    rust = '#a54c26',
    dark = '#343638'
  box(dark, x, 0.46, z, 3.45, 0.29, 1.44)
  box(paint, x, 0.78, z, 3.56, 0.47, 1.56)
  box('#34545a', x + 0.27, 1.33, z, 1.29, 0.65, 1.45)
  box('#34545a', x + 0.94, 1.34, z, 0.04, 0.56, 1.27)
  box('#ffb83f', x + 0.27, 1.7, z, 1.45, 0.15, 1.6)
  box(rust, x - 1.09, 1.02, z, 1.27, 0.07, 1.42)
  box(paint, x - 1.71, 1.18, z, 0.12, 0.37, 1.55)
  for (const i of [-1, 1]) {
    box(paint, x - 1.1, 1.18, z + i * 0.72, 1.34, 0.36, 0.13)
    box(paint, x + 0.27 + i * 0.61, 1.34, z, 0.1, 0.63, 1.52)
    box('#ffe4a5', x + 1.81, 0.84, z + i * 0.56, 0.09, 0.21, 0.27)
    for (const j of [-1, 1]) {
      cylinder('#282c30', x + 1.13 * i, 0.43, z + j * 0.78, 0.81, 0.33, 0.81, 12).rotation.x =
        Math.PI / 2
      cylinder('#92877a', x + 1.13 * i, 0.43, z + j * 0.96, 0.38, 0.04).rotation.x = Math.PI / 2
    }
    box(rust, x - 0.18, 0.82, z + i * 0.79, 0.36, 0.15, 0.03)
  }
  box(dark, x + 1.8, 0.79, z, 0.07, 0.31, 0.72)
  box('#92877a', x + 1.84, 0.51, z, 0.18, 0.16, 1.66)
  box(rust, x + 1.48, 1.025, z - 0.27, 0.37, 0.03, 0.48)
}
