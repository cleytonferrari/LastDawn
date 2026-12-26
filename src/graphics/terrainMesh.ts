import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import type { Scene } from '@babylonjs/core/scene'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import {
  asphaltHalfWidth,
  pathDistance,
  roadZ,
  shoreDistance,
  shoulderHalfWidth,
  waterY,
} from '../world/layout.ts'
import { cells, columns, gridX, gridZ, heights } from '../world/terrain.ts'

const grass = Color3.FromHexString('#9ba74f')
const fern = Color3.FromHexString('#75954c')
const dust = Color3.FromHexString('#ca975a')
const sand = Color3.FromHexString('#dbb972')
const asphalt = Color3.FromHexString('#575959')
const shoulder = Color3.FromHexString('#c7a568')
const shallow = Color3.FromHexString('#76d1bd')
const deep = Color3.FromHexString('#267f9a')

function surfaceColor(x: number, z: number) {
  const noise = Math.sin(x * 2.7 + z) * Math.cos(z * 2.2 - x * 0.7)
  const meadow = Color3.Lerp(grass, fern, 0.32 + 0.24 * Math.sin(x + z * 0.7) + 0.08 * noise)
  const trail = Math.max(0, Math.min(1, (0.65 + 0.09 * noise - pathDistance(x, z)) * 3.5))
  const beach = Math.max(0, Math.min(1, (0.58 + 0.1 * noise - shoreDistance(x, z)) * 3))
  return Color3.Lerp(Color3.Lerp(meadow, dust, trail), sand, beach)
}

// Um único desenho para encostas, trilhas, asfalto e corte lateral da maquete.
export function createTerrainMesh(scene: Scene, shadows: ShadowGenerator) {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    normals: number[] = []
  const palette = Array.from(heights, (_, i) =>
    surfaceColor(gridX(i % columns), gridZ(Math.floor(i / columns))),
  )
  const submerged: number[] = []
  function vertex(i: number, color: Color3, y = heights[i]) {
    indices.push(indices.length)
    positions.push(gridX(i % columns), y, gridZ(Math.floor(i / columns)))
    colors.push(color.r, color.g, color.b, 1)
  }
  for (let row = 0; row < cells; row++) {
    const distance = Math.abs((gridZ(row) + gridZ(row + 1)) / 2 - roadZ)
    const paint =
      distance < asphaltHalfWidth ? asphalt : distance < shoulderHalfWidth ? shoulder : null
    for (let col = 0; col < cells; col++) {
      const a = row * columns + col,
        b = a + 1,
        c = a + columns,
        d = c + 1
      // Vértices por face conservam a iluminação facetada sem suavizar as normais.
      const corners = [a, b, c, d, c, b]
      for (const i of corners) vertex(i, paint ?? palette[i])
      if (Math.min(heights[a], heights[b], heights[c], heights[d]) < waterY)
        submerged.push(...corners)
    }
  }
  // Uma lâmina de água com cor por profundidade, recortada pelo próprio leito.
  for (const i of submerged) {
    const depth = Math.max(0, (waterY - heights[i]) / 0.12)
    vertex(i, Color3.Lerp(shallow, deep, depth), waterY)
  }
  function skirt(a: number, b: number) {
    vertex(a, grass)
    vertex(a, fern, -0.24)
    vertex(b, grass)
    vertex(b, grass)
    vertex(a, fern, -0.24)
    vertex(b, fern, -0.24)
  }
  for (let i = 0; i < cells; i++) {
    const end = heights.length - 1
    skirt(i, i + 1)
    skirt(end - i, end - i - 1)
    skirt(i * columns + cells, (i + 1) * columns + cells)
    skirt((i + 1) * columns, i * columns)
  }
  const mesh = new Mesh('terrain', scene)
  const data = new VertexData()
  VertexData.ComputeNormals(positions, indices, normals)
  data.positions = positions
  data.indices = indices
  data.colors = colors
  data.normals = normals
  data.applyToMesh(mesh)
  const material = new StandardMaterial('terrain', scene)
  material.specularColor = Color3.Black()
  mesh.material = material
  mesh.receiveShadows = true
  mesh.freezeWorldMatrix()
  shadows.addShadowCaster(mesh)
}
