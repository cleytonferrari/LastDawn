import { catalog, isCampaignItem, itemIds, type ItemId } from '../items/catalog.ts'
import { Inventory, quickSlots } from '../items/inventory.ts'

const sample: readonly [ItemId, number][] = [
  ['wood', 27],
  ['scrap', 15],
  ['canned-food', 7],
  ['empty-bottle', 3],
  ['water-bottle', 7],
  ['cloth', 14],
]

export function bindInventoryDebug(inventory: Inventory, refresh: () => void) {
  const panel = document.querySelector<HTMLFormElement>('#time-panel')!
  const section = document.createElement('details')
  section.id = 'inventory-dev'
  section.innerHTML = `
    <summary>Inventário</summary>
    <label>Item <select aria-label="Item de teste"></select></label>
    <label>Quantidade <input type="number" min="1" step="1" value="1" form="inventory-dev-quantity" aria-label="Quantidade de teste" /></label>
    <div class="inventory-tools">
      <button type="button" data-operation="add">Adicionar</button>
      <button type="button" data-operation="remove">Remover</button>
      <button type="button" data-operation="sample">Preencher amostra</button>
      <button type="button" data-operation="full">Simular cheio</button>
      <button type="button" data-operation="clear">Limpar itens comuns</button>
    </div>
    <p role="status"></p>
    <p class="dev-slots"></p>
    <p class="dev-links"></p>`
  const item = section.querySelector('select')!
  const number = section.querySelector('input')!
  const status = section.querySelector('[role=status]')!
  const slots = section.querySelector('.dev-slots')!
  const links = section.querySelector('.dev-links')!
  for (const id of itemIds) item.add(new Option(catalog[id].name, id))
  function update() {
    const occupied = []
    for (let i = 0; i < inventory.capacity; i++) {
      const stack = inventory.slot(i)
      if (stack) occupied.push(`${i + 1}: ${catalog[stack.id].name} ×${stack.quantity}`)
    }
    slots.textContent = `Espaços: ${inventory.occupied}/${inventory.capacity}. ${occupied.join(' · ')}`
    links.textContent = `Acesso rápido: ${Array.from({ length: quickSlots }, (_, i) => {
      const stack = inventory.quick(i)
      return `${i + 1}: ${stack ? `${catalog[stack.id].name} ×${stack.quantity}` : '—'}`
    }).join(' · ')}`
  }
  for (const button of section.querySelectorAll<HTMLButtonElement>('button')) {
    button.onclick = () => {
      const id = item.value as ItemId
      const quantity = number.valueAsNumber
      switch (button.dataset.operation) {
        case 'add': {
          const result = inventory.add(id, quantity)
          status.textContent = result
            ? `Adicionado: ${result.added}. Restante: ${result.remaining}.`
            : 'Informe uma quantidade inteira positiva.'
          break
        }
        case 'remove': {
          if (isCampaignItem(id)) {
            status.textContent = 'Use Descartar… na mochila para manter o item recuperável.'
            break
          }
          const result = inventory.remove(id, quantity)
          status.textContent = result
            ? `Removido: ${result.removed}. Restante: ${result.remaining}.`
            : 'Informe uma quantidade inteira positiva.'
          break
        }
        case 'sample':
          for (const [type, amount] of sample) inventory.add(type, amount)
          status.textContent = 'Amostra adicionada até o limite de espaço.'
          break
        case 'full': {
          const available = inventory.available('wood')
          if (available) inventory.add('wood', available)
          status.textContent = 'Todos os espaços estão ocupados.'
          break
        }
        case 'clear': {
          for (let index = 0; index < inventory.capacity; index++) {
            const stack = inventory.slot(index)
            if (stack && !isCampaignItem(stack.id)) inventory.take(index, stack.quantity)
          }
          status.textContent = 'Itens comuns removidos. Itens da campanha preservados.'
          break
        }
      }
      refresh()
      update()
    }
  }
  panel.append(section)
  update()
  return {
    update,
    reset() {
      number.value = '1'
      status.textContent = ''
      update()
    },
  }
}
