import type { Shapes } from '../graphics/shapes.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'

export function truck(shapes: Shapes, x: number, z: number) {
  const { box, cylinder, facet } = shapes
  const paint = '#986f59'
  const faded = '#b88c70'
  const shadow = '#6c5145'
  const rubber = '#383635'
  const metal = '#766f62'
  const interior = '#443d34'
  const random = seededRandom(577)
  const panel = (color: string, vertices: number[]) => {
    for (let i = 0; i < vertices.length; i += 3) {
      vertices[i] += x
      vertices[i + 2] += z
    }
    facet(color, [...vertices, ...vertices], [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4])
  }

  box('#433d35', x, 0.46, z, 3.41, 0.2, 1.32)
  box(shadow, x, 0.71, z, 3.54, 0.27, 1.46)
  box(interior, x - 1.06, 0.92, z, 1.37, 0.088, 1.33)
  box(paint, x - 1.71, 1.014, z, 0.085, 0.37, 1.47)
  box(metal, x - 1.77, 0.54, z, 0.12, 0.115, 1.5)
  box(interior, x + 0.28, 1.013, z, 1.31, 0.094, 1.22)
  box('#5d5041', x + 0.08, 1.17, z, 0.2, 0.38, 0.91).rotation.z = 0.14
  box('#51483c', x + 0.78, 1.115, z, 0.27, 0.16, 1.2).rotation.z = 0.12
  cylinder('#655b4d', x + 0.65, 1.27, z - 0.36, 0.275, 0.036, 0.27, 9).rotation.z = 1.02
  panel(faded, [-0.26, 1.66, -0.58, 0.55, 1.63, -0.59, 0.58, 1.64, 0.58, -0.31, 1.68, 0.56])
  panel(shadow, [-0.29, 1.63, -0.56, -0.29, 1.64, 0.57, 0.58, 1.61, 0.59, 0.55, 1.6, -0.57])
  panel('#ad8066', [0.93, 1.09, -0.69, 1.65, 0.99, -0.68, 1.69, 1.0, -0.27, 0.93, 1.11, 0.03])
  panel('#a3735b', [0.93, 1.11, 0.03, 1.69, 1.0, -0.27, 1.73, 1.035, 0.67, 0.93, 1.09, 0.69])
  panel(paint, [1.65, 0.99, -0.68, 1.73, 1.035, 0.67, 1.78, 0.8, 0.71, 1.78, 0.8, -0.71])
  panel('#655046', [0.92, 1.07, -0.65, 0.63, 1.5, -0.59, 0.7, 1.4, -0.09, 0.92, 1.07, 0.13])
  panel('#737871', [0.58, 1.58, 0.52, 0.61, 1.56, 0.16, 0.71, 1.4, 0.43, 0.83, 1.23, 0.66])

  for (const side of [-1, 1]) {
    const fender = z + side * 0.737
    box(paint, x - 1.12, 1.02, fender, 1.33, 0.21, 0.075)
    box(faded, x - 1.13, 1.13, fender, 1.37, 0.033, 0.088)
    box(paint, x + 0.23, 0.9, fender, 1.28, 0.35, 0.065)
    box('#554b42', x + 0.07, 0.99, z + side * 0.779, 0.17, 0.035, 0.023)
    box(shadow, x + 0.69, 1.35, z + side * 0.661, 0.073, 0.65, 0.078).rotation.z = 0.5
    box(faded, x - 0.35, 1.36, z + side * 0.654, 0.083, 0.58, 0.076).rotation.z = -0.22
    box(paint, x + 0.106, 1.637, z + side * 0.58, 0.9, 0.05, 0.054)
    box(metal, x + 0.71, 1.14, z + side * 0.808, 0.15, 0.105, 0.13).rotation.y = side * 0.35
    panel(paint, [
      0.88,
      1.09,
      side * 0.7,
      1.65,
      0.99,
      side * 0.68,
      1.76,
      0.74,
      side * 0.731,
      0.89,
      0.79,
      side * 0.743,
    ])
    box(side > 0 ? '#afa288' : '#5c4a3d', x + 1.785, 0.875, z + side * 0.532, 0.055, 0.13, 0.265)
    box('#754e43', x - 1.758, 0.923, z + side * 0.605, 0.047, 0.11, 0.17)
    for (const axle of [-1.13, 1.13]) {
      const deflated = axle < 0 && side > 0
      const tire = cylinder(
        rubber,
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.746,
        0.78,
        0.33,
        0.78,
        12,
      )
      tire.rotation.x = Math.PI / 2
      if (deflated) tire.scaling.z = 0.88
      cylinder(
        '#56524b',
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.918,
        0.45,
        0.039,
        0.45,
        9,
      ).rotation.x = Math.PI / 2
      cylinder(
        metal,
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.942,
        0.28,
        0.036,
        0.28,
        7,
      ).rotation.x = Math.PI / 2
      cylinder(
        '#57463a',
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.969,
        0.105,
        0.032,
        0.105,
        6,
      ).rotation.x = Math.PI / 2
    }
    for (let i = 0; i < 13; i++) {
      const rear = i < 6
      const px = rear ? -1.58 + random() * 0.89 : -0.29 + random() * 1.02
      const y = rear ? 0.944 + random() * 0.133 : 0.78 + random() * 0.225
      chip(
        shapes,
        pick(weathered.rust, random()),
        x + px,
        y,
        z + side * (rear ? 0.777 : 0.772),
        0.08 + random() * 0.22,
        0.027 + random() * 0.058,
        'xy',
        random() - 0.5,
      )
    }
  }
  box('#433d36', x + 1.786, 0.728, z, 0.04, 0.15, 0.78)
  for (const y of [0.692, 0.745, 0.799]) box(metal, x + 1.812, y, z, 0.024, 0.014, 0.72)
  box(metal, x + 1.82, 0.529, z, 0.108, 0.123, 1.54).rotation.y = 0.035
  for (let i = 0; i < 6; i++) {
    const px = -0.22 + random() * 0.68
    const pz = (random() - 0.5) * 0.96
    const y = 1.672 - (px + 0.22) * 0.036 + pz * 0.016
    chip(
      shapes,
      pick(weathered.rust, random()),
      x + px,
      y,
      z + pz,
      0.075 + random() * 0.21,
      0.063 + random() * 0.2,
      'xz',
      random() - 0.5,
    )
  }
}
