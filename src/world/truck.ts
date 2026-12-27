import type { Inventory } from '../items/inventory.ts'
import { truckPosition } from './layout.ts'

export const truckParts = {
  batteryBay: { x: 1.36, y: 0.893, z: -0.49 },
  driverHinge: { x: 0.78, y: 0, z: -0.773 },
  fuelHinge: { x: -1.48, y: 1.01, z: -0.784 },
}

function mountedAt(x: number, z: number, y: number) {
  return { x: truckPosition.x + x, z: truckPosition.z + z, y }
}

export const truckAccess = {
  step: mountedAt(-0.23, -1.92, 0),
  seat: mountedAt(0.23, -0.37, 0.85),
  door: mountedAt(0.05, -0.8, 1.045),
  battery: mountedAt(1.48, -1.37, 0),
  fuel: mountedAt(-1.37, -1.41, 0),
}

type Point = { x: number; y: number; z: number }
type CabinState = 'outside' | 'entering' | 'seated' | 'exiting'

export class TruckRecovery {
  private battery = false
  private fuel = false
  private running = false
  private cabinState: CabinState = 'outside'
  private elapsed = 0
  private approach = truckAccess.step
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

  get cabin() {
    return this.cabinState
  }

  get seating() {
    return this.seatProgress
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

  enter(from: Point, ground: number) {
    if (this.cabinState !== 'outside') return
    this.approach = { ...from }
    this.outside = { ...truckAccess.step, y: ground }
    this.elapsed = 0
    this.cabinState = 'entering'
  }

  exit(ground: number) {
    if (this.cabinState !== 'seated' || this.running) return
    this.outside = { ...truckAccess.step, y: ground }
    this.elapsed = 0
    this.cabinState = 'exiting'
  }

  updateCabin(position: Point, seconds: number) {
    if (this.cabinState === 'outside' || this.cabinState === 'seated') return
    const entering = this.cabinState === 'entering'
    this.elapsed = Math.min(1, this.elapsed + seconds / (entering ? 1.2 : 0.91))
    if (entering && this.elapsed < 0.25) {
      interpolate(position, this.approach, this.outside, this.elapsed * 4)
      return
    }
    const progress = entering ? (this.elapsed - 0.25) / 0.75 : 1 - this.elapsed
    this.seatProgress = progress * progress * (3 - 2 * progress)
    interpolate(position, this.outside, truckAccess.seat, this.seating)
    position.y += 0.21 * Math.sin(Math.PI * progress)
    if (this.elapsed === 1) this.cabinState = entering ? 'seated' : 'outside'
  }

  reset() {
    this.battery = this.fuel = this.running = false
    this.cabinState = 'outside'
    this.elapsed = this.seatProgress = 0
  }
}

function interpolate(position: Point, from: Point, to: Point, t: number) {
  position.x = from.x + (to.x - from.x) * t
  position.y = from.y + (to.y - from.y) * t
  position.z = from.z + (to.z - from.z) * t
}
