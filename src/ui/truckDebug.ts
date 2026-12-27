import type { createTruckView, HoodPosition } from '../entities/truck'
import type { createWorldActions } from '../world/actions'

export function bindTruckDebug(
  view: ReturnType<typeof createTruckView>,
  { truck, driverDoor }: ReturnType<typeof createWorldActions>,
) {
  const section = document.createElement('details')
  section.innerHTML = `
    <summary>Componentes da caminhonete</summary>
    <p data-truck-status></p>
    <label>Capô (prévia)
      <select name="preview-hood">
        <option value="bent">Empenado</option>
        <option value="open">Aberto</option>
        <option value="missing">Ausente</option>
      </select>
    </label>`
  const status = section.querySelector('[data-truck-status]')!
  const hood = section.querySelector<HTMLSelectElement>('[name=preview-hood]')!
  hood.onchange = () => view.setHood(hood.value as HoodPosition)
  document.querySelector('#time-panel')!.append(section)
  return {
    update() {
      if (!section.open) return
      const text = `${truck.batteryInstalled ? 'Bateria instalada' : 'Sem bateria'} · ${
        truck.fueled ? 'Com combustível' : 'Sem combustível'
      } · Porta ${driverDoor.moving ? 'em movimento' : driverDoor.open ? 'aberta' : 'fechada'}`
      if (status.textContent !== text) status.textContent = text
    },
    reset() {
      hood.value = 'bent'
    },
  }
}
