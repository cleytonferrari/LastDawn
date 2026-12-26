import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'

export function createShapes(scene: Scene) {
  const groups = new Map<string, Mesh[]>()
  function add(mesh: Mesh, color: string, x: number, y: number, z: number) {
    mesh.position.set(x, y, z)
    if (!groups.has(color)) groups.set(color, [])
    groups.get(color)!.push(mesh)
    return mesh
  }
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    return add(CreateBox('box', { width, height, depth }, scene), color, x, y, z)
  }
  function cylinder(
    color: string,
    x: number,
    y: number,
    z: number,
    diameter: number,
    height: number,
    top = diameter,
    sides = 8,
  ) {
    const mesh = CreateCylinder(
      'cylinder',
      { height, diameterBottom: diameter, diameterTop: top, tessellation: sides },
      scene,
    )
    mesh.convertToFlatShadedMesh()
    return add(mesh, color, x, y, z)
  }
  // Agrupa por cor apenas peças que se movem juntas.
  function bake(shadows: ShadowGenerator, parent?: TransformNode) {
    for (const [color, parts] of groups) {
      const mesh = Mesh.MergeMeshes(parts, true, true)!
      if (parent) mesh.parent = parent
      else mesh.freezeWorldMatrix()
      const mat = new StandardMaterial(color, scene)
      mat.diffuseColor = Color3.FromHexString(color)
      mat.specularColor = Color3.Black()
      mesh.material = mat
      mesh.receiveShadows = true
      shadows.addShadowCaster(mesh)
    }
    groups.clear()
  }
  return { box, cylinder, bake }
}
export type Shapes = ReturnType<typeof createShapes>
