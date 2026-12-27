import { bunker, campFire, house, playgroundSwing, workshopDoor } from './layout.ts'

export const shelter = { x: 18.55, z: 4.38, width: 1.68, depth: 1.65 }
export const bunkerCode = '0714'

const bunkerPhotoPoint = { x: bunker.x + bunker.width / 2 - 0.075, y: 1.23, z: 14.64 }

export const bunkerFamilyPhoto = {
  id: 'bunker-family-photo',
  title: 'Retrato de Marta, Elias e Lia',
  text: 'No verso: “Elias fechou o posto mais cedo para o aniversário de Lia. Marta fez o bolo; o irmão tirou a foto com o temporizador e mal chegou a tempo. Depois da enchente, Elias trouxe o retrato para cá. Pediu que eu lembrasse das duas assim, com farinha nas mãos, rindo. — N.”',
  point: bunkerPhotoPoint,
  area: { x: bunkerPhotoPoint.x - 0.4, z: bunkerPhotoPoint.z, radius: 0.92 },
  insideBunker: true,
} as const

export const playgroundNote = {
  id: 'lia-swing',
  title: 'O balanço de Lia',
  text: 'Na madeira: “Lia — 7 anos. O primeiro empurrão é da sua mãe. O segundo é meu. — Tio Elias”',
  point: { x: playgroundSwing.x, y: 2.03, z: playgroundSwing.z - 0.105 },
  area: { x: playgroundSwing.x, z: playgroundSwing.z - 0.91, radius: 0.72 },
} as const

export const fieldNotes = [
  {
    id: 'house-photo',
    title: 'Foto da família',
    text: 'No verso: “Vila Nova, primeiro verão. A estrada ainda era de terra.”',
    point: { x: house.x + 1.27, y: 0.73, z: house.z + 1.05 },
    stand: { x: house.x + 0.37, z: house.z + 0.83 },
    insideHouse: true,
  },
  {
    id: 'workshop-log',
    title: 'Registro da oficina',
    text: '“O quadro atrás da oficina alimenta a bomba. Se não der para religar, a torneira do reservatório fica atrás da ilha.”',
    point: { x: workshopDoor.x + 1.3, y: 1.26, z: workshopDoor.z - 0.025 },
    stand: { x: workshopDoor.x + 1.3, z: workshopDoor.z - 0.58 },
  },
  {
    id: 'shelter-note',
    title: 'Bilhete do abrigo',
    text: '“Se você chegou até aqui, siga para Vila Nova. Deixei a estrada marcada. — N.”',
    point: { x: shelter.x + 0.15, y: 0.38, z: shelter.z + 0.61 },
    stand: { x: shelter.x + 0.1, z: shelter.z + 0.21 },
  },
  {
    id: 'camp-marker',
    title: 'Recado no acampamento',
    text: '“Cobri os mantimentos com chapa, subindo pela trilha para leste. Tem de passar abaixado.”',
    point: { x: campFire.x - 0.29, y: 0.04, z: campFire.z - 0.16 },
    stand: { x: campFire.x - 0.73, z: campFire.z - 0.25 },
  },
  {
    id: 'grave-marta',
    title: 'Lápide de Marta',
    headstone: 'MARTA',
    text: `“Na noite da enchente, Marta levou três crianças até a torre. Voltou pela quarta. Achamos as duas na manhã seguinte, de mãos dadas.”\n\nNa base da lápide, Elias gravou: “Reserva — ${bunkerCode}”.`,
    point: { x: 10.06, y: 0.4, z: 15.6 },
    stand: { x: 10.06, z: 15.02 },
  },
  {
    id: 'grave-elias',
    title: 'Lápide de Elias',
    headstone: 'ELIAS',
    text: '“Nosso enfermeiro deu o último remédio à menina da casa do lago. Quando a febre o levou, deixamos a porta aberta: ele dizia que ninguém devia morrer esperando do lado de fora.”',
    point: { x: 11.34, y: 0.4, z: 15.72 },
    stand: { x: 11.34, z: 15.14 },
  },
  bunkerFamilyPhoto,
  playgroundNote,
] as const

export type FieldNoteId = (typeof fieldNotes)[number]['id']
export type StoryText = { title: string; text: string }
