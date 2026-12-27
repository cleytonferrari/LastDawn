import { house, watchtower } from './layout.ts'

export const towerCabin = { ...watchtower, width: 2.44, depth: 2.14 }
export const houseFloor = 0.18
export const houseRamp = 0.55
export const roomDoorWidth = 0.98
export const towerDoor = {
  x: towerCabin.x,
  z: towerCabin.z - towerCabin.depth / 2,
  radius: 0.94,
}
export const houseDoor = { x: house.x, z: house.z - house.depth / 2, radius: 0.94 }
export const houseLatch = { x: houseDoor.x + 0.43, y: 1.05, z: houseDoor.z - 0.071 }
export const houseBoards = [1.28, 0.82].map((y, index) => ({
  name: `house-barricade-${index}`,
  x: houseDoor.x,
  y,
  z: houseDoor.z - 0.135,
}))
export const boardPryTiming = { duration: 1.65, strain: 0.38, release: 0.68 }

export const towerLocker = {
  x: towerCabin.x - 0.82,
  z: towerCabin.z + 0.64,
  width: 0.45,
  depth: 0.57,
}
export const towerTable = {
  x: towerCabin.x + 0.52,
  z: towerCabin.z + 0.73,
  width: 1.03,
  depth: 0.48,
}
export const towerChair = {
  x: towerCabin.x + 0.85,
  z: towerCabin.z + 0.23,
  width: 0.36,
  depth: 0.35,
}
export const houseCupboard = { x: house.x - 1.22, z: house.z + 0.88, width: 0.64, depth: 0.55 }
export const houseChest = { x: house.x + 1.09, z: house.z + 0.92, width: 0.8, depth: 0.66 }
export const houseBench = { x: house.x + 1.22, z: house.z - 0.44, width: 0.58, depth: 0.92 }

export function houseSupport({ x, z }: { x: number; z: number }) {
  const front = houseDoor.z
  if (Math.abs(x - house.x) <= house.width / 2 && z >= front && z <= house.z + house.depth / 2)
    return houseFloor
  const run = z - front + houseRamp
  if (run > 0 && z < front && Math.abs(x - houseDoor.x) <= roomDoorWidth / 2)
    return (houseFloor * run) / houseRamp
}

export function roomWalls(room: typeof towerCabin, width = roomDoorWidth) {
  const { x, z, depth } = room
  const side = (room.width - width) / 2
  const thickness = 0.11
  return {
    left: { x: x - room.width / 2, z, width: thickness, depth },
    right: { x: x + room.width / 2, z, width: thickness, depth },
    back: { x, z: z + depth / 2, width: room.width, depth: thickness },
    front: [-1, 1].map((sign) => ({
      x: x + sign * (width / 2 + side / 2),
      z: z - depth / 2,
      width: side,
      depth: thickness,
    })),
  }
}
