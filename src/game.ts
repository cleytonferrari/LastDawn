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
import { entrance } from './entities/container'
import { buildWorld } from './world/world'
import { AudioManager } from './audio/manager'
import { surfaceAt } from './audio/model'
import { bindAudio } from './ui/audio'
import { Inventory } from './items/inventory'
import { bindInventory } from './ui/inventory'
import { bindInventoryDebug } from './ui/inventoryDebug'
import { bindResourceDebug } from './ui/resourceDebug'
import { bindTransfer } from './ui/transfer'
import { catalog } from './items/catalog'
import { container } from './world/layout'
import { InteriorTransition } from './world/interiors'

export async function initialize(advance: () => Promise<void>) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const fps = document.querySelector('#fps')!
  const { engine, scene, shadows, illuminate } = createRenderer(canvas)
  const time = new WorldTime()
  const wind = new Wind()
  const audio = new AudioManager()
  const inventory = new Inventory()
  const updateAudioPanel = bindAudio(audio)
  const unlock = () => {
    void audio.unlock()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  illuminate(time.decimalHour)
  const camera = createCamera(scene)
  await advance()
  const { obstacles, steps, batches, water, actions } = buildWorld(
    scene,
    shadows,
    inventory,
    (success) => {
      if (success) {
        pack.refresh()
        inventoryDebug.update()
      }
      audio.play(success ? 'pack-confirm' : 'pack-invalid', 'interface')
    },
  )
  const { interactions, doors, traversal } = actions
  const interior = new InteriorTransition({
    id: 'container',
    name: 'Contêiner abandonado',
    bounds: {
      minX: container.x - container.width / 2,
      maxX: container.x + container.width / 2,
      minZ: container.z - container.depth / 2,
      maxZ: container.z + container.depth / 2,
      minY: -0.3,
      maxY: 0.8,
    },
    entrance: { x: entrance.x, z: entrance.z },
  })
  const actionView = bindInteraction(actions)
  let colliderView: ReturnType<typeof createColliderView> | undefined
  const motion = createAmbientMotion(batches, water)
  const fade = createOcclusion(
    batches.filter((b) => b.occluder).map((b) => b.mesh),
    camera.towardCamera,
  )
  await advance()
  const player = createPlayer(scene, shadows)
  let resourceNotice: string | undefined
  let redraw = true
  const pack = bindInventory(inventory, audio, (index, quantity) => {
    const stack = inventory.slot(index)
    const removed = actions.discard(index, quantity, player.position, player.yaw)
    if (stack && removed) {
      resourceNotice = `${catalog[stack.id].name} −${removed}`
      redraw = true
    }
    return removed
  })
  const transfer = bindTransfer(inventory, audio, pack.refresh)
  const inventoryDebug = bindInventoryDebug(inventory, pack.refresh)
  const resourceDebug = import.meta.env.DEV
    ? bindResourceDebug(actions, player, actionView.reset)
    : undefined
  await advance()

  let lastActionTime = 0
  let previousGesture = ''
  let previousProgress = 0
  const screens = createScreens(
    () => {
      player.reset()
      actions.reset()
      actionView.reset()
      camera.reset()
      interior.reset()
      camera.setInterior(0)
      input.reset()
      time.reset()
      clock.reset()
      pack.reset()
      inventoryDebug.reset()
      resourceDebug?.reset()
      resourceNotice = undefined
      previousGesture = ''
      previousProgress = 0
      fade(player.position, 1, false, 0)
    },
    (playing) => {
      audio.setPlaying(playing)
      input.clearAction()
      if (playing) inventoryDebug.update()
      clock.frames.interrupt()
      lastActionTime = performance.now()
      time.setPlaying(playing, lastActionTime)
    },
    pack,
    transfer,
    () => audio.play('menu', 'interface'),
  )
  const clock = bindClock(time, wind, () => screens.flow.playing)
  document.addEventListener('visibilitychange', () => clock.frames.interrupt())
  const input = createInputManager(canvas, camera.project, screens, camera.rotation)
  document.querySelector<HTMLButtonElement>('#rotate-left')!.onclick = () => {
    if (screens.flow.playing) camera.rotation.turn(-1)
  }
  document.querySelector<HTMLButtonElement>('#rotate-right')!.onclick = () => {
    if (screens.flow.playing) camera.rotation.turn(1)
  }
  document.querySelectorAll<HTMLButtonElement>('[data-camera-angle]').forEach((button) => {
    button.onclick = () => {
      if (screens.flow.playing)
        camera.rotation.setTarget((Number(button.dataset.cameraAngle) * Math.PI) / 180)
    }
  })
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
    const passage = traversal.passage
    traversal.update(position, direction, seconds, player.yaw)
    const interiorAmount = interior.update(position, seconds)
    camera.setInterior(interiorAmount)
    const dx = position.x - x,
      dz = position.z - z
    const moving = Math.hypot(dx, dz) > 1e-6
    const message = interactions.update(
      position,
      moving ? Math.atan2(dx, dz) : player.yaw,
      moving,
      !passage && direction.interact,
      actionSeconds,
      !passage && direction.secondary,
    )
    const clear = doors.update(seconds, traversal.platform ? undefined : position)
    actionView.update(
      actionSeconds,
      direction.gamepad,
      clear ? (message ?? resourceNotice) : 'Afaste-se das portas.',
    )
    resourceNotice = undefined
    const traversalPose = traversal.passage ?? passage
    const doorGesture =
      clear &&
      doors.moving &&
      !moving &&
      !traversal.platform &&
      Math.hypot(position.x - entrance.x, position.z - entrance.z) <= entrance.radius
    const gesture =
      (traversal.pose ? traversalPose?.kind : undefined) ??
      interactions.activeAction?.gesture ??
      (doorGesture ? 'door' : undefined)
    const oldPhase = player.stridePhase
    player.animate(
      dx,
      dz,
      seconds,
      gesture,
      traversalPose?.progress ?? interactions.progress ?? doors.progress,
      traversalPose?.yaw ??
        (doorGesture
          ? Math.atan2(entrance.x - position.x, entrance.z - position.z)
          : interactions.facing),
      traversal.pose,
    )
    audio.listener = position
    audio.update(time.decimalHour, wind.strength)
    if (
      !gesture &&
      moving &&
      Math.floor((oldPhase + Math.PI / 2) / Math.PI) !==
        Math.floor((player.stridePhase + Math.PI / 2) / Math.PI)
    )
      audio.play(surfaceAt(position, traversal.platform, steps), 'footsteps', position)
    const progress = traversalPose?.progress ?? interactions.progress ?? doors.progress
    const current = gesture ?? ''
    if (current !== previousGesture) previousProgress = current === 'climb' ? progress : 0
    if (
      current === 'climb' &&
      traversal.pose &&
      Math.floor(previousProgress * 12) !== Math.floor(progress * 12)
    )
      audio.play('climb', 'character', position)
    if (current === 'vault') {
      if (previousProgress < 0.2 && progress >= 0.2) audio.play('hands', 'character', position)
      if (previousProgress < 0.9 && progress >= 0.9) audio.play('landing', 'character', position)
    }
    if (
      (current === 'search' || current === 'water') &&
      Math.floor(previousProgress * 5) !== Math.floor(progress * 5)
    )
      audio.play(current, 'interactions', position)
    if (current === 'door' && previousGesture !== 'door')
      audio.play('door', 'interactions', { ...entrance, y: 1 })
    previousGesture = current
    previousProgress = progress
    updateAudioPanel()
    camera.follow(position, seconds)
    const degrees = (radians: number) =>
      `${Math.round(((((radians * 180) / Math.PI) % 360) + 360) % 360)}°`
    document.querySelector('#camera-current')!.textContent = degrees(camera.rotation.angle)
    document.querySelector('#camera-target')!.textContent = degrees(camera.rotation.target)
    const { water: waves, fading, transparency, colliders } = clock.effects
    if (colliders || clock.effects.interactions)
      colliderView ??= createColliderView(scene, obstacles, steps, actions, import.meta.env.DEV)
    colliderView?.(colliders, position, clock.effects.interactions)
    motion(seconds, wind, waves)
    const climbing = traversalPose?.kind === 'climb' ? traversalPose.id : undefined
    const support =
      traversalPose?.kind === 'climb'
        ? traversalPose.progress >= 0.64
          ? climbing
          : undefined
        : traversal.platform
    fade(
      position,
      seconds,
      fading,
      transparency,
      support ? `${support}-deck` : traversalPose?.kind === 'vault' ? traversalPose.id : undefined,
      climbing && `${climbing}-ladder`,
    )
    for (const batch of batches) {
      if (
        batch.mesh.name === 'container-deck' ||
        (camera.towardCamera.x < 0 && batch.mesh.name === 'container-back') ||
        (camera.towardCamera.z < 0 &&
          (batch.mesh.name === 'container-wall--1' ||
            batch.mesh.name === 'container-wall--1-details')) ||
        (camera.towardCamera.z > 0 && batch.mesh.name === 'container-wall-1')
      )
        batch.mesh.visibility = Math.min(batch.mesh.visibility, 1 - interiorAmount)
    }
    scene.render()
    redraw = false
    const now = performance.now()
    if (!document.hidden) clock.frames.sample(now, time.period)
    if (now - lastSample > 500) {
      fps.textContent = String(clock.frames.recent || '—')
      clock.showStats()
      resourceDebug?.update()
      lastSample = now
    }
    const storage = actions.takeOpened()
    if (storage) screens.send('transfer', storage)
  })
}
