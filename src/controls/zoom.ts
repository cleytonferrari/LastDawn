const initialZoom = 250
const minimumZoom = 100
const maximumZoom = 250

export function bindZoom(
  canvas: HTMLCanvasElement,
  project: (zoom: number) => void,
  playing: () => boolean,
) {
  const plus = document.querySelector<HTMLButtonElement>('#in')!
  const minus = document.querySelector<HTMLButtonElement>('#out')!
  const level = document.querySelector<HTMLOutputElement>('#level')!
  let percent = initialZoom
  function change(delta: number) {
    percent = Math.max(minimumZoom, Math.min(maximumZoom, percent + delta))
    level.value = `${Math.round(percent)}%`
    plus.disabled = percent === maximumZoom
    minus.disabled = percent === minimumZoom
    project(percent / 100)
  }
  plus.onclick = () => change(10)
  minus.onclick = () => change(-10)
  const reset = () => change(initialZoom - percent)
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
    if (event.key === '0') reset()
  })
  return { change, reset }
}
