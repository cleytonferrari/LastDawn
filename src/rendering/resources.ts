import type { Scene } from '@babylonjs/core/scene.js'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'
import { createShapes } from '../graphics/shapes.ts'
import { itemIds, type ItemId } from '../items/catalog.ts'
import { buildItem } from '../items/models.ts'
import type { LooseResource } from '../world/resources.ts'

export function createItemModels(scene: Scene) {
  const shapes = createShapes(scene)
  for (const id of itemIds) buildItem(shapes, id)
  return new Map(
    shapes.bake().map(({ mesh }) => {
      mesh.setEnabled(false)
      return [mesh.name.slice('item-'.length) as ItemId, mesh] as const
    }),
  )
}

export function createResourceMeshes(
  models: ReturnType<typeof createItemModels>,
  shadows: ShadowGenerator,
) {
  return (resource: LooseResource) => {
    const model = models.get(resource.item)!
    const mesh = model.clone(resource.id, null, true)
    const { x, y, z } = resource.position
    const scale = 0.26
    mesh.unfreezeWorldMatrix()
    mesh.scaling.setAll(scale)
    mesh.rotation.y = (x * 3 + z * 7) % (2 * Math.PI)
    mesh.position.set(x, y - model.getBoundingInfo().boundingBox.minimum.y * scale + 0.006, z)
    mesh.isPickable = false
    mesh.setEnabled(true)
    mesh.freezeWorldMatrix()
    shadows.addShadowCaster(mesh)
    mesh.onDisposeObservable.add(() => shadows.removeShadowCaster?.(mesh))
    return mesh
  }
}
