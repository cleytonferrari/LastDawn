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
  // Testa da cabeça às pernas para distinguir ocultação total de uma silhueta reconhecível.
  const samples = [
    [0, 1.74],
    [-0.09, 1.52],
    [0.09, 1.52],
    [0, 1],
    [-0.17, 1.15],
    [0.17, 1.15],
    [0, 0.55],
    [0, 0.24],
  ]
  const coverage = new Uint8Array(meshes.length)
  const fullCoverage = (1 << samples.length) - 1
  function blockedSamples(mesh: Mesh, position: Vector3) {
    const frozen = mesh.isWorldMatrixFrozen
    const bounds = mesh.getBoundingInfo().boundingBox
    ray.origin.set(position.x, position.y + 0.9, position.z)
    if (frozen && !ray.intersectsBox(bounds, 0.9)) return 0
    let blocked = 0
    for (let index = 0; index < samples.length; index++) {
      const [side, height] = samples[index]
      ray.origin.set(position.x + side, position.y + height, position.z + side)
      // Só as portas articuladas precisam transformar o raio para o espaço local.
      if (frozen && !ray.intersectsBox(bounds)) continue
      if ((frozen ? mesh.intersects(ray, true) : ray.intersectsMesh(mesh, true)).hit)
        blocked |= 1 << index
    }
    return blocked
  }
  function update(
    position: Vector3,
    seconds: number,
    enabled: boolean,
    transparency: number,
    support?: string,
    ladder?: string,
    reveal?: ReadonlyMap<Mesh, number>,
  ) {
    const blend = 1 - Math.exp(-13 * seconds)
    let blocked = 0
    if (enabled) {
      for (let index = 0; index < meshes.length; index++) {
        const mesh = meshes[index]
        const clear =
          !mesh.isEnabled() ||
          mesh.name === support ||
          mesh.name === ladder ||
          (reveal?.get(mesh) ?? 0) > 0.55
        coverage[index] = clear ? 0 : blockedSamples(mesh, position)
        blocked |= coverage[index]
      }
    }
    for (let index = 0; index < meshes.length; index++) {
      const mesh = meshes[index]
      if (mesh.name === support || mesh.name === ladder) {
        mesh.visibility = 1
        mesh.material = solid
        continue
      }
      const silhouette = blocked === fullCoverage && coverage[index] ? 1 - transparency : 1
      const target = Math.min(silhouette, 1 - (reveal?.get(mesh) ?? 0))
      if (mesh.visibility === target) continue
      const next = mesh.visibility + (target - mesh.visibility) * blend
      mesh.visibility = Math.abs(next - target) < 0.002 ? target : next
      mesh.material = mesh.visibility < 1 ? faded : solid
    }
  }
  return update
}
