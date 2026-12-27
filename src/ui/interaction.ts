import '@babylonjs/core/Rendering/outlineRenderer.js'
import type { createWorldActions } from '../world/actions'

export function bindInteraction({
  interactions,
  highlights,
}: ReturnType<typeof createWorldActions>) {
  const hint = document.querySelector<HTMLElement>('#interaction')!
  const label = hint.querySelector('span')!
  const bar = hint.querySelector('progress')!
  const debug = document.querySelector('#selected-object')!
  let previous: string | undefined
  let notice = ''
  let remaining = 0
  function update(seconds: number, gamepad: boolean, message?: string | void) {
    const { selected, progress } = interactions
    const id = selected?.id
    if (previous !== id) {
      if (previous) for (const mesh of highlights.get(previous) ?? []) mesh.renderOverlay = false
      if (id)
        for (const mesh of highlights.get(id) ?? []) {
          mesh.overlayColor.set(1, 0.85, 0.46)
          mesh.overlayAlpha = 0.2
          mesh.renderOverlay = true
        }
      previous = id
      debug.textContent = id ?? '—'
    }
    remaining -= seconds
    if (message) {
      notice = message
      remaining = 1.6
    }
    if (remaining <= 0 || progress !== null) notice = ''
    const action =
      interactions.activeAction?.label() ??
      (selected ? `${gamepad ? '✕' : 'E'} · ${selected.label()}` : '')
    const alternate =
      progress === null && selected?.secondary && selected.secondary.available?.() !== false
        ? `${gamepad ? '□' : 'F'} · ${selected.secondary.label()}`
        : ''
    const text = [notice, action, alternate].filter(Boolean).join('  ·  ')
    if (label.textContent !== text) label.textContent = text
    if (hint.hidden !== !text) hint.hidden = !text
    if (bar.hidden !== (progress === null)) bar.hidden = progress === null
    if (progress !== null) bar.value = progress
  }
  return {
    update,
    reset() {
      remaining = 0
      update(0, false)
    },
  }
}
