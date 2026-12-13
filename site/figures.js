// Interactive versions of the published measurements. No model or archive is loaded.
const byId = id => document.getElementById(id)
const format = n => n.toLocaleString('en-US')
const percent = p => (100 * p).toFixed(p < .01 ? 2 : 1) + '%'
function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}

function selectOne(group, select) {
  const buttons = [...group.querySelectorAll('button')]
  for (const [i, button] of buttons.entries()) {
    button.onclick = () => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
      select(i)
    }
  }
  group.hidden = false
}

function highlightWall(values) {
  const bins = byId('bins')
  const marks = document.querySelectorAll('#wall [data-count]')
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1)
  const peak = Math.max(...counts.values())
  function choose(value) {
    for (const mark of marks)
      mark.classList.toggle('muted', value !== null && Number(mark.dataset.count) !== value)
    for (const item of bins.children)
      item.setAttribute('aria-pressed', String(item.value === String(value)))
    byId('selection').textContent = value === null
      ? format(values.length) + ' prints · Neighbours retained out of ten'
      : format(counts.get(value)) + ' prints kept ' + value + ' of their 10 closest neighbours.'
  }
  for (const value of [null, ...Array.from(counts.keys()).sort((a,b) => a-b)]) {
    const button = element('button')
    button.type = 'button'
    button.value = String(value)
    if (value !== null) {
      const count = counts.get(value)
      button.style.setProperty('--swatch', 'var(--c' + value + ')')
      button.style.setProperty('--height', Math.max(2, 38 * count / peak) + 'px')
      button.setAttribute('aria-label', value + ' neighbours retained by ' + count + ' prints')
      button.append(element('span', count), element('i'))
    }
    button.append(String(value ?? 'All'))
    button.onclick = () => choose(value)
    bins.append(button)
  }
  choose(null)
  bins.parentElement.hidden = false
}

// The five tested cutoffs are discrete choices, not samples of a fitted curve.
function plotLayouts(report) {
  const size = byId('size')
  const bars = byId('bars')
  const profile = byId('profile')
  const columns = element('div', undefined, 'columns')
  const axis = element('div', undefined, 'levels')
  for (const n of [50, 40, 30, 20, 10, 0]) axis.append(element('span', n + '%'))
  const projected = k => report.projection.retained[k]
  for (const {k, links, installed} of report.results) {
    size.add(new Option(String(k), String(k), k === 10, k === 10))
    const column = element('button')
    column.type = 'button'
    column.value = k
    column.setAttribute('aria-label', k + (k === 1 ? ' neighbour. ' : ' neighbours. ') +
      'Walls ' + percent(installed / links) + ', projection ' + percent(projected(k) / links))
    for (const count of [installed, projected(k)]) {
      const bar = element('i')
      bar.style.height = 200 * count / links + '%'
      column.append(bar)
    }
    column.append(element('span', k))
    column.onclick = () => { size.value = k; update() }
    columns.append(column)
  }
  const key = element('div', undefined, 'key')
  key.append(element('span', 'Gallery walls'), element('span', '3D projection'))
  profile.append(key, axis, columns)
  function update() {
    const row = report.results.find(item => item.k === Number(size.value))
    for (const b of columns.children)
      b.setAttribute('aria-pressed', String(b.value === size.value))
    bars.replaceChildren()
    for (const [label, hits] of [
      ['Gallery walls', row.installed], ['3D projection', projected(row.k)],
      ['Shuffled within subjects', row.within.mean], ['Shuffled across subjects', row.free.mean],
    ]) {
      const line = element('div')
      const fraction = hits / row.links
      line.append(label, element('strong', percent(fraction)))
      bars.append(line)
    }
    bars.append(element('p', 'Across all prints, CLIP lists ' + format(row.links) +
      ' neighbours in total. The walls keep ' + format(row.installed) +
      ' of them and the projection keeps ' + format(projected(row.k)) + '.'))
    const range = data => format(data.low) + '–' + format(data.high)
    const tie = row.ties
    byId('ties').textContent = 'At the cutoff, ' + format(tie.mounts) +
      ' prints have a tie. The gallery count favours the lower mount number. Choosing at random among tied prints gives ' +
      format(tie.expected) + ' expected matches (' + percent(tie.expected / row.links) +
      '). Resolving every tie against or in favour of a match gives bounds of ' + range(tie) + '.'
    byId('ranges').textContent = 'At k = ' + row.k + ', the shuffles kept ' +
      range(row.within) + ' matches within subjects and ' + range(row.free) +
      ' across subjects. These are the observed extremes. Shuffling also moves the examples.'
  }
  update()
  size.onchange = update
  profile.hidden = size.parentElement.hidden = false
}

function plotPairs(report) {
  const field = document.querySelector('#coverage fieldset')
  const rules = [...field.querySelectorAll('input')]
  const target = byId('pairs-result')
  const grid = element('div', undefined, 'pair-grid')
  grid.setAttribute('aria-hidden', 'true')
  const total = report.geometry.pairs
  // One mark per distinct pair. The saved totals do not identify individual pairs.
  for (let i = 0; i < total; i++) grid.append(element('i'))
  target.before(grid)
  function update() {
    let pairs = 0, starts = 0
    // Show each rule's marginal contribution in the printed order. Look up the
    // union directly, since a pair may also be found from its other end.
    const included = []
    for (const input of rules) {
      let increment = 0
      if (input.checked) {
        included.push(input.value)
        const key = ['mixed','image','next','case'].filter(name => included.includes(name)).join('+')
        const row = report[key]
        increment = row.pairs - pairs
        for (let i = pairs; i < row.pairs; i++) grid.children[i].className = input.value
        pairs = row.pairs
        starts = row.starts
      }
      const badge = input.parentElement.querySelector('span') || element('span')
      badge.textContent = input.checked ? '+' + increment : ''
      input.parentElement.append(badge)
    }
    for (let i = pairs; i < total; i++) grid.children[i].className = ''
    target.replaceChildren()
    for (const [label, count, n] of [
      ['reachable pairs', pairs, total],
      ['starting prints with a match', starts, report.geometry.starts]
    ]) {
      const line = element('div')
      line.append(element('strong', count + ' / ' + n), label)
      target.append(line)
    }
  }
  update()
  field.onchange = update
  field.hidden = false
}

function plotBands(data) {
  const plot = document.querySelector('.band-plot')
  const canvas = plot.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const status = plot.querySelector('[role=status]')
  const colours = [[142,228,210],[255,198,125]]
  function paint(choice) {
    ctx.fillStyle = '#091617'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    for (const [j,trace] of data.power.entries()) {
      for (const [t,bands] of trace.entries()) {
        for (const [k,level] of bands.entries()) {
          // Keep excluded bands in position. Low frequencies are at the bottom.
          if (choice && k % 2 !== choice - 1) continue
          const value = (level / 255) ** 1.6
          const rgb = colours[j].map((c,i) => Math.round([9,22,23][i]*(1-value) + c*value))
          ctx.fillStyle = 'rgb(' + rgb.join(',') + ')'
          ctx.fillRect(15*t,132*j+10*(11-k),14,9)
        }
      }
    }
    status.textContent = [
      'HR1.15 above, HR2.28 below · 1.568 seconds',
      'Six bands set the delay. Correlation at that delay was ' + data.fit.toFixed(3) + '.',
      'The other six bands gave a correlation of ' + data.held.toFixed(3) + ' at the same delay.',
    ][choice]
  }
  selectOne(plot.querySelector('.band-controls'),paint)
  paint(0)
  plot.hidden = false
}

async function show(path, render, id) {
  try {
    const response = await fetch(new URL(path, import.meta.url))
    if (!response.ok) throw new Error('HTTP ' + response.status)
    render(await response.json())
  } catch (error) {
    console.error('Could not load measurements', path, error)
    const note = element('p', 'Interactive measurements unavailable. The main results are in the text.')
    byId(id).append(note)
  }
}

const frames = document.querySelectorAll('#alignment img')
selectOne(document.querySelector('.frame-controls'), i => {
  frames.forEach((img,j) => { img.hidden = i !== j })
  byId('full-frame').href = frames[i].src
})
show('./layout.json', report => {
  highlightWall(report.wall)
  plotLayouts(report)
}, 'comparison')
show('./access.json', plotPairs, 'coverage')
show('./bands.json', plotBands, 'signal')

const links = [...document.querySelectorAll('.guide a[href^="#"]')]
const sections = links.map(a => document.querySelector(a.hash))
function markSection() {
  const index = sections.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .32)
  links.forEach((link, i) => {
    if (i === Math.max(index,0)) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
}
markSection()
document.addEventListener('scroll', markSection, {passive:true})
