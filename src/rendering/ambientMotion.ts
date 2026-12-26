import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { Batch } from '../graphics/shapes.ts'
import type { Wind } from '../world/wind.ts'

function wave(x: number, z: number, t: number, amplitude: number) {
  return amplitude * (Math.sin(x * 4 + z * 2 - t * 1.8) + 0.55 * Math.sin(z * 6 - x * 2 + t * 2.3))
}

function movingParts(mesh: Mesh, anchors: Float32Array) {
  const base = new Float32Array(mesh.getVerticesData('position')!)
  const points = base.slice()
  mesh.setVerticesData('position', points, true)
  const flag = mesh.name === 'tower-flag'
  const glints = mesh.name === 'glints'
  const lilies = mesh.name === 'lilies'
  const tree = mesh.name === 'pine' || mesh.name === 'broadleaf'
  const weights = new Float32Array(anchors.length)
  const phases = new Float32Array(anchors.length)
  for (let i = 0; i < anchors.length; i++) {
    if (Number.isNaN(anchors[i])) continue
    const x = base[i * 3],
      y = base[i * 3 + 1],
      z = base[i * 3 + 2]
    const height = Math.max(0, y - anchors[i])
    weights[i] = flag ? Math.max(0, x - anchors[i]) : height * (tree ? 0.052 : 0.34)
    phases[i] = flag ? -weights[i] * 6 : glints ? anchors[i] * 4 : x * 1.7 + z * 1.1
  }
  function update(t: number, dx: number, dz: number, amplitude: number) {
    for (let i = 0; i < anchors.length; i++) {
      const j = i * 3
      const phase = phases[i]
      if (glints) {
        const drift = amplitude * 8 * Math.sin(t * 1.6 + phase)
        points[j] = base[j] + drift
        points[j + 2] = base[j + 2] + drift
        points[j + 1] = base[j + 1] + wave(points[j], points[j + 2], t, amplitude)
        continue
      }
      if (!weights[i]) continue
      const pulse =
        0.45 +
        0.43 * Math.sin(t * (flag ? 5 : 1.9) + phase) +
        0.18 * Math.sin(t * 3.2 - phase * 0.7)
      const offset = weights[i] * pulse
      points[j] = base[j] + offset * dx * (flag ? 0.06 : 1)
      points[j + 2] = base[j + 2] + offset * (flag ? 0.3 * dz + 0.14 * dx : dz)
      if (flag) points[j + 1] = base[j + 1] + offset * 0.08 * dx
      if (lilies) points[j + 1] = base[j + 1] + wave(base[j], base[j + 2], t, amplitude)
    }
    mesh.updateVerticesData('position', points)
  }
  return { update, glints, lilies }
}

export function createAmbientMotion(batches: Batch[], water: Mesh) {
  const parts = batches.flatMap(({ mesh, anchors }) =>
    anchors ? [movingParts(mesh, anchors)] : [],
  )
  const points = water.getVerticesData('position')!
  const normals = water.getVerticesData('normal')!
  const indices = water.getIndices()!
  const y = points[1]
  let elapsed = 0
  let time = 0
  let wasWindy = false
  let wasMoving = false
  return (seconds: number, wind: Wind, animateWater: boolean) => {
    time += seconds
    elapsed += seconds
    if (elapsed < 1 / 30) return
    elapsed %= 1 / 30
    const windy = wind.strength > 0
    const amplitude = animateWater ? 0.005 + 0.016 * wind.strength : 0
    const dx = wind.x,
      dz = wind.z
    const updateWater = animateWater || wasMoving
    for (const part of parts) {
      if (part.glints ? updateWater : windy || wasWindy || (part.lilies && updateWater))
        part.update(time, dx, dz, amplitude)
    }
    if (updateWater) {
      for (let j = 0; j < points.length; j += 3)
        points[j + 1] = y + wave(points[j], points[j + 2], time, amplitude)
      VertexData.ComputeNormals(points, indices, normals)
      water.updateVerticesData('position', points)
      water.updateVerticesData('normal', normals)
    }
    wasMoving = animateWater
    wasWindy = windy
  }
}
