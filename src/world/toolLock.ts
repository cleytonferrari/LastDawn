import type { EquippedItem } from '../items/equipment.ts'

export class ToolLock {
  readonly tool: EquippedItem
  private secured = true

  constructor(tool: EquippedItem) {
    this.tool = tool
  }

  get locked() {
    return this.secured
  }

  canUnlock(equipped?: EquippedItem) {
    return this.secured && equipped === this.tool
  }

  unlock(equipped?: EquippedItem) {
    if (!this.canUnlock(equipped)) return false
    this.secured = false
    return true
  }

  reset() {
    this.secured = true
  }
}
