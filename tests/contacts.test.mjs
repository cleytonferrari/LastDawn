import assert from 'node:assert/strict'
import test from 'node:test'
import { ladderPose, rungs, vaultPose } from '../src/world/contacts.ts'
import { ladders, platforms, vaults, Traversal } from '../src/world/traversal.ts'

for (const id of ['tower', 'container']) {
  test(`${id}: apoio alternado nos degraus e transferência contínua até o piso`, () => {
    const { bottom, top } = ladders[id]
    const run = Math.hypot(top.x - bottom.x, top.z - bottom.z)
    const r = rungs[id],
      deck = platforms[id].y
    const pose = (t) => ladderPose(id, t, 0.005, deck, run)
    const height = (n) => r.first + (n - 1) * r.spacing + r.thickness / 2
    for (let step = 1; step < r.count - 1; step++) {
      const t = ((step + 0.5) * 0.73) / (r.count - 1)
      const foot = pose(t).feet[step % 2]
      assert.equal(foot.y, height(step))
      assert.ok(Math.abs(foot.forward + 0.085 - r.forward) < 1e-8)
    }
    const mantle = pose(0.76)
    assert.ok(mantle.hands.every((hand) => Math.abs(hand.y - deck - 0.052) < 0.005))
    assert.ok(pose(0.87).feet.some((foot) => Math.abs(foot.y - deck) < 1e-8))
    let previous = pose(0)
    for (let i = 1; i <= 1000; i++) {
      const current = pose(i / 1000)
      const before = [previous.root, ...previous.feet, ...previous.hands]
      for (const [j, p] of [current.root, ...current.feet, ...current.hands].entries()) {
        assert.ok(Math.hypot(p.forward - before[j].forward, p.y - before[j].y) < 0.03)
      }
      previous = current
    }
    assert.ok(previous.feet.every((p) => p.y === deck && p.forward === run))
  })
}

for (const [id, surface] of Object.entries(vaults)) {
  test(`${id}: as palmas apoiam o giro enquanto os dois pés passam de lado`, () => {
    const run = surface.ends[1].x - surface.ends[0].x
    for (const sign of [-1, 1]) {
      const pose = (t) => vaultPose(t, 0.005, 0.01, run, surface, sign)
      const plant = pose(0.2)
      assert.deepEqual(plant.hands, pose(0.25).hands)
      for (const hand of plant.hands) {
        assert.ok(Math.abs(hand.y - surface.top - 0.055) < 1e-8)
        assert.ok(Math.abs(hand.forward - run / 2) < surface.width / 2)
      }
      let last = -1
      for (let i = 0; i <= 100; i++) {
        const p = pose(i / 100)
        assert.ok(p.root.forward > last)
        last = p.root.forward
        for (const foot of p.feet) {
          if (Math.abs(foot.forward - run / 2) <= surface.width / 2) assert.ok(foot.y > surface.top)
        }
      }
      assert.ok(pose(0.5).feet.every((foot) => foot.lateral * sign > 0.4))
      assert.ok(pose(1).feet.every((foot) => Math.abs(foot.y - 0.01) < 1e-9))
    }
  })
}

test('a subida aguarda o alinhamento mesmo com o comando vertical pressionado', () => {
  const nav = new Traversal([], [])
  const p = { ...ladders.tower.bottom, y: 0.005 }
  nav.startClimb('tower')
  nav.update(p, { x: -1, z: 1 }, 0.2, 0)
  assert.equal(nav.passage.progress, 0)
  assert.equal(nav.pose, undefined)
  nav.update(p, { x: -1, z: 1 }, 0.2, ladders.tower.yaw)
  assert.ok(nav.passage.progress > 0)
})
