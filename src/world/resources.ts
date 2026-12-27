import { catalog, isCampaignItem, type ItemId } from '../items/catalog.ts'
import { Inventory } from '../items/inventory.ts'
import { looseLayout, storageLayout, type StorageDefinition } from './resourceLayout.ts'
import type { ResourcePosition } from './traversal.ts'

export type Storage = StorageDefinition & { inventory: Inventory; discovered: boolean }
export type LooseResource = {
  id: string
  item: ItemId
  quantity: number
  position: ResourcePosition
}

export class WorldResources {
  readonly containers = new Map<string, Storage>()
  readonly loose = new Map<string, LooseResource>()
  private nextId = 0
  private readonly project: (point: { x: number; z: number }) => ResourcePosition

  constructor(project: (point: { x: number; z: number }) => ResourcePosition) {
    this.project = project
    for (const definition of storageLayout)
      this.containers.set(definition.id, {
        ...definition,
        inventory: new Inventory(definition.capacity),
        discovered: false,
      })
    this.reset()
  }

  reset(seed = 113, preserveCampaign = false) {
    let state = seed >>> 0
    for (const storage of this.containers.values()) {
      storage.discovered = false
      const { inventory, loot, campaignItem } = storage
      if (preserveCampaign) {
        for (let index = 0; index < inventory.capacity; index++) {
          const stack = inventory.slot(index)
          if (stack && !isCampaignItem(stack.id)) inventory.take(index, stack.quantity)
        }
      } else {
        inventory.reset()
      }
      for (const [item, min, max] of loot) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        const quantity = min + Math.floor((state / 2 ** 32) * (max - min + 1))
        if (quantity) inventory.add(item, quantity)
      }
      if (!preserveCampaign && campaignItem) inventory.add(campaignItem, 1)
    }
    if (preserveCampaign) {
      for (const [id, { item }] of this.loose) {
        if (!isCampaignItem(item)) this.loose.delete(id)
      }
    } else {
      this.loose.clear()
      this.nextId = 0
    }
    looseLayout.forEach(({ item, quantity, x, z }, index) => {
      const id = `resource-initial-${index}`
      this.loose.set(id, { id, item, quantity, position: this.project({ x, z }) })
    })
  }

  discover(id: string) {
    const storage = this.containers.get(id)
    if (storage) storage.discovered = true
    return storage
  }

  collect(id: string, pack: Inventory) {
    const resource = this.loose.get(id)
    if (!resource) return 0
    const { added } = pack.add(resource.item, resource.quantity)!
    resource.quantity -= added
    if (!resource.quantity) this.loose.delete(id)
    return added
  }

  place(item: ItemId, quantity: number, position: ResourcePosition) {
    if (!Object.hasOwn(catalog, item) || !Number.isSafeInteger(quantity) || quantity <= 0)
      return false
    for (const resource of this.loose.values()) {
      const point = resource.position
      if (
        resource.item === item &&
        point.level === position.level &&
        Math.abs(point.y - position.y) < 0.12 &&
        Math.hypot(point.x - position.x, point.z - position.z) < 0.34 &&
        Number.isSafeInteger(resource.quantity + quantity)
      ) {
        resource.quantity += quantity
        return true
      }
    }
    const id = `resource-dropped-${this.nextId++}`
    this.loose.set(id, { id, item, quantity, position: { ...position } })
    return true
  }

  discard(pack: Inventory, index: number, quantity: number, position?: ResourcePosition) {
    const stack = pack.slot(index)
    if (!position || !stack || !Number.isSafeInteger(quantity) || quantity <= 0) return 0
    const amount = Math.min(quantity, stack.quantity)
    if (!this.place(stack.id, amount, position)) return 0
    return pack.take(index, amount)
  }
}
