import type { Inventory, Stack } from './inventory.ts'

type Recipe = {
  name: string
  materials: readonly Stack[]
  tools: readonly Stack[]
  output: Stack
  duration: number
}

export const recipes = {
  'improvised-crowbar': {
    name: 'Pé de cabra improvisado',
    materials: [{ id: 'metal-bar', quantity: 1 }],
    tools: [{ id: 'hammer', quantity: 1 }],
    output: { id: 'crowbar', quantity: 1 },
    duration: 3.6,
  },
  'field-filter': {
    name: 'Filtro de campo',
    materials: [
      { id: 'cloth', quantity: 2 },
      { id: 'scrap', quantity: 2 },
    ],
    tools: [],
    output: { id: 'water-filter', quantity: 1 },
    duration: 2.8,
  },
  kindling: {
    name: 'Lenha preparada',
    materials: [
      { id: 'wood', quantity: 3 },
      { id: 'cloth', quantity: 1 },
    ],
    tools: [],
    output: { id: 'kindling', quantity: 1 },
    duration: 2.2,
  },
} as const satisfies Record<string, Recipe>

export type RecipeId = keyof typeof recipes

export function craftBlocker(pack: Inventory, recipe: Recipe) {
  if (recipe.materials.some(({ id, quantity }) => pack.quantity(id) < quantity))
    return 'Faltam materiais na mochila.'
  if (
    recipe.tools.some(({ id, quantity }) => {
      const consumed = recipe.materials.reduce(
        (total, item) => total + (item.id === id ? item.quantity : 0),
        0,
      )
      return pack.quantity(id) < quantity + consumed
    })
  )
    return 'Falta uma ferramenta na mochila.'
  if (!pack.canExchange(recipe.materials, recipe.output)) return 'Não há espaço para o resultado.'
}
