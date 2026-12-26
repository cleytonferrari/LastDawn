export function bindZoom(
  canvas: HTMLCanvasElement,
  project: (zoom: number) => void,
  playing: () => boolean,
) {
  const plus = document.querySelector<HTMLButtonElement>('#in')!
  const minus = document.querySelector<HTMLButtonElement>('#out')!
  const level = document.querySelector<HTMLOutputElement>('#level')!
  let percent = 100
  function change(delta: number) {
    percent = Math.max(60, Math.min(220, percent + delta))
    level.value = `${Math.round(percent)}%`
    plus.disabled = percent === 220
    minus.disabled = percent === 60
    project(percent / 100)
  }
  plus.onclick = () => change(10)
  minus.onclick = () => change(-10)
  const reset = () => change(100 - percent)
  document.querySelector<HTMLButtonElement>('#reset')!.onclick = reset
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (!playing()) return
      event.preventDefault()
      change(-Math.sign(event.deltaY) * 10)
    },
    { passive: false },
  )
  window.addEventListener('keydown', (event) => {
    if (!playing() || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '+' || event.key === '=') change(10)
    if (event.key === '-') change(-10)
    if (event.key === '0') change(100 - percent)
  })
  return { change, reset }
}
