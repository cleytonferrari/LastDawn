import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import type { Scene } from '@babylonjs/core/scene'
import { createShapes } from '../graphics/shapes'
import { walkSpeed } from '../world/movement.ts'

export function createPlayer(scene: Scene, shadows: ShadowGenerator) {
  const { box, cylinder, bake } = createShapes(scene)
  const skin = '#e6a06e'
  const shirt = '#466536'
  const leather = '#643c28'
  const boots = '#402c25'
  const shorts = '#967348'
  const hair = '#f4b32d'
  const beard = '#d78a1a'
  const root = new TransformNode('survivor', scene)
  root.rotation.y = (3 * Math.PI) / 4

  function joint(name: string, x: number, y: number, parent = root) {
    const node = new TransformNode(name, scene)
    node.parent = parent
    node.position.set(x, y, 0)
    return node
  }

  // O modelo olha para +Z. Cada articulação usa coordenadas locais.
  const torso = joint('torso', 0, 0.67)
  cylinder(shirt, 0, 0.31, 0, 0.46, 0.56, 0.55).scaling.z = 0.75
  cylinder(leather, 0, 0.09, 0, 0.5, 0.09).scaling.z = 0.79
  box('#e9cb89', 0, 0.09, 0.2, 0.12, 0.08, 0.025)
  box(leather, 0, 0.35, -0.25, 0.45, 0.54, 0.24)
  box(boots, 0, 0.45, -0.26, 0.47, 0.06, 0.26)
  box('#895335', 0, 0.29, -0.38, 0.34, 0.22, 0.07)
  cylinder(skin, 0, 0.6, 0, 0.22, 0.19)
  cylinder(skin, 0, 0.8, 0.02, 0.36, 0.34, 0.415)
  cylinder(hair, 0, 0.98, 0.01, 0.45, 0.13, 0.33)
  box(hair, 0, 0.88, -0.135, 0.31, 0.22, 0.13)
  box(hair, 0.045, 1.045, 0.11, 0.25, 0.09, 0.16).rotation.z = 0.23
  cylinder(beard, 0, 0.65, 0.126, 0.21, 0.22, 0.4)
  cylinder(hair, 0, 0.55, 0.219, 0.025, 0.32, 0.31, 6).rotation.x = -0.27
  box(skin, 0, 0.8, 0.235, 0.071, 0.074, 0.076)
  for (const side of [-1, 1]) {
    box(leather, side * 0.17, 0.4, 0.154, 0.054, 0.42, 0.055).rotation.z = -side * 0.12
    box(leather, side * 0.19, 0.587, 0, 0.06, 0.05, 0.35)
    box(skin, side * 0.2, 0.8, 0, 0.057, 0.102, 0.08)
    box(beard, side * 0.165, 0.76, 0.108, 0.058, 0.21, 0.1)
    box(boots, side * 0.084, 0.845, 0.204, 0.04, 0.046, 0.026)
    box(beard, side * 0.09, 0.89, 0.207, 0.105, 0.026, 0.03).rotation.z = side * 0.17
    box(hair, side * 0.065, 0.739, 0.28, 0.15, 0.05, 0.05).rotation.z = -side * 0.28
  }
  bake(shadows, torso)

  const limbs = [-1, 1].map((side) => {
    const leg = joint('hip', side * 0.119, 0.67)
    cylinder(shorts, 0, -0.12, 0, 0.21, 0.33, 0.236)
    cylinder(skin, 0, -0.335, 0, 0.136, 0.18, 0.165)
    cylinder(boots, 0, -0.485, 0, 0.154, 0.193, 0.181)
    box(leather, 0, -0.586, 0.042, 0.188, 0.123, 0.286)
    box(boots, 0, -0.649, 0.042, 0.195, 0.042, 0.298)
    bake(shadows, leg)

    const arm = joint('shoulder', side * 0.284, 0.5, torso)
    arm.rotation.z = side * 0.115
    cylinder(shirt, 0, -0.056, 0, 0.189, 0.244, 0.205)
    cylinder(skin, 0, -0.316, 0.021, 0.117, 0.314, 0.163).rotation.x = -0.145
    cylinder(skin, 0, -0.494, 0.064, 0.12, 0.133, 0.142)
    bake(shadows, arm)
    return { leg, arm, side }
  })

  let phase = 0
  let time = 0
  let stride = 0
  let reach = 0
  function animate(dx: number, dz: number, seconds: number, interacting = false, facing?: number) {
    const distance = Math.hypot(dx, dz)
    const walking = distance > 1e-6
    if (walking) root.rotation.y = Math.atan2(dx, dz)
    else if (facing !== undefined) root.rotation.y = facing
    time += seconds
    phase += distance * 5.6
    const pace = walking && seconds > 0 ? Math.min(1, distance / (walkSpeed * seconds)) : 0
    stride += (pace - stride) * (1 - Math.exp(-18 * seconds))
    const breath = Math.sin(time * 2.6) * (1 - stride)
    const swing = Math.sin(phase) * stride
    reach += (Number(interacting && !walking) - reach) * (1 - Math.exp(-12 * seconds))
    torso.rotation.x = reach * 0.36
    torso.position.y = 0.67 + 0.012 * breath + 0.031 * Math.abs(swing)
    torso.rotation.y = 0.095 * swing
    for (const { leg, arm, side } of limbs) {
      leg.rotation.x = side * swing * 0.43
      leg.position.y = 0.67 + 0.064 * Math.max(0, -side * Math.cos(phase)) * stride
      arm.rotation.x =
        -side * swing * 0.47 + 0.034 * breath - reach * (1.42 + side * 0.23 * Math.sin(time * 9))
    }
  }
  function reset() {
    root.position.set(0, 0, 0)
    root.rotation.y = (3 * Math.PI) / 4
    phase = time = stride = reach = 0
    animate(0, 0, 0)
  }
  return {
    position: root.position,
    get yaw() {
      return root.rotation.y
    },
    animate,
    reset,
  }
}
