import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { createDaylight } from './daylight'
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
  const sun = new DirectionalLight('sun', Vector3.Down(), scene)
  sun.shadowMinZ = 1
  sun.shadowMaxZ = 50
  const shadows = new ShadowGenerator(2048, sun)
  shadows.usePercentageCloserFiltering = true
  shadows.bias = 0.00015
  shadows.normalBias = 0.016
  const daylight = createDaylight(sun, sky, shadows)
  let lastColor = -1
  function illuminate(hour: number) {
    const background = daylight(hour)
    if (!background) return
    const color =
      (Math.round(background.r * 255) << 16) |
      (Math.round(background.g * 255) << 8) |
      Math.round(background.b * 255)
    if (lastColor === color) return
    lastColor = color
    const dark = background.toLuminance() < 0.48
    canvas.style.backgroundColor = background.toHexString()
    canvas.parentElement!.classList.toggle('dark', dark)
  }
  return { engine, scene, shadows, illuminate }
}
