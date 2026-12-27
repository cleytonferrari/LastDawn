import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { equippedItemIds, grips, type EquippedItem } from '../items/equipment.ts'
import type { createItemModels } from './resources.ts'

export function createHeldItems(
  hands: { left: TransformNode; right: TransformNode },
  models: ReturnType<typeof createItemModels>,
  shadows: ShadowGenerator,
) {
  const items = new Map(
    equippedItemIds.map((id) => {
      const grip = grips[id]
      const mesh = models.get(id)!.clone(`held-${id}`, hands[grip.hand], true)
      mesh.unfreezeWorldMatrix()
      mesh.isPickable = false
      mesh.scaling.setAll(grip.scale)
      const alignment = Quaternion.RotationYawPitchRoll(grip.yaw ?? 0, 0, 0)
      const pose = Quaternion.Identity()
      mesh.rotationQuaternion = pose
      mesh.setEnabled(false)
      shadows.addShadowCaster(mesh)
      return [id, { mesh, pivot: new Vector3(...grip.point), alignment, pose }] as const
    }),
  )
  const rotation = Matrix.Identity()
  const wrist = Quaternion.Identity()
  let held: EquippedItem | undefined
  return (id: EquippedItem | undefined, wristPitch: number) => {
    if (id !== held) {
      if (held) items.get(held)!.mesh.setEnabled(false)
      if (id) items.get(id)!.mesh.setEnabled(true)
      held = id
    }
    if (!id) return
    const { mesh, pivot, alignment, pose } = items.get(id)!
    const grip = grips[id]
    Quaternion.RotationYawPitchRollToRef(0, wristPitch + grip.pitch, grip.roll ?? 0, wrist)
    wrist.multiplyToRef(alignment, pose)
    pose.toRotationMatrix(rotation)
    Vector3.TransformNormalToRef(pivot, rotation, mesh.position)
    mesh.position.scaleInPlace(-grip.scale)
  }
}
