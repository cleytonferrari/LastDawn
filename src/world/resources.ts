import { catalog, isCampaignItem, type ItemId } from '../items/catalog.ts'
import { Inventory } from '../items/inventory.ts'
import { looseLayout, storageLayout, type StorageDefinition } from './resourceLayout.ts'
import {
  campsite,
  cave,
  container,
  fuelStation,
  house,
  lake,
  roadZ,
  truckPosition,
  workshop,
  wreck,
} from './layout.ts'
import type { ResourcePosition } from './traversal.ts'

export type Storage = StorageDefinition & { inventory: Inventory; discovered: boolean }
export type LooseResource = {
  id: string
  item: ItemId
  quantity: number
  position: ResourcePosition
}

function groundLocation({ x, z, level }: ResourcePosition) {
  if (level === 'tower') return 'no piso do posto de vigia'
  if (level === 'container') return 'no teto do contêiner'
  const landmarks = [
    { ...house, name: 'da casa' },
    { ...container, name: 'do contêiner' },
    { ...truckPosition, name: 'da caminhonete' },
    { ...lake[0], name: 'do lago' },
    { ...cave, name: 'da caverna' },
    { ...workshop, name: 'do galpão' },
    { ...campsite, name: 'do acampamento' },
    { ...wreck, name: 'do veículo sucateado' },
    { ...fuelStation, name: 'do posto de combustível' },
  ]
  const distance = (point: { x: number; z: number }) => Math.hypot(point.x - x, point.z - z)
  const nearest = landmarks.reduce((a, b) => (distance(a) <= distance(b) ? a : b))
  if (distance(nearest) < 2.4) return `no chão perto ${nearest.name}`
  const facing = z > roadZ ? 'ao norte' : 'ao sul'
  return `no chão, ${facing} da estrada, ${x < truckPosition.x ? 'a oeste' : 'a leste'} da caminhonete`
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

  snapshot() {
    return {
      containers: [...this.containers.values()].map(({ id, discovered, inventory }) => ({
        id,
        discovered,
        inventory: inventory.snapshot(),
      })),
      loose: [...this.loose.values()].map((resource) => ({
        ...resource,
        position: { ...resource.position },
      })),
    }
  }

  restore(snapshot: ReturnType<WorldResources['snapshot']>) {
    for (const { id, discovered, inventory } of snapshot.containers) {
      const storage = this.containers.get(id)!
      storage.discovered = discovered
      storage.inventory.restore(inventory)
    }
    this.loose.clear()
    this.nextId = 0
    for (const resource of snapshot.loose) {
      this.loose.set(resource.id, { ...resource, position: { ...resource.position } })
      if (resource.id.startsWith('resource-dropped-'))
        this.nextId = Math.max(
          this.nextId,
          Number(resource.id.slice('resource-dropped-'.length)) + 1,
        )
    }
  }

  locate(item: ItemId) {
    for (const storage of this.containers.values()) {
      if (!storage.inventory.quantity(item)) continue
      if (storage.id === 'container-storage') return 'na prateleira do contêiner'
      if (storage.id === 'truck-storage') return 'na caçamba da caminhonete'
      if (storage.id === 'tower-key-tray') return 'na bandeja da cabine do posto de vigia'
      const crate =
        storage.id === 'crate-road'
          ? 'da trilha'
          : storage.id === 'crate-west'
            ? 'a oeste'
            : 'a leste'
      if (storage.id.startsWith('crate-'))
        return `na caixa de madeira ${crate}, perto do posto de vigia`
      return `no recipiente “${storage.name}”`
    }
    for (const resource of this.loose.values()) {
      if (resource.item === item) return groundLocation(resource.position)
    }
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
