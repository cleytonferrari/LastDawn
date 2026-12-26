import { createCamera } from './camera/isometric'
import { createInputManager } from './controls/input'
import { createPlayer } from './entities/player'
import { createRenderer } from './rendering/renderer'
import { createScreens } from './ui/screens'
import { bindClock } from './ui/clock'
import { WorldTime } from './world/time'
import { move } from './world/movement'
import { buildWorld } from './world/world'
import { groundHeight } from './world/terrain'

export async function initialize(advance: () => Promise<void>) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const fps = document.querySelector('#fps')!
  const { engine, scene, shadows, illuminate } = createRenderer(canvas)
  const time = new WorldTime()
  illuminate(time.decimalHour)
  const camera = createCamera(scene)
  await advance()
  const obstacles = buildWorld(scene, shadows)
  await advance()
  const player = createPlayer(scene, shadows)
  await advance()

  let previousFrame = 0
  const screens = createScreens(
    () => {
      player.reset()
      camera.reset()
      input.reset()
      time.reset()
      clock.reset()
    },
    (playing) => {
      previousFrame = 0
      time.setPlaying(playing, performance.now())
    },
  )
  const clock = bindClock(time, () => screens.flow.playing)
  const input = createInputManager(canvas, camera.project, screens)
  let redraw = true
  function resize() {
    engine.resize()
    input.resize()
    redraw = true
  }
  resize()
  window.addEventListener('resize', resize)
  scene.render()
  await scene.whenReadyAsync()
  scene.render()
  await advance()
  screens.send('ready')

  let lastSample = 0
  engine.runRenderLoop(() => {
    const seconds = Math.min(engine.getDeltaTime() / 1000, 0.25)
    const direction = input.update(seconds)
    if (!screens.flow.playing) {
      // O controle continua sendo consultado, mas a simulação fica suspensa.
      if (redraw && screens.flow.backdrop === 'world') {
        scene.render()
        redraw = false
      }
      return
    }
    time.update(performance.now())
    illuminate(time.decimalHour)
    clock.update()
    const { position } = player
    const { x, z } = position
    move(position, direction, seconds, obstacles)
    position.y = groundHeight(position.x, position.z)
    player.animate(position.x - x, position.z - z, seconds)
    camera.follow(position, seconds)
    scene.render()
    redraw = false
    const now = performance.now()
    if (previousFrame && now > previousFrame) clock.sample(now - previousFrame)
    previousFrame = now
    if (now - lastSample > 500) {
      fps.textContent = Math.round(engine.getFps()).toString()
      clock.showStats()
      lastSample = now
    }
  })
}
