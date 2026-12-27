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
import { cells, cellsX, columns, gridX, gridZ, heights } from '../world/terrain.ts'

const grass = Color3.FromHexString('#afa074')
const fern = Color3.FromHexString('#696e4b')
const dust = Color3.FromHexString('#ae9575')
const sand = Color3.FromHexString('#bcac87')
const wetSand = Color3.FromHexString('#7e7863')
const asphalt = Color3.FromHexString('#615950')
const shoulder = Color3.FromHexString('#9c896c')
const shallow = Color3.FromHexString('#8c9c82')
const deep = Color3.FromHexString('#3d6865')

function surfaceColor(x: number, z: number) {
  const noise = Math.sin(x * 2.7 + z) * Math.cos(z * 2.2 - x * 0.7)
  const meadow = Color3.Lerp(grass, fern, 0.44 + 0.25 * Math.sin(x * 0.59 + z * 0.7) + 0.14 * noise)
  const trail = Math.max(0, Math.min(1, (0.65 + 0.09 * noise - pathDistance(x, z)) * 3.5))
  const shore = shoreDistance(x, z)
  const beach = Math.max(0, Math.min(1, (0.69 + 0.22 * noise - shore) * 2.3))
  const damp = Math.max(0, Math.min(1, (0.21 + 0.08 * noise - shore) * 3))
  return Color3.Lerp(Color3.Lerp(Color3.Lerp(meadow, dust, trail), sand, beach), wetSand, damp)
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
  function vertex(i: number, color: Color3, y = heights[i], tone = 1) {
    indices.push(indices.length)
    positions.push(gridX(i % columns), y, gridZ(Math.floor(i / columns)))
    colors.push(color.r * tone, color.g * tone, color.b * tone, 1)
  }
  for (let row = 0; row < cells; row++) {
    const distance = Math.abs((gridZ(row) + gridZ(row + 1)) / 2 - roadZ)
    const paint =
      distance < asphaltHalfWidth ? asphalt : distance < shoulderHalfWidth ? shoulder : null
    for (let col = 0; col < cellsX; col++) {
      const a = row * columns + col,
        b = a + 1,
        c = a + columns,
        d = c + 1
      // Vértices por face conservam a iluminação facetada sem suavizar as normais.
      const corners = [a, b, c, d, c, b]
      for (let j = 0; j < corners.length; j++) {
        const i = corners[j]
        const patch = Math.sin(col * 0.12 + row * 0.22) * Math.cos(col * 0.27 - row * 0.19)
        const grain = Math.sin(col * 5.31 + row * 2.73 + Math.floor(j / 3) * 2.91)
        vertex(i, paint ?? palette[i], heights[i], 1 + 0.051 * patch + 0.016 * grain)
      }
      if (Math.min(heights[a], heights[b], heights[c], heights[d]) < waterY)
        submerged.push(...corners)
    }
  }
  function skirt(a: number, b: number) {
    vertex(a, grass)
    vertex(a, fern, -0.24)
    vertex(b, grass)
    vertex(b, grass)
    vertex(a, fern, -0.24)
    vertex(b, fern, -0.24)
  }
  const end = heights.length - 1
  for (let i = 0; i < cellsX; i++) {
    skirt(i, i + 1)
    skirt(end - i, end - i - 1)
  }
  for (let i = 0; i < cells; i++) {
    skirt(i * columns + cellsX, (i + 1) * columns + cellsX)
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

  // Só a lâmina de água precisa de posições e normais atualizáveis.
  const water = new Mesh('water', scene)
  const surface = new VertexData()
  const points = new Float32Array(submerged.length * 3)
  const tint = new Float32Array(submerged.length * 4)
  const faces = new Uint16Array(submerged.length)
  const up = new Float32Array(points.length)
  submerged.forEach((i, j) => {
    const depth = Math.max(0, (waterY - heights[i]) / 0.12)
    Color3.Lerp(shallow, deep, depth).toArray(tint, j * 4)
    tint[j * 4 + 3] = 1
    faces[j] = j
    points[j * 3] = gridX(i % columns)
    points[j * 3 + 1] = waterY
    points[j * 3 + 2] = gridZ(Math.floor(i / columns))
    up[j * 3 + 1] = 1
  })
  surface.positions = points
  surface.normals = up
  surface.indices = faces
  surface.colors = tint
  surface.applyToMesh(water, true)
  water.material = material
  water.receiveShadows = true
  water.freezeWorldMatrix()
  return water
}
