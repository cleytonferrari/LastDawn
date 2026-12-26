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
    box('#b8e7cb', x, waterY + 0.016, z, size, 0.012, 0.048).rotation.y = -0.78
    box('#b8e7cb', x + 0.18, waterY + 0.016, z - 0.04, size * 0.41, 0.012, 0.04).rotation.y = -0.78
  }
  shapes.group('lilies', false)
  for (const [x, z] of [
    [7.21, 2.16],
    [9.73, 4.23],
    [7.23, 5.67],
  ]) {
    shapes.bend(waterY)
    cylinder('#509053', x, waterY + 0.02, z, 0.42, 0.025)
    cylinder('#72863b', x + 0.27, waterY + 0.02, z + 0.19, 0.26, 0.025)
    cylinder('#ffebbb', x, waterY + 0.08, z, 0.06, 0.11, 0.19, 6)
  }
  shapes.group('reeds', false)
  for (const [x, z] of [
    [7.1, 0.85],
    [6.61, 4.83],
    [9.81, 5.11],
    [10.33, 2.64],
    [8.79, 6.23],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const px = x + i * 0.083,
        pz = z + i * 0.06
      const y = groundHeight(px, pz)
      const h = 0.46 + 0.13 * Math.cos(i * 4 + x)
      shapes.bend(y)
      cylinder('#72863b', px, y + h / 2, pz, 0.056, h, 0.024, 5)
      cylinder('#845133', px, y + h, pz, 0.069, 0.16, 0.069, 5)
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
