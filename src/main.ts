import './style.css'
import { createCamera } from './camera/isometric'
import { createInputManager } from './controls/input'
import { createPlayer } from './entities/player'
import { move } from './world/movement'
import { createRenderer } from './rendering/renderer'
import { buildWorld, groundHeight } from './world/world'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const fps = document.querySelector('#fps')!
const { engine, scene, shadows } = createRenderer(canvas)
const camera = createCamera(scene)
const input = createInputManager(canvas, camera.project)
const obstacles = buildWorld(scene, shadows)
const player = createPlayer(scene, shadows)

function resize() {
  engine.resize()
  input.resize()
}
resize()
window.addEventListener('resize', resize)

let lastSample = 0
engine.runRenderLoop(() => {
  // Descarta pausas longas, como a troca de aba.
  const seconds = Math.min(engine.getDeltaTime() / 1000, 0.25)
  const { position } = player
  const { x, z } = position
  move(position, input.update(seconds), seconds, obstacles)
  position.y = groundHeight(position.z)
  player.animate(position.x - x, position.z - z, seconds)
  camera.follow(position, seconds)
  scene.render()
  const now = performance.now()
  if (now - lastSample > 500) {
    fps.textContent = Math.round(engine.getFps()).toString()
    lastSample = now
  }
})
