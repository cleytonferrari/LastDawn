import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'

export function createRenderer(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, { alpha: true })
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio, 2))
  const scene = new Scene(engine)
  scene.clearColor = new Color4(0, 0, 0, 0)
  const sky = new HemisphericLight('sky', Vector3.Up(), scene)
  sky.intensity = 0.79
  sky.diffuse = new Color3(0.91, 0.96, 1)
  sky.groundColor = new Color3(0.55, 0.46, 0.43)
  const sun = new DirectionalLight('sun', new Vector3(-0.55, -1, 0.38), scene)
  sun.position = new Vector3(11, 20, -7.6)
  sun.diffuse = new Color3(1, 0.89, 0.73)
  sun.intensity = 0.66
  const shadows = new ShadowGenerator(2048, sun)
  shadows.usePercentageCloserFiltering = true
  shadows.bias = 0.00015
  shadows.normalBias = 0.016
  shadows.setDarkness(0.18)
  shadows.getShadowMap()!.refreshRate = 0 // Geometria e luz estáticas.
  return { engine, scene, shadows }
}
