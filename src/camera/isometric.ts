import { Camera } from '@babylonjs/core/Cameras/camera'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'

export function createCamera(scene: Scene) {
  const target = new Vector3(0, 1, 0)
  const camera = new FreeCamera('isometric', target.add(new Vector3(20, 20, -20)), scene)
  camera.setTarget(target)
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA
  return (zoom: number) => {
    const engine = scene.getEngine()
    const aspect = engine.getRenderWidth() / engine.getRenderHeight()
    const halfHeight = Math.max(8.6, 11 / aspect) / zoom
    camera.orthoTop = halfHeight
    camera.orthoBottom = -halfHeight
    camera.orthoRight = halfHeight * aspect
    camera.orthoLeft = -halfHeight * aspect
  }
}
