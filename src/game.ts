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
import { chapterOpening } from './world/chapterProgress'
import { WorldTime } from './world/time'
import { Wind } from './world/wind'
import { entrance } from './entities/container'
import { buildWorld } from './world/world'
import { AudioManager } from './audio/manager'
import { surfaceAt } from './audio/model'
import { bindAudio } from './ui/audio'
import { backpackCapacity, Inventory, pocketCapacity } from './items/inventory'
import { bindInventory } from './ui/inventory'
import { bindInventoryDebug } from './ui/inventoryDebug'
import { bindResourceDebug } from './ui/resourceDebug'
import { bindTruckDebug } from './ui/truckDebug'
import { bindTransfer } from './ui/transfer'
import { bindCrafting } from './ui/crafting'
import {
  campsite,
  bunker,
  cave,
  caveEntrance,
  container,
  fuelStation,
  house,
  playgroundSwing,
  roadZ,
  shoreDistance,
  workbench,
  workshop,
  workshopDoor,
  workshopFloor,
  wreck,
} from './world/layout'
import { houseDoor, houseFloor, towerCabin, towerDoor } from './world/roomLayout'
import { barrier, platforms } from './world/traversal'
import { chapterHandoff, departureFrame, departureRetry } from './world/chapterDeparture'
import { readCheckpoint, writeCheckpoint, type Checkpoint } from './world/checkpoint'
import { bunkerFamilyPhoto, shelter } from './world/fieldNotes'
import { facingYaw } from './world/interactions'

export async function initialize(advance: () => Promise<void>) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const fps = document.querySelector('#fps')!
  const regionName = document.querySelector('#region-name')!
  const regions = [
    { ...house, name: 'Casa abandonada', radius: 2.48 },
    { ...bunker, name: 'Bunker de reserva', radius: 1.26 },
    { ...cave, name: 'Caverna', radius: 2.8 },
    { ...container, name: 'Contêiner', radius: 2.64 },
    { ...workshop, name: 'Oficina', radius: 2.78 },
    { ...campsite, name: 'Acampamento', radius: 2.5 },
    { ...playgroundSwing, name: 'Parquinho de Lia', radius: 2.75 },
    { ...shelter, name: 'Abrigo improvisado', radius: 1.24 },
    { ...fuelStation, name: 'Posto de combustível', radius: 2.78 },
    { ...wreck, name: 'Veículo sucateado', radius: 1.7 },
  ]
  const { engine, scene, shadows, illuminate } = createRenderer(canvas)
  const time = new WorldTime()
  const wind = new Wind()
  const audio = new AudioManager()
  const inventory = new Inventory(pocketCapacity)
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
          player.setBackpack(inventory.capacity === backpackCapacity)
          pack.refresh()
          inventoryDebug.update()
        }
        audio.play(success ? 'pack-confirm' : 'pack-invalid', 'interface')
      },
      (effect, point) => audio.play(effect, 'interactions', point),
    )
  const { interactions, doorways, traversal, truck, survival } = actions
  const survivalMeters = (['hydration', 'energy'] as const).map((kind) => {
    const meter = document.querySelector<HTMLMeterElement>(`#${kind}-meter`)!
    const value = document.querySelector(`#${kind}-value`)!
    return { kind, meter, value }
  })
  function updateSurvivalHud() {
    for (const { kind, meter, value } of survivalMeters) {
      const percent = Math.round(survival[kind])
      if (meter.value !== percent) {
        meter.value = percent
        value.textContent = `${percent}%`
      }
      const low = survival[kind] < meter.low
      if (meter.parentElement!.hasAttribute('data-low') !== low)
        meter.parentElement!.toggleAttribute('data-low', low)
    }
  }
  const houseLock = doorways.find(({ id }) => id === 'house-entry')?.lock
  function pryingLock() {
    if (interactions.activeAction?.gesture === 'pry')
      return doorways.find(({ id }) => id === interactions.selected?.id)?.lock
  }
  const houseView = roomView('house', 'Casa abandonada', house, houseDoor, houseFloor)
  houseView.walls.push({ name: 'house-wall-right-details', x: 1, z: 0 })
  const caveView = roomView('cave', 'Caverna', cave, caveEntrance, 0)
  caveView.walls.push(
    { name: 'cave-bulkhead', x: 0, z: -1 },
    { name: 'cave-bunker-keypad', x: 0, z: -1 },
    { name: bunkerFamilyPhoto.id, x: 1, z: 0 },
  )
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
    caveView,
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
    (item) => {
      if (screens.flow.screen !== 'inventory') return 'Abra a mochila para consumir.'
      const blocker = actions.useItem(item, player.position, player.yaw)
      if (!blocker) screens.send('back')
      return blocker
    },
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
  const saveButton = document.querySelector<HTMLButtonElement>('#save-checkpoint')!
  const loadButton = document.querySelector<HTMLButtonElement>('#load-checkpoint')!
  const saveStatus = document.querySelector('#checkpoint-status')!
  const menuStatus = document.querySelector<HTMLElement>('#checkpoint-menu-status')!
  const storage = {
    getItem: (name: string) => localStorage.getItem(name),
    setItem: (name: string, value: string) => localStorage.setItem(name, value),
  }
  const loaded = readCheckpoint(storage, backpackCapacity)
  let saved = loaded.state
  loadButton.hidden = !saved
  menuStatus.hidden = !loaded.error
  menuStatus.textContent = loaded.error ?? ''
  const screens = createScreens(
    (continuing) => {
      const checkpoint = continuing ? saved : undefined
      player.reset(checkpoint?.player)
      regionName.textContent = 'Estrada'
      if (checkpoint) {
        actions.loadCheckpoint(checkpoint.world)
        traversal.platform = checkpoint.player.level ?? undefined
        traversal.crouched = checkpoint.player.crouched
      } else actions.reset()
      updateSurvivalHud()
      craftStock.setEnabled(false)
      truckDebug?.reset()
      actionView.reset()
      if (checkpoint) actionView.notify('Partida restaurada.', 5500)
      camera.reset(player.position)
      interior.reset()
      camera.setInterior(0)
      input.reset()
      time.reset()
      if (checkpoint) time.restore(checkpoint.totalMinutes)
      illuminate(time.decimalHour)
      clock.reset()
      pack.reset()
      if (checkpoint) {
        inventory.restore(checkpoint.inventory)
        pack.refresh()
      }
      actions.syncBackpack()
      player.setBackpack(inventory.capacity === backpackCapacity)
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
      redraw = true
      if (!checkpoint) return { title: 'O primeiro amanhecer', text: chapterOpening }
    },
    (playing) => {
      if (playing) saveStatus.textContent = ''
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
    bindObjectives(actions.chapter, inventory, truck, actions.resources),
  )
  saveButton.onclick = () => {
    if (screens.flow.screen !== 'pause') return
    if (
      traversal.passage ||
      interactions.busy ||
      truck.cabin !== 'outside' ||
      doorways.some(({ door }) => door.moving)
    ) {
      saveStatus.textContent = 'Termine a ação e saia da cabine para salvar.'
      return
    }
    const { x, y, z } = player.position
    const state: Checkpoint = {
      player: {
        x,
        y,
        z,
        yaw: Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)),
        level: traversal.platform ?? null,
        crouched: traversal.crouched,
      },
      totalMinutes: time.totalMinutes,
      inventory: inventory.snapshot(),
      world: actions.checkpoint(),
    }
    if (writeCheckpoint(storage, state)) {
      saved = state
      loadButton.hidden = false
      menuStatus.hidden = true
      saveStatus.textContent = 'Partida salva neste navegador.'
    } else saveStatus.textContent = 'Não foi possível salvar neste navegador.'
  }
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
    const before = departureSeconds
    departureSeconds += seconds
    const frame = departureFrame(departureSeconds)
    if (before < departureRetry && departureSeconds >= departureRetry)
      audio.play('engine-crank', 'interactions', player.position)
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
    let crouchNotice: string | undefined
    if (direction.toggleCrouch && !passage && !cabinActive && !traversal.toggleCrouch(position))
      crouchNotice = 'Saia da passagem baixa antes de se levantar.'
    if (cabinActive) truck.updateCabin(position, seconds, actions.driverDoor)
    else {
      const pace = traversal.passage ? 1 : survival.pace * (traversal.crouched ? 0.64 : 1)
      traversal.update(
        position,
        { x: direction.x * pace, z: direction.z * pace },
        seconds,
        player.yaw,
      )
    }
    let dx = cabinActive ? 0 : position.x - x,
      dz = cabinActive ? 0 : position.z - z
    const moving = Math.hypot(dx, dz) > 1e-6
    actions.updateSurvival(seconds, cabinActive ? 0 : Math.hypot(dx, dz))
    const previousAction = interactions.activeAction?.gesture
    const previousLock = pryingLock()
    const hadDiagnosis = actions.chapter.has('truck-inspected')
    const message = interactions.update(
      position,
      moving ? Math.atan2(dx, dz) : player.yaw,
      moving,
      !passage && direction.interact,
      actionSeconds,
      !passage && direction.secondary,
      (stand) => traversal.approach(position, stand, seconds),
    )
    updateSurvivalHud()
    if (!cabinActive) {
      dx = position.x - x
      dz = position.z - z
    }
    const walking = Math.hypot(dx, dz) > 1e-6
    if (walking || cabinActive || passage) {
      const landmark = regions.find(
        ({ x, z, radius }) => Math.hypot(position.x - x, position.z - z) < radius,
      )
      const region =
        traversal.platform === 'tower'
          ? 'Posto de vigia'
          : (landmark?.name ??
            (shoreDistance(position.x, position.z) < 0.66
              ? 'Lago'
              : Math.abs(position.z - roadZ) < 1.85
                ? 'Estrada'
                : 'Posto de vigia'))
      if (regionName.textContent !== region) regionName.textContent = region
    }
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
    const isAssembling = interactions.activeAction?.gesture === 'assemble'
    const activeLock = pryingLock()
    const boardGesture = actions.boardGesture
    const inCabin = truck.cabin !== 'outside'
    truckView.setFuelPortOpen(interactions.activeAction?.gesture === 'refuel-truck')
    if (craftStock.isEnabled() !== isCrafting) craftStock.setEnabled(isCrafting)
    let resourceNotice: string | undefined
    if (
      (previousAction === 'craft' || previousAction === 'assemble') &&
      !isCrafting &&
      !isAssembling &&
      !message
    )
      resourceNotice = 'Fabricação cancelada.'
    if (previousLock && !activeLock && !message) resourceNotice = 'Abertura cancelada.'
    if (
      !interactions.activeAction &&
      !message &&
      (previousAction === 'install-battery' ||
        previousAction === 'fill-fuel-can' ||
        previousAction === 'refuel-truck' ||
        previousAction === 'drink-water' ||
        previousAction === 'eat' ||
        previousAction === 'camp-rest')
    )
      resourceNotice = 'Operação cancelada.'
    const doorNotice = !clear && !doorBlocked ? 'Afaste-se das portas.' : undefined
    doorBlocked = !clear
    const firstDiagnosis = !hadDiagnosis && actions.chapter.has('truck-inspected')
    const objectiveNotice =
      firstDiagnosis && message
        ? `${message} Consulte os objetivos ${direction.gamepad ? 'no menu de pausa' : 'com J'}.`
        : undefined
    actionView.update(
      direction.gamepad,
      objectiveNotice ?? message ?? resourceNotice ?? doorNotice ?? crouchNotice,
    )
    const traversalPose = traversal.passage ?? passage
    const cheer = traversalPose?.kind === 'slide' ? traversalPose.cheer : undefined
    const gesture =
      (inCabin ? 'truck-seat' : undefined) ??
      (cheer !== undefined && !traversal.pose ? 'thumbs-up' : undefined) ??
      (traversal.pose ? traversalPose?.kind : undefined) ??
      interactions.activeAction?.gesture ??
      (activeDoor ? 'door' : undefined)
    const progress = inCabin
      ? truck.seating
      : (cheer ??
        traversalPose?.progress ??
        interactions.progress ??
        activeDoor?.door.progress ??
        0)
    const facing =
      cheer !== undefined && !traversal.pose
        ? Math.atan2(camera.towardCamera.x, camera.towardCamera.z)
        : traversalPose?.yaw
    const oldPhase = player.stridePhase
    player.animate(
      dx,
      dz,
      seconds,
      gesture,
      boardGesture?.progress ?? progress,
      (inCabin ? Math.PI - (Math.PI / 2) * truck.seating : facing) ??
        (activeDoor
          ? facingYaw(position, activeDoor.face ?? activeDoor.area, player.yaw)
          : interactions.facing),
      traversal.pose,
      inventory.equipped,
      boardGesture?.height ?? activeLock?.point.y,
      !!boardGesture,
      inCabin || traversalPose ? 0 : traversal.ducking(position),
      inCabin ? truck : undefined,
      actions.driverDoor.moving ? Math.sin(Math.PI * actions.driverDoor.progress) : 0,
      interactions.activeAction?.heldItem,
      traversal.crouched,
    )
    audio.listener = position
    audio.update(time.decimalHour, wind.strength)
    if (
      !gesture &&
      walking &&
      Math.floor((oldPhase + Math.PI / 2) / Math.PI) !==
        Math.floor((player.stridePhase + Math.PI / 2) / Math.PI)
    )
      audio.play(
        surfaceAt(position, traversal.platform, steps),
        'footsteps',
        position,
        traversal.crouched ? 0.58 : 1,
      )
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
          : current === 'install-battery' ||
              current === 'eat' ||
              current === 'assemble' ||
              current === 'camp-rest'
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
    motion(
      seconds,
      wind,
      waves,
      !traversalPose && !inCabin ? { x: position.x, z: position.z, dx, dz } : undefined,
    )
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
    const story = actions.takeStory()
    const storage = actions.takeOpened()
    if (story) {
      actionView.reset()
      screens.showStory(story)
    } else if (storage) screens.send('transfer', storage)
    else if (actions.takeCraftingRequest()) screens.send('crafting')
  })
  return {
    get chapterResult() {
      return chapterResult
    },
  }
}
