import { catalog, type ItemId } from './catalog.ts'
import { canEquip, type EquippedItem } from './equipment.ts'

export const inventoryColumns = 4
export const quickSlots = 4
export const pocketCapacity = 4
export const backpackCapacity = 12
export type Stack = Readonly<{ id: ItemId; quantity: number }>
export type InventorySnapshot = {
  slots: (Stack | null)[]
  shortcuts: (ItemId | null)[]
  selectedShortcut: number
  equipped: EquippedItem | null
}

function validQuantity(quantity: number) {
  return Number.isSafeInteger(quantity) && quantity > 0
}

export class Inventory {
  #slots: (Stack | undefined)[]
  #links: (ItemId | undefined)[] = Array(quickSlots).fill(undefined)
  #selected = 0
  #equipped?: EquippedItem

  constructor(capacity = backpackCapacity) {
    if (!validQuantity(capacity)) throw new RangeError('Capacidade inválida.')
    this.#slots = Array(capacity).fill(undefined)
  }

  get capacity() {
    return this.#slots.length
  }
  get occupied() {
    return this.#slots.reduce((count, stack) => count + Number(!!stack), 0)
  }
  get selectedQuickSlot() {
    return this.#selected
  }
  get equipped() {
    return this.#equipped
  }
  slot(index: number) {
    return this.validSlot(index) ? this.#slots[index] : undefined
  }
  quantity(id: ItemId) {
    return this.#slots.reduce((total, stack) => total + (stack?.id === id ? stack.quantity : 0), 0)
  }
  available(id: ItemId) {
    if (!Object.hasOwn(catalog, id)) return 0
    const max = catalog[id].maxStack
    return this.#slots.reduce(
      (total, stack) => total + (!stack ? max : stack.id === id ? max - stack.quantity : 0),
      0,
    )
  }

  add(id: ItemId, quantity: number) {
    if (!Object.hasOwn(catalog, id) || !validQuantity(quantity)) return null
    const max = catalog[id].maxStack
    let remaining = quantity
    for (const fillEmpty of [false, true]) {
      for (let i = 0; i < this.capacity && remaining > 0; i++) {
        const stack = this.#slots[i]
        if (fillEmpty ? !!stack : stack?.id !== id) continue
        const before = stack?.quantity ?? 0
        const added = Math.min(remaining, max - before)
        if (added) this.write(i, id, before + added)
        remaining -= added
      }
    }
    return { added: quantity - remaining, remaining }
  }

  remove(id: ItemId, quantity: number) {
    if (!Object.hasOwn(catalog, id) || !validQuantity(quantity)) return null
    let remaining = quantity
    for (let i = this.capacity - 1; i >= 0 && remaining > 0; i--) {
      const stack = this.#slots[i]
      if (stack?.id !== id) continue
      const removed = Math.min(stack.quantity, remaining)
      this.write(i, id, stack.quantity - removed)
      remaining -= removed
    }
    this.clearItemReferences(id)
    return { removed: quantity - remaining, remaining }
  }

  take(index: number, quantity: number) {
    const source = this.slot(index)
    if (!source || !validQuantity(quantity)) return 0
    const removed = Math.min(source.quantity, quantity)
    this.write(index, source.id, source.quantity - removed)
    this.clearItemReferences(source.id)
    return removed
  }

  transfer(index: number, target: Inventory, quantity = this.slot(index)?.quantity ?? 0) {
    const source = this.slot(index)
    if (!source || target === this || !validQuantity(quantity)) return 0
    const { added } = target.add(source.id, Math.min(quantity, source.quantity))!
    if (added) this.take(index, added)
    return added
  }

  replaceOne(from: ItemId, to: ItemId) {
    if (from === to || !Object.hasOwn(catalog, to)) return false
    const index = this.#slots.findIndex((stack) => stack?.id === from)
    const source = this.slot(index)
    if (!source) return false
    // Se não cabe antes da troca, a menor pilha unitária pode liberar um espaço.
    const slot = this.available(to)
      ? index
      : this.#slots.findIndex((stack) => stack?.id === from && stack.quantity === 1)
    if (slot < 0) return false
    this.take(slot, 1)
    this.add(to, 1)
    return true
  }

  replaceHeldOne(from: EquippedItem, to: EquippedItem) {
    const equipped = this.#equipped === from
    const linked = this.#links[this.#selected] === from
    if (!this.replaceOne(from, to)) return false
    if (equipped) {
      this.equip(to)
      if (linked) this.link(this.#selected, to)
    }
    return true
  }

  canExchange(inputs: readonly Stack[], output: Stack) {
    return this.exchangedSlots(inputs, output) !== undefined
  }

  exchange(inputs: readonly Stack[], output: Stack) {
    const slots = this.exchangedSlots(inputs, output)
    if (!slots) return false
    this.#slots = slots
    for (const { id } of inputs) this.clearItemReferences(id)
    return true
  }

  move(from: number, to: number) {
    const source = this.slot(from)
    if (!source || !this.validSlot(to) || from === to) return false
    const target = this.slot(to)
    if (target?.id === source.id) {
      const amount = Math.min(source.quantity, catalog[source.id].maxStack - target.quantity)
      if (!amount) return false
      this.write(from, source.id, source.quantity - amount)
      this.write(to, source.id, target.quantity + amount)
    } else {
      this.#slots[from] = target
      this.#slots[to] = source
    }
    return true
  }

  organize() {
    const stacks = this.#slots.filter((stack) => stack !== undefined)
    stacks.sort(
      (a, b) =>
        catalog[a.id].category.localeCompare(catalog[b.id].category) ||
        catalog[a.id].name.localeCompare(catalog[b.id].name, 'pt-BR'),
    )
    const ordered = new Inventory(this.capacity)
    for (const { id, quantity } of stacks) ordered.add(id, quantity)
    // O equipamento e os atalhos guardam IDs e não dependem da posição da pilha.
    this.#slots = ordered.#slots
  }

  split(from: number, to: number, quantity: number) {
    const source = this.slot(from)
    if (
      !source ||
      !this.validSlot(to) ||
      this.slot(to) ||
      !validQuantity(quantity) ||
      quantity >= source.quantity
    )
      return false
    this.write(from, source.id, source.quantity - quantity)
    this.write(to, source.id, quantity)
    return true
  }

  quick(index: number) {
    if (!this.validSlot(index, quickSlots)) return
    const id = this.#links[index]
    return id ? { id, quantity: this.quantity(id) } : undefined
  }
  link(index: number, id?: ItemId) {
    if (!this.validSlot(index, quickSlots) || (id !== undefined && !this.quantity(id))) return false
    this.#links[index] = id
    return true
  }
  selectQuick(index: number) {
    if (!this.validSlot(index, quickSlots) || index === this.#selected) return false
    this.#selected = index
    return true
  }
  equip(id?: ItemId) {
    if (id === this.#equipped || (id !== undefined && (!canEquip(id) || !this.quantity(id))))
      return false
    this.#equipped = id
    return true
  }
  equipQuick(index: number) {
    if (!this.validSlot(index, quickSlots)) return false
    const selected = this.selectQuick(index)
    const id = this.quick(index)?.id
    const item = id && canEquip(id) && (selected || this.#equipped !== id) ? id : undefined
    return this.equip(item) || selected
  }

  snapshot(): InventorySnapshot {
    return {
      slots: this.#slots.map((stack) => (stack ? { ...stack } : null)),
      shortcuts: this.#links.map((id) => id ?? null),
      selectedShortcut: this.#selected,
      equipped: this.#equipped ?? null,
    }
  }

  restore(snapshot: InventorySnapshot) {
    this.#slots = snapshot.slots.map((stack) => (stack ? { ...stack } : undefined))
    this.#links = snapshot.shortcuts.map((id) => id ?? undefined)
    this.#selected = snapshot.selectedShortcut
    this.#equipped = snapshot.equipped ?? undefined
  }

  expandTo(capacity: number) {
    if (!validQuantity(capacity) || capacity <= this.capacity) return false
    const previous = this.capacity
    this.#slots.length = capacity
    this.#slots.fill(undefined, previous)
    return true
  }

  reset(capacity = this.capacity) {
    if (!validQuantity(capacity)) throw new RangeError('Capacidade inválida.')
    this.#slots = Array(capacity).fill(undefined)
    this.#links.fill(undefined)
    this.#selected = 0
    this.#equipped = undefined
  }

  private validSlot(index: number, capacity = this.capacity) {
    return Number.isInteger(index) && index >= 0 && index < capacity
  }
  private exchangedSlots(inputs: readonly Stack[], output: Stack) {
    // Planeja em uma cópia para contar também o espaço liberado pelos materiais.
    const next = new Inventory(this.capacity)
    next.#slots = [...this.#slots]
    for (const { id, quantity } of inputs) if (next.remove(id, quantity)?.remaining !== 0) return
    if (next.add(output.id, output.quantity)?.remaining === 0) return next.#slots
  }
  private clearItemReferences(id: ItemId) {
    if (this.quantity(id) === 0) {
      for (let i = 0; i < quickSlots; i++) if (this.#links[i] === id) this.#links[i] = undefined
      if (this.#equipped === id) this.#equipped = undefined
    }
  }
  private write(index: number, id: ItemId, quantity: number) {
    this.#slots[index] = quantity ? Object.freeze({ id, quantity }) : undefined
  }
}
