import type { WorldTime } from '../world/time'

const periods = {
  dawn: { name: 'Amanhecer', icon: '🌅', hour: 7 },
  day: { name: 'Dia', icon: '☀️', hour: 12 },
  dusk: { name: 'Entardecer', icon: '🌇', hour: 18 },
  night: { name: 'Noite', icon: '🌙', hour: 0 },
}

export function bindClock(time: WorldTime, playing: () => boolean) {
  const display = document.querySelector<HTMLElement>('#clock')!
  const panel = document.querySelector<HTMLFormElement>('#time-panel')!
  const field = panel.querySelector('input')!
  const speed = panel.querySelector('select')!
  const samples = new Map<WorldTime['period'], { frames: number; ms: number }>()
  const stats = panel.querySelector<HTMLElement>('#time-fps')!
  function sample(ms: number) {
    const period = time.period
    let entry = samples.get(period)
    if (!entry) {
      entry = { frames: 0, ms: 0 }
      samples.set(period, entry)
    }
    entry.frames++
    entry.ms += ms
  }
  function showStats() {
    if (panel.hidden) return
    stats.textContent = Array.from(
      samples,
      ([period, { frames, ms }]) => `${periods[period].name}: ${Math.round((1000 * frames) / ms)}`,
    ).join(' · ')
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  const format = () => `${pad(time.hour)}:${pad(time.minute)}`
  let lastMinute = -1
  function update() {
    if (lastMinute === time.totalMinutes) return
    lastMinute = time.totalMinutes
    const period = periods[time.period]
    display.textContent = `${period.icon}  Dia ${time.day} · ${format()}`
    display.title = period.name
    display.setAttribute('aria-label', `Dia ${time.day}, ${format()}, ${period.name}`)
  }

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'F2' || !playing()) return
    event.preventDefault()
    if (event.repeat) return
    panel.hidden = !panel.hidden
    if (!panel.hidden) {
      field.value = format()
      showStats()
    }
  })
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'F2' || event.key === 'Escape') return
    if (event.target === field || event.target === speed) event.stopPropagation()
  })
  panel.onsubmit = (event) => {
    event.preventDefault()
    const [hour, minute] = field.value.split(':').map(Number)
    time.setTime(hour, minute, performance.now())
  }
  for (const period of Object.values(periods)) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = period.name
    button.onclick = () => {
      time.setTime(period.hour, 0, performance.now())
      field.value = format()
    }
    panel.querySelector('.periods')!.append(button)
  }
  speed.onchange = () => time.setSpeed(Number(speed.value), performance.now())
  panel.querySelector<HTMLButtonElement>('#normal-speed')!.onclick = () => {
    speed.value = '1'
    time.setSpeed(1, performance.now())
  }
  function reset() {
    panel.hidden = true
    samples.clear()
    speed.value = '1'
    update()
  }
  return { update, reset, sample, showStats }
}
