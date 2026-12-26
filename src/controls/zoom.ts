export function bindZoom(canvas: HTMLCanvasElement, project: (zoom: number) => void) {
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
  document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => change(100 - percent)
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      change(-Math.sign(event.deltaY) * 10)
    },
    { passive: false },
  )
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '+' || event.key === '=') change(10)
    if (event.key === '-') change(-10)
    if (event.key === '0') change(100 - percent)
  })
  return change
}
