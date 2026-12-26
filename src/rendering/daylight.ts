import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import type { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js'
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'

const rgb = Color3.FromHexString
const night = {
  direct: rgb('#91baff'),
  power: 0.39,
  sky: rgb('#869fdb'),
  ambient: 0.64,
  ground: rgb('#494e79'),
  darkness: 0.48,
  background: rgb('#182c49'),
}
const day = {
  direct: rgb('#ffe3ba'),
  power: 0.66,
  sky: rgb('#e8f5ff'),
  ambient: 0.79,
  ground: rgb('#8c756e'),
  darkness: 0.18,
  background: rgb('#c4d5d2'),
}
const keys = [
  { hour: 5, ...night },
  {
    hour: 6.75,
    direct: rgb('#ffbf68'),
    power: 0.79,
    sky: rgb('#dce2fc'),
    ambient: 0.69,
    ground: rgb('#aa7762'),
    darkness: 0.22,
    background: rgb('#f1c995'),
  },
  { hour: 9, ...day },
  { hour: 16, ...day },
  {
    hour: 18.25,
    direct: rgb('#ff8745'),
    power: 0.84,
    sky: rgb('#ddcbed'),
    ambient: 0.65,
    ground: rgb('#a16a6c'),
    darkness: 0.25,
    background: rgb('#e69a79'),
  },
  { hour: 20, ...night },
  { hour: 24, ...night },
]

export function createDaylight(
  sun: DirectionalLight,
  sky: HemisphericLight,
  shadows: ShadowGenerator,
) {
  const background = new Color3()
  let previous = -1
  return (hour: number) => {
    if (hour === previous) return
    previous = hour
    let i = 1
    while (keys[i].hour < hour) i++
    const a = keys[i - 1]
    const b = keys[i]
    const u = Math.max(0, (hour - a.hour) / (b.hour - a.hour))
    const t = u * u * (3 - 2 * u)
    Color3.LerpToRef(a.direct, b.direct, t, sun.diffuse)
    Color3.LerpToRef(a.sky, b.sky, t, sky.diffuse)
    Color3.LerpToRef(a.ground, b.ground, t, sky.groundColor)
    sun.intensity = a.power + (b.power - a.power) * t
    sky.intensity = a.ambient + (b.ambient - a.ambient) * t
    shadows.setDarkness(a.darkness + (b.darkness - a.darkness) * t)

    // Uma volta contínua; sol e lua compartilham a mesma fonte e o mapa de sombras.
    const angle = (hour * Math.PI) / 12
    const elevation = 0.41 + 0.69 * Math.cos(angle) ** 2
    const horizontal = Math.cos(elevation)
    sun.direction.set(
      horizontal * Math.cos(angle - 0.6),
      -Math.sin(elevation),
      -horizontal * Math.sin(angle - 0.6),
    )
    sun.direction.scaleToRef(-25, sun.position)
    Color3.LerpToRef(a.background, b.background, t, background)
    return background
  }
}
