import { Ray } from '@babylonjs/core/Culling/ray.core.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'

// A câmera ortográfica mantém a direção mesmo durante o acompanhamento e o zoom.
export function createOcclusion(meshes: Mesh[], towardCamera: Vector3) {
  const solid = meshes[0].material as StandardMaterial
  const faded = solid.clone('occluded')
  // Apenas a face mais próxima contribui, inclusive em prédios com muitas peças.
  faded.needDepthPrePass = true
  const ray = new Ray(Vector3.Zero(), towardCamera, 34)
  const samples = [
    [0, 1.52],
    [0, 1],
    [-0.17, 1.15],
    [0.17, 1.15],
    [0, 0.55],
    [0, 0.24],
  ]
  function hides(mesh: Mesh, position: Vector3) {
    // Só as portas articuladas precisam transformar o raio para o espaço local.
    ray.origin.set(position.x, position.y + 0.9, position.z)
    if (mesh.isWorldMatrixFrozen && !ray.intersectsBox(mesh.getBoundingInfo().boundingBox, 1))
      return false
    for (const [side, height] of samples) {
      ray.origin.set(position.x + side, position.y + height, position.z + side)
      if (
        (mesh.isWorldMatrixFrozen ? mesh.intersects(ray, true) : ray.intersectsMesh(mesh, true)).hit
      )
        return true
    }
    return false
  }
  function update(
    position: Vector3,
    seconds: number,
    enabled: boolean,
    transparency: number,
    support?: string,
    ladder?: string,
  ) {
    const blend = 1 - Math.exp(-13 * seconds)
    for (const mesh of meshes) {
      if (mesh.name === support || mesh.name === ladder) {
        mesh.visibility = 1
        mesh.material = solid
        continue
      }
      const target = enabled && hides(mesh, position) ? 1 - transparency : 1
      if (mesh.visibility === target) continue
      const next = mesh.visibility + (target - mesh.visibility) * blend
      mesh.visibility = Math.abs(next - target) < 0.002 ? target : next
      mesh.material = mesh.visibility < 1 ? faded : solid
    }
  }
  return update
}
