const keys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
])

export function direction(
  pressed: ReadonlySet<string>,
  pad?: { right: number; forward: number },
  angle = 0,
) {
  const active = (key: string, arrow: string) => Number(pressed.has(key) || pressed.has(arrow))
  const right = active('KeyD', 'ArrowRight') - active('KeyA', 'ArrowLeft')
  const forward = active('KeyW', 'ArrowUp') - active('KeyS', 'ArrowDown')
  if (!right && !forward && pad) return isometricDirection(pad.right, pad.forward, angle)
  return isometricDirection(right, forward, angle)
}

function isometricDirection(right: number, forward: number, angle: number) {
  // A direita da tela aponta para (+X,+Z); o topo aponta para (-X,+Z).
  const length = Math.SQRT2 * Math.max(1, Math.hypot(right, forward))
  const x = (right - forward) / length,
    z = (right + forward) / length
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return { x: x * c + z * s, z: -x * s + z * c }
}

export function bindMovement(playing: () => boolean) {
  const pressed = new Set<string>()
  window.addEventListener('keydown', (event) => {
    if (
      !playing() ||
      event.defaultPrevented ||
      !keys.has(event.code) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return
    event.preventDefault()
    pressed.add(event.code)
  })
  window.addEventListener('keyup', (event) => pressed.delete(event.code))
  window.addEventListener('blur', () => pressed.clear())
  return () => pressed
}
