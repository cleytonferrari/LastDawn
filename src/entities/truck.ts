import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { SpotLight } from '@babylonjs/core/Lights/spotLight.js'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import type { Shapes } from '../graphics/shapes.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { buildBattery } from '../items/models.ts'
import { truckAccess, truckParts } from '../world/truck.ts'
import type { departureFrame } from '../world/chapterDeparture.ts'

const { batteryBay, fuelHinge } = truckParts
const hoodHinge = { x: 0.86, y: 1.14, z: 0 }
export type HoodPosition = 'bent' | 'open' | 'missing'

export function truck(shapes: Shapes, x: number, z: number) {
  const { box, cylinder, facet, group } = shapes
  const paint = '#8c6654'
  const faded = '#b19077'
  const shadow = '#6c5145'
  const rubber = '#383635'
  const metal = '#766f62'
  const interior = '#443d34'
  const random = seededRandom(577)
  const panel = (color: string, vertices: number[]) => {
    for (let i = 0; i < vertices.length; i += 3) {
      vertices[i] += x
      vertices[i + 2] += z
    }
    facet(color, [...vertices, ...vertices], [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4])
  }

  group('truck-chassis')
  for (const side of [-1, 1]) box('#433d35', x - 0.25, 0.46, z + side * 0.48, 4.02, 0.19, 0.17)
  for (const axle of [-1.37, 1.13]) box(metal, x + axle, 0.4, z, 0.12, 0.12, 1.63)
  box(shadow, x - 1.2, 0.71, z, 1.62, 0.27, 1.32)
  box(shadow, x + 1.32, 0.71, z, 0.9, 0.27, 1.32)
  group('truck-bed')
  box(interior, x - 1.31, 0.92, z, 1.87, 0.088, 1.5)
  box(paint, x - 2.21, 1.09, z - 0.11, 0.085, 0.44, 1.28).rotation.z = -0.12
  for (let i = -3; i <= 3; i++) box('#675647', x - 1.31, 0.97, z + i * 0.17, 1.79, 0.024, 0.048)
  for (const side of [-1, 1]) {
    const edge = side * 0.76
    const tear = side < 0 ? -0.95 : -0.48
    panel(paint, [
      -2.22,
      0.86,
      edge,
      tear,
      0.86,
      edge,
      tear - 0.16,
      1.27,
      edge - 0.05,
      -2.22,
      1.34,
      edge,
    ])
    panel(shadow, [
      tear,
      0.86,
      edge,
      -0.39,
      0.86,
      edge,
      -0.39,
      1.23,
      edge,
      tear + 0.02,
      1.06,
      edge + 0.02,
    ])
    for (let i = 0; i < 8; i++)
      chip(
        shapes,
        pick(weathered.rust, random()),
        x - 1.62 + random() * 0.46,
        0.94 + random() * 0.12,
        z + edge + side * 0.006,
        0.13,
        0.068,
        'xy',
        random() - 0.5,
      )
  }
  group('truck-bumper-rear')
  box(metal, x - 2.27, 0.54, z + 0.16, 0.12, 0.115, 1.26).rotation.y = -0.09
  group('truck-ignition')
  cylinder('#817a67', x + 0.654, 1.174, z + 0.49, 0.085, 0.036).rotation.z = Math.PI / 2
  box('#34332c', x + 0.632, 1.174, z + 0.49, 0.012, 0.016, 0.044).rotation.x = 0.15
  group('truck-cabin')
  box(interior, x + 0.24, 0.55, z, 1.32, 0.06, 1.46)
  box(metal, x - 0.12, truckAccess.board.y - 0.035, z + 0.91, 0.84, 0.07, 0.32)
  box(shadow, x - 0.39, 1.0, z, 0.08, 0.87, 1.45)
  box('#5d5041', x - 0.18, 1.14, z, 0.16, 0.46, 1.25).rotation.z = 0.14
  box(interior, x + 0.08, 0.75, z, 0.36, 0.34, 1.04)
  box('#706049', x + 0.08, 0.94, z, 0.46, 0.12, 1.25)
  box('#51483c', x + 0.78, 1.115, z, 0.27, 0.16, 1.2).rotation.z = 0.12
  cylinder('#655b4d', x + 0.6, 1.38, z + 0.33, 0.275, 0.036, 0.27, 9).rotation.z = 1.02
  panel('#656d65', [0.92, 1.07, -0.65, 0.63, 1.5, -0.59, 0.76, 1.31, -0.35, 0.92, 1.07, 0.13])
  panel('#737871', [0.58, 2.13, 0.52, 0.61, 2.11, 0.16, 0.71, 1.73, 0.43, 0.83, 1.38, 0.66])
  group('truck-cabin-roof', false)
  panel(faded, [-0.31, 2.21, -0.66, 0.55, 2.18, -0.66, 0.58, 2.19, 0.66, -0.31, 2.23, 0.66])
  panel(shadow, [-0.31, 2.18, -0.66, -0.31, 2.19, 0.66, 0.58, 2.16, 0.66, 0.55, 2.15, -0.66])
  for (let i = 0; i < 6; i++) {
    const px = -0.22 + random() * 0.68
    const pz = (random() - 0.5) * 0.96
    const y = 2.222 - (px + 0.22) * 0.036 + pz * 0.016
    chip(
      shapes,
      pick(weathered.rust, random()),
      x + px,
      y,
      z + pz,
      0.075 + random() * 0.21,
      0.063 + random() * 0.2,
      'xz',
      random() - 0.5,
    )
  }

  for (const side of [-1, 1]) {
    group(`truck-cabin-frame-${side}`)
    box(shadow, x + 0.71, 1.62, z + side * 0.65, 0.073, 1.17, 0.078).rotation.z = 0.28
    box(faded, x - 0.35, 1.61, z + side * 0.65, 0.083, 1.19, 0.076).rotation.z = -0.07
    box(paint, x + 0.12, 2.18, z + side * 0.65, 0.9, 0.05, 0.054)
    group(side > 0 ? 'truck-door-driver' : 'truck-door-passenger')
    box(paint, x + 0.21, 1.18, z + side * 0.74, 1.14, 0.18, 0.065)
    box(interior, x + 0.21, 0.95, z + side * 0.728, 1.12, 0.29, 0.066)
    box(paint, x + 0.21, 0.69, z + side * 0.755, 1.14, 0.23, 0.065)
    box(metal, x + 0.04, 1.02, z + side * 0.68, 0.16, 0.04, 0.05)
    const edge = side * 0.773
    panel(paint, [-0.36, 0.756, edge, 0.78, 0.744, edge, 0.79, 1.092, edge, -0.36, 1.104, edge])
    panel('#655044', [
      -0.28,
      0.79,
      edge,
      0.68,
      0.78,
      edge,
      0.31,
      0.94,
      edge + side * 0.013,
      -0.19,
      0.88,
      edge,
    ])
    box(metal, x - 0.16, 1.045, z + side * 0.794, 0.16, 0.033, 0.024)
    for (let i = 0; i < 10; i++)
      chip(
        shapes,
        pick(weathered.rust, random()),
        x - 0.24 + random() * 0.9,
        0.815 + random() * 0.22,
        z + edge + side * 0.015,
        0.07 + random() * 0.17,
        0.044,
        'xy',
        random() - 0.5,
      )

    if (side > 0) {
      group('truck-fender-front-passenger')
      panel(paint, [0.85, 1.13, 0.71, 1.72, 0.99, 0.71, 1.67, 0.79, 0.75, 0.86, 0.92, 0.79])
    }
    group(`truck-lamps-${side}`)
    box('#453b30', x + 1.771, 0.895, z + side * 0.54, 0.102, 0.21, 0.31)
    group(`truck-lenses-${side}`)
    if (side > 0) box('#a99f82', x + 1.829, 0.917, z + 0.59, 0.027, 0.096, 0.142).rotation.x = 0.29
    box('#754e43', x - 2.258, 0.99, z + side * 0.605, 0.047, 0.11, 0.17)
    for (const axle of [-1.37, 1.13]) {
      group(`truck-wheel-${axle < 0 ? 'rear' : 'front'}-${side}`)
      const deflated = axle < 0 && side > 0
      const tire = cylinder(
        rubber,
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.746,
        0.78,
        0.33,
        0.78,
        12,
      )
      tire.rotation.x = Math.PI / 2
      if (deflated) tire.scaling.z = 0.88
      cylinder(
        '#56524b',
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.918,
        0.45,
        0.039,
        0.45,
        9,
      ).rotation.x = Math.PI / 2
      cylinder(
        metal,
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.942,
        0.28,
        0.036,
        0.28,
        7,
      ).rotation.x = Math.PI / 2
      cylinder(
        '#57463a',
        x + axle,
        deflated ? 0.36 : 0.406,
        z + side * 0.969,
        0.105,
        0.032,
        0.105,
        6,
      ).rotation.x = Math.PI / 2
    }
  }
  group('truck-headlight-lit', false)
  box('#ffe2a1', x + 1.846, 0.917, z + 0.59, 0.009, 0.091, 0.136).rotation.x = 0.29
  group('truck-spare-headlight')
  box('#a99f82', x + 1.829, 0.917, z - 0.59, 0.027, 0.096, 0.142).rotation.x = -0.29
  group('truck-spare-headlight-lit', false)
  box('#ffe2a1', x + 1.846, 0.917, z - 0.59, 0.009, 0.091, 0.136).rotation.x = -0.29
  group('truck-engine')
  box('#57534a', x + 1.17, 0.94, z + 0.11, 0.52, 0.32, 0.56)
  box('#343631', x + 1.18, 1.128, z + 0.11, 0.47, 0.11, 0.28)
  for (const offset of [-0.16, 0, 0.16])
    box(metal, x + 1.18 + offset, 1.202, z + 0.11, 0.045, 0.045, 0.31)
  box('#31332e', x + 1.66, 0.938, z, 0.12, 0.43, 0.81)
  for (let i = -3; i <= 3; i++) box(metal, x + 1.731, 0.945, z + i * 0.091, 0.023, 0.31, 0.023)
  box('#3c3931', x + 1.43, 1.077, z + 0.28, 0.41, 0.072, 0.071).rotation.y = 0.39
  group('truck-fuel-tank')
  box('#595344', x - 1.27, 0.5, z + 0.13, 0.62, 0.21, 1.02)
  cylinder('#49443a', x - 1.37, 1.007, z - 0.781, 0.126, 0.044).rotation.x = Math.PI / 2
  cylinder('#6e6656', x - 1.37, 1.007, z - 0.808, 0.097, 0.022).rotation.x = Math.PI / 2
  group('truck-fuel-flap')
  box(shadow, x - 1.378, 1.009, z - 0.821, 0.202, 0.156, 0.031)
  box(faded, x - 1.32, 1.011, z - 0.844, 0.043, 0.024, 0.014)
  group('truck-battery-tray')
  box('#765541', x + batteryBay.x, batteryBay.y, z + batteryBay.z, 0.39, 0.056, 0.32)
  for (const side of [-1, 1]) {
    box(metal, x + 1.36, 0.935, z - 0.49 + side * 0.144, 0.39, 0.036, 0.028)
    box(
      side < 0 ? '#92574a' : '#343632',
      x + 1.58,
      0.956,
      z - 0.49 + side * 0.11,
      0.079,
      0.04,
      0.045,
    )
  }
  group('truck-battery')
  buildBattery(
    shapes,
    x + batteryBay.x,
    batteryBay.y + 0.028 + 0.453 * 0.25,
    z + batteryBay.z,
    0.25,
  )
  group('truck-hood')
  panel(faded, [0.86, 1.13, -0.69, 0.99, 1.49, -0.67, 1.19, 1.59, 0.53, 0.86, 1.15, 0.71])
  panel(shadow, [0.99, 1.49, -0.67, 1.13, 1.61, -0.69, 1.18, 1.57, -0.19, 1.19, 1.59, 0.53])
  group('truck-front-frame')
  box('#433d36', x + 1.786, 0.738, z, 0.04, 0.15, 0.78)
  for (const y of [0.702, 0.759, 0.809]) box(metal, x + 1.812, y, z, 0.024, 0.014, 0.72)
}

export function createTruckView(meshes: readonly Mesh[], x: number, z: number) {
  const byName = new Map(meshes.map((mesh) => [mesh.name, mesh]))
  function hinged(name: string, pivot: { x: number; y: number; z: number }) {
    const mesh = byName.get(name)!
    mesh.unfreezeWorldMatrix()
    mesh.setPivotPoint(new Vector3(x + pivot.x, pivot.y, z + pivot.z))
    return mesh
  }
  const hood = hinged('truck-hood', hoodHinge)
  const fuelFlap = hinged('truck-fuel-flap', fuelHinge)
  const battery = byName.get('truck-battery')!
  const lamp = byName.get('truck-headlight-lit')!
  const spareLamp = byName.get('truck-spare-headlight-lit')!
  const spareLens = byName.get('truck-spare-headlight')!
  const scene = lamp.getScene()
  const root = new TransformNode('truck-departure', scene)
  root.setPivotPoint(new Vector3(x, 0, z))
  const glow = new StandardMaterial('truck-headlight-glow', scene)
  glow.disableLighting = true
  glow.emissiveColor.set(1, 0.82, 0.51)
  lamp.material = glow
  spareLamp.material = glow
  const [beam, spareBeam] = [1, -1].map((side) => {
    const light = new SpotLight(
      side > 0 ? 'truck-headlight-beam' : 'truck-spare-headlight-beam',
      new Vector3(x + 1.87, 0.91, z + side * 0.59),
      new Vector3(1, -0.15, -side * 0.075),
      0.63,
      7,
      scene,
    )
    light.parent = root
    light.diffuse = new Color3(1, 0.81, 0.57)
    light.intensity = 1.75
    light.range = 8
    return light
  })
  const wheels = [-1, 1].flatMap((side) =>
    [-1.37, 1.13].map((axle) => {
      const wheel = byName.get(`truck-wheel-${axle < 0 ? 'rear' : 'front'}-${side}`)!
      wheel.setPivotPoint(
        new Vector3(x + axle, axle < 0 && side > 0 ? 0.36 : 0.406, z + side * 0.746),
      )
      return wheel
    }),
  )
  let frozen: Mesh[] = []
  function beginDeparture() {
    frozen = meshes.filter((mesh) => mesh.isWorldMatrixFrozen)
    for (const mesh of meshes) {
      mesh.unfreezeWorldMatrix()
      mesh.parent = root
    }
  }

  function setHeadlight(enabled: boolean) {
    const spare = enabled && spareLens.isEnabled()
    if (lamp.isEnabled() !== enabled) lamp.setEnabled(enabled)
    if (beam.isEnabled() !== enabled) beam.setEnabled(enabled)
    if (spareLamp.isEnabled() !== spare) spareLamp.setEnabled(spare)
    if (spareBeam.isEnabled() !== spare) spareBeam.setEnabled(spare)
  }

  function drive(frame: ReturnType<typeof departureFrame>) {
    root.position.set(frame.x - x, frame.y, frame.z - z)
    root.rotation.y = frame.yaw
    for (const wheel of wheels) wheel.rotation.z = -(frame.x - x) / 0.39
    setHeadlight(frame.headlights)
  }

  function setHood(position: HoodPosition) {
    hood.setEnabled(position !== 'missing')
    hood.rotation.z = position === 'open' ? 0.48 : 0
  }
  function reset() {
    root.position.setAll(0)
    root.rotation.setAll(0)
    for (const wheel of wheels) wheel.rotation.z = 0
    for (const mesh of frozen) {
      mesh.computeWorldMatrix(true)
      mesh.freezeWorldMatrix()
    }
    frozen = []
    spareLens.setEnabled(false)
    setHeadlight(false)
    setHood('bent')
    fuelFlap.rotation.y = 0
    battery.setEnabled(false)
  }
  reset()
  return {
    beginDeparture,
    drive,
    setHood,
    setBatteryInstalled: (installed: boolean) => battery.setEnabled(installed),
    setSpareHeadlightInstalled: (installed: boolean) => spareLens.setEnabled(installed),
    setFuelPortOpen: (open: boolean) => (fuelFlap.rotation.y = open ? 1.17 : 0),
    reset,
  }
}
