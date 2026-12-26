import { Camera } from '@babylonjs/core/Cameras/camera'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'

export function createCamera(scene: Scene) {
  const target = new Vector3(0, 1, 0)
  const offset = new Vector3(20, 20, -20)
  const camera = new FreeCamera('isometric', target.add(offset), scene)
  camera.setTarget(target)
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA
  function follow(position: Vector3, seconds: number) {
    const blend = 1 - Math.exp(-6 * seconds)
    target.x += (position.x - target.x) * blend
    target.z += (position.z - target.z) * blend
    target.addToRef(offset, camera.position)
  }
  function project(zoom: number) {
    const engine = scene.getEngine()
    const aspect = engine.getRenderWidth() / engine.getRenderHeight()
    const halfHeight = Math.max(8.6, 11 / aspect) / zoom
    camera.orthoTop = halfHeight
    camera.orthoBottom = -halfHeight
    camera.orthoRight = halfHeight * aspect
    camera.orthoLeft = -halfHeight * aspect
  }
  function reset() {
    target.set(0, 1, 0)
    target.addToRef(offset, camera.position)
  }
  return { follow, project, reset }
}
