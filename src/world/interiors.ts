/** Transição espacial independente da renderização e dos dispositivos de entrada. */
export type InteriorDefinition = {
  id: string
  name: string
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }
  entrance: { x: number; z: number }
}

export type InteriorState = 'exterior' | 'entering' | 'interior' | 'exiting'

export class InteriorTransition {
  state: InteriorState = 'exterior'
  progress = 0
  private inside = false
  readonly definition: InteriorDefinition
  duration: number
  readonly margin: number

  constructor(definition: InteriorDefinition, duration = 0.8, margin = 0.15) {
    this.definition = definition
    this.duration = duration
    this.margin = margin
  }

  reset() {
    this.state = 'exterior'
    this.progress = 0
    this.inside = false
  }

  update(position: { x: number; y: number; z: number }, seconds: number) {
    const b = this.definition.bounds
    const m = this.inside ? this.margin : -this.margin
    this.inside =
      position.x >= b.minX - m &&
      position.x <= b.maxX + m &&
      position.z >= b.minZ - m &&
      position.z <= b.maxZ + m &&
      position.y >= b.minY &&
      position.y <= b.maxY
    const step = Math.max(0, seconds) / Math.max(0.001, this.duration)
    this.progress = Math.max(0, Math.min(1, this.progress + (this.inside ? step : -step)))
    this.state = this.inside
      ? this.progress === 1
        ? 'interior'
        : 'entering'
      : this.progress === 0
        ? 'exterior'
        : 'exiting'
    return this.progress * this.progress * (3 - 2 * this.progress)
  }
}
