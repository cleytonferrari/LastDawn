import { AudioManager, type Channel, type Effect } from '../audio/manager.ts'

export function bindAudio(audio: AudioManager) {
  const panel = document.querySelector<HTMLFormElement>('#time-panel')!
  const section = document.createElement('details')
  section.innerHTML = '<summary>Áudio</summary>'
  const enabled = document.createElement('input')
  enabled.type = 'checkbox'
  const enabledLabel = document.createElement('label')
  enabledLabel.append('Ativar áudio', enabled)
  section.append(enabledLabel)
  const sliders = new Map<Channel | 'master', HTMLInputElement>()
  for (const [key, label] of [
    ['master', 'Volume geral'],
    ['ambient', 'Ambiental'],
    ['footsteps', 'Passos'],
    ['interactions', 'Interações'],
    ['character', 'Personagem'],
    ['interface', 'Interface'],
  ] as const) {
    const row = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'range'
    input.min = '0'
    input.max = '100'
    input.addEventListener('input', () => audio.set(key, input.valueAsNumber / 100))
    row.append(label, input)
    section.append(row)
    sliders.set(key, input)
  }
  enabled.onchange = () => audio.set('enabled', enabled.checked)
  const count = document.createElement('div')
  section.append(count)
  const test = document.createElement('select')
  test.setAttribute('aria-label', 'Efeito para testar')
  const effects: Effect[] = [
    'grass',
    'dirt',
    'asphalt',
    'wood',
    'metal',
    'stone',
    'climb',
    'hands',
    'landing',
    'door',
    'search',
    'hammer-strike',
    'lock-strain',
    'lock-release',
    'water',
    'bird',
    'insect',
    'menu',
  ]
  for (const effect of effects) test.add(new Option(effect, effect))
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Testar efeito'
  button.onclick = () => {
    void audio.unlock().then(() => audio.play(test.value as Effect, 'interface'))
  }
  const reset = document.createElement('button')
  reset.type = 'button'
  reset.textContent = 'Restaurar áudio'
  reset.onclick = () => {
    audio.resetSettings()
    sync()
  }
  section.append(test, button, reset)
  panel.append(section)
  function sync() {
    enabled.checked = audio.settings.enabled
    for (const [key, input] of sliders) input.value = String(audio.settings[key] * 100)
  }
  sync()
  panel.addEventListener('reset', () => queueMicrotask(sync))
  return () => {
    if (section.open && !panel.hidden) count.textContent = `Fontes ativas: ${audio.sourceCount}`
  }
}
