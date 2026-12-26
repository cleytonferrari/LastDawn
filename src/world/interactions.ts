type Point = { x: number; z: number }
export type Area = Point & { radius: number; y?: number }
export type Interaction = {
  id: string
  areas: Area[]
  label: () => string
  available: () => boolean
  duration?: number
  execute: () => string | void
}

export class Interactions {
  readonly objects = new Map<string, Interaction>()
  selected?: Interaction
  facing?: number
  private targetYaw = 0
  private active?: Interaction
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
    return this.active ? this.elapsed / this.active.duration! : null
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
        if (distance > area.radius) continue
        const alignment = distance ? (dx * forwardX + dz * forwardZ) / distance : 1
        // A orientação desempata alvos próximos sem exigir mira precisa.
        const score = distance - 0.45 * alignment
        if (score < best) {
          best = score
          target = object
          this.targetYaw = Math.atan2(dx, dz)
        }
      }
    }
    return target
  }

  update(position: Point, yaw: number, moving: boolean, pressed: boolean, seconds: number) {
    this.facing = undefined
    const target = (this.selected = this.select(position, yaw))
    if (moving || this.active !== target) this.active = undefined
    if (!target) return
    if (this.active) {
      this.facing = this.targetYaw
      this.elapsed += seconds
      if (this.elapsed < target.duration! - 1e-9) return
    } else {
      if (!pressed) return
      this.facing = this.targetYaw
      if (target.duration) {
        if (moving) return
        this.active = target
        this.elapsed = 0
        return
      }
    }
    this.active = undefined
    const message = target.execute()
    this.selected = this.select(position, yaw)
    return message
  }
}
