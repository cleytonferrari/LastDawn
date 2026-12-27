import type { Shapes } from '../graphics/shapes'
import { chip, pick, seededRandom } from '../graphics/weathering.ts'
import { house } from '../world/layout.ts'
import {
  houseBench,
  houseBoards,
  houseChest,
  houseCupboard,
  houseDoor,
  houseFloor,
  houseLatch,
  houseRamp,
  roomDoorWidth,
  roomWalls,
} from '../world/roomLayout.ts'

export function abandonedHouse(shapes: Shapes) {
  const { box, facet, group, cylinder } = shapes
  const random = seededRandom(1789)
  const { x, z, width, depth } = house
  const stone = '#837e6e',
    timber = '#504238',
    plaster = '#b4a184',
    roof = '#645951',
    wood = '#8e7558'
  group('house-floor')
  box(stone, x, houseFloor / 2, z, width, houseFloor, depth)
  for (let i = -6; i <= 6; i++)
    box(
      pick(['#79644d', '#8a7359', '#90775c'], random()),
      x + i * 0.255,
      houseFloor - 0.014,
      z,
      0.249,
      0.029,
      depth - 0.12,
    )
  const front = houseDoor.z
  const ramp = [
    x - roomDoorWidth / 2,
    0,
    front - houseRamp,
    x + roomDoorWidth / 2,
    0,
    front - houseRamp,
    x + roomDoorWidth / 2,
    houseFloor,
    front,
    x - roomDoorWidth / 2,
    houseFloor,
    front,
  ]
  facet(stone, ramp, [0, 1, 2, 0, 2, 3])
  for (const sign of [-1, 1]) {
    const rx = x + (sign * roomDoorWidth) / 2
    facet(
      stone,
      [rx, 0, front - houseRamp, rx, houseFloor, front, rx, 0, front],
      sign < 0 ? [0, 1, 2] : [0, 2, 1],
    )
  }
  for (const [index, board] of houseBoards.entries()) {
    group(board.name, false)
    box(index ? '#84674d' : '#9a7957', board.x, board.y, board.z, 1.28, 0.16, 0.075)
    box('#69503c', board.x - 0.12, board.y - 0.031, board.z - 0.039, 0.75, 0.013, 0.008)
    for (const dx of [-0.57, 0.57]) {
      box('#584c3c', board.x + dx, board.y + 0.032, board.z - 0.042, 0.028, 0.028, 0.012)
      box('#584c3c', board.x + dx, board.y - 0.036, board.z - 0.042, 0.028, 0.028, 0.012)
    }
  }
  const walls = roomWalls(house)
  const end = x + width / 2
  for (const [side, wall] of [
    ['left', walls.left],
    ['right', walls.right],
    ['back', walls.back],
  ] as const) {
    group(`house-wall-${side}`)
    box(plaster, wall.x, 1.27, wall.z, wall.width, 2.18, wall.depth)
    for (const offset of [-0.43, 0.43]) {
      const alongX = side === 'back'
      box(
        timber,
        wall.x + (alongX ? offset * width : 0),
        1.27,
        wall.z + (alongX ? 0 : offset * depth),
        0.152,
        2.21,
        0.152,
      )
    }
    for (let i = 0; i < 9; i++) {
      const along = random() - 0.5
      chip(
        shapes,
        pick(['#95836d', '#aa967b', '#a49174', '#8c8068'], random()),
        side === 'back'
          ? wall.x + along * (width - 0.2)
          : wall.x + (side === 'left' ? 0.057 : -0.057),
        0.35 + random() ** 1.8 * 0.9,
        side === 'back' ? wall.z - 0.057 : wall.z + along * (depth - 0.2),
        0.18 + random() * 0.38,
        0.09 + random() * 0.27,
        side === 'back' ? 'xy' : 'yz',
        random() - 0.5,
      )
    }
  }
  group('house-wall-front')
  for (const wall of walls.front) {
    box(plaster, wall.x, 0.55, front, wall.width, 0.74, wall.depth)
    box(plaster, wall.x, 2.09, front, wall.width, 0.56, wall.depth)
    for (const side of [-1, 1])
      box(plaster, wall.x + (side * (wall.width - 0.34)) / 2, 1.37, front, 0.34, 0.96, wall.depth)
  }
  box(plaster, x, 2.26, front, roomDoorWidth + 0.04, 0.22, 0.11)
  for (const side of [-1, 1])
    box(timber, x + side * (roomDoorWidth / 2 + 0.02), 1.18, front, 0.065, 2.02, 0.14)
  for (const sign of [-1, 1]) {
    const wx = x + sign * 1.08
    box(wood, wx, 0.93, front - 0.06, 0.91, 0.09, 0.16)
    box(wood, wx, 1.85, front - 0.058, 0.88, 0.065, 0.12)
    for (const offset of [-0.4, 0.4])
      box(timber, wx + offset, 1.41, front - 0.062, 0.075, 0.9, 0.12)
    chip(shapes, '#7b8277', wx - 0.25, 1.68, front - 0.041, 0.19, 0.25, 'xy', -0.65)
    chip(shapes, '#68716a', wx + 0.22, 1.08, front - 0.041, 0.23, 0.15, 'xy', 0.75)
    box(wood, wx, 1.46, front - 0.095, 0.96, 0.118, 0.078).rotation.z = sign * 0.36
    if (sign > 0) box('#746047', wx, 1.15, front - 0.091, 0.71, 0.1, 0.076).rotation.z = -0.18
  }
  for (let i = 0; i < 16; i++)
    chip(
      shapes,
      pick(['#8f8169', '#9b9175', '#a39174', '#87826a'], random()),
      x + (i < 8 ? -1 : 1) * (0.71 + random() * 0.75),
      0.29 + random() * 0.4,
      front - 0.058,
      0.12 + random() * 0.3,
      0.09 + random() * 0.15,
      'xy',
      random() - 0.5,
    )
  group('house-roof')
  for (const sign of [-1, 1]) {
    box(timber, x, 2.34, z + sign * 1.62, 3.98, 0.17, 0.16)
    // Caibros e ripas continuam atravessando os vãos deixados pelas telhas.
    for (let i = -3; i <= 3; i++)
      box(timber, x + i * 0.61, 2.72, z + sign * 0.86, 0.093, 0.116, 1.98).rotation.x = sign * 0.45
    for (let i = 0; i < 4; i++)
      box(wood, x, 3.09 - i * 0.232, z + sign * (0.12 + i * 0.48), 3.94, 0.064, 0.08)
    for (let i = -5; i <= 5; i++) {
      for (let row = 0; row < 3; row++) {
        if (
          sign < 0 &&
          ((i === 2 && row !== 0) || (i === 3 && row !== 2) || (i === 4 && row === 1))
        )
          continue
        const shingle = box(
          pick([roof, '#776354', '#866c58', '#655d53', '#685f4c'], random()),
          x + i * 0.36,
          3.09 - row * 0.286,
          z + sign * (0.29 + row * 0.59),
          0.348,
          0.074,
          0.669,
        )
        shingle.rotation.x = sign * (0.45 + (random() - 0.5) * 0.07)
        shingle.rotation.y = (random() - 0.5) * 0.075
      }
    }
  }
  for (const side of [-1, 1]) {
    const ex = x + (side * width) / 2
    const gable = [ex, 2.36, z - 1.55, ex, 3.14, z, ex, 2.36, z + 1.55]
    facet(plaster, [...gable, ...gable], [0, 1, 2, 5, 4, 3])
  }
  box(roof, x - 0.45, 3.209, z, 3.1, 0.11, 0.17)
  box('#866c58', x + 1.51, 3.19, z - 0.03, 0.65, 0.11, 0.16).rotation.y = 0.1
  box('#835e4d', x - 1.12, 3.07, z + 0.61, 0.52, 1.35, 0.52)
  box(timber, x - 1.12, 3.76, z + 0.61, 0.64, 0.14, 0.64)
  box('#282c30', x - 1.12, 3.84, z + 0.61, 0.4, 0.04, 0.4)
  group('house-wall-right-details')
  box(timber, end, 1.41, z, 0.09, 1.05, 1.28)
  box('#3b3933', end + 0.05, 1.41, z, 0.07, 0.87, 1.12)
  chip(shapes, '#787d70', end + 0.089, 1.68, z + 0.29, 0.36, 0.23, 'yz', 0.6)
  chip(shapes, '#686e65', end + 0.09, 1.06, z - 0.26, 0.26, 0.19, 'yz', -0.5)
  for (const sign of [-1, 1]) {
    box(wood, end + 0.11, 1.41, z, 0.075, 0.16, 1.56).rotation.x = sign * 0.55
  }
  box(timber, end + 0.04, 2.62, z, 0.08, 0.52, 0.52).rotation.x = Math.PI / 4
  for (let i = 0; i < 13; i++) {
    const shift = random() - 0.5
    const height = 0.45 + random() ** 2 * 0.73
    const stain = pick(['#8f8169', '#9b9175', '#a39174', '#87826a'], random())
    chip(
      shapes,
      stain,
      end + 0.057,
      height,
      z + shift * 2.72,
      0.1 + random() * 0.49,
      0.08 + random() * 0.5,
      'yz',
      random() - 0.5,
    )
  }
  group('house-entry-door')
  box(timber, x, 1.16, front, roomDoorWidth - 0.016, 1.92, 0.074)
  for (let i = -2; i <= 2; i++)
    box(
      pick(['#705c47', '#81694f', '#8e765b'], random()),
      x + i * 0.18,
      1.16,
      front - 0.043,
      0.166,
      1.89,
      0.024,
    )
  box('#9c8c73', x + 0.32, 1.05, front - 0.066, 0.106, 0.049, 0.08)
  group('house-latch-damaged', false)
  chip(shapes, '#ae8a64', houseLatch.x, houseLatch.y, houseLatch.z, 0.1, 0.27, 'xy', -0.22)
  chip(
    shapes,
    '#745741',
    houseLatch.x - 0.027,
    houseLatch.y + 0.045,
    houseLatch.z - 0.004,
    0.052,
    0.16,
    'xy',
    0.33,
  )
  box(
    '#80705d',
    houseLatch.x + 0.019,
    houseLatch.y - 0.047,
    houseLatch.z - 0.017,
    0.036,
    0.117,
    0.025,
  ).rotation.z = -0.3
  group('house-cupboard')
  box(wood, houseCupboard.x, 0.91, houseCupboard.z, houseCupboard.width, 1.47, houseCupboard.depth)
  for (const y of [0.52, 0.85, 1.17]) {
    box(timber, houseCupboard.x, y, houseCupboard.z - 0.285, 0.58, 0.27, 0.04)
    box('#a5947b', houseCupboard.x, y, houseCupboard.z - 0.318, 0.12, 0.033, 0.04)
  }
  for (const dx of [-0.13, 0.09])
    cylinder('#ac9d80', houseCupboard.x + dx, 1.679, houseCupboard.z, 0.18, 0.024, 0.15, 8)
  cylinder('#8b816c', houseCupboard.x + 0.09, 1.729, houseCupboard.z, 0.095, 0.078, 0.084, 7)
  group('house-chest')
  box('#77634a', houseChest.x, 0.4, houseChest.z, houseChest.width, 0.44, houseChest.depth)
  box('#958066', houseChest.x, 0.65, houseChest.z, 0.83, 0.08, 0.68).rotation.z = 0.036
  for (const side of [-1, 1])
    box(timber, houseChest.x + side * 0.27, 0.43, houseChest.z - 0.339, 0.075, 0.41, 0.03)
  box('#6f5c48', houseChest.x + 0.18, 0.702, houseChest.z + 0.13, 0.27, 0.027, 0.22).rotation.y =
    -0.14
  box('#b5a688', houseChest.x + 0.18, 0.719, houseChest.z + 0.13, 0.22, 0.008, 0.175).rotation.y =
    -0.14
  box('#665d4b', houseChest.x + 0.177, 0.724, houseChest.z + 0.135, 0.16, 0.005, 0.12).rotation.y =
    -0.14
  group('house-workbench')
  box(wood, houseBench.x, 0.91, houseBench.z, houseBench.width, 0.089, houseBench.depth)
  for (const side of [-1, 1])
    box(timber, houseBench.x, 0.52, houseBench.z + side * 0.36, 0.47, 0.68, 0.078)
  // Superfície vazia onde uma bateria poderá ser encontrada.
  chip(shapes, '#544d40', houseBench.x, 0.958, houseBench.z + 0.14, 0.33, 0.29, 'xz', 0.11)
  group('house-debris', false)
  for (let i = 0; i < 14; i++) {
    const dx = x + (i < 7 ? -1 : 1) * (1.18 + random() * 0.37)
    const dz = z + (random() - 0.5) * 2.33
    box(
      pick(['#b2a183', '#786654', '#877868'], random()),
      dx,
      houseFloor + 0.035,
      dz,
      0.08 + random() * 0.13,
      0.042,
      0.105,
    ).rotation.y = random() * 3
  }
  cylinder('#91856e', houseBench.x - 0.09, 1.02, houseBench.z - 0.31, 0.13, 0.14, 0.125, 7)
  return [
    walls.left,
    walls.right,
    walls.back,
    ...walls.front,
    houseCupboard,
    houseChest,
    houseBench,
  ]
}
