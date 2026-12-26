import type { Shapes } from '../graphics/shapes'

export function tower({ box, cylinder, bend }: Shapes, x: number, z: number) {
  const wood = '#845133',
    beam = '#543e32',
    trim = '#ffd89a',
    glass = '#34545a'
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      box('#92877a', x + i, 0.16, z + j, 0.48, 0.32, 0.48)
      box(wood, x + i, 1.73, z + j, 0.23, 3, 0.23)
      box(beam, x + i * 1.65, 3.56, z + j * 1.55, 0.1, 0.86, 0.1)
    }
    for (const angle of [-0.82, 0.82]) {
      box(beam, x, 1.69, z + i, 0.14, 2.96, 0.13).rotation.z = angle
      box(beam, x + i, 1.69, z, 0.13, 2.96, 0.14).rotation.x = angle
    }
    box(beam, x, 3, z + i, 3.5, 0.24, 0.21)
    for (const y of [3.55, 3.97]) {
      box(wood, x, y, z + 1.55 * i, 3.4, 0.09, 0.09)
      box(wood, x + 1.65 * i, y, z, 0.09, 0.09, 3.1)
    }
    box(beam, x, 3.58, z + i * 1.55, 0.09, 0.8, 0.09)
    box(beam, x + i * 1.65, 3.58, z, 0.09, 0.8, 0.09)
  }
  box('#b87b48', x, 3.17, z, 3.56, 0.17, 3.34)
  box('#d68340', x, 3.72, z, 2.43, 0.98, 2.13)
  box(glass, x, 4.6, z, 2.42, 0.91, 2.12)
  box(wood, x - 0.79, 4.54, z - 1.14, 1.12, 0.19, 0.07).rotation.z = 0.4
  box('#b87b48', x - 0.79, 4.64, z - 1.22, 1.13, 0.16, 0.07).rotation.z = -0.48
  for (const y of [4.13, 5.05]) box(trim, x, y, z, 2.56, 0.105, 2.25)
  for (const i of [-1, 1]) {
    for (const j of [-1, -0.33, 0.33, 1]) {
      box(trim, x + 1.19 * j, 4.59, z + i * 1.05, 0.09, 0.9, 0.09)
      box(trim, x + i * 1.19, 4.59, z + j * 1.05, 0.09, 0.9, 0.09)
    }
    box(beam, x, 5.16, z + i * 1.31, 3.04, 0.14, 0.12)
    box('#b73e24', x, 5.49, z + i * 0.68, 3.14, 0.15, 1.56).rotation.x = i * 0.42
    for (let k = -3; k <= 3; k++)
      box('#da542b', x + k * 0.47, 5.57, z + i * 0.68, 0.05, 0.06, 1.54).rotation.x = i * 0.42
    box(wood, x + 1.27, 1.65, z - 0.48 + i * 0.32, 0.1, 3.3, 0.1)
  }
  for (let i = 0; i < 9; i++) box(trim, x + 1.28, 0.28 + i * 0.33, z - 0.48, 0.08, 0.075, 0.62)
  box('#893625', x, 5.84, z, 3.22, 0.14, 0.16)
  for (let i = 0; i < 6; i++) box(wood, x, 5.16 + i * 0.1, z, 2.55, 0.1, 2.5 - i * 0.42)
  cylinder(beam, x - 0.98, 6.12, z + 0.25, 0.065, 2.56)
  bend(x - 0.97)
  const width = 1.06 / 10
  for (let i = 0; i < 10; i++)
    box('#f05728', x - 0.97 + (i + 0.5) * width, 7.03, z + 0.25, width, 0.55, 0.04)
  box('#ffd89a', x - 0.8, 7.03, z + 0.22, 0.11, 0.55, 0.025)
}
