export const categories = {
  material: 'Material',
  consumable: 'Consumível',
  container: 'Recipiente',
} as const

type Definition = {
  name: string
  description: string
  category: keyof typeof categories
  icon: string
  maxStack: number
  usable: boolean
}

export const catalog = {
  wood: {
    name: 'Madeira',
    description: 'Tábuas reaproveitadas, com as pontas lascadas e marcas dos pregos antigos.',
    category: 'material',
    icon: 'items/wood.png',
    maxStack: 20,
    usable: false,
  },
  scrap: {
    name: 'Sucata metálica',
    description: 'Fragmentos de chapa e uma peça enferrujada, ainda úteis como matéria-prima.',
    category: 'material',
    icon: 'items/scrap.png',
    maxStack: 20,
    usable: false,
  },
  'canned-food': {
    name: 'Alimento enlatado',
    description: 'Uma lata fechada, com rótulo desbotado e pequenos amassados.',
    category: 'consumable',
    icon: 'items/canned-food.png',
    maxStack: 5,
    usable: true,
  },
  'empty-bottle': {
    name: 'Garrafa vazia',
    description: 'Uma garrafa reaproveitável, com tampa firme e o rótulo quase apagado.',
    category: 'container',
    icon: 'items/empty-bottle.png',
    maxStack: 5,
    usable: false,
  },
  'water-bottle': {
    name: 'Garrafa com água',
    description: 'Uma garrafa tampada, quase cheia, com marcas de uso no gargalo.',
    category: 'consumable',
    icon: 'items/water-bottle.png',
    maxStack: 5,
    usable: true,
  },
  cloth: {
    name: 'Tecido',
    description: 'Retalhos resistentes, dobrados e amarrados com uma tira de pano.',
    category: 'material',
    icon: 'items/cloth.png',
    maxStack: 20,
    usable: false,
  },
} as const satisfies Record<string, Definition>

export type ItemId = keyof typeof catalog
export const itemIds = Object.keys(catalog) as ItemId[]
