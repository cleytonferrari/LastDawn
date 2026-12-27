import { daylight, spatial, type Point, type Surface } from './model.ts'
import { campsite, fuelStation, house, lake, playgroundSwing, workshop } from '../world/layout.ts'
import { towerCabin } from '../world/roomLayout.ts'

export type Channel = 'ambient' | 'footsteps' | 'interactions' | 'character' | 'interface'
export type Effect =
  | Surface
  | 'climb'
  | 'hands'
  | 'landing'
  | 'door'
  | 'search'
  | 'hammer-strike'
  | 'lock-strain'
  | 'lock-release'
  | 'board-strain'
  | 'board-release'
  | 'engine-crank'
  | 'water'
  | 'bird'
  | 'insect'
  | 'ambient-creak'
  | 'ambient-metal'
  | 'ambient-fabric'
  | 'ambient-shore'
  | 'menu'
  | 'pack-open'
  | 'pack-close'
  | 'pack-focus'
  | 'pack-confirm'
  | 'pack-invalid'
type Settings = Record<Channel | 'master', number> & { enabled: boolean }
const localAmbience = [
  { position: { ...towerCabin, y: 3.25 }, effect: 'ambient-creak', wind: 0.16 },
  { position: { ...house, y: 1.1 }, effect: 'ambient-creak', wind: 0.1 },
  { position: { ...workshop, y: 1.4 }, effect: 'ambient-metal', wind: 0.2 },
  { position: { ...fuelStation, y: 1.9 }, effect: 'ambient-metal', wind: 0.22 },
  { position: { ...campsite, y: 0.65 }, effect: 'ambient-fabric', wind: 0.13 },
  { position: { ...playgroundSwing, y: 1.67 }, effect: 'ambient-creak', wind: 0.17 },
  { position: { ...lake[0], y: 0 }, effect: 'ambient-shore', wind: 0 },
] as const
const defaults: Settings = {
  enabled: true,
  master: 0.7,
  ambient: 0.45,
  footsteps: 0.65,
  interactions: 0.6,
  character: 0.6,
  interface: 0.4,
}
const key = 'lastdawn-audio'

// Os IDs dos efeitos são a fronteira entre a simulação e a implementação sonora.
export class AudioManager {
  settings: Settings = { ...defaults }
  private context?: AudioContext
  private master?: GainNode
  private channels = new Map<Channel, GainNode>()
  private noise?: AudioBuffer
  private active = 0
  private playing = false
  private ambient?: { source: AudioBufferSourceNode; gain: GainNode }
  private engine?: { source: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }
  private nextNature = 0
  listener: Point = { x: 0, y: 0, z: 0 }

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '{}') as Partial<Settings>
      for (const name of Object.keys(defaults) as (keyof Settings)[]) {
        const value = saved[name]
        if (name === 'enabled' && typeof value === 'boolean') this.settings.enabled = value
        else if (name !== 'enabled' && typeof value === 'number' && Number.isFinite(value))
          this.settings[name] = Math.max(0, Math.min(1, value))
      }
    } catch {
      /* armazenamento pode estar indisponível */
    }
  }

  async unlock() {
    try {
      if (!this.context) {
        const ctx = new AudioContext()
        this.context = ctx
        this.master = ctx.createGain()
        this.master.connect(ctx.destination)
        for (const name of [
          'ambient',
          'footsteps',
          'interactions',
          'character',
          'interface',
        ] as const) {
          const gain = ctx.createGain()
          gain.connect(this.master)
          this.channels.set(name, gain)
        }
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        this.apply()
      }
      if (this.context.state !== 'running') await this.context.resume()
      if (this.playing) this.startAmbient()
    } catch {
      /* reprodução pode estar bloqueada pelo navegador */
    }
  }

  set<K extends keyof Settings>(name: K, value: Settings[K]) {
    this.settings[name] = value
    this.apply()
    try {
      localStorage.setItem(key, JSON.stringify(this.settings))
    } catch {
      /* opcional */
    }
  }
  resetSettings() {
    this.settings = { ...defaults }
    this.apply()
    try {
      localStorage.setItem(key, JSON.stringify(this.settings))
    } catch {
      /* opcional */
    }
  }
  private apply() {
    if (!this.context || !this.master) return
    const now = this.context.currentTime
    this.master.gain.setTargetAtTime(this.settings.enabled ? this.settings.master : 0, now, 0.03)
    for (const [name, gain] of this.channels)
      gain.gain.setTargetAtTime(this.settings[name], now, 0.03)
  }
  setPlaying(playing: boolean) {
    this.playing = playing
    if (playing) this.startAmbient()
    else if (this.ambient) {
      this.ambient.source.stop()
      this.ambient = undefined
    }
  }
  private startAmbient() {
    if (!this.context || !this.noise || this.ambient || this.context.state !== 'running') return
    const source = this.context.createBufferSource()
    const filter = this.context.createBiquadFilter()
    const gain = this.context.createGain()
    source.buffer = this.noise
    source.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 450
    source.connect(filter).connect(gain).connect(this.channels.get('ambient')!)
    gain.gain.value = 0
    source.start()
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    this.ambient = { source, gain }
  }
  get sourceCount() {
    return this.active + Number(!!this.ambient) + Number(!!this.engine)
  }
  setEngine(load: number | null) {
    const ctx = this.context
    if (!ctx) return
    const now = ctx.currentTime
    if (load === null) {
      const engine = this.engine
      if (!engine) return
      engine.gain.gain.setTargetAtTime(0, now, 0.06)
      engine.source.stop(now + 0.25)
      this.engine = undefined
      return
    }
    if (ctx.state !== 'running') return
    if (!this.engine) {
      const source = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      source.type = 'sawtooth'
      source.frequency.value = 32
      filter.type = 'lowpass'
      filter.frequency.value = 110
      gain.gain.value = 0
      source.connect(filter).connect(gain).connect(this.channels.get('interactions')!)
      source.onended = () => {
        source.disconnect()
        filter.disconnect()
        gain.disconnect()
      }
      source.start()
      this.engine = { source, gain, filter }
    }
    const { source, gain, filter } = this.engine
    source.frequency.setTargetAtTime(32 + load * 28, now, 0.15)
    filter.frequency.setTargetAtTime(110 + load * 185, now, 0.15)
    gain.gain.setTargetAtTime(0.1 + load * 0.065, now, 0.15)
  }
  update(hour: number, wind: number) {
    if (!this.context || !this.playing) return
    this.startAmbient()
    this.ambient?.gain.gain.setTargetAtTime(0.008 + wind * 0.025, this.context.currentTime, 1)
    if (this.context.currentTime >= this.nextNature) {
      const day = daylight(hour)
      const { x, y, z } = this.listener
      let nearest = 4.2
      let local: (typeof localAmbience)[number] | undefined
      for (const source of localAmbience) {
        const p = source.position
        const distance = Math.hypot(x - p.x, y - p.y, z - p.z)
        if (wind < source.wind || distance >= nearest) continue
        nearest = distance
        local = source
      }
      if (local && Math.random() < 0.65) this.play(local.effect, 'ambient', local.position)
      else this.play(Math.random() < day ? 'bird' : 'insect', 'ambient')
      this.nextNature = this.context.currentTime + 5 + Math.random() * 11
    }
  }
  play(effect: Effect, channel: Channel, position?: Point, loudness = 1) {
    const ctx = this.context
    if (
      !ctx ||
      ctx.state !== 'running' ||
      !this.noise ||
      this.active >= 16 ||
      !this.settings.enabled
    )
      return
    const tone = effect === 'bird' || effect === 'insect' || effect === 'menu'
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    const pan = ctx.createStereoPanner()
    const presets: Record<Effect, [number, number, number]> = {
      grass: [950, 0.12, 0.13],
      dirt: [600, 0.11, 0.15],
      asphalt: [420, 0.08, 0.17],
      wood: [500, 0.13, 0.2],
      metal: [1900, 0.16, 0.1],
      stone: [1200, 0.09, 0.14],
      climb: [1000, 0.13, 0.11],
      hands: [500, 0.12, 0.14],
      landing: [400, 0.18, 0.2],
      door: [700, 0.35, 0.11],
      search: [850, 0.18, 0.1],
      'hammer-strike': [3100, 0.11, 0.19],
      'lock-strain': [1150, 0.16, 0.13],
      'lock-release': [2450, 0.19, 0.19],
      'board-strain': [720, 0.15, 0.19],
      'board-release': [430, 0.24, 0.25],
      'engine-crank': [280, 0.85, 0.24],
      water: [1500, 0.25, 0.1],
      bird: [2200, 0.11, 0.025],
      insect: [4000, 0.09, 0.012],
      'ambient-creak': [320, 0.42, 0.042],
      'ambient-metal': [1660, 0.5, 0.044],
      'ambient-fabric': [780, 0.36, 0.036],
      'ambient-shore': [560, 0.53, 0.041],
      menu: [600, 0.045, 0.025],
      'pack-open': [930, 0.15, 0.063],
      'pack-close': [630, 0.11, 0.062],
      'pack-focus': [1450, 0.026, 0.04],
      'pack-confirm': [1040, 0.064, 0.085],
      'pack-invalid': [345, 0.077, 0.076],
    }
    const [frequency, duration, volume] = presets[effect]
    const now = ctx.currentTime
    if (source instanceof OscillatorNode) {
      source.frequency.setValueAtTime(frequency * (0.9 + Math.random() * 0.2), now)
      source.frequency.exponentialRampToValueAtTime(frequency * 1.2, now + duration)
    } else {
      source.buffer = this.noise
      source.playbackRate.value = 0.9 + Math.random() * 0.2
    }
    filter.type = 'bandpass'
    filter.frequency.value = frequency * (0.9 + Math.random() * 0.2)
    filter.Q.value = effect === 'hammer-strike' || effect === 'ambient-metal' ? 4 : tone ? 1 : 0.7
    const place = position ? spatial(position, this.listener) : { gain: 1, pan: 0 }
    pan.pan.value = place.pan
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(
      volume * place.gain * loudness * (0.85 + Math.random() * 0.15),
      now + 0.01,
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.connect(filter).connect(gain).connect(pan).connect(this.channels.get(channel)!)
    this.active++
    source.onended = () => {
      this.active--
      source.disconnect()
      filter.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
    source.start(now)
    source.stop(now + duration + 0.01)
  }
}
