import { groundHeight } from './terrain.ts'
import { playerRadius } from './movement.ts'

export type Rock = { x: number; z: number; radius: number }
export const stepOffset = 0.27

// Os dois modelos de pedra expõem aproximadamente 45% do diâmetro acima do solo.
export function rockKind(rock: Rock) {
  const height = rock.radius * 0.9
  if (height <= 0.2) return 'decorative'
  return height <= stepOffset ? 'walkable' : 'solid'
}

export function walkHeight(x: number, z: number, steps: Rock[]) {
  const ground = groundHeight(x, z)
  let lift = 0
  for (const rock of steps) {
    const reach = rock.radius + playerRadius
    const dx = x - rock.x,
      dz = z - rock.z
    if (dx * dx + dz * dz >= reach * reach) continue
    // A passada começa na borda do pé. Apoios sobrepostos nunca somam alturas.
    const t = Math.min(1, (reach - Math.hypot(dx, dz)) / (reach - rock.radius * 0.35))
    lift = Math.max(lift, rock.radius * 0.9 * t * t * (3 - 2 * t))
  }
  return ground + Math.min(lift, stepOffset)
}
