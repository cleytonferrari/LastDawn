import type { AudioManager } from '../audio/manager.ts'
import { catalog, categories } from '../items/catalog.ts'
import { inventoryColumns, type Inventory } from '../items/inventory.ts'
import type { Storage } from '../world/resources.ts'
import type { InventoryCommand } from './inventory.ts'
import { drawSlot, iconUrl } from './itemSlots.ts'
import { bindQuantity } from './quantity.ts'

type Side = 0 | 1
type Selection = { side: Side; index: number }
const other = (side: Side): Side => (side === 0 ? 1 : 0)

export function bindTransfer(pack: Inventory, audio: AudioManager, packChanged: () => void) {
  const root = document.querySelector<HTMLElement>('#transfer')!
  const closeButton = root.querySelector<HTMLButtonElement>('.pack-close')!
  const grids = [
    root.querySelector<HTMLElement>('#storage-grid')!,
    root.querySelector<HTMLElement>('#transfer-grid')!,
  ]
  const capacities = [
    root.querySelector('#storage-capacity')!,
    root.querySelector('#transfer-capacity')!,
  ]
  const title = root.querySelector('#storage-name')!
  const message = root.querySelector('#transfer-message')!
  const name = root.querySelector('#transfer-item')!
  const description = root.querySelector('#transfer-description')!
  const preview = root.querySelector<HTMLImageElement>('#transfer-preview')!
  const actions = Array.from(root.querySelectorAll<HTMLButtonElement>('#transfer-actions button'))
  const amount = bindQuantity(root.querySelector('.transfer-pack')!)
  const slots: [HTMLButtonElement[], HTMLButtonElement[]] = [[], []]
  const lastIndex = [0, 0]
  let storage: Storage | undefined
  let selected: Selection = { side: 0, index: 0 }
  let dragging: Selection | undefined
  let noticeTimer: number | undefined
  const inventory = (side: Side) => (side === 0 ? storage!.inventory : pack)
  const currentSlot = () => slots[selected.side][selected.index]
  const play = (
    effect: 'pack-confirm' | 'pack-invalid' | 'pack-focus' | 'pack-open' | 'pack-close',
  ) => audio.play(effect, 'interface')

  function report(text: string, success: boolean) {
    message.textContent = text
    message.classList.toggle('pack-error', !success)
    window.clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => (message.textContent = ''), 2600)
    play(success ? 'pack-confirm' : 'pack-invalid')
  }

  function details() {
    const stack = inventory(selected.side).slot(selected.index)
    const item = stack && catalog[stack.id]
    name.textContent = item?.name ?? 'Espaço vazio'
    description.textContent =
      stack && item
        ? `${categories[item.category]} · ${stack.quantity} de ${item.maxStack} nesta pilha. ${item.description}`
        : 'Selecione uma pilha de um dos inventários.'
    preview.hidden = !stack
    if (stack) preview.src = iconUrl(stack)
    for (const side of [0, 1] as const)
      slots[side].forEach((button, index) =>
        button.setAttribute(
          'aria-pressed',
          String(side === selected.side && index === selected.index),
        ),
      )
    for (const button of actions.slice(0, 2)) button.setAttribute('aria-disabled', String(!stack))
  }

  function refresh() {
    for (const side of [0, 1] as const) {
      const bag = inventory(side)
      capacities[side].textContent =
        `${bag.occupied} / ${bag.capacity} ocupados · ${bag.capacity - bag.occupied} livres`
      slots[side].forEach((button, index) =>
        drawSlot(
          button,
          bag.slot(index),
          `${side === 0 ? 'Recipiente' : 'Mochila'}, espaço ${index + 1}`,
          index,
        ),
      )
    }
    details()
    packChanged()
  }

  function transfer(source: Selection, quantity?: number) {
    const from = inventory(source.side)
    const stack = from.slot(source.index)
    if (!stack) {
      report('Selecione uma pilha.', false)
      return
    }
    const requested = quantity ?? stack.quantity
    const moved = from.transfer(source.index, inventory(other(source.side)), requested)
    const full = source.side === 0 ? 'Mochila cheia' : 'Recipiente cheio'
    const change = `${catalog[stack.id].name} ${source.side === 0 ? '+' : '−'}${moved}`
    refresh()
    report(moved === requested ? change : moved ? `${change} · ${full}` : full, !!moved)
  }

  function collectAll() {
    amount.close(true)
    const from = inventory(0)
    if (!from.occupied) {
      report('Recipiente vazio', false)
      return
    }
    const collected: string[] = []
    for (let index = 0; index < from.capacity; index++) {
      const stack = from.slot(index)
      if (!stack) continue
      const moved = from.transfer(index, pack)
      if (moved) collected.push(`${catalog[stack.id].name} +${moved}`)
    }
    if (from.occupied) collected.push('Mochila cheia')
    refresh()
    report(collected.join(' · '), collected[0] !== 'Mochila cheia')
  }

  function buildSlots(side: Side) {
    const grid = grids[side]
    grid.replaceChildren()
    slots[side] = Array.from({ length: inventory(side).capacity }, (_, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'pack-slot'
      button.onfocus = () => {
        selected = { side, index }
        lastIndex[side] = index
        details()
      }
      button.onclick = () => {
        amount.close()
        button.focus()
      }
      button.ondragstart = (event) => {
        if (!inventory(side).slot(index) || !event.dataTransfer) return
        amount.close()
        dragging = { side, index }
        event.dataTransfer.setData('text/plain', String(index))
        event.dataTransfer.effectAllowed = 'move'
      }
      button.ondragend = () => (dragging = undefined)
      grid.append(button)
      return button
    })
    grid.ondragover = (event) => {
      if (dragging) event.preventDefault()
    }
    grid.ondrop = (event) => {
      const source = dragging
      if (!source) return
      event.preventDefault()
      dragging = undefined
      if (source.side !== side) transfer(source)
      else {
        const index = slots[side].indexOf((event.target as HTMLElement).closest('button')!)
        if (inventory(side).move(source.index, index)) {
          refresh()
          report('Pilhas reorganizadas.', true)
        }
      }
    }
  }

  actions[0].onclick = () => {
    amount.close()
    transfer(selected)
  }
  actions[1].onclick = () => {
    const source = selected
    const stack = inventory(source.side).slot(source.index)
    if (stack) amount.open(stack.quantity, (quantity) => transfer(source, quantity))
    else report('Selecione uma pilha.', false)
  }
  actions[2].onclick = collectAll

  function switchSide(side: Side) {
    amount.close()
    slots[side][lastIndex[side]].focus()
    play('pack-focus')
  }

  function command(key: InventoryCommand) {
    if (amount.command(key)) return true
    const active = document.activeElement as HTMLButtonElement
    const action = actions.indexOf(active)
    const { side, index } = selected
    if (key === 'back') {
      if (action < 0) return false
      currentSlot().focus()
      return true
    }
    if (key === 'confirm') {
      if (active === closeButton || action >= 0) active.click()
      else actions[0].focus()
      return true
    }
    let target = active
    if (action >= 0) {
      if (key === 'previous') target = currentSlot()
      if (key === 'right' || key === 'next') target = actions[action + 1] ?? active
      if (key === 'left') target = actions[action - 1] ?? currentSlot()
    } else if (active === closeButton) target = currentSlot()
    else if (key === 'previous') target = slots[side][index - inventoryColumns] ?? closeButton
    else if (key === 'next') target = slots[side][index + inventoryColumns] ?? actions[0]
    else {
      const step = key === 'left' ? -1 : 1
      const column = (index % inventoryColumns) + step
      const adjacent = slots[side][index + step]
      if (column >= 0 && column < inventoryColumns && adjacent) target = adjacent
      else if ((side === 0 && step === 1) || (side === 1 && step === -1))
        target = slots[other(side)][lastIndex[other(side)]]
    }
    if (target !== active) {
      target.focus()
      play('pack-focus')
    }
    return true
  }

  return {
    command,
    switchSide,
    collectAll,
    open(container: Storage) {
      storage = container
      title.textContent = container.name
      selected = { side: 0, index: 0 }
      lastIndex.fill(0)
      buildSlots(0)
      buildSlots(1)
      refresh()
      const first = slots[0].findIndex((_, index) => !!container.inventory.slot(index))
      slots[0][Math.max(0, first)].focus()
      if (container.inventory.occupied) {
        message.textContent = ''
        play('pack-open')
      } else report('Recipiente vazio', false)
    },
    close() {
      amount.close()
      dragging = undefined
      window.clearTimeout(noticeTimer)
      storage = undefined
      play('pack-close')
    },
  }
}
