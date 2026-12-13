// These figures use saved measurements. The browser never loads archive features.
const byId = id => document.getElementById(id)
const format = n => n.toLocaleString('en-US')

function highlightWall(values) {
  const bins = byId('bins')
  const marks = document.querySelectorAll('#wall [data-count]')
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1)
  function choose(value) {
    for (const mark of marks)
      mark.classList.toggle('muted', value !== null && Number(mark.dataset.count) !== value)
    for (const item of bins.children)
      item.setAttribute('aria-pressed', String(item.value === String(value)))
    byId('selection').textContent = value === null
      ? 'Select a count to locate those prints. No print kept more than seven neighbours.'
      : format(counts.get(value)) + ' prints kept ' + value + ' of their 10 nearest visual neighbours.'
  }
  for (const value of [null, ...Array.from(counts.keys()).sort((a,b) => a-b)]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.value = String(value)
    button.textContent = value ?? 'All'
    if (value !== null) button.style.setProperty('--swatch', 'var(--c' + value + ')')
    button.addEventListener('click', () => choose(value))
    bins.append(button)
  }
  choose(null)
  bins.parentElement.hidden = false
}

function plotLayouts(report) {
  const size = byId('size')
  for (const {k} of report.results) size.add(new Option(String(k), String(k), k === 10, k === 10))
  const bars = byId('bars')
  const percent = p => (100*p).toFixed(p < .01 ? 2 : 1) + '%'
  function update() {
    const row = report.results.find(item => item.k === Number(size.value))
    bars.replaceChildren()
    for (const [label, hits] of [
      ['Gallery walls', row.installed],
      ['Three-dimensional PCA', report.projection.retained[row.k]],
      ['Shuffled within subjects', row.within.mean],
      ['Shuffled across the gallery', row.free.mean],
    ]) {
      const line = document.createElement('div')
      line.append(label)
      const fraction = hits / row.links
      const score = document.createElement('strong')
      score.textContent = percent(fraction)
      const meter = document.createElement('meter')
      meter.max = .50
      meter.value = fraction
      meter.setAttribute('aria-hidden', 'true')
      line.append(score, meter)
      bars.append(line)
    }
    const scale = document.createElement('div')
    scale.className = 'scale'
    scale.setAttribute('aria-hidden','true')
    for (const tick of ['0%', '10%', '20%', '30%', '40%', '50%']) {
      const text = document.createElement('span')
      text.textContent = tick
      scale.append(text)
    }
    const detail = document.createElement('p')
    detail.textContent = 'Of ' + format(row.links) + ' directed links, '
      + format(row.installed) + ' survive on the walls and '
      + format(report.projection.retained[row.k]) + ' in the projection.'
    bars.append(scale, detail)
    const range = data => format(data.low) + '–' + format(data.high)
    byId('ranges').textContent = 'At k = ' + row.k + ', the observed counts were '
      + range(row.within) + ' within subjects and ' + range(row.free)
      + ' across the gallery. These are the smallest and largest counts we observed in the shuffles.'
  }
  update()
  size.onchange = update
  size.parentElement.hidden = false
}

function plotPairs(report) {
  const field = document.querySelector('#coverage fieldset')
  const rules = [...field.querySelectorAll('input')]
  const target = byId('pairs-result')
  function update() {
    // coverage_pairs.py writes the rule names in this order, including combinations.
    const key = ['mixed','image','next','case']
      .filter(name => rules.some(input => input.checked && input.value === name)).join('+')
    const {pairs, starts} = key ? report[key] : {pairs:0, starts:0}
    target.replaceChildren()
    for (const [label, count, total] of [
      ['pairs reachable', pairs, report.geometry.pairs],
      ['starting prints with a match', starts, report.geometry.starts],
    ]) {
      const line = document.createElement('div')
      const result = document.createElement('strong')
      result.textContent = count + ' / ' + total
      const meter = document.createElement('meter')
      meter.max = total
      meter.value = count
      meter.setAttribute('aria-hidden','true')
      line.append(result, label, meter)
      target.append(line)
    }
  }
  update()
  field.onchange = update
  field.hidden = false
}

async function show(path, render, id) {
  try {
    const response = await fetch(new URL(path, import.meta.url))
    if (!response.ok) throw new Error('HTTP ' + response.status)
    render(await response.json())
  } catch (error) {
    console.error('Could not load measurements', path, error)
    const note = document.createElement('p')
    note.textContent = 'Interactive measurements unavailable. The main results are in the text.'
    byId(id).append(note)
  }
}
show('./layout.json', report => {
  highlightWall(report.wall)
  plotLayouts(report)
}, 'comparison')
show('./access.json', plotPairs, 'coverage')
