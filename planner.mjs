// Each robot has a fixed destination. One tick permits a wait or one cardinal move.
export function parse(rows) {
  const width = rows[0]?.length
  if (!width || rows.some(row => row.length !== width || /[^#.ABCabc]/.test(row)))
    throw Error('Use rectangular maps with walls, floor, and robot pairs.')
  const cells = rows.join('')
  if (cells.length > 100) throw Error('Maps support up to 100 cells.')
  const starts = [], goals = []
  for (const id of 'ABC') {
    const end = id.toLowerCase()
    if (id === 'C' && !cells.includes(id) && !cells.includes(end)) break
    for (const mark of [id, end]) {
      if (!cells.includes(mark) || cells.indexOf(mark) !== cells.lastIndexOf(mark))
        throw Error('Each robot needs one start and one matching dock.')
    }
    starts.push(cells.indexOf(id))
    goals.push(cells.indexOf(end))
  }
  const moves = [...cells].map((cell, i) => cell === '#' ? [] :
    [i, i-width, i+width, i-1, i+1].filter(j =>
      cells[j] && cells[j] !== '#' && Math.abs(i%width-j%width) + Math.abs(Math.floor(i/width)-Math.floor(j/width)) <= 1))
  return {width, cells, starts, goals, moves}
}

// Breadth-first distances also supply an admissible bound for joint A*.
function distances(moves, goal) {
  const d = moves.map(() => Infinity)
  const queue = [goal]
  d[goal] = 0
  for (const cell of queue) {
    for (const next of moves[cell]) {
      if (d[next] === Infinity) {
        d[next] = d[cell]+1
        queue.push(next)
      }
    }
  }
  return d
}

export function conflict(before, after) {
  for (let i=0; i<after.length; i++) {
    for (let j=0; j<i; j++) {
      if (after[i] === after[j]) return 'shared cell'
      if (after[i] === before[j] && after[j] === before[i]) return 'head-on swap'
    }
  }
  return null
}

export function solve(rows, limit=50000) {
  const {moves, starts, goals} = parse(rows)
  const d = goals.map(goal => distances(moves, goal))
  const ranked = d.map(cost => moves.map(options => [...options].sort((a,b) => cost[b]-cost[a])))
  const estimate = pos => Math.max(...pos.map((cell,i) => d[i][cell]))
  const bound = estimate(starts)
  if (!Number.isFinite(bound)) throw Error('A dock is disconnected. Open a path to it.')

  // Compare with independent routes, stopping at the first unsafe tick.
  let solo = starts, warning = null
  for (let tick=1; tick<=bound; tick++) {
    const next = solo.map((cell,i) => moves[cell].find(n => d[i][n] < d[i][cell]) ?? cell)
    const kind = conflict(solo, next)
    if (kind) {
      warning = {tick, kind}
      break
    }
    solo = next
  }

  // Integer priorities never decrease along an edge. Use LIFO buckets for ties.
  const buckets = []
  const best = new Map()
  let priority = bound, queued = 0, expanded = 0
  function offer(pos, time, parent) {
    const key = pos.join(',')
    if ((best.get(key) ?? Infinity) <= time) return
    best.set(key, time)
    const f = time + estimate(pos)
    if (!buckets[f]) buckets[f] = []
    buckets[f].push({pos, time, key, parent})
    queued++
  }
  offer(starts, 0, null)
  while (queued) {
    while (!buckets[priority]?.length) priority++
    const node = buckets[priority].pop()
    queued--
    if (best.get(node.key) !== node.time) continue
    if (estimate(node.pos) === 0) {
      const frames = []
      for (let n=node; n; n=n.parent) frames.push(n.pos)
      return {frames:frames.reverse(), bound, warning, expanded}
    }
    if (++expanded > limit) throw Error('Search budget reached. Try fewer obstacles or a smaller map.')
    const next = []
    function extend(i) {
      if (i === node.pos.length) {
        offer([...next], node.time+1, node)
        return
      }
      for (const cell of ranked[i][node.pos[i]]) {
        next.push(cell)
        if (!conflict(node.pos, next)) extend(i+1)
        next.pop()
      }
    }
    extend(0)
  }
  throw Error('No collision-free schedule exists. Add a passing bay.')
}
