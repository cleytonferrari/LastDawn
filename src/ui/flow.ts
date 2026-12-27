export type Screen =
  | 'loading'
  | 'menu'
  | 'playing'
  | 'pause'
  | 'help'
  | 'inventory'
  | 'transfer'
  | 'crafting'
  | 'objectives'
  | 'story'
  | 'departure'
  | 'chapter-end'
export type Action =
  | 'ready'
  | 'start'
  | 'load'
  | 'save'
  | 'pause'
  | 'resume'
  | 'help'
  | 'back'
  | 'menu'
  | 'options'
  | 'inventory'
  | 'transfer'
  | 'crafting'
  | 'objectives'
  | 'story'
  | 'depart'
  | 'finish'

export function createFlow() {
  let screen: Screen = 'loading'
  let origin: 'menu' | 'pause' | 'playing' = 'menu'
  function send(action: Action) {
    switch (screen) {
      case 'loading':
        if (action === 'ready') screen = 'menu'
        break
      case 'menu':
        if (action === 'start' || action === 'load') screen = 'playing'
        if (action === 'help') {
          origin = 'menu'
          screen = 'help'
        }
        break
      case 'playing':
        if (action === 'pause' || action === 'options') screen = 'pause'
        if (action === 'inventory') screen = 'inventory'
        if (action === 'transfer') screen = 'transfer'
        if (action === 'crafting') screen = 'crafting'
        if (action === 'story') screen = 'story'
        if (action === 'objectives') {
          origin = 'playing'
          screen = 'objectives'
        }
        if (action === 'depart') screen = 'departure'
        break
      case 'inventory':
        if (action === 'inventory' || action === 'back' || action === 'options') screen = 'playing'
        break
      case 'transfer':
        if (action === 'transfer' || action === 'back' || action === 'options') screen = 'playing'
        break
      case 'crafting':
      case 'story':
        if (action === 'back' || action === 'options') screen = 'playing'
        break
      case 'pause':
        if (action === 'resume' || action === 'back' || action === 'options') screen = 'playing'
        if (action === 'menu') screen = 'menu'
        if (action === 'objectives') {
          origin = 'pause'
          screen = 'objectives'
        }
        if (action === 'help') {
          origin = 'pause'
          screen = 'help'
        }
        break
      case 'help':
        if (action === 'back' || action === 'options') screen = origin
        break
      case 'objectives':
        if (action === 'back' || action === 'options' || action === 'objectives') screen = origin
        break
      case 'departure':
        if (action === 'finish') screen = 'chapter-end'
        break
      case 'chapter-end':
        if (action === 'menu' || action === 'back') screen = 'menu'
        break
    }
  }
  return {
    send,
    get screen(): Screen {
      return screen
    },
    get playing() {
      return screen === 'playing'
    },
    get backdrop() {
      return screen === 'menu' || (screen === 'help' && origin === 'menu') ? 'menu' : 'world'
    },
  }
}
