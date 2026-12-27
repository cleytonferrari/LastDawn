import type { Shapes } from '../graphics/shapes'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { platforms, ladders } from '../world/traversal.ts'
import { rungs } from '../world/contacts.ts'
import {
  roomDoorWidth,
  roomWalls,
  towerCabin,
  towerChair,
  towerDoor,
  towerLocker,
  towerTable,
} from '../world/roomLayout.ts'
import { buildRoomBase, roomBaseHeight } from './roomBase.ts'

export function tower(shapes: Shapes, x: number, z: number) {
  const { box, cylinder, bend, group } = shapes
  const random = seededRandom(1951)
  const wood = '#795e45',
    beam = '#594738',
    trim = '#b5a280',
    glass = '#69756a'
  for (const i of [-1, 1]) {
    group(`tower-pillars-${i}`)
    for (const j of [-1, 1]) {
      box('#867d6e', x + i, 0.16, z + j, 0.48, 0.32, 0.48)
      box(pick(weathered.timber, random()), x + i, 1.73, z + j, 0.23, 3, 0.23)
      box('#705243', x + i, 0.37, z + j, 0.259, 0.14, 0.259)
      box('#9b8061', x + i + 0.116, 1.55, z + j + 0.061, 0.009, 1.54, 0.032).rotation.x = 0.024
    }
    for (const angle of [-0.82, 0.82]) {
      box(beam, x, 1.69, z + i, 0.14, 2.96, 0.13).rotation.z = angle
      box(beam, x + i, 1.69, z, 0.13, 2.96, 0.14).rotation.x = angle
    }
    box(beam, x, 3, z + i, 3.5, 0.24, 0.21)
    group(`tower-rail-z-${i}`)
    for (const j of [-1, 1]) box(beam, x + j * 2.25, 3.56, z + i * 2.15, 0.1, 0.86, 0.1)
    for (const y of [3.55, 3.97]) box(wood, x, y, z + 2.15 * i, 4.5, 0.09, 0.09)
    box(beam, x, 3.58, z + i * 2.15, 0.09, 0.8, 0.09)
    group(`tower-rail-x-${i}`)
    for (const y of [3.55, 3.97]) {
      if (i < 0) box(wood, x - 2.25, y, z, 0.09, 0.09, 4.3)
      else {
        box(wood, x + 2.25, y, z - 1.53, 0.09, 0.09, 1.24)
        box(wood, x + 2.25, y, z + 1.05, 0.09, 0.09, 2.2)
      }
    }
    box(beam, x + i * 2.25, 3.58, z, 0.09, 0.8, 0.09)
  }
  group('tower-deck')
  box(
    '#594a3b',
    x,
    platforms.tower.y - 0.099,
    z,
    platforms.tower.width + 0.14,
    0.17,
    platforms.tower.depth + 0.14,
  )
  for (let i = -8; i <= 8; i++)
    box(
      pick(weathered.timber, random()),
      x,
      platforms.tower.y - 0.013,
      z + i * 0.255,
      4.54,
      0.026,
      0.243,
    )
  const walls = roomWalls(towerCabin)
  const base = platforms.tower.y + roomBaseHeight
  buildRoomBase(
    shapes,
    'tower',
    walls,
    { ...towerDoor, width: roomDoorWidth },
    platforms.tower.y,
    beam,
    trim,
  )
  for (const [side, segments] of [
    ['left', [walls.left]],
    ['right', [walls.right]],
    ['back', [walls.back]],
    ['front', walls.front],
  ] as const) {
    group(`tower-wall-${side}`)
    for (const wall of segments) {
      const alongX = wall.width > wall.depth
      box(wood, wall.x, (base + 4.145) / 2, wall.z, wall.width, 4.145 - base, wall.depth)
      for (const y of [4.18, 5.13])
        box(trim, wall.x, y, wall.z, wall.width + 0.02, 0.1, wall.depth + 0.02)
      const length = alongX ? wall.width : wall.depth
      for (const offset of [-0.47, 0, 0.47]) {
        box(
          beam,
          wall.x + (alongX ? length * offset : 0),
          4.64,
          wall.z + (alongX ? 0 : length * offset),
          0.095,
          0.91,
          0.095,
        )
      }
      for (const offset of [-0.33, 0.33]) {
        box(
          pick(weathered.timber, random()),
          wall.x + (alongX ? length * offset : 0),
          (base + 4.06) / 2,
          wall.z + (alongX ? 0 : length * offset),
          alongX ? length * 0.28 : 0.134,
          4.06 - base,
          alongX ? 0.134 : length * 0.28,
        )
      }
      const shard = box(
        glass,
        wall.x,
        4.34,
        wall.z,
        alongX ? length * 0.28 : 0.027,
        0.27,
        alongX ? 0.027 : length * 0.28,
      )
      if (alongX) shard.rotation.z = 0.25
      else shard.rotation.x = -0.25
    }
  }
  group('tower-access-door')
  box(beam, towerDoor.x, 4.195, towerDoor.z, roomDoorWidth - 0.015, 1.84, 0.071)
  for (let i = -2; i <= 2; i++)
    box(
      pick(weathered.timber, random()),
      towerDoor.x + i * 0.18,
      4.2,
      towerDoor.z - 0.043,
      0.167,
      1.79,
      0.027,
    )
  box('#a49a81', towerDoor.x + 0.32, 4.11, towerDoor.z - 0.079, 0.16, 0.052, 0.078)
  group('tower-interior-table')
  box(beam, towerTable.x, 4.04, towerTable.z, towerTable.width, 0.08, towerTable.depth)
  for (const side of [-1, 1])
    box(wood, towerTable.x + side * 0.43, 3.64, towerTable.z, 0.092, 0.78, 0.36)
  box('#bcb194', towerTable.x - 0.16, 4.087, towerTable.z, 0.29, 0.012, 0.22).rotation.y = 0.31
  box('#c9bb9f', towerTable.x - 0.14, 4.093, towerTable.z - 0.038, 0.23, 0.012, 0.17).rotation.y =
    -0.26
  box('#67584a', towerTable.x + 0.26, 4.093, towerTable.z + 0.02, 0.22, 0.025, 0.16)
  cylinder('#88775e', towerTable.x + 0.27, 4.145, towerTable.z - 0.14, 0.09, 0.13)
  group('tower-chair')
  box(wood, towerChair.x, 3.68, towerChair.z, towerChair.width, 0.065, towerChair.depth)
  box(beam, towerChair.x, 3.88, towerChair.z - 0.15, 0.34, 0.38, 0.056)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(beam, towerChair.x + sx * 0.14, 3.46, towerChair.z + sz * 0.13, 0.05, 0.39, 0.05)
  group('tower-locker')
  box('#676c59', towerLocker.x, 3.88, towerLocker.z, towerLocker.width, 1.25, towerLocker.depth)
  box('#515747', towerLocker.x + 0.23, 3.88, towerLocker.z, 0.026, 1.06, 0.47)
  box('#968973', towerLocker.x + 0.25, 3.95, towerLocker.z - 0.15, 0.036, 0.12, 0.052)
  group('tower-roof')
  for (const i of [-1, 1]) {
    box(beam, x, 5.16, z + i * 1.31, 3.04, 0.14, 0.12)
    for (let k = -4; k <= 4; k++) {
      box(
        pick(weathered.rust, random()),
        x + k * 0.344,
        5.49,
        z + i * 0.68,
        0.35,
        0.134,
        1.55,
      ).rotation.x = i * (0.42 + (random() - 0.5) * 0.045)
      box('#795646', x + k * 0.344, 5.559, z + i * 0.68, 0.036, 0.027, 1.53).rotation.x = i * 0.42
    }
  }
  box('#604639', x, 5.84, z, 3.22, 0.115, 0.16)
  for (let i = 0; i < 6; i++) box(wood, x, 5.16 + i * 0.1, z, 2.55, 0.1, 2.5 - i * 0.42)
  group('tower-ladder')
  const r = rungs.tower
  const railX = ladders.tower.bottom.x - r.forward
  for (const i of [-1, 1]) box(wood, railX, 1.95, ladders.tower.bottom.z + i * 0.39, 0.1, 3.9, 0.1)
  for (let i = 0; i < r.count; i++)
    box(
      i % 3 ? trim : '#8d785e',
      railX,
      r.first + i * r.spacing,
      ladders.tower.bottom.z,
      0.08,
      r.thickness,
      0.78,
    )
  group('tower-flag')
  cylinder(beam, x - 0.98, 6.12, z + 0.25, 0.065, 2.56)
  bend(x - 0.97)
  const width = 1.06 / 10
  const top = [7.305, 7.305, 7.305, 7.301, 7.29, 7.285, 7.275, 7.26, 7.24, 7.19, 7.255]
  const hem = [6.755, 6.755, 6.755, 6.765, 6.77, 6.763, 6.82, 6.76, 6.94, 6.84, 6.99]
  for (let i = 0; i < 10; i++) {
    const a = x - 0.97 + i * width,
      b = a + width
    const cloth = [
      a,
      hem[i],
      z + 0.25,
      b,
      hem[i + 1],
      z + 0.25,
      b,
      top[i + 1],
      z + 0.25,
      a,
      top[i],
      z + 0.25,
    ]
    shapes.facet(
      i === 2 ? '#b4a083' : pick(['#9e5b47', '#a56751', '#a56956', '#945744'], random()),
      [...cloth, ...cloth],
      [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4],
    )
  }
  chip(shapes, '#b7826b', x - 0.52, 7.01, z + 0.247, 0.15, 0.09, 'xy', 0.42)
}
