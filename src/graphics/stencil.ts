import type { Shapes } from './shapes.ts'

const glyphs = {
  A: '010101111101101',
  C: '111100100100111',
  F: '111100110100100',
  I: '111010010010111',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '101111111111101',
  O: '111101101101111',
  P: '111101111100100',
  S: '111100111001111',
  T: '111010010010010',
  V: '101101101101010',
  2: '111001111100111',
  4: '101101111001001',
  ' ': '000000000000000',
}

// Incorpora as letras ao mesmo lote da placa, sem texturas ou malhas separadas.
export function paintStencil(
  { box }: Shapes,
  text: string,
  { x, y, z }: { x: number; y: number; z: number },
  size: number,
  color: string,
  face: -1 | 1,
) {
  const halfWidth = ((text.length * 4 - 1) * size) / 2
  for (const [i, letter] of [...text].entries()) {
    const glyph = glyphs[letter as keyof typeof glyphs] ?? glyphs[' ']
    for (const [pixel, paint] of [...glyph].entries()) {
      if (paint === '0') continue
      box(
        color,
        x - face * (-halfWidth + (i * 4 + (pixel % 3)) * size),
        y - Math.floor(pixel / 3) * size,
        z,
        size * 1.01,
        size * 1.01,
        0.009,
      )
    }
  }
}
