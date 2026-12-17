import {parse, solve} from './planner.mjs'
import {maps} from './maps.mjs'

const $ = id => document.getElementById(id)
const colors = ['#80e4ff','#ffc080','#e5abff']
let rows, frames, timer
const timeline = $('time')
const scenario = $('scenario')
for (const name of Object.keys(maps)) scenario.add(new Option(name,name))

function pause() {
  clearInterval(timer)
  timer = null
  $('play').textContent = 'Play'
}

function draw(tick) {
  timeline.value = tick
  $('tick').textContent = tick + ' / ' + (frames.length-1)
  $('step').disabled = tick === frames.length-1
  if ($('step').disabled) pause()
  const {cells, width, goals} = parse(rows)
  const grid = $('grid')
  const focus = [...grid.children].indexOf(document.activeElement)
  grid.style.gridTemplateColumns = 'repeat('+width+',1fr)'
  grid.replaceChildren()
  for (let i=0; i<cells.length; i++) {
    const tile = document.createElement('button')
    const wall = cells[i] === '#'
    const dock = goals.indexOf(i)
    const robot = frames[tick].indexOf(i)
    tile.className = 'cell' + (wall ? ' wall' : '')
    let label = wall ? 'Wall' : 'Floor'
    if (dock >= 0) {
      tile.style.setProperty('--dock',colors[dock])
      tile.classList.add('dock')
      tile.textContent = 'ABC'[dock]
      label = 'Dock '+tile.textContent
    }
    if (robot >= 0) {
      const piece = document.createElement('span')
      piece.className = 'robot'
      piece.style.setProperty('--bot',colors[robot])
      piece.textContent = 'ABC'[robot]
      tile.replaceChildren(piece)
      label += ', robot '+piece.textContent
    }
    tile.disabled = !'#.'.includes(cells[i])
    tile.setAttribute('aria-label',label+' at '+(Math.floor(i/width)+1)+','+(i%width+1))
    tile.onclick = () => {
      const y = Math.floor(i/width), x = i%width
      rows[y] = rows[y].slice(0,x)+(wall ? '.' : '#')+rows[y].slice(x+1)
      clearPlan('Layout edited. Plan routes to run the new layout.')
    }
    grid.append(tile)
  }
  if (focus >= 0) grid.children[focus]?.focus({preventScroll:true})
}

function clearPlan(message) {
  pause()
  frames = [parse(rows).starts]
  timeline.max = 0
  timeline.disabled = $('play').disabled = true
  $('stats').textContent = ''
  $('note').textContent = message
  draw(0)
}

function plan() {
  pause()
  try {
    const result = solve(rows)
    frames = result.frames
    const w = result.warning
    $('note').textContent = w ? 'Independent routes • '+w.kind+' at tick '+w.tick :
      'Independent routes have no conflicts.'
    $('stats').textContent = 'Lower bound '+result.bound+' ticks · Coordinated '+(frames.length-1)+' ticks · '+result.expanded+' states expanded'
    timeline.max = frames.length-1
    timeline.disabled = $('play').disabled = false
    draw(0)
  } catch (error) {
    clearPlan(error.message)
  }
}

scenario.onchange = $('reset').onclick = () => {
  rows = [...maps[scenario.value]]
  plan()
}
$('solve').onclick = plan
timeline.oninput = () => { pause(); draw(+timeline.value) }
$('step').onclick = () => { pause(); draw(+timeline.value+1) }
$('play').onclick = () => {
  if (timer) return pause()
  if (+timeline.value === frames.length-1) draw(0)
  $('play').textContent = 'Pause'
  timer = setInterval(() => draw(+timeline.value+1), 530)
}
scenario.onchange()
