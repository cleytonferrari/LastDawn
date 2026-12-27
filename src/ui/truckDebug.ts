import { abandonedTruck, type createTruckView, type TruckVisualState } from '../entities/truck'

export function bindTruckDebug(truck: ReturnType<typeof createTruckView>) {
  const section = document.createElement('details')
  section.innerHTML = `
    <summary>Componentes da caminhonete</summary>
    <label>Bateria instalada <input type="checkbox" name="preview-battery" /></label>
    <label>Porta do motorista aberta <input type="checkbox" name="preview-door" /></label>
    <label>Tampa do tanque aberta <input type="checkbox" name="preview-fuel" /></label>
    <label>Capô
      <select name="preview-hood">
        <option value="bent">Empenado</option>
        <option value="open">Aberto</option>
        <option value="missing">Ausente</option>
      </select>
    </label>`
  const battery = section.querySelector<HTMLInputElement>('[name=preview-battery]')!
  const driver = section.querySelector<HTMLInputElement>('[name=preview-door]')!
  const fuel = section.querySelector<HTMLInputElement>('[name=preview-fuel]')!
  const hood = section.querySelector<HTMLSelectElement>('[name=preview-hood]')!
  section.onchange = () => {
    truck.apply({
      batteryInstalled: battery.checked,
      driverDoorOpen: driver.checked,
      fuelPortOpen: fuel.checked,
      hood: hood.value as TruckVisualState['hood'],
    })
  }
  document.querySelector('#time-panel')!.append(section)
  return {
    reset() {
      battery.checked = abandonedTruck.batteryInstalled
      driver.checked = abandonedTruck.driverDoorOpen
      fuel.checked = abandonedTruck.fuelPortOpen
      hood.value = abandonedTruck.hood
    },
  }
}
