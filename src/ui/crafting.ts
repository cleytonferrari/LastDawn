import type { AudioManager } from '../audio/manager.ts'
import { catalog } from '../items/catalog.ts'
import { craftBlocker, recipes, type RecipeId } from '../items/crafting.ts'
import type { Inventory } from '../items/inventory.ts'
import { iconUrl } from './itemSlots.ts'

export function bindCrafting(
  pack: Inventory,
  audio: AudioManager,
  request: (id: RecipeId) => string | undefined,
) {
  const list = document.querySelector('#crafting-recipes')!
  const template = document.querySelector<HTMLTemplateElement>('#crafting-recipe')!
  const refreshers = (Object.keys(recipes) as RecipeId[]).map((id) => {
    const recipe = recipes[id]
    const card = template.content.firstElementChild!.cloneNode(true) as HTMLElement
    card.querySelector('img')!.src = iconUrl(recipe.output)
    card.querySelector('h3')!.textContent = recipe.name
    const rows = [
      ...recipe.materials.map((stack) => ({ ...stack, note: 'Material consumido' })),
      ...recipe.tools.map((stack) => ({ ...stack, note: 'Ferramenta — permanece na mochila' })),
    ].map((requirement) => {
      const row = document.createElement('li')
      card.querySelector('ul')!.append(row)
      return { ...requirement, row }
    })
    const status = card.querySelector('.crafting-status')!
    const button = card.querySelector('button')!
    button.setAttribute('aria-label', `Fabricar ${recipe.name.toLocaleLowerCase('pt-BR')}`)
    function showBlocker(blocker?: string) {
      status.textContent =
        blocker ?? `Receita disponível · ${recipe.duration.toLocaleString('pt-BR')} s`
      status.classList.toggle('crafting-blocked', !!blocker)
      button.setAttribute('aria-disabled', String(!!blocker))
    }
    button.onclick = () => {
      const blocker = craftBlocker(pack, recipe) ?? request(id)
      showBlocker(blocker)
      audio.play(blocker ? 'pack-invalid' : 'pack-confirm', 'interface')
    }
    list.append(card)
    return () => {
      for (const { id, quantity, note, row } of rows) {
        const have = pack.quantity(id)
        row.textContent = `${catalog[id].name}: ${have}/${quantity} · ${note}`
        row.classList.toggle('crafting-blocked', have < quantity)
      }
      showBlocker(craftBlocker(pack, recipe))
    }
  })
  return { refresh: () => refreshers.forEach((refresh) => refresh()) }
}
