import test from 'node:test'
import assert from 'node:assert/strict'
import {solve, parse, conflict} from './planner.mjs'
import {maps} from './maps.mjs'

for (const [name,rows] of Object.entries(maps)) {
  test(name+' reaches every dock with legal moves', () => {
    const {starts,goals,moves} = parse(rows)
    const {frames,bound} = solve(rows)
    assert.deepEqual(frames[0], starts)
    assert.deepEqual(frames.at(-1), goals)
    assert.ok(frames.length-1 >= bound)
    frames.slice(1).forEach((frame,t) => {
      assert.equal(conflict(frames[t],frame), null)
      frame.forEach((cell,i) => assert.ok(moves[frames[t][i]].includes(cell)))
    })
  })
}

test('passing bay removes a collision for two extra ticks', () => {
  const result = solve(maps['Passing bay'])
  assert.deepEqual(result.warning,{tick:3,kind:'shared cell'})
  assert.equal(result.frames.length-1,result.bound+2)
})

test('detect head-on swaps but allow following', () => {
  assert.equal(conflict([4,5],[5,4]),'head-on swap')
  assert.equal(conflict([4,5],[5,6]),null)
})

test('distinguish impossible, disconnected and exhausted searches', () => {
  assert.throws(() => solve(['Ab.aB']), /No collision-free/)
  assert.throws(() => solve(['A#aBb']), /disconnected/)
  assert.throws(() => solve(maps.Crossroads,1), /budget/)
})

test('reject invalid inputs and prevent wrapping at edges', () => {
  for (const rows of [[],['AabB','...'],['AaaB'],['A?abB'],['AabBC']])
    assert.throws(() => parse(rows))
  assert.ok(!parse(['Aa','Bb']).moves[1].includes(2))
})

// Independent two-agent oracle on a 2x3 board.
function shortest(a,b,x,y) {
  const adj = [[0,1,3],[0,1,2,4],[1,2,5],[0,3,4],[1,3,4,5],[2,4,5]]
  const seen = new Set()
  const queue = [[a,b,0]]
  for (const [i,j,t] of queue) {
    if (i === x && j === y) return t
    if (seen.has(i*6+j)) continue
    seen.add(i*6+j)
    for (const p of adj[i]) for (const q of adj[j])
      if (p !== q && !(p === j && q === i)) queue.push([p,q,t+1])
  }
}

test('optimal makespan on all 360 placements of two starts and two docks', () => {
  let count = 0
  for (let n=0; n<6**4; n++) {
    const ids = [0,1,2,3].map(i => Math.floor(n/6**i)%6)
    if (new Set(ids).size < 4) continue
    const cells = Array(6).fill('.')
    ids.forEach((id,i) => cells[id] = 'ABab'[i])
    const rows = [cells.slice(0,3).join(''),cells.slice(3).join('')]
    assert.equal(solve(rows).frames.length-1,shortest(...ids),rows.join('/'))
    count++
  }
  assert.equal(count,360)
})
