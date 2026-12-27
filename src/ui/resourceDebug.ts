import { catalog, itemIds, type ItemId } from '../items/catalog.ts'
import type { createWorldActions } from '../world/actions.ts'

export function bindResourceDebug(
  actions: ReturnType<typeof createWorldActions>,
  player: { position: { x: number; z: number }; yaw: number },
  refreshHighlight: () => void,
) {
  const panel = document.querySelector<HTMLFormElement>('#time-panel')!
  const points = panel.querySelector<HTMLInputElement>('#interactions')!
  const section = document.createElement('details')
  section.id = 'resource-dev'
  section.innerHTML = `
    <summary>Recursos do mundo</summary>
    <p data-resource-count></p>
    <label>Recipiente <select data-resource-storage></select></label>
    <p data-resource-content></p>
    <label>Item <select data-resource-item></select></label>
    <label>Quantidade <input type="number" min="1" step="1" value="1" form="resource-dev-quantity" /></label>
    <button type="button" data-spawn-resource>Criar perto do personagem</button>
    <label>Ver pontos de interação <input type="checkbox" data-resource-points /></label>
    <button type="button" data-reset-resources>Restaurar recursos iniciais</button>
    <p role="status"></p>`
  const storage = section.querySelector<HTMLSelectElement>('[data-resource-storage]')!
  const item = section.querySelector<HTMLSelectElement>('[data-resource-item]')!
  const quantity = section.querySelector<HTMLInputElement>('input[type=number]')!
  const visual = section.querySelector<HTMLInputElement>('[data-resource-points]')!
  const count = section.querySelector('[data-resource-count]')!
  const content = section.querySelector('[data-resource-content]')!
  const status = section.querySelector('[role=status]')!
  const { resources } = actions
  for (const { id, name } of resources.containers.values())
    storage.add(new Option(`${name} · ${id}`, id))
  for (const id of itemIds) item.add(new Option(catalog[id].name, id))
  visual.onchange = () => {
    points.checked = visual.checked
    points.dispatchEvent(new Event('change'))
  }
  function update() {
    if (panel.hidden || !section.open) return
    const totals = `${resources.loose.size} coletáveis ativos · ${resources.containers.size} recipientes`
    if (count.textContent !== totals) count.textContent = totals
    visual.checked = points.checked
    const selected = resources.containers.get(storage.value)!
    const items = Array.from({ length: selected.inventory.capacity }, (_, index) => {
      const stack = selected.inventory.slot(index)
      return stack && `${catalog[stack.id].name} ×${stack.quantity}`
    }).filter(Boolean)
    const description = `${selected.discovered ? 'Descoberto' : 'Não descoberto'} · ${selected.inventory.occupied}/${selected.capacity} · ${items.join(' · ') || 'Vazio'}`
    if (content.textContent !== description) content.textContent = description
  }
  section.querySelector<HTMLButtonElement>('[data-spawn-resource]')!.onclick = () => {
    const amount = quantity.valueAsNumber
    const valid = Number.isSafeInteger(amount) && amount > 0
    status.textContent = !valid
      ? 'Informe uma quantidade inteira positiva.'
      : actions.spawn(item.value as ItemId, amount, player.position, player.yaw)
        ? 'Item criado próximo ao personagem.'
        : 'Não há uma superfície livre próxima.'
    update()
  }
  section.querySelector<HTMLButtonElement>('[data-reset-resources]')!.onclick = () => {
    actions.restoreResources()
    refreshHighlight()
    status.textContent = 'Recursos comuns restaurados. Itens de campanha preservados.'
    update()
  }
  storage.onchange = update
  panel.append(section)
  return { update, reset: () => (status.textContent = '') }
}
