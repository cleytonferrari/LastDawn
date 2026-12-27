import type { Shapes } from '../graphics/shapes.ts'
import type { ItemId } from './catalog.ts'

// Modelos em torno da origem, sem dependência da mochila nem da interface.
export function buildItem(shapes: Shapes, id: ItemId) {
  const { box, cylinder, group, facet } = shapes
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
    case 'treated-water':
    case 'empty-bottle': {
      const full = id !== 'empty-bottle'
      const body = full ? '#60868a' : '#919688'
      cylinder(body, 0, -0.24, 0, 0.72, 0.89, 0.76, 7)
      cylinder(full ? '#8eaaa3' : '#a9aa99', 0, 0.375, 0, 0.76, 0.35, 0.29, 7)
      cylinder(body, 0, 0.56, 0, 0.28, 0.2, 0.27, 7)
      cylinder(
        id === 'treated-water' ? '#d9cdbc' : full ? '#3f5556' : '#766049',
        0,
        0.661,
        0,
        0.33,
        0.14,
        0.33,
        8,
      )
      cylinder(
        id === 'treated-water' ? '#c6d0b7' : full ? '#949b81' : '#b0a586',
        0,
        -0.02,
        0,
        0.78,
        0.28,
        0.78,
        7,
      )
      cylinder(full ? '#527477' : '#747a6f', 0, -0.56, 0, 0.74, 0.09, 0.74, 7)
      break
    }
    case 'water-filter':
      cylinder('#636b5d', 0, -0.06, 0, 0.58, 0.88, 0.75, 8)
      cylinder('#a3967b', 0, 0.42, 0, 0.62, 0.14, 0.67, 8)
      cylinder('#435046', 0, 0.51, 0, 0.38, 0.06, 0.38, 8)
      cylinder('#b4a489', 0, 0.14, 0, 0.63, 0.19, 0.61, 8)
      break
    case 'kindling':
      for (const [y, z, angle] of [
        [-0.14, -0.13, 0.12],
        [-0.14, 0.15, -0.07],
        [0.06, 0.04, -0.1],
        [0.18, -0.05, 0.16],
      ])
        box('#98744d', 0, y, z, 1.22, 0.17, 0.18).rotation.y = angle
      for (const x of [-0.34, 0.34])
        box('#c1ad8c', x, 0.03, 0, 0.099, 0.51, 0.53).rotation.x = -0.15
      break
    case 'cloth':
      box('#726a56', 0, -0.21, 0, 1.12, 0.22, 0.88).rotation.y = 0.08
      box('#9c9073', 0.06, -0.008, 0.04, 1.18, 0.22, 0.81).rotation.y = -0.16
      box('#aba083', -0.03, 0.18, -0.05, 1.04, 0.2, 0.81).rotation.y = 0.08
      box('#655747', 0.05, 0, -0.015, 0.135, 0.58, 0.94).rotation.y = 0.13
      box('#7c6d56', 0.05, 0.302, 0.04, 0.23, 0.104, 0.22).rotation.y = -0.33
      box('#b3a88c', 0.31, 0.051, 0.43, 0.35, 0.09, 0.24).rotation.x = 0.32
      break
    case 'truck-key': {
      box('#96958a', 0.35, 0, 0, 0.92, 0.1, 0.195)
      for (const dx of [0.29, 0.49, 0.71]) box('#a6a598', dx, 0, -0.12, 0.085, 0.1, 0.13)
      cylinder('#48443a', -0.25, 0, 0, 0.46, 0.14, 0.41, 6).scaling.x = 1.18
      box('#686259', -0.22, 0.08, 0, 0.22, 0.03, 0.105)
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        box(
          '#b2a98f',
          -0.54 + Math.cos(angle) * 0.15,
          0.045,
          Math.sin(angle) * 0.15,
          0.125,
          0.035,
          0.036,
        ).rotation.y = -angle + Math.PI / 2
      }
      box('#697755', -0.79, -0.016, 0.16, 0.28, 0.075, 0.27).rotation.y = -0.35
      box('#ad9a74', -0.81, 0.025, 0.177, 0.15, 0.01, 0.09).rotation.y = -0.35
      break
    }
    case 'car-battery':
      buildBattery(shapes, 0, 0, 0, 1)
      break
    case 'spare-headlight':
      box('#5b564b', 0, 0, 0, 1.05, 0.67, 0.38)
      box('#b5ad91', 0, 0, 0.205, 0.93, 0.55, 0.072)
      for (const x of [-0.31, -0.155, 0, 0.155, 0.31])
        box('#dfd4af', x, 0, 0.246, 0.035, 0.49, 0.017)
      box('#494b42', -0.18, -0.04, -0.23, 0.35, 0.23, 0.18)
      break
    case 'hammer':
      box('#977655', 0, -0.1, 0, 0.15, 1.28, 0.14).rotation.z = -0.06
      box('#6c5541', -0.039, -0.58, 0, 0.18, 0.34, 0.16).rotation.z = -0.06
      box('#676960', 0.025, 0.59, 0, 0.58, 0.22, 0.21)
      cylinder('#8d8c7d', 0.33, 0.59, 0, 0.27, 0.14, 0.25, 8).rotation.z = Math.PI / 2
      box('#5b5b51', -0.29, 0.53, 0, 0.24, 0.117, 0.2).rotation.z = 0.48
      for (const z of [-0.078, 0.078])
        box('#757468', -0.4, 0.438, z, 0.15, 0.078, 0.061).rotation.z = 0.78
      break
    case 'metal-bar':
      box('#756e5e', 0, 0, 0, 1.64, 0.158, 0.24)
      box('#918a78', -0.015, 0.08, -0.084, 1.61, 0.028, 0.055)
      box('#584e42', 0.05, 0.057, 0.045, 1.26, 0.034, 0.126)
      for (const [x, z, width] of [
        [-0.48, 0.04, 0.25],
        [-0.28, -0.05, 0.16],
        [0.51, 0.045, 0.32],
      ])
        box('#906449', x, 0.082, z, width, 0.012, 0.072).rotation.y = 0.17
      box('#a39b87', 0.825, 0, 0, 0.029, 0.156, 0.23).rotation.z = 0.21
      break
    case 'crowbar':
      box('#825343', -0.035, 0, 0, 0.145, 1.21, 0.136).rotation.z = 0.15
      box('#986d56', -0.057, -0.08, -0.072, 0.21, 0.036, 0.013).rotation.z = -0.2
      box('#8c6050', -0.21, 0.626, 0, 0.14, 0.34, 0.13).rotation.z = 0.62
      box('#795345', -0.372, 0.71, 0, 0.24, 0.13, 0.136).rotation.z = 0.24
      box('#a29a85', -0.492, 0.628, 0, 0.13, 0.24, 0.115).rotation.z = -0.27
      box('#a79c86', 0.092, -0.618, 0, 0.205, 0.22, 0.07).rotation.z = 0.29
      break
    case 'empty-fuel-can':
    case 'filled-fuel-can': {
      const filled = id === 'filled-fuel-can'
      const tone = filled ? '#855743' : '#717451'
      const edge = filled ? '#654537' : '#545941'
      const ridge = filled ? '#a16a50' : '#8a895e'
      box(tone, 0, -0.102, 0, 0.93, 0.995, 0.46)
      box(edge, 0, -0.61, 0, 0.97, 0.07, 0.483)
      box(edge, 0, 0.358, 0, 0.98, 0.061, 0.483)
      box(ridge, 0.02, 0.603, 0, 0.64, 0.09, 0.245)
      for (const x of [-0.25, 0.27]) box(tone, x, 0.495, 0, 0.12, 0.25, 0.22)
      cylinder('#675745', -0.355, 0.421, 0, 0.21, 0.14, 0.2, 8).rotation.z = 0.45
      for (const z of [-0.236, 0.236]) {
        for (const angle of [-0.67, 0.67])
          box(ridge, 0, -0.108, z, 0.06, 0.78, 0.024).rotation.z = angle
        if (filled)
          facet(
            '#c1a480',
            [
              -0.205,
              0.28,
              z * 1.06,
              0.231,
              0.28,
              z * 1.06,
              0.17,
              0.13,
              z * 1.06,
              -0.18,
              0.13,
              z * 1.06,
            ],
            [0, 1, 2, 0, 2, 3, 3, 2, 1, 3, 1, 0],
          )
      }
      break
    }
  }
}

export function buildBattery(shapes: Shapes, x: number, y: number, z: number, scale: number) {
  const { box, cylinder } = shapes
  box('#464942', x, y - 0.086 * scale, z, 1.31 * scale, 0.733 * scale, 0.95 * scale)
  box('#333831', x, y + 0.273 * scale, z, 1.36 * scale, 0.135 * scale, 0.99 * scale)
  box('#96917c', x, y - 0.08 * scale, z - 0.482 * scale, 0.78 * scale, 0.28 * scale, 0.028 * scale)
  box(
    '#625649',
    x - 0.107 * scale,
    y - 0.08 * scale,
    z - 0.5 * scale,
    0.29 * scale,
    0.05 * scale,
    0.022 * scale,
  )
  for (const sign of [-1, 1]) {
    const tx = x + sign * 0.43 * scale
    cylinder(
      sign < 0 ? '#9d6150' : '#67685e',
      tx,
      y + 0.347 * scale,
      z - 0.26 * scale,
      0.25 * scale,
      0.07 * scale,
    )
    cylinder('#a49f8a', tx, y + 0.415 * scale, z - 0.26 * scale, 0.137 * scale, 0.115 * scale)
  }
  box('#575950', x, y + 0.419 * scale, z + 0.26 * scale, 0.48 * scale, 0.09 * scale, 0.107 * scale)
  for (const sign of [-1, 1])
    box(
      '#575950',
      x + sign * 0.21 * scale,
      y + 0.373 * scale,
      z + 0.26 * scale,
      0.075 * scale,
      0.14 * scale,
      0.105 * scale,
    )
}
