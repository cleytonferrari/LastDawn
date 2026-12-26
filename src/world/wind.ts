// Intensidade normalizada; 0° aponta para +X e 90° para +Z.
export class Wind {
  enabled = true
  intensity = 0.6
  direction = 55

  get strength() {
    return this.enabled ? this.intensity : 0
  }
  get x() {
    return this.strength * Math.cos((this.direction * Math.PI) / 180)
  }
  get z() {
    return this.strength * Math.sin((this.direction * Math.PI) / 180)
  }
}
