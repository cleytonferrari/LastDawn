import type { WorldTime } from '../world/time'
import type { Wind } from '../world/wind'
import { FrameStats } from './frameStats'

const periods = {
  dawn: { name: 'Amanhecer', icon: '🌅', hour: 7 },
  day: { name: 'Dia', icon: '☀️', hour: 12 },
  dusk: { name: 'Entardecer', icon: '🌇', hour: 18 },
  night: { name: 'Noite', icon: '🌙', hour: 0 },
}

export function bindClock(time: WorldTime, wind: Wind, playing: () => boolean) {
  const display = document.querySelector<HTMLElement>('#clock')!
  const panel = document.querySelector<HTMLFormElement>('#time-panel')!
  const field = panel.querySelector('input')!
  const speed = panel.querySelector('select')!
  const frames = new FrameStats()
  const effects = {
    water: true,
    fading: true,
    transparency: 0.75,
    colliders: false,
    interactions: false,
  }
  const get = (id: string) => panel.querySelector<HTMLInputElement>(`#${id}`)!
  function readEffects() {
    wind.enabled = get('wind').checked
    wind.intensity = get('strength').valueAsNumber / 100
    wind.direction = get('angle').valueAsNumber
    effects.water = get('waves').checked
    effects.fading = get('fading').checked
    effects.colliders = get('colliders').checked
    effects.interactions = get('interactions').checked
    effects.transparency = get('fade').valueAsNumber / 100
    for (const id of ['strength', 'angle', 'fade']) {
      panel.querySelector(`#${id}-value`)!.textContent =
        get(id).value + (id === 'angle' ? '°' : '%')
    }
  }
  panel.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target !== field) readEffects()
  })
  const stats = panel.querySelector<HTMLElement>('#time-fps')!
  const frameRate = document.querySelector<HTMLElement>('#frame-rate')!
  const showFrameRate = get('show-frame-rate')
  showFrameRate.onchange = () => {
    frameRate.hidden = !showFrameRate.checked
  }
  panel.querySelector<HTMLButtonElement>('#clear-fps')!.onclick = () => {
    frames.reset()
    showStats()
  }
  function showStats() {
    if (panel.hidden) return
    stats.textContent = Array.from(
      frames.samples,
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
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)
      event.stopPropagation()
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
    frames.reset()
    panel.reset()
    showFrameRate.checked = !frameRate.hidden
    readEffects()
    update()
  }
  return { update, reset, frames, showStats, effects }
}
