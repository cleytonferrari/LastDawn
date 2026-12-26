import { createCamera } from './camera/isometric'
import { createInputManager } from './controls/input'
import { createPlayer } from './entities/player'
import { createRenderer } from './rendering/renderer'
import { createAmbientMotion } from './rendering/ambientMotion'
import { createOcclusion } from './rendering/occlusion'
import { createColliderView } from './rendering/colliders'
import { createScreens } from './ui/screens'
import { bindClock } from './ui/clock'
import { bindInteraction } from './ui/interaction'
import { WorldTime } from './world/time'
import { Wind } from './world/wind'
import { move } from './world/movement'
import { buildWorld } from './world/world'
import { walkHeight } from './world/surfaces'

export async function initialize(advance: () => Promise<void>) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const fps = document.querySelector('#fps')!
  const { engine, scene, shadows, illuminate } = createRenderer(canvas)
  const time = new WorldTime()
  const wind = new Wind()
  illuminate(time.decimalHour)
  const camera = createCamera(scene)
  await advance()
  const { obstacles, steps, batches, water, actions } = buildWorld(scene, shadows)
  const { interactions, doors } = actions
  const actionView = bindInteraction(actions)
  let colliderView: ReturnType<typeof createColliderView> | undefined
  const motion = createAmbientMotion(batches, water)
  const fade = createOcclusion(
    batches.filter((b) => b.occluder).map((b) => b.mesh),
    camera.towardCamera,
  )
  await advance()
  const player = createPlayer(scene, shadows)
  await advance()

  let lastActionTime = 0
  const screens = createScreens(
    () => {
      player.reset()
      actions.reset()
      actionView.reset()
      camera.reset()
      input.reset()
      time.reset()
      clock.reset()
      fade(player.position, 1, false, 0)
    },
    (playing) => {
      input.clearAction()
      clock.frames.interrupt()
      lastActionTime = performance.now()
      time.setPlaying(playing, lastActionTime)
    },
  )
  const clock = bindClock(time, wind, () => screens.flow.playing)
  document.addEventListener('visibilitychange', () => clock.frames.interrupt())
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
    const frameTime = performance.now()
    const actionSeconds = (frameTime - lastActionTime) / 1000
    lastActionTime = frameTime
    time.update(frameTime)
    illuminate(time.decimalHour)
    clock.update()
    const { position } = player
    const { x, z } = position
    move(position, direction, seconds, obstacles)
    position.y = walkHeight(position.x, position.z, steps)
    const dx = position.x - x,
      dz = position.z - z
    const moving = Math.hypot(dx, dz) > 1e-6
    const message = interactions.update(
      position,
      moving ? Math.atan2(dx, dz) : player.yaw,
      moving,
      direction.interact,
      actionSeconds,
    )
    const clear = doors.update(seconds, position)
    actionView.update(actionSeconds, direction.gamepad, clear ? message : 'Afaste-se das portas.')
    player.animate(
      dx,
      dz,
      seconds,
      interactions.progress !== null || (doors.moving && clear),
      interactions.facing,
    )
    camera.follow(position, seconds)
    const { water: waves, fading, transparency, colliders } = clock.effects
    if (colliders || clock.effects.interactions)
      colliderView ??= createColliderView(scene, obstacles, steps, actions)
    colliderView?.(colliders, position, clock.effects.interactions)
    motion(seconds, wind, waves)
    fade(position, seconds, fading, transparency)
    scene.render()
    redraw = false
    const now = performance.now()
    if (!document.hidden) clock.frames.sample(now, time.period)
    if (now - lastSample > 500) {
      fps.textContent = String(clock.frames.recent || '—')
      clock.showStats()
      lastSample = now
    }
  })
}
