import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js'
import { createDaylight } from '../src/rendering/daylight.ts'

test('a luz percorre um ciclo contínuo com um único mapa de sombras', (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const sky = new HemisphericLight('sky', Vector3.Up(), scene)
  const sun = new DirectionalLight('sun', Vector3.Down(), scene)
  const shadows = new ShadowGenerator(128, sun)
  const map = shadows.getShadowMap()
  const apply = createDaylight(sun, sky, shadows)
  let previous
  for (let minute = 0; minute <= 1440; minute++) {
    const background = apply((minute % 1440) / 60)
    const current = [
      ...background.asArray(),
      ...sun.diffuse.asArray(),
      ...sky.diffuse.asArray(),
      ...sun.direction.asArray(),
      sun.intensity,
      sky.intensity,
      shadows.getDarkness(),
    ]
    if (previous) {
      assert.ok(
        current.every((value, i) => Math.abs(value - previous[i]) < 0.02),
        `minuto ${minute}`,
      )
    }
    previous = current
    assert.ok(sun.direction.y < -0.35)
    assert.ok(sky.intensity > 0.55)
  }
  assert.ok(sky.diffuse.b > sky.diffuse.r)
  const moon = sun.intensity
  apply(12)
  assert.ok(sun.intensity > moon)
  const noon = sun.direction.y
  for (const hour of [7, 18]) {
    apply(hour)
    assert.ok(sun.direction.y > noon)
    assert.ok(sun.diffuse.r > sun.diffuse.b)
  }
  assert.equal(scene.lights.length, 2)
  assert.equal(shadows.getShadowMap(), map)
})
