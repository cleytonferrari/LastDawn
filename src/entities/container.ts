import type { Shapes } from '../graphics/shapes'
import { paintStencil } from '../graphics/stencil.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { container } from '../world/layout.ts'
import { ladders } from '../world/traversal.ts'
import { rungs } from '../world/contacts.ts'
import { playerRadius, type Obstacle } from '../world/movement.ts'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'

const door = container.x + container.width / 2
export const entrance = { x: door, z: container.z, radius: 1.22 }
export const containerLatch = { x: door + 0.13, y: 0.83, z: container.z - 0.1 }

export function shippingContainer(shapes: Shapes) {
  const { box, group } = shapes
  const random = seededRandom(1649)
  const { x, z, width, depth } = container
  const paint = '#8f5f50',
    rust = '#62483d',
    rib = '#a67661'
  const back = x - width / 2 + 0.05
  const walls = [{ x: back, z, width: 0.1, depth }]
  group('container-back')
  box(paint, back, 0.96, z, 0.1, 1.86, depth)
  group('container-floor')
  box(rust, x, 0.01, z, width, 0.02, depth)
  for (const offset of [-0.21, 0.31])
    chip(shapes, '#786655', x + 0.81, 0.022, z + offset, 1.92, 0.085, 'xz', offset * 0.23)
  for (const sign of [-1, 1] as const) {
    group(`container-wall-${sign}`)
    const side = z + sign * (depth / 2 - 0.05)
    walls.push({ x, z: side, width, depth: 0.14 })
    box(paint, x, 0.96, side, width, 1.86, 0.09)
    for (let i = -9; i <= 9; i++) {
      const dent = i === -4 || i === 2
      const corrugation = box(
        pick([rib, '#9b6955', '#986854', '#855949', '#ac7962'], random()),
        x + i * 0.223,
        0.96,
        side + sign * (dent ? 0.012 : 0.022),
        0.102,
        1.69,
        0.09,
      )
      if (dent) corrugation.rotation.z = sign * 0.014
      const streak = sign < 0 && i % 4 === 0
      chip(
        shapes,
        pick(weathered.rust, random()),
        x + i * 0.223,
        0.23 + random() * 0.7,
        side + sign * (dent ? 0.06 : 0.069),
        streak ? 0.065 : 0.081,
        (streak ? 0.48 : 0.19) + random() * 0.23,
        'xy',
        (random() - 0.5) * 0.32,
      )
      if (i % 3 === 0)
        chip(
          shapes,
          '#735146',
          x + i * 0.223 + 0.085,
          0.26 + random() * 0.45,
          side + sign * 0.048,
          0.068,
          0.32,
          'xy',
          0.15,
        )
    }
    for (const end of [-1, 1])
      box(rust, x + end * (width / 2 - 0.065), 0.965, side, 0.14, 1.93, 0.13)
    for (const y of [0.09, 1.84]) box(rust, x, y, side, width, 0.15, 0.13)
    const label = { x: x + 1.26, y: 1.55, z: side + sign * 0.08 }
    box('#775549', label.x, label.y - 0.074, label.z, 0.68, 0.28, 0.027)
    paintStencil(shapes, 'C 42', { ...label, z: label.z + sign * 0.018 }, 0.038, '#bcab8d', sign)
  }
  group('container-wall--1-details')
  box('#a89779', x - 0.94, 1.22, z - depth / 2, 0.98, 0.48, 0.04)
  for (let i = -1; i <= 1; i++)
    box('#343638', x - 0.94 + i * 0.23, 1.22, z - depth / 2 - 0.03, 0.106, 0.38, 0.03).rotation.z =
      -0.4
  group('container-deck')
  box(paint, x, 1.85, z, width, 0.08, depth)
  for (let i = -9; i <= 9; i++) {
    box(
      pick([rib, '#91654e', '#886351', '#a27a65'], random()),
      x + i * 0.22,
      1.902,
      z,
      0.1,
      0.05,
      depth - 0.19,
    )
    chip(
      shapes,
      pick(weathered.rust, random()),
      x + i * 0.22 + 0.105,
      1.893,
      z + (random() - 0.5) * 1.2,
      0.103,
      0.14 + random() * 0.5,
      'xz',
      0.14,
    )
  }
  group('container-ladder')
  const r = rungs.container
  const railZ = ladders.container.bottom.z + r.forward
  walls.push({ x, z: railZ + 0.03, width: 0.84, depth: 0.09 })
  for (const side of [-1, 1]) {
    box(rust, x + side * 0.38, 1.17, railZ, 0.08, 2.34, 0.08)
    for (const y of [0.3, 1.75]) box(rust, x + side * 0.38, y, railZ + 0.08, 0.08, 0.08, 0.22)
  }
  for (let i = 0; i < r.count; i++)
    box(i % 3 ? '#a28c70' : '#89745a', x, r.first + i * r.spacing, railZ, 0.76, r.thickness, 0.07)
  for (const sign of [-1, 1]) {
    group(`door-${sign}`)
    const panel = z + sign * 0.46
    if (sign < 0)
      box('#ac9265', door + 0.04, 1.52, panel, 0.035, 0.23, 0.23).rotation.x = Math.PI / 4
    box(rust, door - 0.045, 0.96, panel, 0.08, 1.8, 0.9)
    box(paint, door, 0.96, panel, 0.056, 1.65, 0.82)
    for (let i = 0; i < 10; i++)
      chip(
        shapes,
        pick(weathered.rust, random()),
        door + 0.03,
        0.21 + random() * (i % 3 ? 0.62 : 1.32),
        panel + (random() - 0.5) * 0.71,
        0.045 + random() * 0.1,
        0.11 + random() * 0.32,
        'yz',
        random() - 0.5,
      )
    for (const offset of [-0.24, 0.24]) {
      box('#92877a', door + 0.05, 0.95, panel + offset, 0.055, 1.81, 0.06)
      box('#343638', door + 0.08, 0.81, panel + offset, 0.06, 0.07, 0.23)
    }
  }
  group('container-padlock-locked', false)
  box('#534b3f', door + 0.084, 0.858, z - 0.035, 0.045, 0.075, 0.32)
  box('#806a4b', containerLatch.x, 0.746, containerLatch.z, 0.105, 0.159, 0.154)
  box('#987d55', containerLatch.x + 0.056, 0.737, containerLatch.z, 0.014, 0.115, 0.132)
  box('#443d32', containerLatch.x + 0.065, 0.72, containerLatch.z, 0.012, 0.044, 0.021)
  for (const offset of [-0.052, 0.052])
    box('#a0967d', containerLatch.x, 0.855, containerLatch.z + offset, 0.042, 0.083, 0.028)
  box('#afa184', containerLatch.x, 0.898, containerLatch.z, 0.042, 0.027, 0.13)
  group('container-padlock-broken', false)
  box('#534b3f', door + 0.087, 0.855, z - 0.125, 0.046, 0.073, 0.14).rotation.x = -0.18
  box('#806a4b', containerLatch.x + 0.035, 0.706, z - 0.235, 0.105, 0.159, 0.154).rotation.x = -0.67
  box('#a89b7f', containerLatch.x + 0.043, 0.81, z - 0.186, 0.035, 0.107, 0.029).rotation.x = -0.57
  box('#b0a589', containerLatch.x + 0.045, 0.86, z - 0.138, 0.034, 0.031, 0.075).rotation.x = -0.3
  box('#d2bea0', containerLatch.x + 0.044, 0.838, z - 0.283, 0.03, 0.071, 0.032).rotation.x = 0.29
  const rack = x - 1.93
  group('container-shelves')
  walls.push({ x: rack, z, width: 0.44, depth: 1.73 })
  for (const side of [-1, 1]) {
    for (const offset of [-0.19, 0.19])
      box('#786458', rack + offset, 0.8, z + side * 0.82, 0.054, 1.56, 0.052)
  }
  for (const y of [0.19, 0.69, 1.21]) {
    box('#6b6254', rack, y, z, 0.44, 0.055, 1.71)
    box('#875f4e', rack + 0.216, y, z, 0.035, 0.081, 1.71)
  }
  group('container-supply-box')
  box('#8e7957', rack + 0.02, 0.84, z - 0.45, 0.33, 0.24, 0.53)
  for (const offset of [-0.19, 0.19])
    box('#5e5040', rack + 0.19, 0.84, z - 0.45 + offset, 0.024, 0.24, 0.052)
  group('container-parts-tin')
  box('#6a745d', rack, 1.33, z + 0.48, 0.31, 0.19, 0.39)
  box('#525a4d', rack, 1.43, z + 0.48, 0.33, 0.035, 0.41)
  box('#b19a76', rack + 0.17, 1.34, z + 0.48, 0.017, 0.04, 0.1)
  group('container-abandoned-tools', false)
  box('#775a47', rack + 0.07, 0.735, z + 0.47, 0.053, 0.031, 0.24).rotation.y = 0.23
  box('#93907e', rack + 0.095, 0.748, z + 0.57, 0.13, 0.051, 0.062).rotation.y = 0.23
  box('#aaa186', rack, 1.25, z - 0.42, 0.2, 0.012, 0.26).rotation.y = -0.19
  // Vão inferior livre para o galão; a marca fica no piso da prateleira.
  chip(shapes, '#a28b5e', rack, 0.22, z + 0.41, 0.32, 0.42, 'xz', 0.05)
  return walls
}

export function createDoors(obstacles: Obstacle[], meshByName: (name: string) => Mesh) {
  return createHingedDoors(
    obstacles,
    [-1, 1].map((sign) => ({
      mesh: meshByName(`door-${sign}`),
      x: door,
      z: container.z + sign * 0.92,
      dx: 0,
      dz: -sign,
      sign,
    })),
  )
}

type Leaf = {
  mesh: Mesh
  x: number
  z: number
  dx: number
  dz: number
  sign: number
  length?: number
}

export function createHingedDoors(obstacles: Obstacle[], specs: Leaf[]) {
  const leaves = specs.map((leaf) => {
    const { mesh, x, z } = leaf
    mesh.unfreezeWorldMatrix()
    mesh.setPivotPoint(new Vector3(x, 0, z))
    // Uma fileira de círculos acompanha a folha inclusive nos ângulos intermediários.
    const points = Array.from({ length: 8 }, (_, i) => ({
      x: 0,
      z: 0,
      radius: 0.11,
      offset: 0.06 + (i * (leaf.length ?? 0.912)) / 8,
    }))
    obstacles.push(...points)
    return { ...leaf, points }
  })
  let angle = 0
  let open = false
  const end = Math.PI / 2
  function pose(next: number, player?: { x: number; z: number }) {
    const sin = Math.sin(next),
      cos = Math.cos(next)
    for (const { x, z, dx, dz, sign, points } of leaves) {
      const alongX = cos * dx + sign * sin * dz
      const alongZ = cos * dz - sign * sin * dx
      for (const point of points) {
        const px = x + alongX * point.offset
        const pz = z + alongZ * point.offset
        if (player && Math.hypot(player.x - px, player.z - pz) < playerRadius + point.radius - 1e-8)
          return false
      }
    }
    angle = next
    for (const { mesh, x, z, dx, dz, sign, points } of leaves) {
      mesh.rotation.y = sign * angle
      mesh.computeWorldMatrix(true)
      for (const point of points) {
        point.x = x + (cos * dx + sign * sin * dz) * point.offset
        point.z = z + (cos * dz - sign * sin * dx) * point.offset
      }
    }
    return true
  }
  pose(0)
  return {
    leaves,
    get open() {
      return open
    },
    get moving() {
      return angle !== (open ? end : 0)
    },
    get progress() {
      return open ? angle / end : 1 - angle / end
    },
    toggle() {
      open = !open
    },
    reset() {
      open = false
      pose(0)
    },
    update(seconds: number, player?: { x: number; z: number }) {
      const goal = open ? end : 0
      let remaining = (seconds * end) / 0.65
      while (angle !== goal && remaining > 0) {
        const step = Math.min(remaining, 0.025)
        if (!pose(open ? Math.min(goal, angle + step) : Math.max(goal, angle - step), player))
          return false
        remaining -= step
      }
      return true
    },
  }
}
