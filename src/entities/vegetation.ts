import type { Shapes } from '../graphics/shapes'
import { groundHeight } from '../world/terrain.ts'

export function pine({ cylinder, group, bend }: Shapes, x: number, z: number, h: number) {
  group('pine')
  const y = groundHeight(x, z)
  const trunk = h * 0.093
  cylinder('#845133', x, y + h * 0.22 - 0.055, z, trunk, h * 0.55)
  bend(y + h * 0.21)
  for (let i = 0; i < 3; i++) {
    cylinder(
      ['#235347', '#327258', '#509053'][i],
      x,
      y + h * (0.44 + i * 0.17),
      z,
      h * (0.56 - i * 0.084),
      h * 0.46,
      0,
      7,
    ).rotation.y = i
  }
  return { x, z, radius: trunk / 2 }
}

export function broadleaf({ cylinder, group, bend }: Shapes, x: number, z: number) {
  group('broadleaf')
  const y = groundHeight(x, z)
  const trunk = 0.29
  cylinder('#543e32', x, y + 0.66, z, trunk, 1.7, 0.16, 6)
  for (const side of [-1, 1]) {
    bend()
    cylinder('#845133', x + side * 0.22, y + 1.12, z, 0.14, 0.91, 0.09, 6).rotation.z = -side * 0.65
    bend(y + 1.23)
    cylinder('#cf802e', x + side * 0.47, y + 1.77, z, 1.46, 1.07, 0.92, 7)
    cylinder('#e6ac38', x + side * 0.47, y + 2.41, z, 0.92, 0.22, 0.13, 7)
  }
  cylinder('#ebbd65', x, y + 2.53, z + 0.15, 1.42, 0.98, 0.58, 7)
  return { x, z, radius: trunk / 2 }
}

export function boulder({ cylinder, group }: Shapes, x: number, z: number, size: number) {
  group('rock')
  cylinder(
    '#92877a',
    x,
    groundHeight(x, z) + size * 0.13,
    z,
    size,
    size * 0.64,
    size * 0.61,
    6,
  ).rotation.z = 0.18
  return { x, z, radius: size / 2 }
}
