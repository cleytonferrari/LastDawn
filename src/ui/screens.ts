import { createFlow, type Action } from './flow'
import type { bindInventory, InventoryCommand } from './inventory'
import type { bindTransfer } from './transfer'
import type { bindCrafting } from './crafting'
import type { Storage } from '../world/resources'
import type { StoryText } from '../world/fieldNotes'

export type Command =
  | InventoryCommand
  | 'options'
  | 'inventory'
  | 'quick-previous'
  | 'quick-next'
  | 'alternate'
  | 'objectives'

export function createScreens(
  onStart: (continuing: boolean) => StoryText | undefined,
  onPlaying: (playing: boolean) => void,
  inventory: ReturnType<typeof bindInventory>,
  transfer: ReturnType<typeof bindTransfer>,
  crafting: ReturnType<typeof bindCrafting>,
  sound: () => void,
  showObjectives: () => void,
) {
  const flow = createFlow()
  let buttons: HTMLButtonElement[] = []
  let selected = 0
  const storyTitle = document.querySelector('#story-title')!
  const storyText = document.querySelector('#story-text')!
  const scrollable = () =>
    flow.screen === 'help' || flow.screen === 'objectives' || flow.screen === 'story'

  function select(index: number) {
    if (!buttons.length) return
    selected = (index + buttons.length) % buttons.length
    buttons[selected].focus({ preventScroll: true })
    if (!scrollable()) buttons[selected].scrollIntoView({ block: 'nearest' })
  }

  function setStory({ title, text }: StoryText) {
    storyTitle.textContent = title
    storyText.textContent = text
  }

  function send(action: Action, storage?: Storage) {
    const previous = flow.screen
    if (previous === 'playing' && action === 'transfer' && !storage) return
    flow.send(action)
    if (previous === flow.screen) return
    const starting = action === 'start' || action === 'load'
    if (starting) {
      const opening = onStart(action === 'load')
      if (opening) {
        setStory(opening)
        flow.send('story')
      }
    }
    if (starting || previous === 'playing' || previous === 'departure' || flow.playing)
      onPlaying(flow.playing)
    if (previous === 'inventory') inventory.close()
    if (previous === 'transfer') transfer.close()
    document.getElementById(previous)!.inert = true
    const active = document.getElementById(flow.screen)!
    active.inert = false
    active.scrollTop = 0
    document.body.dataset.screen = flow.screen
    document.body.dataset.backdrop = flow.backdrop
    buttons =
      flow.playing || flow.screen === 'inventory' || flow.screen === 'transfer'
        ? []
        : Array.from(
            active.querySelectorAll<HTMLButtonElement>('button:not([hidden]):not(:disabled)'),
          )
    if (flow.screen === 'inventory') inventory.open()
    if (flow.screen === 'transfer' && storage) transfer.open(storage)
    if (flow.screen === 'crafting') crafting.refresh()
    if (flow.screen === 'objectives') showObjectives()
    const restore = buttons.findIndex((button) => button.dataset.action === previous)
    select(Math.max(0, restore))
  }

  function command(key: Command) {
    if (flow.screen === 'departure') return
    if (key === 'objectives') {
      if (flow.playing || flow.screen === 'objectives') send(key)
      return
    }
    if (flow.screen === 'transfer') {
      if (key === 'inventory') transfer.shortcut('all')
      else if (key === 'alternate') transfer.shortcut('quantity')
      else if (key === 'quick-previous' || key === 'quick-next')
        transfer.switchSide(key === 'quick-previous' ? 0 : 1)
      else if (key === 'options' || !transfer.command(key)) send('back')
      return
    }
    if (key === 'alternate') return
    if (key === 'inventory') {
      send(key)
      return
    }
    if (flow.screen === 'inventory') {
      if (key === 'quick-previous' || key === 'quick-next') return
      if (key === 'options') send(key)
      else if (!inventory.command(key)) send('back')
      return
    }
    if (key === 'quick-previous' || key === 'quick-next') {
      if (flow.playing) inventory.cycleQuick(key === 'quick-previous' ? -1 : 1)
      return
    }
    if (key === 'left' || key === 'right') return
    if (flow.playing && key !== 'options') return
    sound()
    if (scrollable() && (key === 'next' || key === 'previous')) {
      document.getElementById(flow.screen)!.scrollBy(0, key === 'next' ? 140 : -140)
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
      const action = button.dataset.action as Action
      if (action !== 'inventory') sound()
      send(action)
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
    if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return
    if (event.code === 'KeyJ' && (flow.playing || flow.screen === 'objectives')) {
      event.preventDefault()
      if (!event.repeat) command('objectives')
      return
    }
    if (
      event.key === 'Tab' &&
      (flow.playing || flow.screen === 'inventory' || flow.screen === 'transfer')
    ) {
      event.preventDefault()
      if (!event.repeat) send(flow.screen === 'transfer' ? 'transfer' : 'inventory')
      return
    }
    if (flow.screen === 'inventory' || flow.screen === 'transfer') {
      if (flow.screen === 'transfer') {
        if (event.code === 'KeyG' || event.code === 'KeyF') {
          event.preventDefault()
          if (!event.repeat) transfer.shortcut(event.code === 'KeyG' ? 'all' : 'quantity')
          return
        }
      }
      const keys: Record<string, InventoryCommand> = {
        ArrowUp: 'previous',
        ArrowDown: 'next',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        Enter: 'confirm',
        ' ': 'confirm',
        Escape: 'back',
      }
      const key = keys[event.key]
      if (!key) return
      event.preventDefault()
      if (!event.repeat || (key !== 'confirm' && key !== 'back')) command(key)
      return
    }
    if (flow.playing && /^[1-4]$/.test(event.key) && !event.repeat) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)
        return
      event.preventDefault()
      inventory.selectQuick(Number(event.key) - 1)
      return
    }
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
  return {
    flow,
    send,
    command,
    showStory(entry: StoryText) {
      if (!flow.playing) return
      setStory(entry)
      send('story')
    },
  }
}
