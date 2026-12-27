export const categories = {
  material: 'Material',
  consumable: 'Consumível',
  container: 'Recipiente',
  tool: 'Ferramenta',
  component: 'Componente',
} as const

type Definition = {
  name: string
  description: string
  category: keyof typeof categories
  icon: string
  maxStack: number
  usable: boolean
  campaign?: true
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
  'truck-key': {
    name: 'Chave da caminhonete',
    description: 'Uma chave de ignição com uma etiqueta verde presa à argola.',
    category: 'component',
    icon: 'items/truck-key.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'car-battery': {
    name: 'Bateria automotiva',
    description: 'Uma bateria pesada, com terminais marcados em vermelho e cinza.',
    category: 'component',
    icon: 'items/car-battery.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'spare-headlight': {
    name: 'Farol reserva',
    description: 'Um farol compatível com o encaixe vazio na frente da caminhonete.',
    category: 'component',
    icon: 'items/spare-headlight.svg',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  hammer: {
    name: 'Martelo',
    description: 'Um martelo de oficina com cabo de madeira e cabeça de aço.',
    category: 'tool',
    icon: 'items/hammer.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'metal-bar': {
    name: 'Barra de metal',
    description: 'Uma barra grossa de aço, com uma extremidade cortada e sinais de ferrugem.',
    category: 'material',
    icon: 'items/metal-bar.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  crowbar: {
    name: 'Pé de cabra',
    description: 'Uma alavanca improvisada, com ponta achatada e gancho curto.',
    category: 'tool',
    icon: 'items/crowbar.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'empty-fuel-can': {
    name: 'Galão vazio',
    description: 'Um galão metálico leve, com alça e tampa de vedação.',
    category: 'container',
    icon: 'items/empty-fuel-can.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'filled-fuel-can': {
    name: 'Galão com combustível',
    description: 'O galão está cheio, com a tampa firmemente fechada.',
    category: 'container',
    icon: 'items/filled-fuel-can.png',
    maxStack: 1,
    usable: false,
    campaign: true,
  },
  'water-filter': {
    name: 'Filtro de campo',
    description: 'Um filtro reutilizável. Leve-o ao lago para encher garrafas com água tratada.',
    category: 'tool',
    icon: 'items/water-filter.svg',
    maxStack: 1,
    usable: false,
  },
  'treated-water': {
    name: 'Garrafa com água tratada',
    description: 'A marca clara distingue esta garrafa, que recupera mais hidratação.',
    category: 'consumable',
    icon: 'items/treated-water.svg',
    maxStack: 5,
    usable: true,
  },
  kindling: {
    name: 'Lenha preparada',
    description: 'Um feixe para reacender a fogueira do acampamento e recuperar energia.',
    category: 'material',
    icon: 'items/kindling.svg',
    maxStack: 5,
    usable: false,
  },
} as const satisfies Record<string, Definition>

export type ItemId = keyof typeof catalog
export const itemIds = Object.keys(catalog) as ItemId[]

export function isCampaignItem(id: ItemId) {
  return 'campaign' in catalog[id]
}
