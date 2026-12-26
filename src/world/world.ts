import type { Scene } from '@babylonjs/core/scene'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import { createShapes } from '../graphics/shapes'
import { tower } from '../entities/tower'
import { truck } from '../entities/truck'
import type { Obstacle } from './movement'

const roadZ = -3.3
export function groundHeight(z: number) {
  const offset = Math.abs(z - roadZ)
  if (offset <= 1.55) return 0.085
  return offset <= 1.835 ? 0.03 : 0.01
}

export function buildWorld(scene: Scene, shadows: ShadowGenerator) {
  const shapes = createShapes(scene)
  const obstacles: Obstacle[] = []
  const { box, cylinder } = shapes
  const soil = '#926444',
    grass = '#9ba74f',
    wood = '#845133'
  box('#614838', 0, -1.05, 0, 12.94, 0.42, 12.94)
  box(soil, 0, -0.58, 0, 13, 0.75, 13)
  box(grass, 0, -0.13, 0, 13.06, 0.27, 13.06)
  // Semente fixa para manter a mesma distribuição em cada carregamento.
  let seed = 41
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 48; i++) {
    const p = random() * 12 - 6
    const y = -0.31 - random() * 0.56
    const color = i % 2 ? '#79523b' : '#ab7951'
    box(color, p, y, -6.5, 0.15 + random() * 0.59, 0.13, 0.02)
    box(color, 6.5, y, p, 0.02, 0.16, 0.18 + random() * 0.54)
  }
  box('#c7a568', 0, 0.012, roadZ, 13, 0.035, 3.67)
  box('#575959', 0, 0.043, roadZ, 13, 0.067, 3.1)
  for (let i = -4; i <= 4; i++) box('#ebbd65', i * 1.48, 0.081, -3.3, 0.86, 0.01, 0.09)
  for (const side of [-1, 1]) box('#d6cda8', 0, 0.081, -3.3 + side * 1.36, 13, 0.01, 0.06)
  for (let i = 0; i < 30; i++) {
    box(
      '#494d4c',
      random() * 12 - 6,
      0.082,
      -4.6 + random() * 2.6,
      0.12 + random() * 0.47,
      0.012,
      0.07,
    ).rotation.y = random()
  }
  for (const x of [-4.6, 1.89, 5.1]) {
    for (let i = 0; i < 5; i++) {
      box('#343638', x, 0.092, -4.65 + i * 0.38, 0.065, 0.01, 0.56).rotation.y =
        i % 2 ? -0.76 : 0.76
    }
  }
  tower(shapes, -2, 1.55)
  obstacles.push({ x: -1.96, z: 1.55, width: 2.56, depth: 2.48 })
  truck(shapes, -1.13, -3.56)
  obstacles.push({ x: -1.06, z: -3.56, width: 3.72, depth: 1.93 })
  for (const [x, z, h] of [
    [-5.46, -0.29, 3.4],
    [-5.15, 2.33, 4.7],
    [-4.34, 4.85, 3.6],
    [-1.73, 5.34, 4],
    [0.75, 4.78, 3.1],
    [2.85, 5, 4.85],
    [5.21, 4.72, 3.37],
    [5.46, 2.83, 2.14],
    [-5.61, -5.68, 2.65],
    [4.97, -5.7, 2.76],
    [3.47, -5.9, 1.38],
  ]) {
    cylinder(wood, x, h * 0.22, z, h * 0.093, h * 0.44)
    obstacles.push({ x, z, radius: h * 0.2 })
    for (let i = 0; i < 3; i++) {
      cylinder(
        ['#235347', '#327258', '#509053'][i],
        x,
        h * (0.44 + i * 0.17),
        z,
        h * (0.56 - i * 0.084),
        h * 0.46,
        0,
        7,
      ).rotation.y = i
    }
  }
  for (let i = 0; i < 135; i++) {
    const x = random() * 12.4 - 6.2,
      z = random() * 12.4 - 6.2
    if (z > -5.15 && z < -1.42) continue
    cylinder(i % 2 ? '#b1b154' : '#899842', x, 0.011, z, 0.2 + random() * 0.65, 0.012)
    if (i % 5 === 0) {
      const size = 0.26 + random() * 0.55
      obstacles.push({ x, z, radius: size / 2 })
      cylinder('#92877a', x, size * 0.2, z, size, size * 0.47, size * 0.58, 6).rotation.z = 0.21
    } else {
      for (const j of [-1, 0, 1])
        cylinder(
          i % 3 ? '#72863b' : '#e6bf57',
          x + j * 0.08,
          0.105,
          z,
          0.102,
          0.18 + random() * 0.23,
          0,
          4,
        ).rotation.z = -j * 0.44
    }
  }
  for (const x of [-5, 4.3]) {
    obstacles.push({ x, z: -1.15, width: 0.18, depth: 0.18 })
    box(wood, x, 1.93, -1.15, 0.18, 3.86, 0.18)
    box('#543e32', x, 3.56, -1.15, 0.16, 0.13, 1.47)
    for (const side of [-1, 1]) cylinder('#343638', x, 3.72, -1.15 + side * 0.52, 0.14, 0.22)
  }
  for (const side of [-1, 1]) {
    const sag = (t: number) => 3.8 - (0.78 + side * 0.15) * 4 * t * (1 - t)
    for (let i = 0; i < 12; i++) {
      const dy = sag((i + 1) / 12) - sag(i / 12)
      const step = 9.3 / 12
      box(
        '#343638',
        -5 + (i + 0.5) * step,
        sag(i / 12) + dy / 2,
        -1.15 + side * 0.52,
        Math.hypot(step, dy) + 0.01,
        0.036,
        0.036,
      ).rotation.z = Math.atan2(dy, step)
    }
  }
  for (const [x, z] of [
    [1.1, 0.61],
    [1.62, 1.21],
    [-3.86, -0.67],
  ]) {
    cylinder('#b73e24', x, 0.41, z, 0.59, 0.82, 0.59, 12)
    obstacles.push({ x, z, radius: 0.31 })
    for (const y of [0.17, 0.62]) cylinder('#543e32', x, y, z, 0.615, 0.065, 0.615, 12)
  }
  for (const [x, z] of [
    [2.85, 2.5],
    [3.9, 2.51],
    [3.6, 1.44],
  ]) {
    box('#b87b48', x, 0.45, z, 0.91, 0.9, 0.91)
    obstacles.push({ x, z, width: 0.96, depth: 0.96 })
    for (const y of [0.12, 0.8]) box(wood, x, y, z, 0.96, 0.12, 0.96)
    box(wood, x + 0.46, 0.46, z, 0.05, 0.12, 1).rotation.x = 0.65
    box(wood, x, 0.46, z - 0.46, 1, 0.12, 0.05).rotation.z = 0.65
  }
  // Barreira na pista.
  obstacles.push({ x: 3.12, z: -3.65, width: 0.7, depth: 2 })
  for (const z of [-4.35, -2.95]) {
    box(wood, 3.12, 0.52, z, 0.14, 0.94, 0.13)
    box('#543e32', 3.12, 0.15, z, 0.7, 0.14, 0.18)
  }
  box('#ffebbb', 3.2, 0.83, -3.65, 0.12, 0.38, 2)
  for (let i = -2; i <= 2; i++)
    box('#da542b', 3.27, 0.83, -3.65 + i * 0.37, 0.03, 0.415, 0.18).rotation.x = -0.45
  shapes.bake(shadows)
  return obstacles
}
