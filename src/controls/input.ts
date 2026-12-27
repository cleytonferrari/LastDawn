import { createMenuReader, readGamepads } from './gamepad'
import type { createScreens } from '../ui/screens'
import { bindMovement, direction } from './movement'
import { bindZoom } from './zoom'
import type { CameraRotation } from '../camera/rotation'

function getPads() {
  try {
    return navigator.getGamepads?.() ?? []
  } catch (error) {
    // A política de permissões de um iframe pode bloquear a Gamepad API.
    if (error instanceof DOMException && error.name === 'SecurityError') return []
    throw error
  }
}

export function createInputManager(
  canvas: HTMLCanvasElement,
  project: (zoom: number) => void,
  screens: ReturnType<typeof createScreens>,
  rotation: CameraRotation,
) {
  const playing = () => screens.flow.playing
  const keyboard = bindMovement(playing)
  const zoom = bindZoom(canvas, project, playing)
  const menuKey = createMenuReader()
  let pending = false
  let alternate = false
  let crouch = false
  let gamepad = false
  let stickHeld = false
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    gamepad = false
    if (playing() && event.code === 'KeyE' && !event.repeat && !event.defaultPrevented)
      pending = true
    if (playing() && event.code === 'KeyF' && !event.repeat && !event.defaultPrevented)
      alternate = true
    if (playing() && !event.repeat && !event.defaultPrevented) {
      if (event.code === 'KeyQ') rotation.turn(-1)
      if (event.code === 'KeyR') rotation.turn(1)
      if (event.code === 'KeyC') crouch = true
    }
  })
  window.addEventListener('blur', () => {
    pending = false
    alternate = false
    crouch = false
  })
  const indicator = document.querySelector<HTMLElement>('#gamepad')!
  function update(seconds: number) {
    // A lista atual também detecta controles conectados antes de abrir a página.
    const pads = getPads()
    const pad = readGamepads(pads)
    const stick =
      Array.from(pads).find(
        (p) => p?.connected && p.mapping === 'standard' && Math.abs(p.axes[2] ?? 0) > 0.16,
      )?.axes[2] ?? 0
    if (!stick) stickHeld = false
    else if (!stickHeld) {
      stickHeld = true
      if (playing() && document.hasFocus()) rotation.turn(stick > 0 ? 1 : -1)
    }
    const hidden = !pad.connected
    if (indicator.hidden !== hidden) indicator.hidden = hidden
    const transfer = screens.flow.screen === 'transfer'
    const key = menuKey(pads, playing(), transfer || screens.flow.screen === 'inventory', transfer)
    const focused = document.hasFocus()
    const cross = playing() && key === 'confirm'
    if (!pad.connected) gamepad = false
    else if (key || pad.zoom || pad.right || pad.forward) gamepad = true
    if (pending || alternate || keyboard().size) gamepad = false
    const interact = pending || cross
    const secondary = alternate || key === 'alternate'
    const toggleCrouch = crouch || key === 'crouch'
    pending = alternate = crouch = false
    if (key && focused && !cross && key !== 'crouch') screens.command(key)
    if (!focused || !playing()) {
      keyboard().clear()
      return { x: 0, z: 0, interact: false, secondary: false, toggleCrouch: false, gamepad }
    }
    if (pad.zoom) zoom.change(pad.zoom * 60 * seconds)
    return {
      ...direction(keyboard(), pad, rotation.angle),
      interact,
      secondary,
      toggleCrouch,
      gamepad,
    }
  }
  return {
    update,
    resize: () => zoom.change(0),
    reset: zoom.reset,
    clearAction: () => {
      pending = false
      alternate = false
      crouch = false
      keyboard().clear()
    },
  }
}
