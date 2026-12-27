import { Camera } from '@babylonjs/core/Cameras/camera'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { edge, mapCenterX, mapCenterZ, mapDepth, mapWidth } from '../world/layout'
import { CameraRotation } from './rotation'

export function createCamera(scene: Scene) {
  const target = new Vector3(0, 1, 0)
  const framing = target.clone()
  const offset = new Vector3(20, 20, -20)
  const rotation = new CameraRotation()
  const towardCamera = offset.normalizeToNew()
  let zoom = 2.5
  let interior = 0
  const camera = new FreeCamera('isometric', target.add(offset), scene)
  camera.setTarget(target)
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA
  function viewZoom() {
    return zoom + (3.3 - zoom) * interior
  }
  function aim() {
    // A 100%, enquadra a maquete a partir do centro, mesmo com o jogador na borda.
    const weight = Math.min(1, (viewZoom() - 1) * 2)
    framing.set(
      mapCenterX + (target.x - mapCenterX) * weight,
      1 + (target.y - 1) * weight,
      mapCenterZ + (target.z - mapCenterZ) * weight,
    )
    framing.addToRef(offset, camera.position)
    camera.setTarget(framing)
  }
  function follow(position: Vector3, seconds: number) {
    rotation.update(seconds)
    const c = Math.cos(rotation.angle),
      s = Math.sin(rotation.angle)
    offset.set(20 * (c - s), 20, -20 * (s + c))
    offset.normalizeToRef(towardCamera)
    const blend = 1 - Math.exp(-6 * seconds)
    target.x += (position.x - target.x) * blend
    target.y += (position.y + 1 - target.y) * blend
    target.z += (position.z - target.z) * blend
    aim()
  }
  function project(zoom: number) {
    currentZoom(zoom)
  }
  function currentZoom(value: number) {
    zoom = value
    const engine = scene.getEngine()
    const aspect = engine.getRenderWidth() / engine.getRenderHeight()
    // A diagonal enquadra a base em qualquer rotação; de perto, conserva a escala original.
    const distance = Math.max(0, (2.5 - viewZoom()) / 1.5)
    const diagonal =
      edge * Math.SQRT2 + (Math.hypot(mapWidth / 2, mapDepth / 2) - edge * Math.SQRT2) * distance
    const halfHeight =
      Math.max(diagonal / Math.sqrt(3) + 3.65, (diagonal + 1.25) / aspect) / viewZoom()
    camera.orthoTop = halfHeight
    camera.orthoBottom = -halfHeight
    camera.orthoRight = halfHeight * aspect
    camera.orthoLeft = -halfHeight * aspect
    aim()
  }
  function reset(position: Vector3) {
    rotation.reset()
    offset.set(20, 20, -20)
    offset.normalizeToRef(towardCamera)
    target.set(position.x, position.y + 1, position.z)
    aim()
  }
  function setInterior(amount: number) {
    if (interior === amount) return
    interior = amount
    currentZoom(zoom)
  }
  return {
    follow,
    project,
    reset,
    setInterior,
    towardCamera,
    rotation,
    get zoom() {
      return zoom
    },
  }
}
