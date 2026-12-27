/** Ângulos contínuos em radianos; a interface limita os comandos a quartos de volta. */
export class CameraRotation {
  angle = 0
  target = 0
  duration = 0.35
  private start = 0
  private elapsed = 0

  setTarget(angle: number) {
    const delta = Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle))
    this.start = this.angle
    this.target = this.angle + delta
    this.elapsed = 0
  }

  turn(quarters: number) {
    this.setTarget(this.target + (quarters * Math.PI) / 2)
  }

  update(seconds: number) {
    this.elapsed += Math.max(0, seconds)
    const t = Math.min(1, this.elapsed / Math.max(0.001, this.duration))
    const smooth = t * t * (3 - 2 * t)
    this.angle = this.start + (this.target - this.start) * smooth
  }

  reset() {
    this.angle = this.target = this.start = this.elapsed = 0
  }
}
