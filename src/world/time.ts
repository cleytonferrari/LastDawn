const minutesPerDay = 24 * 60

export class WorldTime {
  private baseMinutes = 7 * 60
  private minutes = this.baseMinutes
  private previous: number | undefined
  private rate = 1
  readonly cycleSeconds: number

  constructor(cycleSeconds = 10 * 60) {
    if (!Number.isFinite(cycleSeconds) || cycleSeconds <= 0)
      throw new RangeError('Duração inválida')
    this.cycleSeconds = cycleSeconds
  }

  get totalMinutes() {
    return Math.floor(this.minutes)
  }

  get day() {
    return 1 + Math.floor(this.totalMinutes / minutesPerDay)
  }

  get hour() {
    return Math.floor(this.totalMinutes / 60) % 24
  }

  get minute() {
    return this.totalMinutes % 60
  }

  get decimalHour() {
    return (this.minutes % minutesPerDay) / 60
  }

  get period() {
    if (this.hour < 5 || this.hour >= 20) return 'night'
    if (this.hour < 8) return 'dawn'
    if (this.hour < 17) return 'day'
    return 'dusk'
  }

  get speed() {
    return this.rate
  }

  // Instantes monotônicos em ms. Só acumula intervalos de partida ativa.
  update(now: number) {
    if (this.previous === undefined) return
    // Calcula desde a última mudança de estado, sem acumular erros por quadro.
    this.minutes =
      this.baseMinutes +
      ((now - this.previous) * this.rate * minutesPerDay) / (1000 * this.cycleSeconds)
  }

  setPlaying(playing: boolean, now: number) {
    this.update(now)
    this.baseMinutes = this.minutes
    this.previous = playing ? now : undefined
  }

  setSpeed(speed: number, now: number) {
    if (!Number.isFinite(speed) || speed < 0) throw new RangeError('Velocidade inválida')
    this.setPlaying(this.previous !== undefined, now)
    this.rate = speed
  }

  setTime(hour: number, minute: number, now: number) {
    if (
      !Number.isInteger(hour) ||
      hour < 0 ||
      hour > 23 ||
      !Number.isInteger(minute) ||
      minute < 0 ||
      minute > 59
    )
      throw new RangeError('Horário inválido')
    this.setPlaying(this.previous !== undefined, now)
    this.minutes = (this.day - 1) * minutesPerDay + hour * 60 + minute
    this.baseMinutes = this.minutes
  }

  reset() {
    this.minutes = 7 * 60
    this.baseMinutes = this.minutes
    this.rate = 1
    this.previous = undefined
  }

  restore(totalMinutes: number) {
    this.reset()
    this.minutes = this.baseMinutes = totalMinutes
  }
}
