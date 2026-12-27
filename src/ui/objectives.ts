import type { Inventory } from '../items/inventory'
import type { ChapterProgress } from '../world/chapterProgress'
import type { TruckRecovery } from '../world/truck'

export function bindObjectives(chapter: ChapterProgress, pack: Inventory, truck: TruckRecovery) {
  const summary = document.querySelector<HTMLElement>('#objectives-summary')!
  const list = document.querySelector('#objectives-list')!
  const notes = document.querySelector<HTMLElement>('#objectives-notes')!
  const discoveries = notes.querySelector('ul')!

  return () => {
    const objectives = chapter.objectives({
      keyAvailable: pack.quantity('truck-key') > 0,
      batteryAvailable: pack.quantity('car-battery') > 0,
      batteryInstalled: truck.batteryInstalled,
      emptyCanAvailable: pack.quantity('empty-fuel-can') > 0,
      fullCanAvailable: pack.quantity('filled-fuel-can') > 0,
      fueled: truck.fueled,
    })
    summary.textContent = !objectives.length
      ? 'Explore a região em busca de uma saída.'
      : objectives.every(({ complete }) => complete)
        ? 'A caminhonete está pronta para partir.'
        : 'A caminhonete pode ser sua saída da região.'
    list.replaceChildren(
      ...objectives.map(({ text, hint, complete }) => {
        const item = document.createElement('li')
        const title = document.createElement('strong')
        title.textContent = `${complete ? 'Concluído' : 'Pendente'}: ${text}`
        item.append(title)
        if (hint && !complete) {
          const detail = document.createElement('p')
          detail.textContent = hint
          item.append(detail)
        }
        return item
      }),
    )
    const entries = chapter.discoveries
    notes.hidden = !entries.length
    discoveries.replaceChildren(
      ...entries.map((entry) => {
        const item = document.createElement('li')
        item.textContent = entry
        return item
      }),
    )
  }
}
