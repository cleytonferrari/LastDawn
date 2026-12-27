import {
  asphaltHalfWidth,
  container,
  pathDistance,
  roadZ,
  shoreDistance,
  shoulderHalfWidth,
} from '../world/layout.ts'
import type { Rock } from '../world/surfaces.ts'
import { houseFloor, houseSupport } from '../world/roomLayout.ts'

export type Surface = 'grass' | 'dirt' | 'asphalt' | 'wood' | 'metal' | 'stone'
export type Point = { x: number; y: number; z: number }

export function surfaceAt(
  p: Point,
  platform: 'tower' | 'container' | undefined,
  rocks: Rock[],
): Surface {
  if (platform) return platform === 'tower' ? 'wood' : 'metal'
  const house = houseSupport(p)
  if (house !== undefined) return house === houseFloor ? 'wood' : 'stone'
  if (
    Math.abs(p.x - container.x) < container.width / 2 &&
    Math.abs(p.z - container.z) < container.depth / 2
  )
    return 'metal'
  if (rocks.some((rock) => Math.hypot(p.x - rock.x, p.z - rock.z) < rock.radius)) return 'stone'
  const road = Math.abs(p.z - roadZ)
  if (road <= asphaltHalfWidth) return 'asphalt'
  if (road <= shoulderHalfWidth || pathDistance(p.x, p.z) < 0.5 || shoreDistance(p.x, p.z) < 0.6)
    return 'dirt'
  return 'grass'
}

export function daylight(hour: number) {
  const h = ((hour % 24) + 24) % 24
  if (h < 5 || h >= 20) return 0
  if (h < 8) return (h - 5) / 3
  if (h < 17) return 1
  return (20 - h) / 3
}

export function spatial(source: Point, listener: Point) {
  const dx = source.x - listener.x
  const dz = source.z - listener.z
  const distance = Math.hypot(dx, source.y - listener.y, dz)
  return {
    gain: 1 / (1 + distance * 0.3),
    pan: Math.max(-1, Math.min(1, (dx - dz) / (Math.SQRT2 * 5))),
  }
}
