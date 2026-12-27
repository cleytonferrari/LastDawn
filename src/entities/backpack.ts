import type { Shapes } from '../graphics/shapes.ts'

export function buildBackpack(
  { box }: Pick<Shapes, 'box'>,
  { x, y, z }: { x: number; y: number; z: number },
) {
  box('#605041', x, y + 0.35, z - 0.25, 0.45, 0.54, 0.24)
  box('#403b34', x, y + 0.45, z - 0.26, 0.47, 0.06, 0.26)
  box('#79664e', x, y + 0.29, z - 0.38, 0.34, 0.22, 0.07)
  box('#9a8a6c', x - 0.1, y + 0.31, z - 0.419, 0.11, 0.025, 0.009).rotation.z = -0.18
  for (const side of [-1, 1])
    box('#605041', x + side * 0.17, y + 0.4, z + 0.154, 0.054, 0.42, 0.055).rotation.z =
      -side * 0.12
}
