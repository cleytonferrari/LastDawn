import { campFire, house, workshopDoor } from './layout.ts'

export const shelter = { x: 18.55, z: 4.38, width: 1.68, depth: 1.65 }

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
    text: '“Deixei o reservatório cheio. Se a bomba parar, a torneira fica atrás da ilha.”',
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
] as const

export type FieldNoteId = (typeof fieldNotes)[number]['id']
