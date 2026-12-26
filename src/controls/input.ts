import { readGamepads } from './gamepad'
import { bindMovement, direction } from './movement'
import { bindZoom } from './zoom'

function getPads() {
  try {
    return navigator.getGamepads?.() ?? []
  } catch (error) {
    // A política de permissões de um iframe pode bloquear a Gamepad API.
    if (error instanceof DOMException && error.name === 'SecurityError') return []
    throw error
  }
}

export function createInputManager(canvas: HTMLCanvasElement, project: (zoom: number) => void) {
  const keyboard = bindMovement()
  const changeZoom = bindZoom(canvas, project)
  const indicator = document.querySelector<HTMLElement>('#gamepad')!
  function update(seconds: number) {
    // A lista atual também detecta controles conectados antes de abrir a página.
    const pad = readGamepads(getPads())
    const hidden = !pad.connected
    if (indicator.hidden !== hidden) indicator.hidden = hidden
    if (!document.hasFocus()) return { x: 0, z: 0 }
    if (pad.zoom) changeZoom(pad.zoom * 60 * seconds)
    return direction(keyboard(), pad)
  }
  return { update, resize: () => changeZoom(0) }
}
