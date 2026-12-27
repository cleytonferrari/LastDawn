import type { Shapes } from '../graphics/shapes.ts'
import type { roomWalls } from '../world/roomLayout.ts'

export const roomBaseHeight = 0.15

export function buildRoomBase(
  { box, group }: Shapes,
  id: string,
  walls: ReturnType<typeof roomWalls>,
  door: { x: number; z: number; width: number },
  floor: number,
  base: string,
  sill: string,
) {
  group(`${id}-wall-base`, false)
  for (const wall of [walls.left, walls.right, walls.back, ...walls.front])
    box(base, wall.x, floor + roomBaseHeight / 2, wall.z, wall.width, roomBaseHeight, wall.depth)
  box(sill, door.x, floor - 0.009, door.z, door.width, 0.022, 0.32)
}
