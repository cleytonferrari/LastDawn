import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'

type Part = { mesh: Mesh; color: Color3; anchor?: number }
export type Batch = { mesh: Mesh; anchors: Float32Array | null; occluder: boolean }

export function createShapes(scene: Scene) {
  const groups: { name: string; parts: Part[]; occluder: boolean }[] = []
  let parts: Part[]
  let anchor: number | undefined
  // Cada grupo obstrutor pode perder opacidade independentemente dos demais.
  function group(name = 'static', occluder = true) {
    anchor = undefined
    parts = []
    groups.push({ name, parts, occluder: occluder && name !== 'static' })
  }
  function bend(base?: number) {
    // Marca as próximas peças até a troca de grupo. Sem base, ficam imóveis.
    anchor = base
  }
  group()
  function add(mesh: Mesh, color: string, x: number, y: number, z: number) {
    mesh.position.set(x, y, z)
    parts.push({ mesh, color: Color3.FromHexString(color), anchor })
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
  function facet(color: string, positions: number[], indices: number[]) {
    const mesh = new Mesh('facet', scene)
    const data = new VertexData()
    const normals: number[] = []
    VertexData.ComputeNormals(positions, indices, normals)
    data.positions = positions
    data.indices = indices
    data.normals = normals
    // A consolidação exige os mesmos atributos que caixas e cilindros.
    data.uvs = new Float32Array((positions.length / 3) * 2)
    data.applyToMesh(mesh)
    return add(mesh, color, 0, 0, 0)
  }
  // Uma chamada de desenho por objeto ou articulação, com cores por vértice.
  const mat = new StandardMaterial('facets', scene)
  mat.specularColor = Color3.Black()
  function bake(shadows?: ShadowGenerator, parent?: TransformNode) {
    const batches: Batch[] = []
    for (const { name, parts, occluder } of groups) {
      if (!parts.length) continue
      const count = parts.reduce((n, p) => n + p.mesh.getTotalVertices(), 0)
      const colors = new Float32Array(count * 4)
      const anchors = parts.some((p) => p.anchor !== undefined)
        ? new Float32Array(count).fill(NaN)
        : null
      let index = 0
      for (const part of parts) {
        const end = index + part.mesh.getTotalVertices()
        if (part.anchor !== undefined) anchors!.fill(part.anchor, index, end)
        for (; index < end; index++) {
          part.color.toArray(colors, index * 4)
          colors[index * 4 + 3] = 1
        }
      }
      const mesh = Mesh.MergeMeshes(
        parts.map((p) => p.mesh),
        true,
        true,
      )!
      mesh.name = parent?.name ?? name
      mesh.setVerticesData('color', colors)
      if (parent) mesh.parent = parent
      else mesh.freezeWorldMatrix()
      mesh.material = mat
      mesh.receiveShadows = true
      shadows?.addShadowCaster(mesh)
      batches.push({ mesh, anchors, occluder })
    }
    groups.length = 0
    group()
    return batches
  }
  return { box, cylinder, facet, bake, group, bend }
}
export type Shapes = ReturnType<typeof createShapes>
