const clamp = (value: number) => Math.max(0, Math.min(100, value))

export class Survival {
  hydration = 82
  energy = 90
  fireSeconds = 0

  reset() {
    this.hydration = 82
    this.energy = 90
    this.fireSeconds = 0
  }

  update(seconds: number, distance: number) {
    this.hydration = clamp(this.hydration - seconds * 0.045 - distance * 0.025)
    this.energy = clamp(this.energy - seconds * 0.024 - distance * 0.04)
    this.fireSeconds = Math.max(0, this.fireSeconds - seconds)
  }

  get pace() {
    return 0.84 + 0.16 * Math.min(1, this.hydration / 30, this.energy / 25)
  }

  drink(amount: number) {
    this.hydration = clamp(this.hydration + amount)
  }

  eat(amount: number) {
    this.energy = clamp(this.energy + amount)
  }

  warmUp() {
    this.fireSeconds = 45
    this.eat(35)
  }
}
