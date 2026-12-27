import type { Shapes } from '../graphics/shapes.ts'
import type { ItemId } from './catalog.ts'

// Modelos em torno da origem, sem dependência da mochila nem da interface.
export function buildItem(shapes: Shapes, id: ItemId) {
  const { box, cylinder, group } = shapes
  group(`item-${id}`, false)
  switch (id) {
    case 'wood':
      box('#947354', 0, -0.18, 0, 1.57, 0.21, 0.51).rotation.y = -0.24
      box('#b09064', -0.07, 0.08, 0.04, 1.5, 0.18, 0.52).rotation.y = 0.24
      box('#795b42', 0.03, 0.26, -0.14, 1.28, 0.17, 0.36).rotation.y = -0.12
      box('#bd9a70', 0.02, 0.348, -0.13, 1.15, 0.007, 0.035).rotation.y = -0.12
      box('#5f4c3a', 0.43, 0.348, -0.19, 0.065, 0.008, 0.075).rotation.y = -0.28
      break
    case 'scrap':
      box('#6c716d', 0.02, -0.19, 0, 1.36, 0.09, 0.83).rotation.y = 0.32
      box('#975f47', 0.12, -0.08, -0.19, 0.78, 0.12, 0.37).rotation.y = -0.35
      box('#855840', 0.26, 0.05, 0.18, 0.63, 0.37, 0.19).rotation.z = 0.61
      cylinder('#9a9280', -0.32, 0.02, 0.02, 0.47, 0.32, 0.4, 6).rotation.z = -0.32
      cylinder('#494845', -0.36, 0.177, 0.02, 0.19, 0.035, 0.17, 6).rotation.z = -0.32
      box('#b58464', 0.59, -0.12, 0.01, 0.21, 0.04, 0.36).rotation.y = 0.32
      break
    case 'canned-food':
      cylinder('#827e6f', 0, 0, 0, 1.04, 1.02, 1.04, 10)
      cylinder('#908157', 0, -0.01, 0, 1.052, 0.74, 1.052, 10)
      cylinder('#b3a37a', 0, 0.25, 0, 1.061, 0.11, 1.061, 10)
      cylinder('#9c6951', 0, -0.23, 0, 1.065, 0.055, 1.065, 10)
      for (const y of [-0.49, 0.49]) cylinder('#bdb39d', 0, y, 0, 1.095, 0.055, 1.095, 10)
      cylinder('#857c6a', 0, 0.522, 0, 0.88, 0.018, 0.88, 10)
      cylinder('#d0c1a4', 0.08, 0.541, 0.01, 0.29, 0.038, 0.24, 7).scaling.z = 0.64
      break
    case 'water-bottle':
    case 'empty-bottle': {
      const full = id === 'water-bottle'
      const body = full ? '#60868a' : '#919688'
      cylinder(body, 0, -0.24, 0, 0.72, 0.89, 0.76, 7)
      cylinder(full ? '#8eaaa3' : '#a9aa99', 0, 0.375, 0, 0.76, 0.35, 0.29, 7)
      cylinder(body, 0, 0.56, 0, 0.28, 0.2, 0.27, 7)
      cylinder(full ? '#3f5556' : '#766049', 0, 0.661, 0, 0.33, 0.14, 0.33, 8)
      cylinder(full ? '#949b81' : '#b0a586', 0, -0.02, 0, 0.78, 0.28, 0.78, 7)
      cylinder(full ? '#527477' : '#747a6f', 0, -0.56, 0, 0.74, 0.09, 0.74, 7)
      break
    }
    case 'cloth':
      box('#726a56', 0, -0.21, 0, 1.12, 0.22, 0.88).rotation.y = 0.08
      box('#9c9073', 0.06, -0.008, 0.04, 1.18, 0.22, 0.81).rotation.y = -0.16
      box('#aba083', -0.03, 0.18, -0.05, 1.04, 0.2, 0.81).rotation.y = 0.08
      box('#655747', 0.05, 0, -0.015, 0.135, 0.58, 0.94).rotation.y = 0.13
      box('#7c6d56', 0.05, 0.302, 0.04, 0.23, 0.104, 0.22).rotation.y = -0.33
      box('#b3a88c', 0.31, 0.051, 0.43, 0.35, 0.09, 0.24).rotation.x = 0.32
      break
  }
}
