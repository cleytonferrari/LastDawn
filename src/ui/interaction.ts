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
  const notice = document.querySelector<HTMLElement>('#action-notice')!
  let timer: number | undefined
  let lastNotice = ''
  let lastNoticeAt = -Infinity
  function notify(message?: string | void, duration?: number) {
    if (!message) return
    const now = performance.now()
    if (message === lastNotice && now - lastNoticeAt < 3200) return
    lastNotice = message
    lastNoticeAt = now
    notice.textContent = message
    notice.classList.add('visible')
    window.clearTimeout(timer)
    const readingTime = Math.max(4500, 1600 + message.trim().split(/\s+/).length * 350)
    timer = window.setTimeout(() => notice.classList.remove('visible'), duration ?? readingTime)
  }
  function update(gamepad: boolean, message?: string | void) {
    notify(message)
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
    const action =
      interactions.activeAction?.label() ??
      (selected ? `${gamepad ? '✕' : 'E'} · ${selected.label()}` : '')
    const alternate =
      progress === null && selected?.secondary && selected.secondary.available?.() !== false
        ? `${gamepad ? '□' : 'F'} · ${selected.secondary.label()}`
        : ''
    const text = [action, alternate].filter(Boolean).join('  ·  ')
    if (label.textContent !== text) label.textContent = text
    if (hint.hidden !== !text) hint.hidden = !text
    if (bar.hidden !== (progress === null)) bar.hidden = progress === null
    if (progress !== null) bar.value = progress
  }
  return {
    update,
    notify,
    reset() {
      window.clearTimeout(timer)
      lastNotice = ''
      lastNoticeAt = -Infinity
      notice.classList.remove('visible')
      notice.textContent = ''
      update(false)
    },
  }
}
