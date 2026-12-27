import type { InventoryCommand } from './inventory.ts'

export function bindQuantity(root: HTMLElement) {
  const panel = document.createElement('div')
  panel.className = 'pack-amount'
  panel.hidden = true
  panel.innerHTML = `
    <label>Quantidade: <output>1</output><input type="range" min="1" step="1" value="1" /></label>
    <div class="pack-buttons"><button type="button">Confirmar</button><button type="button">Cancelar</button></div>
  `
  root.append(panel)
  const input = panel.querySelector('input')!
  const output = panel.querySelector('output')!
  const [apply, cancel] = panel.querySelectorAll('button')
  let callback: ((quantity: number) => void) | undefined
  let origin: HTMLElement | undefined
  const update = () => (output.value = `${input.value} / ${input.max}`)
  input.oninput = update

  function close(restore = false) {
    callback = undefined
    panel.hidden = true
    if (restore) origin?.focus()
    origin = undefined
  }
  function confirm() {
    const action = callback
    close(true)
    action?.(input.valueAsNumber)
  }
  apply.onclick = confirm
  cancel.onclick = () => close(true)

  return {
    get active() {
      return !!callback
    },
    open(max: number, action: (quantity: number) => void) {
      origin = document.activeElement as HTMLElement
      callback = action
      panel.hidden = false
      input.max = String(max)
      input.value = '1'
      update()
      input.focus()
    },
    close,
    command(key: InventoryCommand) {
      if (!callback) return false
      if (key === 'back') close(true)
      else if (key === 'confirm') confirm()
      else {
        if (key === 'right' || key === 'next') input.stepUp()
        else input.stepDown()
        update()
      }
      return true
    },
  }
}
