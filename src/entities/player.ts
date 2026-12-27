import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'
import type { Scene } from '@babylonjs/core/scene.js'
import { createShapes } from '../graphics/shapes.ts'
import { walkSpeed } from '../world/movement.ts'
import type { ContactPose } from '../world/contacts.ts'
import type { TruckRecovery } from '../world/truck.ts'
import { lake, playerStart, waterY } from '../world/layout.ts'
import { groundHeight } from '../world/terrain.ts'
import { grips, handGrips, type EquippedItem, type HandItem } from '../items/equipment.ts'
import { createHeldItems } from '../rendering/heldItems.ts'
import type { createItemModels } from '../rendering/resources.ts'
import type { InteractionGesture } from '../world/interactions.ts'
import { boardPryTiming } from '../world/roomLayout.ts'
import { buildBackpack } from './backpack.ts'

export type Gesture =
  InteractionGesture | 'door' | 'climb' | 'vault' | 'slide' | 'thumbs-up' | 'truck-seat'

// Cada inteiro após zero coincide com um impacto no tampo da bancada.
export function hammerCycle(progress: number) {
  return Math.min(4, Math.max(0, (progress - 0.12) / 0.18))
}

// Cadeia de dois segmentos no plano de flexão. O alcance é limitado pelo rig.
function aim(
  first: TransformNode,
  second: TransformNode,
  forward: number,
  dy: number,
  a: number,
  b: number,
  bend: number,
) {
  const cosine = (forward * forward + dy * dy - a * a - b * b) / (2 * a * b)
  const joint = bend * Math.acos(Math.max(-1, Math.min(1, cosine)))
  first.rotation.x =
    Math.atan2(-forward, -dy) - Math.atan2(b * Math.sin(joint), a + b * Math.cos(joint))
  second.rotation.x = joint
}

export function createPlayer(
  scene: Scene,
  shadows: ShadowGenerator,
  models: ReturnType<typeof createItemModels>,
) {
  const { box, cylinder, bake, group } = createShapes(scene)
  const skin = '#e6a06e'
  const shirt = '#59634b'
  const leather = '#605041'
  const boots = '#403b34'
  const shorts = '#82745b'
  const hair = '#9a835d'
  const beard = '#806749'
  const root = new TransformNode('survivor', scene)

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
  box('#7b8068', 0.1, 0.2, 0.206, 0.12, 0.018, 0.009).rotation.z = 0.2
  cylinder(skin, 0, 0.6, 0, 0.22, 0.19)
  cylinder(skin, 0, 0.8, 0.02, 0.36, 0.34, 0.415)
  cylinder(hair, 0, 0.98, 0.01, 0.45, 0.13, 0.33)
  box(hair, 0, 0.88, -0.135, 0.31, 0.22, 0.13)
  box(hair, 0.045, 1.045, 0.11, 0.25, 0.09, 0.16).rotation.z = 0.23
  cylinder(beard, 0, 0.65, 0.126, 0.21, 0.22, 0.4)
  cylinder(hair, 0, 0.55, 0.219, 0.025, 0.32, 0.31, 6).rotation.x = -0.27
  box(skin, 0, 0.8, 0.235, 0.071, 0.074, 0.076)
  for (const side of [-1, 1]) {
    box(leather, side * 0.19, 0.587, 0, 0.06, 0.05, 0.35)
    box(skin, side * 0.2, 0.8, 0, 0.057, 0.102, 0.08)
    box(beard, side * 0.165, 0.76, 0.108, 0.058, 0.21, 0.1)
    box(boots, side * 0.084, 0.845, 0.204, 0.04, 0.046, 0.026)
    box(beard, side * 0.09, 0.89, 0.207, 0.105, 0.026, 0.03).rotation.z = side * 0.17
    box(hair, side * 0.065, 0.739, 0.28, 0.15, 0.05, 0.05).rotation.z = -side * 0.28
  }
  bake(shadows, torso)
  buildBackpack({ box }, { x: 0, y: 0, z: 0 })
  const backpack = bake(shadows, torso)[0].mesh
  backpack.name = 'survivor-backpack'
  backpack.setEnabled(false)

  const limbs = [-1, 1].map((side) => {
    const leg = joint('hip', side * 0.119, 0.67)
    cylinder(shorts, 0, -0.12, 0, 0.21, 0.33, 0.236)
    bake(shadows, leg)
    const knee = joint('knee', 0, -0.31, leg)
    cylinder(skin, 0, -0.025, 0, 0.136, 0.18, 0.165)
    cylinder(boots, 0, -0.175, 0, 0.154, 0.193, 0.181)
    bake(shadows, knee)
    const ankle = joint('ankle', 0, -0.27, knee)
    box(leather, 0, -0.006, 0.042, 0.188, 0.123, 0.286)
    box(boots, 0, -0.069, 0.042, 0.195, 0.042, 0.298)
    bake(shadows, ankle)

    const arm = joint('shoulder', side * 0.284, 1.17)
    arm.rotation.z = side * 0.115
    cylinder(shirt, 0, -0.056, 0, 0.189, 0.244, 0.205)
    cylinder(skin, 0, -0.2, 0, 0.144, 0.15, 0.163)
    bake(shadows, arm)
    const elbow = joint('elbow', 0, -0.265, arm)
    cylinder(skin, 0, -0.11, 0, 0.117, 0.24, 0.15)
    cylinder(skin, 0, -0.255, 0, 0.12, 0.12, 0.142)
    bake(shadows, elbow)
    const hand = joint(side < 0 ? 'hand-left' : 'hand-right', side * 0.018, -0.257, elbow)
    hand.position.z = 0.046
    return { leg, knee, ankle, arm, elbow, side, hand }
  })
  group('thumbs-up', false)
  box(skin, -0.025, 0.006, -0.02, 0.144, 0.119, 0.114)
  box('#ce8960', -0.026, -0.011, 0.041, 0.104, 0.037, 0.016)
  cylinder(skin, -0.073, 0.102, 0.005, 0.058, 0.155, 0.051, 6).rotation.z = 0.18
  const thumbsUpHand = bake(shadows, limbs[1].hand)[0].mesh
  thumbsUpHand.name = 'player-thumbs-up'
  thumbsUpHand.setEnabled(false)
  const hold = createHeldItems({ left: limbs[0].hand, right: limbs[1].hand }, models, shadows)

  const torsoMatrix = Matrix.Identity(),
    pelvisMatrix = Matrix.Identity()
  const target = Vector3.Zero(),
    axis = Vector3.Zero(),
    pole = Vector3.Zero(),
    upper = Vector3.Zero(),
    lower = Vector3.Zero()
  const down = new Vector3(0, -1, 0),
    lowerRotation = Quaternion.Identity(),
    inverse = Quaternion.Identity()
  // No vault o alvo sai do plano sagital. O polo escolhe o lado de flexão do joelho/cotovelo.
  function reach3D(
    first: TransformNode,
    second: TransformNode,
    a: number,
    b: number,
    bend: number,
    twist: number,
  ) {
    target.subtractToRef(first.position, axis)
    const span = Math.max(Math.abs(a - b) + 0.0001, Math.min(a + b - 0.0001, axis.length()))
    axis.normalize()
    pole.set(Math.sin(twist) * bend, 0, Math.cos(twist) * bend)
    axis.scaleAndAddToRef(-Vector3.Dot(pole, axis), pole)
    pole.normalize()
    const along = (span * span + a * a - b * b) / (2 * span)
    axis.scaleToRef(along, upper)
    pole.scaleAndAddToRef(Math.sqrt(Math.max(0, a * a - along * along)), upper)
    axis.scaleToRef(span, lower)
    lower.subtractInPlace(upper)
    first.rotationQuaternion ??= Quaternion.Identity()
    second.rotationQuaternion ??= Quaternion.Identity()
    Quaternion.FromUnitVectorsToRef(down, upper.normalize(), first.rotationQuaternion)
    Quaternion.FromUnitVectorsToRef(down, lower.normalize(), lowerRotation)
    first.rotationQuaternion.conjugateToRef(inverse)
    inverse.multiplyToRef(lowerRotation, second.rotationQuaternion)
  }

  let phase = 0
  let time = 0
  let stride = 0
  function animate(
    dx: number,
    dz: number,
    seconds: number,
    gesture?: Gesture,
    progress = 0,
    facing?: number,
    pose?: ContactPose,
    equipped?: EquippedItem,
    latchHeight?: number,
    removingBoard = false,
    duck = 0,
    cabin?: TruckRecovery,
    doorReach = 0,
    actionItem?: HandItem,
    manualCrouch = false,
  ) {
    const filling = gesture === 'fill-bottle'
    const drinking = gesture === 'drink-water'
    const installing = gesture === 'install-battery'
    const fillingFuel = gesture === 'fill-fuel-can'
    const refueling = gesture === 'refuel-truck'
    const seating = gesture === 'truck-seat' ? progress : 0
    const drinkItem = actionItem ?? equipped
    const bottleDrink = drinking && (drinkItem === 'water-bottle' || drinkItem === 'treated-water')
    const eating = gesture === 'eat'
    const reachingWater = filling || (drinking && !bottleDrink)
    const prying = gesture === 'pry'
    let held: HandItem | undefined
    if (filling) held = 'empty-bottle'
    else if (gesture === 'craft') held = 'hammer'
    else if (installing) held = 'car-battery'
    else if (fillingFuel) held = 'empty-fuel-can'
    else if (refueling) held = 'filled-fuel-can'
    else if (bottleDrink) held = drinkItem
    else if (eating) held = 'canned-food'
    else if (prying || (!gesture && !pose)) held = equipped
    const heldHand = held && handGrips[held].hand
    let wristPitch = 0
    const distance = Math.hypot(dx, dz)
    const walking = !gesture && distance > 1e-6
    const blend = seconds ? 1 - Math.exp(-16 * seconds) : 1
    let yaw = facing ?? (walking ? Math.atan2(dx, dz) : undefined)
    let shore = Infinity
    if (reachingWater) {
      for (const arc of lake) {
        const dx = arc.x - root.position.x,
          dz = arc.z - root.position.z
        const gap = Math.hypot(dx, dz) - arc.radius
        if (gap < shore) {
          shore = gap
          yaw = Math.atan2(dx, dz)
        }
      }
    }
    if (yaw !== undefined) {
      const diff = yaw - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * blend
    }
    time += seconds
    phase += distance * 5.6
    const pace = walking && seconds > 0 ? Math.min(1, distance / (walkSpeed * seconds)) : 0
    stride += (pace - stride) * (1 - Math.exp(-18 * seconds))
    const breath = Math.sin(time * 2.6) * (1 - stride)
    const swing = Math.sin(phase) * stride * (1 - duck * 0.48)
    const thumbsUp = gesture === 'thumbs-up'
    const raise = thumbsUp ? Math.max(0, Math.min(1, (progress - 0.16) * 5, (1 - progress) * 6)) : 0
    const approval = raise * raise * (3 - 2 * raise)
    const showThumb = approval > 0.53
    if (thumbsUpHand.isEnabled() !== showThumb) thumbsUpHand.setEnabled(showThumb)
    const reach = gesture && !thumbsUp ? Math.min(1, progress * 6, (1 - progress) * 6) : 0
    const pull = prying
      ? reach *
        (removingBoard
          ? Math.max(
              0,
              Math.min(
                (progress - boardPryTiming.strain) /
                  (boardPryTiming.release - boardPryTiming.strain),
                (1 - progress) / (1 - boardPryTiming.release),
              ),
            )
          : 0.5 - Math.cos(progress * 4 * Math.PI) * 0.5)
      : 0
    const cycle = gesture === 'craft' ? hammerCycle(progress) : 0
    const stroke = cycle - Math.floor(cycle)
    const windup = Math.max(0, (stroke - 0.1) / 0.58)
    const raised = Math.sin((Math.PI / 2) * Math.min(windup, (1 - stroke) / 0.32))
    const beat = Math.sin(progress * Math.PI * 10)
    const crouch = Math.sqrt(duck)
    const bend = Math.max(
      1.38 * crouch,
      reach * (reachingWater ? (filling ? 1.1 : 1.25) : bottleDrink ? 0.1 : 0.32),
    )
    const height = 0.67 * Math.cos(bend) + (manualCrouch ? 0.16 * crouch : 0) - 0.25 * seating
    const lean = prying
      ? reach * 0.48 - pull * 0.22
      : reach *
        (reachingWater
          ? filling
            ? 1.09
            : 1.22
          : gesture === 'search' || gesture === 'assemble' || gesture === 'camp-rest'
            ? 0.72
            : 0.24)
    torso.rotation.x += (Math.max(lean, crouch * 0.44) - torso.rotation.x) * blend
    torso.position.z = -0.36 * crouch
    torso.position.y +=
      (height + 0.012 * breath + 0.031 * Math.abs(swing) - torso.position.y) * blend
    torso.rotation.y = 0.095 * swing
    const vault = pose?.vault
    torso.position.x = vault?.shift ?? 0
    torso.rotation.z = vault?.roll ?? 0
    if (pose) {
      torso.position.y = pose.hip
      torso.rotation.x = pose.lean
      torso.rotation.y = (vault?.twist ?? 0) * 0.68
    }
    if (vault) {
      Matrix.RotationYawPitchRollToRef(
        torso.rotation.y,
        torso.rotation.x,
        torso.rotation.z,
        torsoMatrix,
      )
      Matrix.RotationYawPitchRollToRef(vault.twist, 0, vault.roll * 0.75, pelvisMatrix)
    }
    for (const { leg, knee, ankle, arm, elbow, side } of limbs) {
      const index = side < 0 ? 0 : 1
      const carries = !gesture && heldHand === (side < 0 ? 'left' : 'right')
      if (vault && pose) {
        target.set(side * 0.119, 0, 0)
        Vector3.TransformNormalToRef(target, pelvisMatrix, leg.position)
        leg.position.addInPlace(torso.position)
        const foot = pose.feet[index]
        target.set(foot.lateral!, foot.y - pose.root.y + 0.09, foot.forward - pose.root.forward)
        reach3D(leg, knee, 0.31, 0.27, 1, vault.twist)
        ankle.rotationQuaternion ??= Quaternion.Identity()
        lowerRotation.conjugateToRef(inverse)
        Quaternion.RotationYawPitchRollToRef(vault.twist, 0, vault.roll * 0.22, lowerRotation)
        inverse.multiplyToRef(lowerRotation, ankle.rotationQuaternion)
        target.set(side * 0.284, 0.5, 0)
        Vector3.TransformNormalToRef(target, torsoMatrix, arm.position)
        arm.position.addInPlace(torso.position)
        const hand = pose.hands[index]
        target.set(hand.lateral!, hand.y - pose.root.y, hand.forward - pose.root.forward)
        reach3D(arm, elbow, 0.265, 0.255, -1, vault.twist)
        continue
      }
      if (leg.rotationQuaternion && !cabin) {
        leg.rotationQuaternion = knee.rotationQuaternion = ankle.rotationQuaternion = null
        arm.rotationQuaternion = elbow.rotationQuaternion = null
        leg.position.set(side * 0.119, 0.67, 0)
        arm.position.x = side * 0.284
      }
      const lift = bend
      leg.rotation.x += (side * swing * 0.43 - lift - 1.23 * seating - leg.rotation.x) * blend
      knee.rotation.x += (lift * 2 + 1.38 * seating - knee.rotation.x) * blend
      leg.position.y +=
        (height + 0.064 * Math.max(0, -side * Math.cos(phase)) * stride - leg.position.y) * blend
      leg.position.z = torso.position.z
      if (crouch && !pose && !cabin) {
        const forward = crouch * 0.04 - swing * side * 0.23
        const terrain = groundHeight(root.position.x, root.position.z)
        const sin = Math.sin(root.rotation.y)
        const cos = Math.cos(root.rotation.y)
        const footX = root.position.x + leg.position.x * cos + forward * sin
        const footZ = root.position.z - leg.position.x * sin + forward * cos
        const rise =
          Math.abs(terrain - root.position.y) < 0.035 ? groundHeight(footX, footZ) - terrain : 0
        const liftFoot = 0.045 * stride * Math.max(0, -side * Math.cos(phase))
        aim(
          leg,
          knee,
          forward - leg.position.z,
          0.09 + rise + liftFoot - leg.position.y,
          0.31,
          0.27,
          1,
        )
      }
      let extension = reach * (1.4 + side * beat * 0.22)
      if (gesture === 'door') extension = reach * (1.85 - progress * 0.65 + side * 0.28)
      if (bottleDrink || eating || gesture === 'craft' || prying) extension = 0
      if (carries) extension = side < 0 ? 0.02 : 0.23
      // No estribo os braços acompanham o corpo; só avançam ao chegar ao volante.
      if (gesture === 'truck-seat') {
        const t = Math.max(0, (seating - 0.58) / 0.42)
        extension = 0.12 + 0.76 * t * t * (3 - 2 * t)
      }
      arm.position.y = torso.position.y + 0.5 * Math.cos(torso.rotation.x)
      arm.position.z = torso.position.z + 0.5 * Math.sin(torso.rotation.x)
      arm.rotation.x +=
        (torso.rotation.x -
          side * swing * (carries ? 0.17 : 0.47) +
          0.034 * breath -
          extension -
          arm.rotation.x) *
        blend
      arm.rotation.y *= 1 - blend
      arm.rotation.z += (side * (carries ? 0.2 : 0.115) - arm.rotation.z) * blend
      if (cabin && side < 0) {
        arm.rotation.x -= (1.2 - seating * 0.65) * doorReach * blend
        arm.rotation.z -= seating * doorReach * blend
      }
      const flex = carries ? (side < 0 ? -0.13 : -0.69) : -0.67 * seating
      elbow.rotation.x += (flex - elbow.rotation.x) * blend
      ankle.rotation.x *= 1 - blend
      if (crouch && !pose && !cabin) ankle.rotation.x = -leg.rotation.x - knee.rotation.x
      const hand = pose?.hands[index]
      if (pose && hand) {
        const foot = pose.feet[index]
        leg.position.y = pose.hip
        aim(
          leg,
          knee,
          foot.forward - pose.root.forward,
          foot.y + 0.09 - pose.root.y - pose.hip,
          0.31,
          0.27,
          1,
        )
        ankle.rotation.x = -leg.rotation.x - knee.rotation.x
        arm.rotation.y = arm.rotation.z = 0
        aim(
          arm,
          elbow,
          hand.forward - pose.root.forward - arm.position.z,
          hand.y - pose.root.y - arm.position.y,
          0.265,
          0.255,
          -1,
        )
      } else if (cabin) {
        cabin.placeBoot(target, side)
        const x = target.x - root.position.x
        const z = target.z - root.position.z
        const sin = Math.sin(root.rotation.y)
        const cos = Math.cos(root.rotation.y)
        target.set(x * cos - z * sin, target.y + 0.09 - root.position.y, x * sin + z * cos)
        reach3D(leg, knee, 0.31, 0.27, 1, 0)
        ankle.rotationQuaternion ??= Quaternion.Identity()
        lowerRotation.conjugateToRef(ankle.rotationQuaternion)
      } else if (reachingWater) {
        if (!filling || side > 0) {
          const scoop = Math.max(0, Math.min(1, (progress - 0.25) / 0.34))
          const liftWater = 0.18 * Math.sin(Math.PI * Math.max(0, (progress - 0.53) / 0.47))
          const forward = (Math.min(0.89, shore + 0.07) - liftWater * 0.65) * reach
          const lateral = -side * (filling ? 0.035 : 0.08 + 0.145 * scoop) * reach
          const handX = arm.position.x + lateral
          const sin = Math.sin(root.rotation.y),
            cos = Math.cos(root.rotation.y)
          const surface = Math.max(
            waterY,
            groundHeight(
              root.position.x + forward * sin + handX * cos,
              root.position.z + forward * cos - handX * sin,
            ),
          )
          const palmY =
            (arm.position.y - 0.52) * (1 - reach) +
            (surface - root.position.y + (filling ? 0.13 : 0.07) + liftWater) * reach
          const dz = forward - arm.position.z
          arm.rotation.y = Math.atan2(lateral, dz)
          arm.rotation.z = 0
          aim(arm, elbow, Math.hypot(lateral, dz), palmY - arm.position.y, 0.265, 0.255, -1)
        }
        leg.position.y = torso.position.y
        aim(leg, knee, 0, 0.09 - leg.position.y, 0.31, 0.27, 1)
        ankle.rotation.x = -leg.rotation.x - knee.rotation.x
      } else if (thumbsUp && side > 0) {
        arm.rotation.y = arm.rotation.z = 0
        aim(arm, elbow, 0.05 + approval * 0.29, -0.49 + approval * 0.55, 0.265, 0.255, -1)
        thumbsUpHand.rotation.x = -arm.rotation.x - elbow.rotation.x
      } else if ((bottleDrink || eating) && side > 0) {
        const lateral = -0.19 * reach
        const forward = 0.07 + reach * 0.27
        const dy = -0.49 + reach * 0.64
        arm.rotation.y = Math.atan2(lateral, forward)
        arm.rotation.z = 0
        aim(arm, elbow, Math.hypot(lateral, forward), dy, 0.265, 0.255, -1)
      } else if (gesture === 'craft') {
        const lift = side > 0 ? raised : 0
        const lateral = -side * 0.13 * reach
        const forward = 0.075 + (side > 0 ? 0.21 - 0.13 * lift : 0.33) * reach
        const dy = -0.49 + (side > 0 ? 0.525 + 0.2 * lift : 0.36) * reach
        arm.rotation.y = Math.atan2(lateral, forward)
        arm.rotation.z = 0
        aim(arm, elbow, Math.hypot(lateral, forward), dy, 0.265, 0.255, -1)
      } else if (prying) {
        const lateral = -side * (side > 0 ? 0.2 : 0.13) * reach
        const forward = 0.07 + 0.34 * reach - (side > 0 ? 0.18 : 0.075) * pull
        const handY = (latchHeight ?? 1) - root.position.y - 0.11
        const dy = (handY - arm.position.y) * reach - 0.42 * (1 - reach) + 0.09 * pull
        arm.rotation.y = Math.atan2(lateral, forward)
        arm.rotation.z = 0
        aim(arm, elbow, Math.hypot(lateral, forward), dy, 0.265, 0.255, -1)
      } else if (installing || fillingFuel || refueling) {
        const lateral = -side * 0.12 * reach
        const forward = 0.05 + 0.37 * reach
        const dy = -0.48 + (installing ? 0.38 : 0.29) * reach
        arm.rotation.y = Math.atan2(lateral, forward)
        arm.rotation.z = 0
        aim(arm, elbow, Math.hypot(lateral, forward), dy, 0.265, 0.255, -1)
      }
      if (heldHand === (side < 0 ? 'left' : 'right')) {
        const sip = bottleDrink
          ? Math.max(0, Math.min(1, (progress - 0.25) * 8, (0.85 - progress) * 8))
          : 0
        const swingPitch =
          gesture === 'craft' ? (Math.PI / 2 - grips.hammer.pitch) * (1 - raised * 0.81) * reach : 0
        const pryPitch = prying ? reach * 1.08 - pull * 0.61 : 0
        const pourPitch = (refueling ? -1.28 : fillingFuel ? -0.23 : 0) * reach
        wristPitch =
          -arm.rotation.x - elbow.rotation.x - sip * 1.1 + swingPitch + pryPitch + pourPitch
      }
    }
    hold(held, wristPitch)
  }
  function reset(saved?: { x: number; y: number; z: number; yaw: number }) {
    const { x, z, yaw } = saved ?? playerStart
    root.position.set(x, saved?.y ?? groundHeight(x, z), z)
    root.rotation.y = yaw
    phase = time = stride = 0
    animate(0, 0, 0)
  }
  reset()
  return {
    position: root.position,
    meshes: root.getChildMeshes(),
    get yaw() {
      return root.rotation.y
    },
    get stridePhase() {
      return phase
    },
    animate,
    reset,
    setBackpack: (equipped: boolean) => backpack.setEnabled(equipped),
  }
}
