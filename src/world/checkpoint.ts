import type { createWorldActions } from './actions.ts'
import { chapterFacts } from './chapterProgress.ts'
import { fieldNotes } from './fieldNotes.ts'
import { looseLayout, storageLayout } from './resourceLayout.ts'
import { houseBoards } from './roomLayout.ts'
import { mapBounds } from './layout.ts'
import { platforms } from './traversal.ts'
import { catalog, type ItemId } from '../items/catalog.ts'
import { canEquip } from '../items/equipment.ts'
import { quickSlots, type InventorySnapshot } from '../items/inventory.ts'

const key = 'lastdawn-checkpoint'
const version = 1

export type Checkpoint = {
  player: {
    x: number
    y: number
    z: number
    yaw: number
    level: keyof typeof platforms | null
    crouched: boolean
  }
  totalMinutes: number
  inventory: InventorySnapshot
  world: ReturnType<ReturnType<typeof createWorldActions>['checkpoint']>
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function numberBetween(value: unknown, low: number, high: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high
}

function integerBetween(value: unknown, low: number, high: number): value is number {
  return numberBetween(value, low, high) && Number.isSafeInteger(value)
}

function itemId(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.hasOwn(catalog, value)
}

function inventory(value: unknown, capacity: number): value is InventorySnapshot {
  if (
    !record(value) ||
    !Array.isArray(value.slots) ||
    value.slots.length !== capacity ||
    !Array.isArray(value.shortcuts) ||
    value.shortcuts.length !== quickSlots ||
    !integerBetween(value.selectedShortcut, 0, quickSlots - 1)
  )
    return false
  const items = new Set<ItemId>()
  for (const stack of value.slots) {
    if (stack === null) continue
    if (
      !record(stack) ||
      !itemId(stack.id) ||
      !integerBetween(stack.quantity, 1, catalog[stack.id].maxStack)
    )
      return false
    items.add(stack.id)
  }
  return (
    value.shortcuts.every((id) => id === null || items.has(id)) &&
    (value.equipped === null ||
      (itemId(value.equipped) && items.has(value.equipped) && canEquip(value.equipped)))
  )
}

function position(
  value: unknown,
): value is { x: number; y: number; z: number; level?: keyof typeof platforms | null } {
  if (
    !record(value) ||
    !numberBetween(value.x, mapBounds.minX, mapBounds.maxX) ||
    !numberBetween(value.z, mapBounds.minZ, mapBounds.maxZ) ||
    !numberBetween(value.y, -1, 5)
  )
    return false
  if (value.level == null) return true
  if (value.level !== 'tower' && value.level !== 'container') return false
  const deck = platforms[value.level]
  return (
    Math.abs(value.x - deck.x) <= deck.width / 2 &&
    Math.abs(value.z - deck.z) <= deck.depth / 2 &&
    Math.abs(value.y - deck.y) < 0.01
  )
}

function containsOnly(value: unknown, allowed: readonly string[]) {
  return (
    Array.isArray(value) &&
    value.length <= allowed.length &&
    new Set(value).size === value.length &&
    value.every((entry) => allowed.includes(entry))
  )
}

function resourceId(value: unknown) {
  if (typeof value !== 'string') return false
  if (looseLayout.some((_, index) => value === `resource-initial-${index}`)) return true
  return /^resource-dropped-(0|[1-9]\d{0,8})$/.test(value)
}

function validWorld(value: unknown) {
  if (!record(value)) return false
  const { chapter, doors, truck, resources, survival } = value
  if (
    !record(chapter) ||
    !containsOnly(chapter.facts, chapterFacts) ||
    !containsOnly(
      chapter.notes,
      fieldNotes.map(({ id }) => id),
    ) ||
    !record(truck) ||
    typeof truck.batteryInstalled !== 'boolean' ||
    typeof truck.fueled !== 'boolean' ||
    !record(survival) ||
    !numberBetween(survival.hydration, 0, 100) ||
    !numberBetween(survival.energy, 0, 100) ||
    !numberBetween(survival.fireSeconds, 0, 45) ||
    typeof value.houseLocked !== 'boolean' ||
    typeof value.containerLocked !== 'boolean' ||
    !integerBetween(value.boardsRemoved, 0, houseBoards.length) ||
    (!value.houseLocked && value.boardsRemoved !== houseBoards.length) ||
    !Array.isArray(doors) ||
    doors.length !== 3
  )
    return false
  if (
    !['container', 'tower-access', 'house-entry'].every((id) =>
      doors.some(
        (door) =>
          record(door) &&
          id === door.id &&
          typeof door.open === 'boolean' &&
          !(
            door.open &&
            ((id === 'house-entry' && value.houseLocked) ||
              (id === 'container' && value.containerLocked))
          ),
      ),
    )
  )
    return false
  if (
    !record(resources) ||
    !Array.isArray(resources.containers) ||
    resources.containers.length !== storageLayout.length ||
    !Array.isArray(resources.loose)
  )
    return false
  const containers: unknown[] = resources.containers
  if (
    !storageLayout.every(({ id, capacity }) =>
      containers.some(
        (entry) =>
          record(entry) &&
          entry.id === id &&
          typeof entry.discovered === 'boolean' &&
          inventory(entry.inventory, capacity),
      ),
    )
  )
    return false
  const ids = new Set<unknown>()
  for (const loose of resources.loose) {
    if (
      !record(loose) ||
      !resourceId(loose.id) ||
      ids.has(loose.id) ||
      !itemId(loose.item) ||
      !integerBetween(loose.quantity, 1, Number.MAX_SAFE_INTEGER) ||
      !position(loose.position) ||
      loose.position.level === null
    )
      return false
    ids.add(loose.id)
  }
  return true
}

function validCheckpoint(value: unknown, capacity: number): value is Checkpoint {
  if (!record(value) || !record(value.player)) return false
  const player = value.player
  return (
    numberBetween(player.yaw, -Math.PI, Math.PI) &&
    typeof player.crouched === 'boolean' &&
    player.level !== undefined &&
    position(player) &&
    integerBetween(value.totalMinutes, 0, Number.MAX_SAFE_INTEGER) &&
    inventory(value.inventory, capacity) &&
    validWorld(value.world)
  )
}

export function readCheckpoint(storage: Pick<Storage, 'getItem'>, capacity: number) {
  try {
    const raw = storage.getItem(key)
    if (raw === null) return {}
    const parsed: unknown = JSON.parse(raw)
    if (record(parsed) && parsed.version === version && validCheckpoint(parsed.state, capacity))
      return { state: parsed.state }
  } catch {
    // Um save incompleto ou armazenamento indisponível não bloqueia o menu.
  }
  return { error: 'Não foi possível ler a partida salva.' }
}

export function writeCheckpoint(storage: Pick<Storage, 'setItem'>, state: Checkpoint) {
  // Só substitui o slot após validar e serializar um retrato completo.
  try {
    if (!validCheckpoint(state, state.inventory.slots.length)) return false
    storage.setItem(key, JSON.stringify({ version, state }))
    return true
  } catch {
    return false
  }
}
