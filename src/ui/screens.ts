import { createFlow, type Action } from './flow'

export type Command = 'previous' | 'next' | 'confirm' | 'back' | 'options'

export function createScreens(
  onStart: () => void,
  onPlaying: (playing: boolean) => void,
  sound?: () => void,
) {
  const flow = createFlow()
  let buttons: HTMLButtonElement[] = []
  let selected = 0

  function select(index: number) {
    if (!buttons.length) return
    selected = (index + buttons.length) % buttons.length
    buttons[selected].focus({ preventScroll: true })
    if (flow.screen !== 'help') buttons[selected].scrollIntoView({ block: 'nearest' })
  }

  function send(action: Action) {
    const previous = flow.screen
    flow.send(action)
    if (previous === flow.screen) return
    if (action === 'start') onStart()
    if (previous === 'playing' || flow.playing) onPlaying(flow.playing)
    document.getElementById(previous)!.inert = true
    const active = document.getElementById(flow.screen)!
    active.inert = false
    active.scrollTop = 0
    document.body.dataset.screen = flow.screen
    document.body.dataset.backdrop = flow.backdrop
    buttons = flow.playing ? [] : Array.from(active.querySelectorAll<HTMLButtonElement>('button'))
    const restore =
      previous === 'help' ? buttons.findIndex((button) => button.dataset.action === 'help') : 0
    select(Math.max(0, restore))
  }

  function command(key: Command) {
    sound?.()
    if (flow.screen === 'help' && (key === 'next' || key === 'previous')) {
      document.getElementById('help')!.scrollBy(0, key === 'next' ? 140 : -140)
      return
    }
    if (key === 'options' || key === 'back') send(key)
    if (!buttons.length) return
    if (key === 'next') select(selected + 1)
    if (key === 'previous') select(selected - 1)
    if (key === 'confirm') buttons[selected].click()
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-action]')) {
    button.addEventListener('click', () => {
      sound?.()
      send(button.dataset.action as Action)
    })
    button.addEventListener('focus', () => {
      if (buttons.includes(button)) selected = buttons.indexOf(button)
    })
    button.addEventListener('pointermove', () => {
      if (buttons.includes(button) && button !== document.activeElement)
        button.focus({ preventScroll: true })
    })
  }
  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'Escape') {
      event.preventDefault()
      if (!event.repeat) command('options')
      return
    }
    if (!buttons.length) return
    const keys: Record<string, Command> = {
      ArrowUp: 'previous',
      ArrowDown: 'next',
      Tab: event.shiftKey ? 'previous' : 'next',
      Enter: 'confirm',
      ' ': 'confirm',
    }
    const key = keys[event.key]
    if (!key) return
    event.preventDefault()
    if (!event.repeat || key !== 'confirm') command(key)
  })
  return { flow, send, command }
}
