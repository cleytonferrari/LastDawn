import './style.css'
import { createCamera } from './camera/isometric'
import { bindZoom } from './controls/zoom'
import { createRenderer } from './rendering/renderer'
import { buildWorld } from './world/world'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const fps = document.querySelector('#fps')!
const { engine, scene, shadows } = createRenderer(canvas)
const updateCamera = bindZoom(canvas, createCamera(scene))
buildWorld(scene, shadows)

function resize() {
  engine.resize()
  updateCamera()
}
resize()
window.addEventListener('resize', resize)

let lastSample = 0
engine.runRenderLoop(() => {
  scene.render()
  const now = performance.now()
  if (now - lastSample > 500) {
    fps.textContent = Math.round(engine.getFps()).toString()
    lastSample = now
  }
})
