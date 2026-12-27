// O posto permanece na origem. As dimensões são dadas no plano XZ.
export const side = 22.5
export const edge = side / 2
export const mapBounds = { minX: -edge, maxX: side, minZ: -edge, maxZ: edge + 5 }
export const mapWidth = mapBounds.maxX - mapBounds.minX
export const mapDepth = mapBounds.maxZ - mapBounds.minZ
export const mapCenterX = (mapBounds.minX + mapBounds.maxX) / 2
export const mapCenterZ = (mapBounds.minZ + mapBounds.maxZ) / 2
export const roadZ = -3.3
export const asphaltHalfWidth = 1.55
export const shoulderHalfWidth = 1.835
export const house = { x: -8.4, z: 12.55, width: 3.5, depth: 3.1 }
export const watchtower = { x: -1.65, z: 4.4 }
const caveFront = 11.2
export const cave = {
  x: 2.65,
  z: (caveFront + mapBounds.maxZ) / 2,
  width: 4.15,
  depth: mapBounds.maxZ - caveFront,
}
export const caveEntrance = { x: cave.x, z: cave.z - cave.depth / 2 }
const bunkerFront = 13.2
export const bunker = {
  x: cave.x,
  z: (bunkerFront + mapBounds.maxZ) / 2,
  width: 3.11,
  depth: mapBounds.maxZ - bunkerFront,
}
export const bunkerDoor = { x: bunker.x + 0.32, z: bunkerFront, width: 1.08 }
export const bunkerFloor = 0.022
export const bunkerCrate = {
  x: bunker.x + 1.08,
  z: mapBounds.maxZ - 0.43,
  width: 0.83,
  depth: 0.52,
}
export const bunkerBackpack = { x: bunker.x + 0.08, z: mapBounds.maxZ - 0.5 }
export const bunkerKeypad = { x: bunkerDoor.x + 0.77, y: 1.22, z: bunkerDoor.z - 0.115 }
export const container = { x: -4.1, z: -8.4, width: 4.6, depth: 1.95 }
export const truckPosition = { x: -1.13, z: -3.56 }
export const truckTailgate = { x: truckPosition.x - 2.31, z: truckPosition.z }
export const playerStart = { x: -edge + 0.5, z: roadZ, yaw: Math.PI / 2 }
export const crates = [
  { id: 'crate-west', x: 2.85, z: 2.5 },
  { id: 'crate-east', x: 3.9, z: 2.51 },
  { id: 'crate-road', x: 3.6, z: 1.44 },
]
export const clearing = { x: 1.2, z: -8.65, width: 4.4, depth: 3.9 }

// Estruturas e aproximações da campanha no setor leste.
export const workshop = { x: 15.1, z: 0.65, width: 4.3, depth: 3.2 }
export const workshopDoor = { x: workshop.x, z: workshop.z - workshop.depth / 2 }
export const workshopFloor = 0.035
export const workbench = { x: 15.7, z: 1.65, width: 1.65, depth: 0.66, y: 1.02 }
export const campsite = { x: 14.5, z: 5.5 }
export const campFire = { x: campsite.x + 0.86, z: campsite.z - 1.29 }
export const playgroundSwing = { x: 19.72, z: 14.28 }
export const swingSeatOffsets = [-0.51, 0.48] as const
export const playgroundSlide = {
  x: playgroundSwing.x - 1.86,
  deckZ: playgroundSwing.z + 0.4,
  height: 1.11,
  run: 1.64,
  drop: 0.95,
}
export const slideLadder = {
  x: playgroundSlide.x,
  z: playgroundSlide.deckZ + 0.93,
}
export const slideExit = {
  x: playgroundSlide.x,
  z: playgroundSlide.deckZ - playgroundSlide.run - 0.64,
}
export const wreck = { x: 13.7, z: -6.85, width: 3.2, depth: 1.55 }
export const fuelStation = { x: 19.05, z: -7.35, width: 4.6, depth: 3.3 }
export const fuelTank = { x: 19.55, z: -8.35, width: 1.9, depth: 0.82 }
export const fuelPump = {
  x: fuelStation.x - 1.13,
  z: fuelStation.z + 0.32,
  width: 0.54,
  depth: 0.4,
}
export const workshopPanel = { x: 16.35, z: workshop.z + workshop.depth / 2 + 0.055 }
export const destinationSign = { x: workshop.x - workshop.width / 2 - 1.78, z: -1.06 }
export const serviceGate = { x: mapBounds.maxX - 1.45, z: 0.75, width: 1.6 }
export const serviceGateStand = { x: serviceGate.x, z: serviceGate.z + 0.59, radius: 0.72 }
export const chapterExit = { x: mapBounds.maxX - 0.85, z: roadZ }
export const chapterSites = {
  'workshop-bench': { x: workbench.x, z: workbench.z - 0.75, radius: 0.85 },
  'camp-hammer': { x: campsite.x + 1.35, z: campsite.z - 0.55, radius: 0.75 },
  'wreck-metal': { x: wreck.x + 0.69, z: wreck.z + 1.24, radius: 0.8 },
  'station-fuel': { x: fuelTank.x + 0.42, z: fuelTank.z + 0.85, radius: 0.85 },
  'station-pump': { x: fuelPump.x, z: fuelPump.z + 0.73, radius: 0.7 },
  'workshop-power': { x: workshopPanel.x, z: workshopPanel.z + 0.65, radius: 0.68 },
}
export const serviceTrail = [
  [6.55, 6.9],
  [7.2, 7.3],
  [8.65, 7.45],
  [10.5, 6.75],
  [11.18, 5.6],
  [12.35, 5.55],
  [12.85, 4.38],
  [14.35, 4.58],
  [15.55, 3.36],
  [16.65, 3.05],
  [chapterSites['workshop-power'].x, chapterSites['workshop-power'].z],
  [17.35, 3.02],
  [18.3, 3.06],
  [serviceGate.x, 2.8],
  [serviceGateStand.x, serviceGateStand.z],
  [serviceGate.x, serviceGate.z],
  [serviceGate.x, roadZ + shoulderHalfWidth],
]

export const lake = [
  { x: 8.5, z: 3.55, radius: 2.08 },
  { x: 8.15, z: 1.85, radius: 1.48 },
  { x: 7.85, z: 5.1, radius: 1.52 },
]
export const waterY = -0.065

export function shoreDistance(x: number, z: number) {
  let distance = Infinity
  for (const part of lake)
    distance = Math.min(distance, Math.hypot(x - part.x, z - part.z) - part.radius)
  return distance
}

export const hills = [
  { x: -7.85, z: 7.85, rx: 3.4, rz: 3.35, height: 1.15 },
  { x: -3.9, z: 8.9, rx: 4.6, rz: 2.35, height: 0.68 },
  { x: 2, z: 8.85, rx: 4.2, rz: 2.4, height: 0.81 },
  { x: 7.85, z: -8.2, rx: 3.4, rz: 3.05, height: 1.05 },
  { x: -9.1, z: -8.45, rx: 2.15, rz: 2.75, height: 0.68 },
]

export const northTrails = [
  [
    [-7.75, 7.9],
    [-8.35, 9.2],
    [house.x, house.z - house.depth / 2 - 0.58],
  ],
  [
    [house.x, house.z - house.depth / 2 - 0.58],
    [-7.08, 10.46],
    [-5.7, 10.54],
    [-4.75, 10.79],
    [-4.01, 10.66],
    [-3.75, 9.25],
    [-2.6, 8.85],
    [-0.65, 8.61],
    [1.25, 9.59],
    [caveEntrance.x, caveEntrance.z - 1],
  ],
  [
    [-0.45, -1.46],
    [0.32, 0.46],
    [0.39, 1.33],
    [0.75, 2.35],
    [1.06, 2.69],
    [watchtower.x + 2.64, watchtower.z - 0.48],
    [1.28, 5.42],
    [2.5, 6.6],
    [2.55, 7.65],
    [3.1, 8.55],
    [caveEntrance.x, caveEntrance.z - 1],
  ],
  [
    [12.85, 4.38],
    [12.57, 5.4],
    [12.54, 6.63],
    [13.81, 7.44],
    [15.27, 7.45],
    [15.95, 6.83],
    [16.3, 7.1],
    [17.6, 8.49],
    [18, 10.11],
    [19.12, 11.15],
    [19.46, 12.55],
    [playgroundSwing.x, playgroundSwing.z - 1.09],
  ],
]

// Cada trecho é uma linha central; o terreno pinta as bordas da trilha.
const paths = [
  [
    [-6.45, -1.5],
    [-6.55, -0.29],
    [-6.4, 0.5],
    [-6.8, 2.4],
    [-7.75, 3.5],
    [-8.4, 5.5],
    [-7.75, 7.9],
    [-5.5, 8.7],
    [-2.2, 8.1],
    [0.25, 8.5],
    [2.5, 8.7],
    [5.1, 7.75],
    [6.55, 6.9],
  ],
  ...northTrails,
  [
    [caveEntrance.x, caveEntrance.z - 1],
    [caveEntrance.x, caveEntrance.z],
    [caveEntrance.x, caveEntrance.z + 0.9],
    [bunkerDoor.x, bunkerDoor.z - 0.64],
    [bunkerDoor.x, bunkerDoor.z],
  ],
  serviceTrail,
  [
    [6.1, -1.5],
    [5.8, -0.25],
    [6.3, 1.1],
    [6.2, 1.75],
  ],
  [
    [-2.85, -5.1],
    [-2.6, -6.25],
    [-1.25, -7.2],
    [-1.12, -8.35],
  ],
  [
    [6.35, -5.1],
    [6.3, -6.4],
    [7.7, -8.15],
    [9.35, -8.5],
  ],
  [
    [14.85, -1.64],
    [workshopDoor.x, workshopDoor.z],
  ],
  [
    [13.1, -1.6],
    [12.25, -0.45],
    [12.15, 2.9],
    [12.85, 4.38],
    [14.35, 4.58],
  ],
  [
    [12.45, -4.96],
    [12.2, -5.75],
    [13.7, -5.56],
  ],
  [
    [17.45, -4.92],
    [17.6, -5.75],
    [19.25, -6.35],
    [20.7, -6.12],
    [21.05, -4.96],
  ],
]

export function pathDistance(x: number, z: number) {
  let best = Infinity
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1]
      const dx = path[i][0] - ax,
        dz = path[i][1] - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2)
    }
  }
  return Math.sqrt(best)
}
