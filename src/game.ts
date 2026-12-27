import { createCamera } from './camera/isometric'
import { createInputManager } from './controls/input'
import { createPlayer, hammerCycle } from './entities/player'
import { createRenderer } from './rendering/renderer'
import { createAmbientMotion } from './rendering/ambientMotion'
import { createOcclusion } from './rendering/occlusion'
import { createInteriorView, roomView } from './rendering/interiors'
import { createColliderView } from './rendering/colliders'
import { createScreens } from './ui/screens'
import { bindClock } from './ui/clock'
import { bindInteraction } from './ui/interaction'
import { bindObjectives } from './ui/objectives'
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
import { bindTruckDebug } from './ui/truckDebug'
import { bindTransfer } from './ui/transfer'
import { bindCrafting } from './ui/crafting'
import { container, house, workbench, workshop, workshopDoor, workshopFloor } from './world/layout'
import { houseDoor, houseFloor, towerCabin, towerDoor } from './world/roomLayout'
import { barrier, platforms } from './world/traversal'
import { chapterHandoff, departureFrame } from './world/chapterDeparture'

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
  const { obstacles, steps, batches, water, actions, truckView, itemModels, craftStock } =
    buildWorld(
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
      (effect, point) => audio.play(effect, 'interactions', point),
    )
  const { interactions, doorways, traversal, truck } = actions
  const houseLock = doorways.find(({ id }) => id === 'house-entry')?.lock
  function pryingLock() {
    if (interactions.activeAction?.gesture === 'pry')
      return doorways.find(({ id }) => id === interactions.selected?.id)?.lock
  }
  const houseView = roomView('house', 'Casa abandonada', house, houseDoor, houseFloor)
  houseView.walls.push({ name: 'house-wall-right-details', x: 1, z: 0 })
  const interiorRooms = [
    {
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
      light: { x: container.x - 0.75, y: 1.62, z: container.z },
      roof: 'container-deck',
      walls: [
        { name: 'container-back', x: -1, z: 0 },
        { name: 'container-wall--1', x: 0, z: -1 },
        { name: 'container-wall--1-details', x: 0, z: -1 },
        { name: 'container-wall-1', x: 0, z: 1 },
      ],
    },
    roomView('tower', 'Cabine do posto', towerCabin, towerDoor, platforms.tower.y),
    roomView('workshop', 'Galpão de manutenção', workshop, workshopDoor, workshopFloor),
    houseView,
  ]
  const actionView = bindInteraction(actions)
  let colliderView: ReturnType<typeof createColliderView> | undefined
  const motion = createAmbientMotion(batches, water)
  const fade = createOcclusion(
    batches.filter((b) => b.occluder).map((b) => b.mesh),
    camera.towardCamera,
  )
  await advance()
  const player = createPlayer(scene, shadows, itemModels)
  camera.reset(player.position)
  const interior = createInteriorView(
    scene,
    [...batches.map(({ mesh }) => mesh), craftStock],
    player.meshes,
    interiorRooms,
  )
  let redraw = true
  const pack = bindInventory(
    inventory,
    audio,
    (index, quantity) => {
      const removed = actions.discard(index, quantity, player.position, player.yaw)
      if (removed) redraw = true
      return removed
    },
    actionView.notify,
  )
  const transfer = bindTransfer(inventory, audio, pack.refresh, actionView.notify)
  const crafting = bindCrafting(inventory, audio, (id) => {
    if (screens.flow.screen !== 'crafting') return 'Use a bancada para fabricar.'
    const blocker = actions.startCraft(id, player.position, player.yaw)
    if (!blocker) screens.send('back')
    return blocker
  })
  const inventoryDebug = bindInventoryDebug(inventory, pack.refresh)
  const resourceDebug = import.meta.env.DEV
    ? bindResourceDebug(actions, player, actionView.reset)
    : undefined
  const truckDebug = import.meta.env.DEV ? bindTruckDebug(truckView, actions) : undefined
  await advance()

  let lastActionTime = 0
  let previousGesture = ''
  let previousProgress = 0
  let doorBlocked = false
  let departureSeconds = 0
  let departureZoom = 2.5
  let chapterResult: ReturnType<typeof chapterHandoff> | undefined
  const departureFocus = player.position.clone()
  const departureFade = document.querySelector<HTMLElement>('#departure-fade')!
  const chapterSummary = document.querySelector('#chapter-end-summary')!
  const roadBarrier = scene.getMeshByName('barrier')!
  let barrierMoved = false
  const screens = createScreens(
    () => {
      player.reset()
      actions.reset()
      craftStock.setEnabled(false)
      truckDebug?.reset()
      actionView.reset()
      camera.reset(player.position)
      interior.reset()
      camera.setInterior(0)
      input.reset()
      time.reset()
      clock.reset()
      pack.reset()
      inventoryDebug.reset()
      resourceDebug?.reset()
      previousGesture = ''
      previousProgress = 0
      doorBlocked = false
      departureSeconds = 0
      if (barrierMoved) {
        roadBarrier.position.setAll(0)
        roadBarrier.rotation.y = 0
        roadBarrier.freezeWorldMatrix()
        barrierMoved = false
      }
      departureFade.style.opacity = '0'
      chapterResult = undefined
      audio.setEngine(null)
      fade(player.position, 1, false, 0)
    },
    (playing) => {
      audio.setPlaying(playing || screens.flow.screen === 'departure')
      input.clearAction()
      if (playing) inventoryDebug.update()
      clock.frames.interrupt()
      lastActionTime = performance.now()
      time.setPlaying(playing, lastActionTime)
    },
    pack,
    transfer,
    crafting,
    () => audio.play('menu', 'interface'),
    bindObjectives(actions.chapter, inventory, truck),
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

  function renderDeparture(seconds: number) {
    departureSeconds += seconds
    const frame = departureFrame(departureSeconds)
    actions.driverDoor.update(seconds)
    truckView.drive(frame)
    if (frame.barrierPush > 0) {
      if (!barrierMoved) {
        barrierMoved = true
        roadBarrier.unfreezeWorldMatrix()
        roadBarrier.setPivotPoint(departureFocus.set(barrier.x, 0, barrier.z))
        audio.play('door', 'interactions', { ...barrier, y: barrier.top / 2 })
      }
      roadBarrier.position.set(0.48 * frame.barrierPush, 0, -1.44 * frame.barrierPush)
      roadBarrier.rotation.y = (Math.PI / 2) * frame.barrierPush
    }
    const { position } = player
    position.set(frame.driver.x, frame.driver.y, frame.driver.z)
    player.animate(0, 0, seconds, 'truck-seat', 1, frame.driver.yaw)
    fade(position, seconds, false, 0)
    const pullback = Math.min(1, departureSeconds / 2.5)
    const blend = pullback * pullback * (3 - 2 * pullback)
    camera.setInterior(0.62 * (1 - blend))
    camera.project(departureZoom + (1.95 - departureZoom) * blend)
    departureFocus.set(frame.x + 0.9 * blend, frame.y + 0.54, frame.z)
    camera.follow(departureFocus, seconds)
    if (frame.headlights) audio.setEngine(Math.min(1, Math.max(0, (departureSeconds - 2) / 6)))
    motion(seconds, wind, clock.effects.water)
    departureFade.style.opacity = String(frame.fade)
    scene.render()
    if (frame.complete) {
      audio.setEngine(null)
      chapterResult = chapterHandoff(frame, time, inventory, truck)
      const { slots } = chapterResult.inventory
      chapterSummary.textContent = `Dia ${time.day} · Mochila: ${slots.filter(Boolean).length}/${slots.length} espaços ocupados`
      screens.send('finish')
    }
  }

  let lastSample = 0
  engine.runRenderLoop(() => {
    const seconds = Math.min(engine.getDeltaTime() / 1000, 0.25)
    const direction = input.update(seconds)
    if (screens.flow.screen === 'departure') {
      renderDeparture(seconds)
      return
    }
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
    const cabinActive = truck.cabin !== 'outside'
    if (cabinActive) truck.updateCabin(position, seconds, actions.driverDoor)
    else traversal.update(position, direction, seconds, player.yaw)
    let dx = cabinActive ? 0 : position.x - x,
      dz = cabinActive ? 0 : position.z - z
    const moving = Math.hypot(dx, dz) > 1e-6
    const previousAction = interactions.activeAction?.gesture
    const previousLock = pryingLock()
    const message = interactions.update(
      position,
      moving ? Math.atan2(dx, dz) : player.yaw,
      moving,
      !passage && direction.interact,
      actionSeconds,
      !passage && direction.secondary,
      (stand) => traversal.approach(position, stand, seconds),
    )
    if (!cabinActive) {
      dx = position.x - x
      dz = position.z - z
    }
    const walking = Math.hypot(dx, dz) > 1e-6
    if (truck.engineRunning) {
      departureZoom = camera.zoom
      camera.rotation.setTarget(0)
      colliderView?.(false, position, false)
      actionView.reset()
      truckView.beginDeparture()
      audio.play('engine-crank', 'interactions', position)
      screens.send('depart')
      return
    }
    let clear = true
    let activeDoor: (typeof doorways)[number] | undefined
    for (const doorway of doorways) {
      const onLevel = doorway.onLevel()
      const advanced = doorway.door.update(seconds, onLevel ? position : undefined)
      clear &&= advanced
      if (
        advanced &&
        onLevel &&
        doorway.door.moving &&
        !walking &&
        !interactions.aligning &&
        !interactions.activeAction &&
        Math.hypot(position.x - doorway.area.x, position.z - doorway.area.z) <= doorway.area.radius
      )
        activeDoor = doorway
    }
    const isCrafting = interactions.activeAction?.gesture === 'craft'
    const activeLock = pryingLock()
    const boardGesture = actions.boardGesture
    const inCabin = truck.cabin !== 'outside'
    truckView.setFuelPortOpen(interactions.activeAction?.gesture === 'refuel-truck')
    if (craftStock.isEnabled() !== isCrafting) craftStock.setEnabled(isCrafting)
    let resourceNotice: string | undefined
    if (previousAction === 'craft' && !isCrafting && !message)
      resourceNotice = 'Fabricação cancelada.'
    if (previousLock && !activeLock && !message) resourceNotice = 'Abertura cancelada.'
    if (
      !interactions.activeAction &&
      !message &&
      (previousAction === 'install-battery' ||
        previousAction === 'fill-fuel-can' ||
        previousAction === 'refuel-truck')
    )
      resourceNotice = 'Operação cancelada.'
    const doorNotice = !clear && !doorBlocked ? 'Afaste-se das portas.' : undefined
    doorBlocked = !clear
    actionView.update(direction.gamepad, message ?? resourceNotice ?? doorNotice)
    const traversalPose = traversal.passage ?? passage
    const gesture =
      (inCabin ? 'truck-seat' : undefined) ??
      (traversal.pose ? traversalPose?.kind : undefined) ??
      interactions.activeAction?.gesture ??
      (activeDoor ? 'door' : undefined)
    const progress = inCabin
      ? truck.seating
      : (traversalPose?.progress ?? interactions.progress ?? activeDoor?.door.progress ?? 0)
    const oldPhase = player.stridePhase
    player.animate(
      dx,
      dz,
      seconds,
      gesture,
      boardGesture?.progress ?? progress,
      (inCabin ? Math.PI - (Math.PI / 2) * truck.seating : traversalPose?.yaw) ??
        (activeDoor
          ? Math.atan2(activeDoor.area.x - position.x, activeDoor.area.z - position.z)
          : interactions.facing),
      traversal.pose,
      inventory.equipped,
      boardGesture?.height ?? activeLock?.point.y,
      !!boardGesture,
      inCabin || traversalPose ? 0 : traversal.ducking(position),
      inCabin ? truck : undefined,
      actions.driverDoor.moving ? Math.sin(Math.PI * actions.driverDoor.progress) : 0,
    )
    audio.listener = position
    audio.update(time.decimalHour, wind.strength)
    if (
      !gesture &&
      walking &&
      Math.floor((oldPhase + Math.PI / 2) / Math.PI) !==
        Math.floor((player.stridePhase + Math.PI / 2) / Math.PI)
    )
      audio.play(surfaceAt(position, traversal.platform, steps), 'footsteps', position)
    const current = gesture ?? ''
    if (current !== previousGesture) previousProgress = current === 'climb' ? progress : 0
    if (
      current === 'craft' &&
      Math.floor(hammerCycle(progress)) > Math.floor(hammerCycle(previousProgress))
    )
      audio.play('hammer-strike', 'interactions', workbench)
    if (previousLock && previousLock !== houseLock && !previousLock.state.locked)
      audio.play('lock-release', 'interactions', previousLock.point)
    if (
      activeLock &&
      !boardGesture &&
      Math.floor(progress * 2 + 0.5) > Math.floor(previousProgress * 2 + 0.5)
    )
      audio.play('lock-strain', 'interactions', activeLock.point)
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
    const actionSound =
      current === 'fill-bottle' ||
      current === 'drink-water' ||
      current === 'fill-fuel-can' ||
      current === 'refuel-truck'
        ? 'water'
        : current === 'search'
          ? 'search'
          : current === 'install-battery'
            ? 'hands'
            : undefined
    if (actionSound && Math.floor(previousProgress * 5) !== Math.floor(progress * 5))
      audio.play(actionSound, 'interactions', position)
    if (activeDoor && current === 'door' && previousGesture !== 'door')
      audio.play('door', 'interactions', { ...activeDoor.area, y: (activeDoor.area.y ?? 0) + 1 })
    previousGesture = current
    previousProgress = progress
    updateAudioPanel()
    camera.follow(position, seconds)
    camera.setInterior(
      Math.max(interior.update(position, camera.towardCamera, seconds), truck.seating * 0.62),
    )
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
      interior.reveal,
    )
    actions.syncLocks()
    scene.render()
    redraw = false
    const now = performance.now()
    if (!document.hidden) clock.frames.sample(now, time.period)
    if (now - lastSample > 500) {
      fps.textContent = String(clock.frames.recent || '—')
      clock.showStats()
      resourceDebug?.update()
      truckDebug?.update()
      lastSample = now
    }
    const storage = actions.takeOpened()
    if (storage) screens.send('transfer', storage)
    else if (actions.takeCraftingRequest()) screens.send('crafting')
  })
  return {
    get chapterResult() {
      return chapterResult
    },
  }
}
