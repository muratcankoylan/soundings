// Figure 10. The last minutes before touchdown: what was read out loud, and what Eagle's window showed.
// The dots are heights that Aldrin and Armstrong read out, each at its second on the tape. The curve between them, the
// way over the ground, the cabin and the dust are the museum's own (walk/moon/landing.js, pilot.js, ride.js).
import {calls, flight, tape, CONTACT, STOP, FEET} from '../walk/moon/landing.js'
import {pull} from './pull.js'

export const FROM = 369783, UNTIL = 369944, TOP = 800
const [, desk, segment, shift, length, cuts, said] = tape
export const BEGIN = segment + cuts[0] / 16000 + shift
// “Thank you.” After that they were busy.
export const END = BEGIN + said.find(([, , , text]) => text === 'Thank you.')[0] + 1.2
export const names = {A: 'Neil Armstrong', B: 'Buzz Aldrin', H: 'Houston', C: 'The control room'}

// One picture for every height that was called out, for the contact light and for the stop of the engine, and more
// between them, so that no two are farther apart than five seconds. survey/figures.mjs draws them on one sheet.
export const SHEET = {wide: 640, high: 400, across: 6, fov: 50, yaw: .4, pitch: -.36}
export const MARKS = [...calls.map(([t]) => t), CONTACT, STOP]
export function seconds() {
  return MARKS.flatMap((t, i) => {
    const gap = MARKS[i + 1] - t, parts = Math.ceil(gap / 5) || 1
    return Array.from({length: parts}, (_, k) => t + (k && gap * k / parts))
  })
}
export const STILL = 369920.9 // “30 feet, 2½ down. Faint shadow.” The picture that is printed.

export function clock(t) {
  const s = Math.floor(t), two = n => String(n).padStart(2, '0')
  return two(Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60)
}
const metres = m => (m < 9.5 ? m.toFixed(1).replace('.0', '') : String(Math.round(m))) + ' metres'
// The height at a second: as somebody read it out, or as the curve has it.
export function height(t) {
  const call = calls.find(([at]) => Math.abs(at - t) < .6)
  if (call) return {feet: call[1], text: call[1] + ' feet', kind: 'Read out loud'}
  if (t > STOP - .3) return {feet: 0, text: 'On the ground', kind: 'Engine stop'}
  const feet = flight(t).height / FEET, step = feet > 200 ? 10 : feet > 20 ? 5 : 1
  const kind = t > CONTACT - .3 ? 'The probes touch' : t < calls[0][0] ? 'Before the first call' : 'Between two calls'
  return {feet, text: 'About ' + Math.round(feet / step) * step + ' feet', kind}
}
// The last words before a second. Some heights are timed a little ahead of the sentence that holds them.
export function words(t) {
  const line = said.findLast(([at]) => BEGIN + at <= t + .5) ?? said[0]
  return {who: names[line[1]], page: line[2], text: line[3], at: BEGIN + line[0]}
}
// The cut of the tape in which those words begin: whoever wants to hear a height hears the sentence that holds it. The
// time of a sentence can be half a second early. If no cut has just begun, the one that comes right after is its own.
export function begin(t) {
  const said = words(t).at - BEGIN, at = n => (cuts[n] - cuts[0]) / 16000
  const n = Math.max(0, cuts.findLastIndex((_, i) => at(i) <= said))
  return said - at(n) > 1 && at(n + 1) - said < .7 ? n + 1 : n
}
export function reading(t) {
  const {text, kind, feet} = height(t), now = words(t), left = flight(t).togo
  return {clock: clock(t), height: text, kind, metres: feet ? metres(feet * FEET) : '', togo: left > 5 ? 'About ' + Math.round(left / 10) * 10 + ' metres to go across the ground' : '', ...now}
}

const x = t => +(100 * (t - FROM) / (UNTIL - FROM)).toFixed(2), y = feet => +(100 - 100 * feet / TOP).toFixed(2)
const EVENTS = [[369844.2, '“Watch your shadow out there.”', 22], [369916.9, '“Kicking up some dust.”', 52], [CONTACT, '“CONTACT LIGHT.”', 40]]
// The chart as it is printed, and as it stands without a script. site/descent.html holds it, and a test compares the two.
export function chart() {
  const line = Array.from({length: UNTIL - FROM + 1}, (_, i) => x(FROM + i) + ' ' + y(flight(FROM + i).height / FEET))
  const ticks = [0, 200, 400, 600, 800].map(n => `<span class="feet" style="top:${y(n)}%">${n === TOP ? n + ' ft' : n}</span>`)
  const hours = [369810, 369840, 369870, 369900, 369930].map(t => `<span class="hour" style="left:${x(t)}%">${clock(t)}</span>`)
  const dots = calls.map(([t, feet]) => `<i style="left:${x(t)}%;top:${y(feet)}%"></i>`)
  const events = EVENTS.map(([t, text, top]) => {
    const foot = y(flight(t).height / FEET) - 3, side = x(t) > 60 ? `right:${(100 - x(t)).toFixed(2)}` : `left:${x(t)}`
    return `<span class="event" style="${side}%;top:${top}%;height:${(foot - top).toFixed(2)}%"><b>${text}</b></span>`
  })
  const rows = calls.map(([t, feet]) => {
    const {who, text} = words(t)
    return `<tr><td>${clock(t)}</td><td class="number">${feet}</td><td>${who}</td><td>${text}</td></tr>`
  })
  // The slider comes to lie beside the drawing, not in it: a screen reader looks for nothing inside a picture.
  return `<div class="fall">
<div class="plot">
<div class="graph" role="img" aria-label="Height above the ground from ${clock(calls[0][0])} to ${clock(STOP)}. Eighteen dots fall from 750 feet to 30 feet, steeply in the first half minute and much more gently after that.">
${ticks.join('')}
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${line.join('L')}"/></svg>
${events.join('')}
${dots.join('')}
</div>
</div>
<div class="hours" aria-hidden="true">${hours.join('')}</div>
</div>
<details class="notes">
<summary>All eighteen heights, with the words</summary>
<div class="table"><table><thead><tr><th scope="col">Mission time</th><th scope="col" class="number">Feet</th><th scope="col">Voice</th><th scope="col">NASA’s printed words</th></tr></thead><tbody>
${rows.join('\n')}
</tbody></table></div>
<p>Each second is good to 2.5 seconds. “30”, “70” and “50” stand for 330, 270 and 250 feet.</p>
</details>
`
}

const figure = globalThis.document?.getElementById('descent')
if (figure) {
  const find = name => figure.querySelector(name), plot = find('.plot'), still = find('.window img'), canvas = find('canvas')
  const context = canvas.getContext('2d'), shots = seconds(), fault = find('.fault'), told = find('.unseen')
  const range = pull(plot, {min: FROM, max: UNTIL, value: STILL, label: 'Mission time'}, at => { stop(); touched = true; show(at) })
  let t = STILL, touched = false, drawn = -1, line = '', sheet = null, lack = '', silence = ''
  const tell = () => { fault.textContent = [lack, silence].filter(Boolean).join(' ') }

  // The sheet weighs as much as a few photographs. It comes when somebody is near. A fetch is what patience.js repeats
  // when a host refuses it.
  new IntersectionObserver(async (entries, watch) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    watch.disconnect()
    try {
      const answer = await fetch('../docs/descent.webp')
      if (!answer.ok) throw Error('No sheet')
      sheet = await createImageBitmap(await answer.blob())
      show(t)
    } catch {
      lack = 'The other pictures did not come. This one is from ' + clock(STILL) + '.'
      tell()
    }
  }, {rootMargin: '600px'}).observe(figure)

  function show(at) {
    t = at
    const now = reading(t), near = shots.reduce((best, s, i) => Math.abs(s - t) < Math.abs(shots[best] - t) ? i : best, 0)
    if (sheet && near !== drawn) {
      const {wide, high, across} = SHEET
      context.drawImage(sheet, near % across * wide, Math.floor(near / across) * high, wide, high, 0, 0, canvas.width, canvas.height)
      drawn = near
      // The larger picture is for paper, if it has come by now. It belongs to one moment only.
      figure.toggleAttribute('data-still', shots[near] === STILL && still.naturalWidth > 0)
      still.hidden = true
      canvas.hidden = false
    }
    // The tape begins a few seconds before the chart, and ends after it. The marker waits at the edge.
    plot.style.setProperty('--x', 100 * Math.max(0, Math.min(1, (t - FROM) / (UNTIL - FROM))) + '%')
    plot.style.setProperty('--y', y(Math.min(TOP, flight(t).height / FEET)) + '%')
    range.value = t
    find('.earlier').setAttribute('aria-disabled', before() == null)
    find('.later').setAttribute('aria-disabled', after() == null)
    find('.now').replaceChildren(...[now.clock, now.height, now.metres, now.kind, now.togo].filter(Boolean).map(text => {
      const span = document.createElement('span')
      span.textContent = text
      return span
    }))
    // While the tape runs, a screen reader hears of the words and not of every second.
    if (running && line === now.at) return
    line = now.at
    range.setAttribute('aria-valuetext', [now.clock, now.height, now.who + ': ' + now.text].join('. '))
    canvas.setAttribute('aria-label', 'Eagle’s left window at ' + now.clock + ', as the museum draws it.')
    find('.said b').textContent = now.page ? now.who : now.who + ', machine caption'
    find('.said span').textContent = '“' + now.text + '”'
  }

  // From one height that was called out to the next, and on to the contact light and the stop of the engine.
  const before = () => MARKS.findLast(at => at < t - .1), after = () => MARKS.find(at => at > t + .1)
  function call(next) {
    stop()
    if (next == null) return
    touched = true
    show(next)
    told.textContent = range.getAttribute('aria-valuetext')
  }
  find('.earlier').onclick = () => call(before())
  find('.later').onclick = () => call(after())

  // The tape itself, from the marker on, or from the start for whoever has not moved it or has heard it all.
  const hear = find('.hear')
  let running = null, set = null
  function stop() {
    if (!running) return
    cancelAnimationFrame(running.frame)
    clearTimeout(running.slow)
    running = null
    set?.reel?.halt()
    hear.textContent = 'Hear it'
    told.textContent = ''
    // Now the slider tells where the marker stands, and no longer where the last sentence began.
    show(t)
  }
  hear.onclick = async () => {
    if (running) return stop()
    // One sound at a time on this page: listening.js and film.js hear this too.
    document.dispatchEvent(new CustomEvent('soundings:film', {detail: 'descent'}))
    for (const other of document.querySelectorAll('audio, video')) other.pause()
    const mine = running = {frame: 0}
    hear.textContent = 'Stop'
    silence = told.textContent = ''
    tell()
    mine.slow = setTimeout(() => {
      hear.textContent = 'Loading …'
      told.textContent = 'The tape is loading.'
    }, 400)
    try {
      set ??= {context: new (globalThis.AudioContext ?? globalThis.webkitAudioContext)()}
      // The player is woken at the click itself, or an iPhone stays silent. Whoever presses again meanwhile waits for
      // the same list, or a second reel would play on unheeded.
      await Promise.all([set.context.resume(), set.reel ?? (set.coming ??= open().catch(error => { set.coming = null; throw error }))])
      if (running !== mine) return
      if (!await set.reel.play(set.stretch, touched && t < END - 1 ? begin(t) : 0) || running !== mine) return
      clearTimeout(mine.slow)
      hear.textContent = 'Stop'
      told.textContent = ''
      // After a stop it goes on from there.
      touched = true
      const step = () => {
        if (running !== mine) return
        const at = BEGIN + set.reel.seconds
        if (!set.reel.playing || at > END) return stop()
        show(at)
        mine.frame = requestAnimationFrame(step)
      }
      step()
    } catch (error) {
      if (running !== mine) return
      stop()
      silence = 'The tape did not come. The words are here all the same.'
      tell()
      console.warn('Soundings: no tape.', error)
    }
  }
  async function open() {
    const [{reel}, {deck}, index] = await Promise.all([import('../walk/reel.js'), import('./deck.js'),
      fetch('./tape.json').then(r => { if (!r.ok) throw Error('No list of cuts'); return r.json() })])
    const name = n => `radio-${desk.slice(2).replace('.', '-')}-${segment}-${n}`
    set.stretch = {code: desk, seconds: length, cuts: cuts.map(n => ({id: name(n), at: (n - cuts[0]) / 16000}))}
    const {head, output} = deck(set.context, [set.stretch], index)
    set.reel = reel(head, {output})
  }
  document.addEventListener('soundings:film', event => { if (event.detail !== 'descent') stop() })
  document.addEventListener('play', stop, true)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  addEventListener('pagehide', stop)

  show(t)
  find('.steer').hidden = false
}
