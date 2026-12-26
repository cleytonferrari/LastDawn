import type { WorldTime } from '../world/time.ts'

type Period = WorldTime['period']

export class FrameStats {
  readonly samples = new Map<Period, { frames: number; ms: number }>()
  private window = new Float64Array(30)
  private index = 0
  private previous = 0
  private period?: Period

  interrupt() {
    this.period = undefined
    this.index = 0
    this.window.fill(0)
  }

  reset() {
    this.interrupt()
    this.samples.clear()
  }

  sample(now: number, period: Period) {
    const ms = now - this.previous
    this.previous = now
    if (this.period !== period) {
      this.interrupt()
      this.period = period
      return
    }
    if (ms <= 0) return
    this.window[this.index++ % this.window.length] = ms
    let entry = this.samples.get(period)
    if (!entry) {
      entry = { frames: 0, ms: 0 }
      this.samples.set(period, entry)
    }
    entry.frames++
    entry.ms += ms
  }

  get recent() {
    const ms = this.window.reduce((sum, n) => sum + n, 0)
    return ms ? Math.round((1000 * Math.min(this.index, this.window.length)) / ms) : 0
  }
}
