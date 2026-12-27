type Point = { x: number; z: number; y?: number }
export type Area = Point & { radius: number; y?: number }
export type InteractionGesture =
  | 'fill-bottle'
  | 'drink-water'
  | 'search'
  | 'craft'
  | 'pry'
  | 'install-battery'
  | 'fill-fuel-can'
  | 'refuel-truck'
type Action = {
  label: () => string
  duration?: number | (() => number)
  execute: (position: Point) => string | void
  gesture?: InteractionGesture
  canContinue?: () => boolean
}
export type Interaction = Action & {
  id: string
  areas: Area[]
  available: () => boolean
  reachable?: (position: Point) => boolean
  face?: Point
  secondary?: Action & { available?: () => boolean }
}

export class Interactions {
  readonly objects = new Map<string, Interaction>()
  selected?: Interaction
  facing?: number
  private targetYaw = 0
  private active?: { target: Interaction; action: Action; duration: number }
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
    return this.active ? this.elapsed / this.active.duration : null
  }

  get activeAction() {
    return this.active?.action
  }

  // Confirma uma ação temporizada escolhida em uma interface do alvo.
  start(id: string, action: Action, position: Point, yaw: number) {
    if (this.active) return false
    const target = this.select(position, yaw)
    if (target?.id !== id) return false
    const duration = typeof action.duration === 'function' ? action.duration() : action.duration
    if (!duration || !Number.isFinite(duration) || duration < 0) return false
    this.begin(target, action, duration)
    return true
  }

  private begin(target: Interaction, action: Action, duration: number) {
    this.selected = target
    this.active = { target, action, duration }
    this.elapsed = 0
  }

  private select(position: Point, yaw: number) {
    let best = Infinity
    let target: Interaction | undefined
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
          target = object
          const face = object.face ?? area
          this.targetYaw = Math.atan2(face.x - position.x, face.z - position.z)
        }
      }
    }
    return target
  }

  update(
    position: Point,
    yaw: number,
    moving: boolean,
    pressed: boolean,
    seconds: number,
    alternate = false,
  ) {
    this.facing = undefined
    const target = (this.selected = this.select(position, yaw))
    if (moving || this.active?.target !== target || this.active?.action.canContinue?.() === false)
      this.active = undefined
    if (!target) return
    const secondary = target.secondary?.available?.() === false ? undefined : target.secondary
    const action = this.active?.action ?? (alternate ? secondary : target)
    if (!action) return
    if (this.active) {
      this.facing = this.targetYaw
      this.elapsed += seconds
      if (this.elapsed < this.active.duration - 1e-9) return
    } else {
      if (!pressed && !alternate) return
      this.facing = this.targetYaw
      const duration = typeof action.duration === 'function' ? action.duration() : action.duration
      if (duration) {
        if (moving) return
        this.begin(target, action, duration)
        return
      }
    }
    this.active = undefined
    const message = action.execute(position)
    this.selected = this.select(position, yaw)
    return message
  }
}
