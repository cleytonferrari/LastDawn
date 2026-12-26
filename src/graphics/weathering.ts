import type { Shapes } from './shapes.ts'

export function seededRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

export const weathered = {
  timber: ['#77634c', '#665244', '#896d51', '#927b60', '#58493c'],
  rust: ['#573b32', '#83523e', '#9e6148', '#6c483b', '#a5785b'],
  olive: ['#575c3d', '#676d43', '#767b50', '#898659', '#5b684c'],
  straw: ['#89764d', '#a49362', '#706044', '#b2a076'],
  stone: ['#837d70', '#9e9381', '#726e63', '#a99a84'],
}

export function pick<T>(values: readonly T[], roll: number) {
  return values[Math.floor(roll * values.length)]
}

// Mancha facetada; o plano pode ser vertical (XY/YZ) ou horizontal (XZ).
export function chip(
  shapes: Pick<Shapes, 'facet'>,
  color: string,
  x: number,
  y: number,
  z: number,
  width: number,
  length: number,
  plane: 'xy' | 'yz' | 'xz',
  skew: number,
) {
  const points = [-0.52, -0.21, -0.28, 0.49, 0.45, 0.32, 0.51, -0.4]
  const vertices: number[] = []
  for (let i = 0; i < points.length; i += 2) {
    const v = points[i + 1] * length
    const u = (points[i] + points[i + 1] * skew) * width
    if (plane === 'xy') vertices.push(x + u, y + v, z)
    else if (plane === 'yz') vertices.push(x, y + v, z + u)
    else vertices.push(x + u, y, z + v)
  }
  // A mesma função atende superfícies visíveis de fachadas opostas.
  shapes.facet(color, [...vertices, ...vertices], [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4])
}
