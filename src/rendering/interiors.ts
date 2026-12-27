import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { PointLight } from '@babylonjs/core/Lights/pointLight.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Scene } from '@babylonjs/core/scene.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh.js'
import { InteriorTransition, type InteriorDefinition } from '../world/interiors.ts'

type Room = InteriorDefinition & {
  light: { x: number; y: number; z: number }
  roof: string
  walls: { name: string; x: number; z: number }[]
}

export function roomView(
  id: string,
  name: string,
  room: { x: number; z: number; width: number; depth: number },
  entrance: InteriorDefinition['entrance'],
  floor: number,
): Room {
  return {
    id,
    name,
    bounds: {
      minX: room.x - room.width / 2,
      maxX: room.x + room.width / 2,
      minZ: room.z - room.depth / 2,
      maxZ: room.z + room.depth / 2,
      minY: floor - 0.25,
      maxY: floor + 0.65,
    },
    entrance,
    light: { x: room.x, y: floor + 1.61, z: room.z + 0.35 },
    roof: `${id}-roof`,
    walls: [
      { name: `${id}-wall-left`, x: -1, z: 0 },
      { name: `${id}-wall-right`, x: 1, z: 0 },
      { name: `${id}-wall-front`, x: 0, z: -1 },
      { name: `${id}-wall-back`, x: 0, z: 1 },
    ],
  }
}

export function createInteriorView(
  scene: Scene,
  meshes: Mesh[],
  playerMeshes: AbstractMesh[],
  rooms: Room[],
) {
  const light = new PointLight('interior-fill', Vector3.Zero(), scene)
  light.diffuse = Color3.FromHexString('#e6d0ac')
  light.specular = Color3.Black()
  light.range = 4.4
  light.intensity = 0
  light.includedOnlyMeshes = [
    ...meshes.filter(({ name }) => rooms.some(({ id }) => name.startsWith(`${id}-`))),
    ...playerMeshes,
  ]
  const reveal = new Map<Mesh, number>()
  const surfaces = rooms.map((room) => ({
    room,
    transition: new InteriorTransition(room),
    roof: meshes.find(({ name }) => name === room.roof)!,
    walls: room.walls.map(({ name, x, z }) => ({
      mesh: meshes.find((mesh) => mesh.name === name)!,
      x,
      z,
    })),
  }))
  return {
    reveal,
    reset() {
      for (const { transition } of surfaces) transition.reset()
      reveal.clear()
      light.intensity = 0
    },
    update(position: Vector3, camera: Vector3, seconds: number) {
      reveal.clear()
      let strongest = 0
      for (const { room, transition, roof, walls } of surfaces) {
        const amount = transition.update(position, seconds)
        if (!amount) continue
        if (amount > strongest) {
          light.position.set(room.light.x, room.light.y, room.light.z)
          strongest = amount
        }
        reveal.set(roof, amount)
        for (const { mesh, x, z } of walls) {
          const facing = camera.x * x + camera.z * z
          reveal.set(mesh, amount * Math.min(1, Math.max(0, facing * 4)))
        }
      }
      light.intensity = strongest * 0.58
      return strongest
    },
  }
}
