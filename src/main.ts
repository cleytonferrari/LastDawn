import './style.css'
import './screens.css'
import './inventory.css'

const bar = document.querySelector('progress')!
const step = document.querySelector('#step')!
const percent = document.querySelector('#percent')!

// Cada avanço corresponde a uma etapa concluída, sem temporizador de progresso.
const stages = [
  'Carregando o jogo',
  'Preparando a imagem do menu',
  'Preparando a câmera',
  'Montando o cenário',
  'Criando o sobrevivente',
  'Preparando a primeira imagem',
  'Pronto',
]
let completed = 0
async function advance() {
  completed++
  step.textContent = stages[completed]
  bar.value = Math.round((100 * completed) / (stages.length - 1))
  percent.textContent = `${bar.value}%`
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

async function start() {
  const { initialize } = await import('./game')
  await advance()
  // A capa é decorativa: uma falha na imagem não deve impedir o acesso ao menu.
  await document
    .querySelector<HTMLImageElement>('#splash img')!
    .decode()
    .catch(() => {})
  await advance()
  await initialize(advance)
}

start().catch((error) => {
  console.error(error)
  step.textContent = 'Falha ao iniciar. Recarregue a página.'
})
