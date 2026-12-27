import { catalog } from '../items/catalog.ts'
import type { Stack } from '../items/inventory.ts'

export const iconUrl = (stack: Stack) => import.meta.env.BASE_URL + catalog[stack.id].icon

export function drawSlot(
  button: HTMLButtonElement,
  stack: Stack | undefined,
  label: string,
  index: number,
) {
  button.setAttribute(
    'aria-label',
    stack ? `${label}: ${catalog[stack.id].name}, ${stack.quantity}` : `${label}: vazio`,
  )
  const key = document.createElement('span')
  key.className = 'pack-index'
  key.textContent = String(index + 1).padStart(2, '0')
  button.replaceChildren(key)
  button.draggable = !!stack
  if (!stack) return
  const image = document.createElement('img')
  image.src = iconUrl(stack)
  image.alt = ''
  image.draggable = false
  const count = document.createElement('span')
  count.className = 'pack-quantity'
  count.textContent = String(stack.quantity)
  button.append(image, count)
}
