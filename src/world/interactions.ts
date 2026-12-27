type Point = { x: number; z: number; y?: number }
export type Area = Point & { radius: number; y?: number }

export function facingYaw(from: Point, toward: Point, currentYaw: number) {
  const dx = toward.x - from.x
  const dz = toward.z - from.z
  return dx || dz ? Math.atan2(dx, dz) : currentYaw
}

export type InteractionGesture =
  | 'fill-bottle'
  | 'drink-water'
  | 'search'
  | 'craft'
  | 'assemble'
  | 'eat'
  | 'camp-rest'
  | 'pry'
  | 'install-battery'
  | 'fill-fuel-can'
  | 'refuel-truck'
type Action = {
  label: () => string
  duration?: number | (() => number)
  execute: (position: Point) => string | void
  gesture?: InteractionGesture
  heldItem?: HandItem
  canContinue?: () => boolean
  onProgress?: (progress: number) => void
}
export type Interaction = Action & {
  id: string
  areas: Area[]
  available: () => boolean
  reachable?: (position: Point) => boolean
  face?: Point
  align?: (position: Point, area: Area) => { face: Point; stand?: Point }
  secondary?: Action & { available?: () => boolean }
}

export class Interactions {
  readonly objects = new Map<string, Interaction>()
  selected?: Interaction
  facing?: number
  private active?: {
    target: Interaction
    action: Action
    area: Area
    duration: number
    alignment?: ReturnType<NonNullable<Interaction['align']>>
    aligning: boolean
  }
  private elapsed = 0

  register(object: Interaction) {
    if (this.objects.has(object.id)) throw new Error(`ID duplicado: ${object.id}`)
    this.objects.set(object.id, object)
  }

  reset() {
    this.active = this.selected = undefined
    this.facing = undefined
    this.elapsed = 0
  }

  get progress() {
    if (!this.active?.duration || this.active.aligning) return null
    return this.elapsed / this.active.duration
  }

  get activeAction() {
    return this.active?.aligning ? undefined : this.active?.action
  }

  get aligning() {
    return !!this.active?.aligning
  }

  get busy() {
    return this.active !== undefined
  }

  // Confirma uma ação temporizada escolhida em uma interface do alvo.
  start(id: string, action: Action, position: Point, yaw: number) {
    if (this.active) return false
    const choice = this.select(position, yaw)
    if (choice?.target.id !== id) return false
    const duration = typeof action.duration === 'function' ? action.duration() : action.duration
    if (!duration || !Number.isFinite(duration) || duration < 0) return false
    this.begin(choice, action, duration, position)
    return true
  }

  startPersonal(action: Action & { duration: number; available: () => boolean }, position: Point) {
    if (this.active || !action.available()) return false
    const area = { x: position.x, z: position.z, radius: 0.001 }
    const target = { ...action, id: 'personal', areas: [area] }
    this.begin({ target, area }, action, action.duration, position)
    return true
  }

  private begin(
    { target, area }: { target: Interaction; area: Area },
    action: Action,
    duration: number,
    position: Point,
  ) {
    this.selected = target
    const alignment = target.align?.(position, area)
    this.active = { target, action, duration, area, alignment, aligning: !!alignment }
    this.elapsed = 0
    return this.active
  }

  private select(position: Point, yaw: number) {
    let best = Infinity
    let choice: { target: Interaction; area: Area } | undefined
    const forwardX = Math.sin(yaw),
      forwardZ = Math.cos(yaw)
    for (const object of this.objects.values()) {
      if (!object.available()) continue
      for (const area of object.areas) {
        const dx = area.x - position.x,
          dz = area.z - position.z
        const distance = Math.hypot(dx, dz)
        if (distance > area.radius || (object.reachable && !object.reachable(position))) continue
        const alignment = distance ? (dx * forwardX + dz * forwardZ) / distance : 1
        // A orientação desempata alvos próximos sem exigir mira precisa.
        const score = distance - 0.45 * alignment
        if (score < best) {
          best = score
          choice = { target: object, area }
        }
      }
    }
    return choice
  }

  update(
    position: Point,
    yaw: number,
    moving: boolean,
    pressed: boolean,
    seconds: number,
    alternate = false,
    approach?: (stand: Point) => 'arrived' | 'walking' | 'blocked',
  ) {
    this.facing = undefined
    const choice = this.select(position, yaw)
    if (
      this.active &&
      (moving ||
        !this.active.target.available() ||
        this.active.target.reachable?.(position) === false ||
        !this.active.target.areas.some(
          (area) => Math.hypot(area.x - position.x, area.z - position.z) <= area.radius,
        ) ||
        (this.active.duration > 0 && this.active.action.canContinue?.() === false))
    )
      this.active = undefined
    let active = this.active
    this.selected = active?.target ?? choice?.target
    if (!active) {
      if (!choice || (!pressed && !alternate)) return
      const { target } = choice
      const action = alternate ? target.secondary : target
      if (!action || (alternate && target.secondary?.available?.() === false)) return
      const duration =
        (typeof action.duration === 'function' ? action.duration() : action.duration) ?? 0
      if (moving && (duration || target.align)) return
      active = this.begin(choice, action, duration, position)
      if (duration && !active.aligning) {
        const face = target.face ?? choice.area
        this.facing = Math.atan2(face.x - position.x, face.z - position.z)
        return
      }
    }
    const { action, alignment, area, duration, target } = active
    const face = alignment?.face ?? target.face ?? area
    if (active.aligning && alignment?.stand) {
      const result = approach?.(alignment.stand) ?? 'blocked'
      if (result === 'blocked') {
        this.active = undefined
        return 'Não há espaço para interagir.'
      }
      if (result === 'walking') return
    }
    this.facing = facingYaw(position, face, yaw)
    if (active.aligning) {
      if (Math.cos(this.facing - yaw) < 0.999) return
      active.aligning = false
      if (duration) return
    }
    this.elapsed += seconds
    if (duration) action.onProgress?.(Math.min(1, this.elapsed / duration))
    if (this.elapsed < duration - 1e-9) return
    this.active = undefined
    const message = action.execute(position)
    this.selected = this.select(position, yaw)?.target
    return message
  }
}
import type { HandItem } from '../items/equipment.ts'
