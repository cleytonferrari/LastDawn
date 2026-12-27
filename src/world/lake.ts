import type { Shapes } from '../graphics/shapes'
import { boulder } from '../entities/vegetation.ts'
import { lake, waterY } from './layout.ts'
import { groundHeight } from './terrain.ts'
import type { Obstacle } from './movement'
import type { Rock } from './surfaces.ts'

export function buildLake(shapes: Shapes, obstacles: Obstacle[], rocks: Rock[]) {
  const { box, cylinder } = shapes
  // A margem adicional cobre o recorte dos triângulos entre os arcos da orla.
  for (const part of lake) {
    obstacles.push({ ...part, radius: part.radius + 0.06 })
  }
  // Restos do deque dentro da área já bloqueada pela água.
  shapes.group('lake-jetty', false)
  for (const [x, z] of [
    [8.14, 5.43],
    [8.92, 5.43],
    [8.14, 5.75],
    [8.92, 5.75],
  ]) {
    const ground = groundHeight(x, z)
    const height = 0.11 - ground
    box('#6e6048', x, ground + height / 2, z, 0.087, height, 0.089)
  }
  box('#756247', 8.53, 0.09, 5.43, 0.99, 0.082, 0.079)
  box('#665a46', 8.53, 0.09, 5.75, 0.99, 0.07, 0.079)
  for (const [x, angle, length] of [
    [8.07, -0.12, 0.55],
    [8.28, 0.04, 0.49],
    [8.52, -0.08, 0.27],
    [8.93, 0.16, 0.54],
  ])
    box('#98815f', x, 0.146, 5.56, 0.16, 0.051, length).rotation.y = angle
  shapes.group('glints', false)
  for (const [x, z, size] of [
    [8, 1.5, 0.48],
    [8.6, 2.36, 0.8],
    [9.72, 3.3, 0.52],
    [7.68, 4.2, 0.87],
    [8.55, 5.3, 0.46],
    [7.35, 3, 0.37],
  ]) {
    shapes.bend(x)
    box('#a0ad99', x, waterY + 0.012, z, size * 0.84, 0.006, 0.028).rotation.y = -0.78
    box('#98a490', x + 0.18, waterY + 0.012, z - 0.04, size * 0.41, 0.006, 0.022).rotation.y = -0.78
  }
  shapes.group('lilies', false)
  for (const [x, z] of [
    [7.21, 2.16],
    [9.73, 4.23],
    [7.23, 5.67],
  ]) {
    shapes.bend(waterY)
    cylinder('#637650', x, waterY + 0.015, z, 0.34, 0.021)
    cylinder('#758054', x + 0.27, waterY + 0.015, z + 0.19, 0.22, 0.022)
    cylinder('#b9aa84', x, waterY + 0.05, z, 0.045, 0.059, 0.099, 6)
  }
  for (const [x, z] of [
    [7.01, 4.66],
    [9.29, 2.41],
    [8.3, 5.99],
  ]) {
    shapes.bend(waterY)
    box('#72634c', x, waterY + 0.021, z, 0.38, 0.028, 0.039).rotation.y = 0.64
    box('#817353', x + 0.06, waterY + 0.02, z + 0.017, 0.16, 0.02, 0.021).rotation.y = -0.61
    cylinder('#9c8c62', x - 0.14, waterY + 0.017, z - 0.075, 0.095, 0.016, 0.075, 5)
  }
  shapes.group('reeds', false)
  for (const [x, z] of [
    [7.1, 0.85],
    [6.61, 4.83],
    [9.81, 5.11],
    [10.33, 2.64],
    [8.79, 6.23],
    [7.7, 6.39],
    [9.54, 1.63],
    [10.43, 3.68],
  ]) {
    for (let i = -3; i <= 3; i++) {
      const px = x + i * 0.088,
        pz = z + Math.sin(i * 3.6 + x) * 0.17
      const y = groundHeight(px, pz)
      const h = 0.46 + 0.13 * Math.cos(i * 4 + x)
      shapes.bend(y)
      cylinder(i % 3 ? '#777c50' : '#9b8b5d', px, y + h / 2, pz, 0.034, h, 0.013, 5).rotation.z =
        i * 0.045
      if (i % 2) cylinder('#735c45', px - i * 0.009, y + h, pz, 0.047, 0.115, 0.04, 5)
    }
  }
  for (const [x, z, size] of [
    [6.64, 3.81, 0.6],
    [7.35, 6.49, 0.69],
    [7.9, 6.7, 0.38],
    [9.49, 1.17, 0.85],
    [10.04, 1.78, 0.54],
    [10.16, 4.73, 0.57],
  ]) {
    rocks.push(boulder(shapes, x, z, size))
  }
}
