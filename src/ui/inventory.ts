import type { AudioManager } from '../audio/manager.ts'
import { catalog, categories } from '../items/catalog.ts'
import { recipes } from '../items/crafting.ts'
import { canEquip } from '../items/equipment.ts'
import {
  backpackCapacity,
  Inventory,
  inventoryColumns,
  pocketCapacity,
  quickSlots,
} from '../items/inventory.ts'
import { drawSlot, iconUrl } from './itemSlots.ts'
import { bindQuantity } from './quantity.ts'

export type InventoryCommand = 'previous' | 'next' | 'left' | 'right' | 'confirm' | 'back'
type Action = 'move' | 'split' | 'bind' | 'unlink' | 'discard' | 'equip' | 'organize' | 'use'
type Operation = { action: Exclude<Action, 'equip' | 'organize' | 'use'>; source: number }

export function bindInventory(
  inventory: Inventory,
  audio: AudioManager,
  discard: (index: number, quantity: number) => number,
  notify: (message: string) => void,
  use: (id: keyof typeof catalog) => string | undefined,
) {
  const root = document.querySelector<HTMLElement>('#inventory')!
  const title = root.querySelector('#inventory-title')!
  const capacity = root.querySelector('#pack-capacity')!
  const category = root.querySelector('#pack-category')!
  const name = root.querySelector('#pack-name')!
  const description = root.querySelector('#pack-description')!
  const preview = root.querySelector<HTMLImageElement>('#pack-preview')!
  const message = root.querySelector('#pack-message')!
  const actions = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pack-action]'))
  const equipButton = root.querySelector<HTMLButtonElement>('[data-pack-action=equip]')!
  const useButton = root.querySelector<HTMLButtonElement>('[data-pack-action=use]')!
  const closeButton = root.querySelector<HTMLButtonElement>('.pack-close')!
  const amount = bindQuantity(root.querySelector('.pack-operations')!)
  let selected = 0
  let operation: Operation | undefined
  let dragging: number | undefined

  const play = (
    effect: 'pack-open' | 'pack-close' | 'pack-focus' | 'pack-confirm' | 'pack-invalid',
  ) => audio.play(effect, 'interface')
  function buttons(selector: string, count: number, activate: (index: number) => void) {
    const parent = document.querySelector<HTMLElement>(selector)!
    return Array.from({ length: count }, (_, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'pack-slot'
      button.onclick = () => activate(index)
      parent.append(button)
      return button
    })
  }
  const slots = buttons('#pack-grid', backpackCapacity, confirmSlot)
  const shortcuts = buttons('#pack-shortcuts', quickSlots, confirmQuick)
  const hud = buttons('#quick-hud', quickSlots, selectQuick)

  function showDetails() {
    for (let index = 0; index < slots.length; index++) {
      slots[index].setAttribute('aria-pressed', String(index === selected))
      slots[index].classList.toggle(
        'pack-source',
        index === operation?.source && operation.action !== 'unlink',
      )
    }
    const stack = inventory.slot(selected)
    const item = stack && catalog[stack.id]
    name.textContent = item?.name ?? 'Espaço vazio'
    const equipped = stack && inventory.equipped === stack.id
    category.textContent = item
      ? categories[item.category] + (equipped ? ' · Em mãos' : '')
      : 'INVENTÁRIO'
    if (stack && item) {
      const uses = Object.values(recipes)
        .filter(({ materials, tools }) =>
          [...materials, ...tools].some(({ id }) => id === stack.id),
        )
        .map(({ name }) => name)
      description.textContent = `${item.description} ${stack.quantity} de ${item.maxStack} nesta pilha.${uses.length ? ` Na bancada: ${uses.join(', ')}.` : ''}`
    } else
      description.textContent = 'Selecione uma pilha para ver seus detalhes e organizar a mochila.'
    preview.hidden = !stack
    if (stack) preview.src = iconUrl(stack)
    equipButton.textContent = equipped ? 'Guardar' : 'Equipar'
    useButton.textContent =
      stack?.id === 'canned-food' ? 'Comer' : item?.usable ? 'Beber' : 'Consumir'
    const unavailable: Record<Action, boolean> = {
      move: !stack,
      split: !stack || stack.quantity < 2,
      bind: !stack,
      unlink: shortcuts.every((_, i) => !inventory.quick(i)),
      discard: !stack,
      equip: !stack || !canEquip(stack.id),
      organize: inventory.occupied === 0,
      use: !item?.usable,
    }
    actions.forEach((button) =>
      button.setAttribute(
        'aria-disabled',
        String(unavailable[button.dataset.packAction as Action]),
      ),
    )
  }
  function refresh() {
    selected = Math.min(selected, inventory.capacity - 1)
    title.textContent = inventory.capacity === pocketCapacity ? 'Bolsos' : 'Mochila'
    capacity.textContent = `${inventory.occupied} / ${inventory.capacity} espaços ocupados`
    slots.forEach((button, index) => {
      button.hidden = index >= inventory.capacity
      if (button.hidden) return
      const stack = inventory.slot(index)
      drawSlot(button, stack, `Espaço ${index + 1}`, index)
    })
    for (let i = 0; i < quickSlots; i++) {
      const stack = inventory.quick(i)
      const equipped = !!stack && stack.id === inventory.equipped
      for (const button of [shortcuts[i], hud[i]]) {
        drawSlot(button, stack, `Acesso rápido ${i + 1}${equipped ? ' · em mãos' : ''}`, i)
        button.classList.toggle('pack-equipped', equipped)
        button.draggable = false
        button.setAttribute('aria-pressed', String(i === inventory.selectedQuickSlot))
      }
    }
    showDetails()
  }
  function report(text: string, success: boolean) {
    if (!operation) message.textContent = 'Escolha uma pilha. Cruz ou Enter abre as ações.'
    notify(text)
    play(success ? 'pack-confirm' : 'pack-invalid')
  }
  function showActions() {
    actions[0].focus()
    message.textContent =
      'Escolha uma ação à direita. Para criar um atalho, selecione Vincular ao acesso rápido.'
  }
  function start(action: Action) {
    amount.close()
    const stack = inventory.slot(selected)
    if (action === 'use') {
      if (!stack || !catalog[stack.id].usable) {
        report('Selecione um alimento ou uma garrafa com água.', false)
        return
      }
      const blocker = use(stack.id)
      if (blocker) report(blocker, false)
      return
    }
    if (action === 'organize') {
      if (!inventory.occupied) {
        report('A mochila está vazia.', false)
        return
      }
      operation = undefined
      inventory.organize()
      selected = stack ? slots.findIndex((_, index) => inventory.slot(index)?.id === stack.id) : 0
      refresh()
      report('Mochila organizada.', true)
      return
    }
    if (action === 'equip') {
      if (!stack || !canEquip(stack.id)) {
        report('Selecione um item que possa ser equipado.', false)
        return
      }
      operation = undefined
      const storing = inventory.equipped === stack.id
      inventory.equip(storing ? undefined : stack.id)
      refresh()
      report(storing ? 'Item guardado.' : `${catalog[stack.id].name} em mãos.`, true)
      return
    }
    if (action !== 'unlink' && (!stack || (action === 'split' && stack.quantity < 2))) {
      report('Selecione uma pilha adequada para esta ação.', false)
      return
    }
    if (action === 'discard' && stack) {
      const source = selected
      operation = undefined
      amount.open(stack.quantity, (quantity) => {
        const removed = discard(source, quantity)
        refresh()
        report(
          removed
            ? `${catalog[stack.id].name} −${removed}`
            : 'Não há espaço seguro para descartar aqui.',
          !!removed,
        )
      })
      return
    }
    if (action === 'split' && inventory.occupied === inventory.capacity) {
      report('É necessário um espaço vazio para dividir a pilha.', false)
      return
    }
    if (action === 'unlink' && shortcuts.every((_, i) => !inventory.quick(i))) {
      report('Não há vínculos para remover.', false)
      return
    }
    operation = { action, source: selected }
    const destination = {
      move: 'Escolha o espaço de destino.',
      split: 'Escolha um espaço vazio para receber metade da pilha.',
      bind: 'Use ←/→ e Cruz ou Enter para escolher um atalho.',
      unlink: 'Use ←/→ e Cruz ou Enter para remover um vínculo.',
      discard: '',
    }
    message.textContent = destination[action]
    showDetails()
    if (action === 'bind' || action === 'unlink') shortcuts[inventory.selectedQuickSlot].focus()
    else slots[selected].focus()
    play('pack-confirm')
  }
  function confirmSlot(index: number) {
    amount.close()
    if (operation?.action === 'move' || operation?.action === 'split') {
      const { action, source } = operation
      const amount = Math.floor((inventory.slot(source)?.quantity ?? 0) / 2)
      const success =
        action === 'split' ? inventory.split(source, index, amount) : inventory.move(source, index)
      if (success) operation = undefined
      refresh()
      report(success ? 'Mochila organizada.' : 'Este espaço não pode receber a pilha.', success)
      return
    }
    if (operation) {
      shortcuts[inventory.selectedQuickSlot].focus()
      return
    }
    selected = index
    showDetails()
    play('pack-confirm')
  }
  function selectQuick(index: number) {
    if (!inventory.equipQuick(index)) return
    refresh()
    if (root.inert) play('pack-focus')
  }
  function confirmQuick(index: number) {
    if (!operation) {
      selectQuick(index)
      play('pack-confirm')
      return
    }
    const { action, source } = operation
    if (action !== 'bind' && action !== 'unlink') {
      report('Escolha um espaço da mochila.', false)
      return
    }
    const id = inventory.slot(source)?.id
    const success =
      action === 'bind'
        ? id !== undefined && inventory.link(index, id)
        : !!inventory.quick(index) && inventory.link(index)
    if (success) {
      operation = undefined
      inventory.selectQuick(index)
    }
    refresh()
    report(
      success
        ? action === 'bind'
          ? 'Vínculo atualizado.'
          : 'Vínculo removido.'
        : 'Posição inválida.',
      success,
    )
  }

  slots.forEach((button, index) => {
    button.onfocus = () => {
      selected = index
      showDetails()
    }
    button.ondragstart = (event) => {
      if (!inventory.slot(index) || !event.dataTransfer) return
      dragging = index
      amount.close()
      operation = undefined
      event.dataTransfer.setData('text/plain', String(index))
      event.dataTransfer.effectAllowed = 'move'
      showDetails()
    }
    button.ondragend = () => {
      dragging = undefined
    }
    button.ondragover = (event) => {
      if (dragging !== undefined) event.preventDefault()
    }
    button.ondrop = (event) => {
      if (dragging === undefined) return
      event.preventDefault()
      const success = inventory.move(dragging, index)
      dragging = undefined
      button.focus()
      refresh()
      report(success ? 'Mochila organizada.' : 'Este espaço não pode receber a pilha.', success)
    }
  })
  actions.forEach((button) => {
    button.onclick = () => start(button.dataset.packAction as Action)
  })

  function navigate(key: Exclude<InventoryCommand, 'confirm' | 'back'>, active: HTMLElement) {
    const index = slots.indexOf(active as HTMLButtonElement)
    const action = actions.indexOf(active as HTMLButtonElement)
    const quick = shortcuts.indexOf(active as HTMLButtonElement)
    if (active === closeButton) return key === 'previous' ? closeButton : slots[selected]
    if (index >= 0) {
      const col = index % inventoryColumns
      if (key === 'left') return col ? slots[index - 1] : active
      if (key === 'right')
        return col < inventoryColumns - 1 && index + 1 < inventory.capacity
          ? slots[index + 1]
          : actions[0]
      if (key === 'previous') return slots[index - inventoryColumns] ?? closeButton
      return index + inventoryColumns < inventory.capacity
        ? slots[index + inventoryColumns]
        : shortcuts[col]
    }
    if (action >= 0) {
      if (key === 'left') return slots[selected]
      if (key === 'previous') return actions[action - 1] ?? active
      if (key === 'next') return actions[action + 1] ?? active
      return active
    }
    if (quick >= 0) {
      if (key === 'left') return shortcuts[quick - 1] ?? active
      if (key === 'right') return shortcuts[quick + 1] ?? active
      if (key === 'previous' && operation?.action !== 'bind' && operation?.action !== 'unlink') {
        const lastSlotRow =
          Math.floor((inventory.capacity - 1) / inventoryColumns) * inventoryColumns
        return slots[Math.min(lastSlotRow + quick, inventory.capacity - 1)]
      }
      return active
    }
    return slots[selected]
  }
  function command(key: InventoryCommand) {
    if (amount.command(key)) return true
    const active = document.activeElement as HTMLButtonElement
    if (key === 'back') {
      if (!operation && !actions.includes(active) && !shortcuts.includes(active)) return false
      const source = operation?.source ?? selected
      const cancelled = !!operation
      operation = undefined
      slots[source].focus()
      showDetails()
      message.textContent = 'Escolha uma pilha. Cruz ou Enter abre as ações.'
      if (cancelled) notify('Operação cancelada.')
      play('pack-close')
      return true
    }
    if (key === 'confirm') {
      if (slots.includes(active) && !operation && inventory.slot(selected)) {
        showActions()
        play('pack-confirm')
      } else if (active instanceof HTMLButtonElement && root.contains(active)) active.click()
      return true
    }
    const target = navigate(key, active)
    if (target !== active) {
      if (target === actions[0] && slots.includes(active) && !operation && inventory.slot(selected))
        showActions()
      else target.focus()
      play('pack-focus')
    }
    return true
  }

  refresh()
  return {
    command,
    refresh,
    selectQuick,
    cycleQuick: (step: number) =>
      selectQuick((inventory.selectedQuickSlot + step + quickSlots) % quickSlots),
    open() {
      refresh()
      message.textContent =
        'Cruz ou Enter numa pilha abre as ações. Com o mouse, você também pode arrastar.'
      slots[selected].focus()
      play('pack-open')
    },
    close() {
      amount.close()
      operation = undefined
      dragging = undefined
      play('pack-close')
    },
    reset() {
      inventory.reset(pocketCapacity)
      selected = 0
      operation = undefined
      dragging = undefined
      refresh()
    },
  }
}
