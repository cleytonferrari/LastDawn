export const gamepadConfig = {
  deadzone: 0.16,
  buttons: {
    up: 12,
    down: 13,
    left: 14,
    right: 15,
    zoomOut: 6,
    zoomIn: 7,
    options: 9,
    objectives: 8,
    confirm: 0,
    back: 1,
    interact: 0,
    quickPrevious: 4,
    quickNext: 5,
    // L3 permanece reservado.
    run: 10,
    crouch: 11,
    alternate: 2,
    inventory: 3,
  },
}

// Uma ativação por pressão, inclusive ao trocar de tela com o botão mantido.
export function createMenuReader() {
  let held = new Set<string>()
  return (
    pads: readonly (Gamepad | null)[],
    playing = false,
    inInventory = false,
    inTransfer = false,
  ) => {
    const current = new Set<string>()
    const { options, back, confirm, up, down, left, right, inventory, quickPrevious, quickNext } =
      gamepadConfig.buttons
    for (const pad of pads) {
      if (!pad?.connected || pad.mapping !== 'standard') continue
      if (pad.buttons[options]?.pressed) current.add('options')
      if (pad.buttons[gamepadConfig.buttons.objectives]?.pressed) current.add('objectives')
      if (pad.buttons[gamepadConfig.buttons.crouch]?.pressed) current.add('crouch')
      if (pad.buttons[back]?.pressed) current.add('back')
      if (pad.buttons[playing ? gamepadConfig.buttons.interact : confirm]?.pressed)
        current.add('confirm')
      const north = pad.buttons[up]?.pressed
      const south = pad.buttons[down]?.pressed
      const west = pad.buttons[left]?.pressed
      const east = pad.buttons[right]?.pressed
      const x = pad.axes[0] ?? 0
      const y = pad.axes[1] ?? 0
      // Na mochila, o direcional tem prioridade e o analógico escolhe um eixo por vez.
      const analog = !inInventory || !(north || south || west || east)
      const horizontal = Math.abs(x) > Math.abs(y)
      const vertical = analog && (!inInventory || !horizontal)
      if (north || (vertical && y < -0.55)) current.add('previous')
      if (south || (vertical && y > 0.55)) current.add('next')
      if (west || (analog && horizontal && x < -0.55)) current.add('left')
      if (east || (analog && horizontal && x > 0.55)) current.add('right')
      if (pad.buttons[inventory]?.pressed) current.add('inventory')
      if (pad.buttons[gamepadConfig.buttons.alternate]?.pressed) current.add('alternate')
      if (pad.buttons[quickPrevious]?.pressed) current.add('quick-previous')
      if (pad.buttons[quickNext]?.pressed) current.add('quick-next')
    }
    const actions = [
      ...(playing || inInventory ? (['inventory'] as const) : []),
      'options',
      'objectives',
      'back',
      'confirm',
      ...(playing ? (['crouch'] as const) : []),
      'previous',
      'next',
      ...(inInventory ? (['left', 'right'] as const) : []),
      ...(playing || inTransfer ? (['quick-previous', 'quick-next', 'alternate'] as const) : []),
    ] as const
    const action = actions.find((key) => current.has(key) && !held.has(key))
    held = current
    return action
  }
}

function readPad(pad: Gamepad, deadzone: number) {
  const buttons = gamepadConfig.buttons
  const pressed = (index: number) => Number(pad.buttons[index]?.pressed ?? false)
  const trigger = (index: number) => pad.buttons[index]?.value ?? 0
  const zoom = trigger(buttons.zoomIn) - trigger(buttons.zoomOut)
  const right = pressed(buttons.right) - pressed(buttons.left)
  const forward = pressed(buttons.up) - pressed(buttons.down)
  if (right || forward) return { right, forward, zoom }

  const x = pad.axes[0] ?? 0
  const y = pad.axes[1] ?? 0
  const magnitude = Math.hypot(x, y)
  // Reescala o intervalo útil do analógico, preservando a direção.
  if (magnitude <= deadzone) return { right: 0, forward: 0, zoom }
  const strength = (Math.min(1, magnitude) - deadzone) / (1 - deadzone)
  const scale = strength / magnitude
  return { right: x * scale || 0, forward: -y * scale || 0, zoom }
}

export function readGamepads(pads: readonly (Gamepad | null)[], deadzone = gamepadConfig.deadzone) {
  if (!(deadzone >= 0 && deadzone < 1))
    throw new RangeError('Deadzone deve estar entre 0 (inclusive) e 1 (exclusive).')
  let connected = false
  let right = 0,
    forward = 0,
    zoom = 0
  for (const pad of pads) {
    if (!pad?.connected || pad.mapping !== 'standard') continue
    connected = true
    const input = readPad(pad, deadzone)
    if (!right && !forward) {
      right = input.right
      forward = input.forward
    }
    if (!zoom) zoom = input.zoom
  }
  return { connected, right, forward, zoom }
}
