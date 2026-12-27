import {
  bunker,
  bunkerFloor,
  container,
  crates,
  mapBounds,
  playgroundSlide,
  slideExit,
  slideLadder,
  watchtower,
  workshop,
  workshopFloor,
} from './layout.ts'
import { move, playerRadius, walkSpeed, type Obstacle } from './movement.ts'
import { walkHeight, type Rock } from './surfaces.ts'
import { groundHeight } from './terrain.ts'
import {
  crateTop,
  crateWidth,
  ladderPose,
  slidePose,
  vaultPose,
  type ContactPose,
} from './contacts.ts'
import {
  houseSupport,
  roomWalls,
  towerCabin,
  towerChair,
  towerLocker,
  towerTable,
} from './roomLayout.ts'

type Point = { x: number; z: number }
type Feet = Point & { y: number }
export type Overhead = Point & {
  width: number
  depth: number
  bottom: number
  manualCrouch?: boolean
}
const standingHeight = 1.8
const crouchedHeight = 1.22
const tower = { ...watchtower, width: 4.4, depth: 4.2 }
const cabinWalls = roomWalls(towerCabin)
export const platforms = {
  tower: {
    ...tower,
    y: 3.255,
    solids: [
      cabinWalls.left,
      cabinWalls.right,
      cabinWalls.back,
      ...cabinWalls.front,
      towerChair,
      towerLocker,
      towerTable,
    ] as Obstacle[],
  },
  container: { ...container, y: 1.927, solids: [] as Obstacle[] },
}
type Platform = keyof typeof platforms
export type ResourcePosition = Feet & { level?: Platform }
export const ladders = {
  tower: {
    bottom: { x: tower.x + 2.64, z: tower.z - 0.48 },
    top: { x: tower.x + 1.8, z: tower.z - 0.48 },
    yaw: -Math.PI / 2,
  },
  container: {
    bottom: { x: container.x, z: container.z - container.depth / 2 - 0.48 },
    top: { x: container.x, z: container.z - container.depth / 2 + 0.4 },
    yaw: 0,
  },
}
export const vaultCrate = crates.find(({ id }) => id === 'crate-road')!
export const barrier = { x: 3.2, z: -3.65, width: 0.12, top: 1.02 }
function endpoints(center: Point, distance: number) {
  return [-1, 1].map((side) => ({ x: center.x + side * distance, z: center.z }))
}
export const vaults = {
  'crate-road': { ends: endpoints(vaultCrate, 0.88), width: crateWidth, top: crateTop },
  barrier: { ends: endpoints(barrier, 0.62), width: barrier.width, top: barrier.top },
}
type Vault = keyof typeof vaults
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
function rectangleGap(point: Point, box: Extract<Obstacle, { width: number }>) {
  const dx = Math.max(0, Math.abs(point.x - box.x) - box.width / 2)
  const dz = Math.max(0, Math.abs(point.z - box.z) - box.depth / 2)
  return Math.hypot(dx, dz)
}

function free(point: Point, obstacles: Obstacle[], radius = playerRadius) {
  if (
    point.x < mapBounds.minX + radius ||
    point.x > mapBounds.maxX - radius ||
    point.z < mapBounds.minZ + radius ||
    point.z > mapBounds.maxZ - radius
  )
    return false
  return obstacles.every((o) => {
    if ('radius' in o) return distance(point, o) >= radius + o.radius
    return rectangleGap(point, o) >= radius
  })
}

type Passage =
  | { kind: 'climb'; id: Platform; progress: number; yaw: number }
  | { kind: 'vault'; id: Vault; end: number; progress: number; yaw: number }
  | { kind: 'slide'; progress: number; yaw: number; cheer?: number }

export class Traversal {
  platform?: Platform
  passage?: Passage
  pose?: ContactPose
  crouched = false
  readonly towerSolids = [...platforms.tower.solids]
  private aligning = false
  private obstacles: Obstacle[]
  private steps: Rock[]
  private overhead: Overhead[]

  constructor(obstacles: Obstacle[], steps: Rock[], overhead: Overhead[] = []) {
    this.obstacles = obstacles
    this.steps = steps
    this.overhead = overhead
  }

  reset() {
    this.platform = this.passage = undefined
    this.pose = undefined
    this.aligning = false
    this.crouched = false
  }

  private onContainerFloor(p: Point) {
    return (
      Math.abs(p.x - container.x) < container.width / 2 &&
      Math.abs(p.z - container.z) < container.depth / 2
    )
  }

  groundY(p: Point) {
    return this.indoorSupport(p) ?? walkHeight(p.x, p.z, this.steps)
  }

  canWalkGround(from: Point, to: Point) {
    if (this.platform || this.passage || !free(to, this.obstacles)) return false
    const gap = distance(from, to)
    if (gap < 1e-6) return true
    const sample = { x: from.x, y: this.groundY(from), z: from.z }
    this.walkGround(sample, { x: (to.x - from.x) / gap, z: (to.z - from.z) / gap }, gap / walkSpeed)
    return distance(sample, to) < 1e-5
  }

  ducking(p: Feet) {
    if (this.crouched) return 1
    let duck = 0
    for (const ceiling of this.overhead) {
      if (ceiling.manualCrouch || p.y >= ceiling.bottom) continue
      const insideWidth = ceiling.width / 2 - Math.abs(p.x - ceiling.x)
      if (insideWidth <= 0) continue
      // A cabeça e a mochila ultrapassam o círculo dos pés durante a passada.
      const gap = Math.max(0, Math.abs(p.z - ceiling.z) - ceiling.depth / 2)
      const t = clamp(
        Math.min(insideWidth / playerRadius, (playerRadius + 0.25 - gap) / 0.19),
        0,
        1,
      )
      const clearance = ceiling.bottom - p.y
      const needed = clamp((standingHeight - clearance) / (standingHeight - crouchedHeight), 0, 1)
      duck = Math.max(duck, needed * t * t * (3 - 2 * t))
    }
    return duck
  }

  toggleCrouch(p: Feet) {
    if (this.passage) return false
    if (
      this.crouched &&
      this.overhead.some(
        (ceiling) =>
          ceiling.manualCrouch &&
          p.y < ceiling.bottom &&
          ceiling.bottom - p.y < standingHeight &&
          rectangleGap(p, ceiling) < playerRadius,
      )
    )
      return false
    this.crouched = !this.crouched
    return true
  }

  private walkGround(p: Feet, direction: Point, dt: number) {
    const nearby = this.overhead.filter(
      (ceiling) => rectangleGap(p, ceiling) <= playerRadius + walkSpeed * dt,
    )
    if (!nearby.length) {
      move(p, direction, dt, this.obstacles)
      p.y = this.groundY(p)
      return
    }
    // Amostra o piso no trecho percorrido, inclusive sob obstáculos em desníveis.
    const count = Math.max(1, Math.ceil((walkSpeed * dt) / 0.025))
    const sample = { x: p.x, y: p.y, z: p.z }
    for (let step = 0; step < count; step++) {
      move(sample, direction, dt / count, this.obstacles)
      sample.y = this.groundY(sample)
      if (
        nearby.some(
          (ceiling) =>
            rectangleGap(sample, ceiling) < playerRadius &&
            ceiling.bottom - sample.y <
              (ceiling.manualCrouch && !this.crouched ? standingHeight : crouchedHeight),
        )
      )
        break
      p.x = sample.x
      p.y = sample.y
      p.z = sample.z
    }
  }

  private indoorSupport(p: Point) {
    if (
      Math.abs(p.x - bunker.x) <= bunker.width / 2 &&
      Math.abs(p.z - bunker.z) <= bunker.depth / 2
    )
      return bunkerFloor
    if (
      Math.abs(p.x - workshop.x) <= workshop.width / 2 &&
      Math.abs(p.z - workshop.z) <= workshop.depth / 2
    )
      return workshopFloor
    return this.onContainerFloor(p) ? 0.02 : houseSupport(p)
  }

  resourcePosition({ x, z }: Point): ResourcePosition {
    const level = this.platform
    const y = level ? platforms[level].y : (this.indoorSupport({ x, z }) ?? groundHeight(x, z))
    return level ? { x, y, z, level } : { x, y, z }
  }

  canReachResource(from: Point, to: ResourcePosition) {
    if (this.passage || this.platform !== to.level) return false
    const deck = this.platform && platforms[this.platform]
    const solids =
      this.platform === 'tower' ? this.towerSolids : deck ? deck.solids : this.obstacles
    const samples = Math.ceil(distance(from, to) / 0.05)
    for (let i = 1; i <= samples; i++) {
      const t = i / samples
      const point = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }
      if (!free(point, solids, 0.12)) return false
    }
    return true
  }

  dropPosition(from: Point, yaw: number) {
    if (this.passage) return
    const deck = this.platform && platforms[this.platform]
    const solids =
      this.platform === 'tower' ? this.towerSolids : deck ? deck.solids : this.obstacles
    const clearance = 0.25
    const height = this.resourcePosition(from).y
    for (const radius of [0.63, 0.43, 0.32]) {
      for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
        const angle = yaw + (offset * Math.PI) / 4
        const x = from.x + Math.sin(angle) * radius
        const z = from.z + Math.cos(angle) * radius
        if (
          deck &&
          (Math.abs(x - deck.x) > deck.width / 2 - clearance ||
            Math.abs(z - deck.z) > deck.depth / 2 - clearance)
        )
          continue
        if (
          !deck &&
          this.steps.some((rock) => Math.hypot(x - rock.x, z - rock.z) < rock.radius + clearance)
        )
          continue
        const point = this.resourcePosition({ x, z })
        if (
          Math.abs(point.y - height) < 0.23 &&
          free(point, solids, clearance) &&
          this.canReachResource(from, point)
        )
          return point
      }
    }
  }

  startClimb(id: Platform) {
    if (
      this.passage ||
      (this.platform && this.platform !== id) ||
      !free(ladders[id].bottom, this.obstacles)
    )
      return
    this.passage = { kind: 'climb', id, progress: this.platform ? 1 : 0, yaw: ladders[id].yaw }
    this.aligning = true
  }

  startVault(end: number, id: Vault) {
    if (this.passage || this.platform || !vaults[id].ends.every((p) => free(p, this.obstacles)))
      return 'Destino bloqueado.'
    this.passage = {
      kind: 'vault',
      id,
      end,
      progress: 0,
      yaw: end === 0 ? Math.PI / 2 : -Math.PI / 2,
    }
    this.aligning = true
  }

  startSlide() {
    if (this.passage || this.platform || !free(slideExit, this.obstacles))
      return 'A saída do escorregador está bloqueada.'
    this.crouched = false
    this.passage = { kind: 'slide', progress: 0, yaw: Math.PI }
  }

  private walk(p: Feet, direction: Point, dt: number) {
    if (!this.platform) {
      return this.walkGround(p, direction, dt)
    }
    const deck = platforms[this.platform]
    move(p, direction, dt, this.platform === 'tower' ? this.towerSolids : deck.solids)
    const w = deck.width / 2 - playerRadius,
      d = deck.depth / 2 - playerRadius
    p.x = clamp(p.x, deck.x - w, deck.x + w)
    p.z = clamp(p.z, deck.z - d, deck.z + d)
    p.y = deck.y
  }

  approach(p: Feet, target: Point, seconds: number) {
    const gap = distance(p, target)
    if (gap < 1e-5) return 'arrived'
    if (this.passage) return 'blocked'
    const direction = { x: (target.x - p.x) / gap, z: (target.z - p.z) / gap }
    const probe = { x: p.x, y: p.y, z: p.z }
    this.walk(probe, direction, gap / walkSpeed)
    if (distance(probe, target) > 1e-5) return 'blocked'
    this.walk(p, direction, Math.min(seconds * 0.67, gap / walkSpeed))
    return distance(p, target) < 1e-5 ? 'arrived' : 'walking'
  }

  update(p: Feet, direction: Point, dt: number, yaw = this.passage?.yaw) {
    const action = this.passage
    this.pose = undefined
    if (!action) return this.walk(p, direction, dt)
    if (action.kind === 'slide') {
      if (action.cheer !== undefined) {
        action.cheer = Math.min(1, action.cheer + dt / 1.5)
        if (action.cheer === 1) this.passage = undefined
        return
      }
      const climbSeconds = 2.15
      const slideSeconds = 1.45
      action.progress = Math.min(climbSeconds + slideSeconds, action.progress + dt)
      const { deckZ, x, height, run, drop } = playgroundSlide
      const deck = groundHeight(x, deckZ) + height + 0.04
      const top = slideLadder.z - deckZ
      this.pose =
        action.progress <= climbSeconds
          ? ladderPose(
              'slide',
              action.progress / climbSeconds,
              this.groundY(slideLadder),
              deck,
              top - 0.15,
            )
          : slidePose(
              (action.progress - climbSeconds) / slideSeconds,
              top,
              deck,
              run,
              drop,
              slideLadder.z - slideExit.z,
              this.groundY(slideExit),
            )
      p.x = x
      p.z = slideLadder.z - this.pose.root.forward
      p.y = this.pose.root.y
      if (action.progress === climbSeconds + slideSeconds) action.cheer = 0
      return
    }
    const climbing = action.kind === 'climb'
    const { bottom, top } = climbing
      ? ladders[action.id]
      : { bottom: vaults[action.id].ends[action.end], top: vaults[action.id].ends[1 - action.end] }
    if (this.aligning) {
      const target = this.platform ? top : bottom
      const gap = distance(p, target)
      if (gap > 0.00001) {
        this.walk(
          p,
          { x: (target.x - p.x) / gap, z: (target.z - p.z) / gap },
          Math.min(dt, gap / walkSpeed),
        )
        // Uma aproximação obstruída não pode teletransportar o jogador.
        if (dt > 0 && distance(p, target) >= gap - 1e-9) this.passage = undefined
        return
      }
      if (yaw !== undefined && Math.cos(action.yaw - yaw) < 0.999) return
      this.aligning = false
    }
    if (climbing) {
      const deck = platforms[action.id]
      const axis = (direction.z - direction.x) / Math.SQRT2
      action.progress = clamp(action.progress + (axis * dt * 1.25) / (deck.y + 0.8), 0, 1)
      this.pose = ladderPose(
        action.id,
        action.progress,
        this.groundY(bottom),
        deck.y,
        distance(bottom, top),
      )
      if ((action.progress === 0 && axis < 0) || (action.progress === 1 && axis > 0)) {
        this.platform = action.progress === 1 ? action.id : undefined
        this.passage = undefined
      }
    } else {
      const obstacle = vaults[action.id]
      action.progress = Math.min(1, action.progress + dt / (0.84 + obstacle.width * 0.26))
      this.pose = vaultPose(
        action.progress,
        this.groundY(bottom),
        this.groundY(top),
        distance(bottom, top),
        obstacle,
        action.end === 0 ? 1 : -1,
      )
      if (action.progress === 1) this.passage = undefined
    }
    const fraction = this.pose.root.forward / distance(bottom, top)
    p.x = bottom.x + (top.x - bottom.x) * fraction
    p.z = bottom.z + (top.z - bottom.z) * fraction
    p.y = this.pose.root.y
  }
}
