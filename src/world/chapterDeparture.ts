import { type Inventory, quickSlots } from '../items/inventory.ts'
import { chapterExit, truckPosition } from './layout.ts'
import { groundHeight } from './terrain.ts'
import { truckAccess, type TruckRecovery } from './truck.ts'
import type { WorldTime } from './time.ts'

export const departureDuration = 11.5
const rollOut = 2
const barrierContact = 4.2
const barrierClear = 5.25
const contactX = 1.18
const clearX = 1.66

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

function lane(x: number) {
  return truckPosition.z + (chapterExit.z - truckPosition.z) * smooth((x - clearX) / 5)
}

export function departureFrame(elapsed: number) {
  const progress = Math.min(
    1,
    Math.max(0, (elapsed - barrierClear) / (departureDuration - barrierClear)),
  )
  const push = smooth((elapsed - barrierContact) / (barrierClear - barrierContact))
  const roll = smooth((elapsed - rollOut) / (barrierContact - rollOut))
  const x =
    truckPosition.x +
    (contactX - truckPosition.x) * roll +
    (clearX - contactX) * push +
    (chapterExit.x - clearX) * progress ** 1.55
  const z = lane(x)
  const yaw = -Math.atan2(lane(x + 0.01) - lane(x - 0.01), 0.02)
  const y = groundHeight(x, z) - groundHeight(truckPosition.x, truckPosition.z)
  const forward = truckAccess.seat.x - truckPosition.x
  const side = truckAccess.seat.z - truckPosition.z
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const driver = {
    x: x + forward * cos + side * sin,
    y: y + truckAccess.seat.y,
    z: z - forward * sin + side * cos,
    yaw: Math.PI / 2 + yaw,
  }
  return {
    x,
    y,
    z,
    yaw,
    driver,
    barrierPush: push,
    headlights: elapsed >= 1.05,
    fade: smooth((x - (chapterExit.x - 5)) / 5),
    complete: progress === 1,
  }
}

export function chapterHandoff(
  frame: ReturnType<typeof departureFrame>,
  time: Pick<WorldTime, 'totalMinutes'>,
  pack: Inventory,
  truck: TruckRecovery,
) {
  return {
    chapter: 1,
    destination: 'Vila Nova',
    totalMinutes: time.totalMinutes,
    player: { ...frame.driver },
    inventory: {
      slots: Array.from({ length: pack.capacity }, (_, index) => {
        const stack = pack.slot(index)
        return stack ? { ...stack } : null
      }),
      shortcuts: Array.from({ length: quickSlots }, (_, index) => pack.quick(index)?.id ?? null),
      selectedShortcut: pack.selectedQuickSlot,
      equipped: pack.equipped ?? null,
    },
    truck: {
      x: frame.x,
      y: frame.y,
      z: frame.z,
      yaw: frame.yaw,
      batteryInstalled: truck.batteryInstalled,
      fueled: truck.fueled,
      engineRunning: truck.engineRunning,
    },
  }
}
