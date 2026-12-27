import type { Inventory } from '../items/inventory.ts'
import { truckPosition } from './layout.ts'

export const truckParts = {
  batteryBay: { x: 1.36, y: 0.893, z: -0.49 },
  driverHinge: { x: 0.78, y: 0, z: 0.773 },
  fuelHinge: { x: -1.48, y: 1.01, z: -0.784 },
}

function mountedAt(x: number, z: number, y: number) {
  return { x: truckPosition.x + x, z: truckPosition.z + z, y }
}

export const truckAccess = {
  step: mountedAt(-0.54, 1.55, 0),
  board: mountedAt(-0.17, 0.94, 0.29),
  seat: mountedAt(0.14, 0.33, 0.58),
  door: mountedAt(0.05, 0.8, 1.045),
  battery: mountedAt(1.48, -1.37, 0),
  fuel: mountedAt(-1.37, -1.41, 0),
  headlight: mountedAt(2.43, -0.59, 0),
}

type Point = { x: number; y: number; z: number }
type CabinState = 'outside' | 'entering' | 'seated' | 'exiting'

export class TruckRecovery {
  private battery = false
  private fuel = false
  private running = false
  private headlight = false
  private cabinState: CabinState = 'outside'
  private elapsed = 0
  private outside = truckAccess.step
  private seatProgress = 0

  get batteryInstalled() {
    return this.battery
  }

  get fueled() {
    return this.fuel
  }

  get engineRunning() {
    return this.running
  }

  get spareHeadlightInstalled() {
    return this.headlight
  }

  get cabin() {
    return this.cabinState
  }

  get seating() {
    return this.seatProgress
  }

  placeBoot(target: Point, side: number) {
    const board = truckAccess.board
    const seat = truckAccess.seat
    const leading = side < 0
    const p = this.seating
    // Cada bota fica apoiada enquanto a outra vence o estribo.
    if (p < 0.5) {
      const t = ease((p - (leading ? 0 : 0.2)) / 0.3)
      interpolate(target, this.outside, board, t)
      target.x -= side * 0.12
      target.y += 0.11 * Math.sin(Math.PI * t)
    } else {
      const t = ease((p - (leading ? 0.5 : 0.65)) / 0.35)
      interpolate(target, board, seat, t)
      target.x += 0.29 * t - side * 0.12 * (1 - t)
      target.z -= side * 0.12 * t
      target.y += 0.09 * Math.sin(Math.PI * t)
    }
  }

  private ignitionBlocker(pack: Inventory) {
    if (!pack.quantity('truck-key')) return 'Falta a chave da caminhonete.'
    if (!this.battery) return 'Falta a bateria da caminhonete.'
    if (!this.fuel) return 'Falta combustível.'
  }

  diagnose(pack: Inventory) {
    return this.ignitionBlocker(pack) ?? 'A caminhonete está pronta para partir.'
  }

  startEngine(pack: Inventory) {
    if (this.running || this.cabinState !== 'seated' || this.ignitionBlocker(pack)) return false
    this.running = true
    return true
  }

  installBattery(pack: Inventory) {
    if (this.battery || pack.remove('car-battery', 1)?.removed !== 1) return false
    this.battery = true
    return true
  }

  refuel(pack: Inventory) {
    if (this.fuel || !pack.replaceHeldOne('filled-fuel-can', 'empty-fuel-can')) return false
    this.fuel = true
    return true
  }

  installHeadlight(pack: Inventory) {
    if (this.headlight || pack.remove('spare-headlight', 1)?.removed !== 1) return false
    this.headlight = true
    return true
  }

  enter(from: Point) {
    if (this.cabinState !== 'outside') return
    this.outside = { ...from }
    this.elapsed = 0
    this.cabinState = 'entering'
  }

  exit(ground: number) {
    if (this.cabinState !== 'seated' || this.running) return
    this.outside = { ...truckAccess.step, y: ground }
    this.elapsed = 0
    this.cabinState = 'exiting'
  }

  updateCabin(
    position: Point,
    seconds: number,
    door: { moving: boolean; open: boolean; toggle(): void },
  ) {
    if (this.cabinState === 'outside' || this.cabinState === 'seated') return
    const entering = this.cabinState === 'entering'
    if (door.moving) return
    if (!door.open) {
      this.cabinState = entering ? 'seated' : 'outside'
      return
    }
    this.elapsed = Math.min(1, this.elapsed + seconds / 1.65)
    const progress = entering ? this.elapsed : 1 - this.elapsed
    this.seatProgress = progress
    if (progress < 0.5)
      interpolate(position, this.outside, truckAccess.board, ease((progress - 0.1) / 0.4))
    else interpolate(position, truckAccess.board, truckAccess.seat, ease((progress - 0.5) / 0.43))
    if (this.elapsed === 1) door.toggle()
  }

  reset() {
    this.battery = this.fuel = this.running = this.headlight = false
    this.cabinState = 'outside'
    this.elapsed = this.seatProgress = 0
  }

  restore({
    batteryInstalled,
    fueled,
    spareHeadlightInstalled,
  }: {
    batteryInstalled: boolean
    fueled: boolean
    spareHeadlightInstalled: boolean
  }) {
    this.reset()
    this.battery = batteryInstalled
    this.fuel = fueled
    this.headlight = spareHeadlightInstalled
  }
}

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

function interpolate(position: Point, from: Point, to: Point, t: number) {
  position.x = from.x + (to.x - from.x) * t
  position.y = from.y + (to.y - from.y) * t
  position.z = from.z + (to.z - from.z) * t
}
