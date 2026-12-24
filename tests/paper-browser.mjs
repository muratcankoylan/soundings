// A reader of the article, with a real browser: pulls the line across a photograph and along the landing, with a mouse,
// a finger and the arrow keys, hears the tape, and reads the page without a script and on paper.
//
//   node tests/paper-browser.mjs [_site] [--shots folder]
//
// Needs Playwright with Chromium (NODE_PATH may point to it). No request leaves the built site: the archive of the tapes
// is played by the test. Exit 1: something went wrong, and the list says what.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs'
import {extname, join, resolve} from 'node:path'
import {calls, CONTACT, STOP} from '../walk/moon/landing.js'
import {FROM, STILL, clock} from '../site/descent.js'

const {chromium} = createRequire(import.meta.url)('playwright')
const args = process.argv.slice(2), at = args.indexOf('--shots'), shots = at < 0 ? '' : args[at + 1]
const site = resolve(args.find((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)) ?? '_site')
if (!existsSync(join(site, 'paper/index.html'))) throw Error(`${site} has no paper. Build it with: npm run pages`)
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webp': 'image/webp'}
const server = createServer((q, r) => {
  let path = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/soundings/, '')
  if (path.endsWith('/')) path += 'index.html'
  const file = join(site, path)
  if (!file.startsWith(site) || !existsSync(file) || !statSync(file).isFile()) { r.writeHead(404); return r.end() }
  r.writeHead(200, {'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store'})
  r.end(readFileSync(file))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const home = `http://127.0.0.1:${server.address().port}/soundings/`

const faults = []
let where = '', checks = 0
function ok(good, what) {
  checks++
  if (good) return
  faults.push(where + ': ' + what)
  console.log('  WRONG', what)
}
const near = (a, b, far) => Math.abs(a - b) <= far

// The archive in small: every cut of the landing is the shortest tape of the museum, one after the other in one file, as
// in the real one. So the list of cuts, the piece that is asked for and the check of every cut are all used.
const cuts = JSON.parse(readFileSync(join(site, 'paper/tape.json')))
const radio = join(site, 'museum/radio'), size = f => statSync(join(radio, f)).size
const short = readFileSync(join(radio, readdirSync(radio).filter(f => f.endsWith('.mp3')).reduce((a, b) => size(b) < size(a) ? b : a)))
const digest = createHash('sha256').update(short).digest('hex')
const list = Object.fromEntries(Object.entries(cuts).map(([id, [part]], i) => [id, [part, i * short.length, short.length, digest, 0]]))
const pack = Buffer.concat(Object.keys(cuts).map(() => short))

const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']})
async function visit(name, options, steps, hash = '') {
  where = name
  console.log(name)
  const context = await browser.newContext(options), page = await context.newPage(), asked = []
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) ok(false, `${m.type()} in the console: ${m.text()}`) })
  page.on('pageerror', e => ok(false, 'an exception: ' + e.message))
  page.on('request', r => asked.push(r.url()))
  await context.route(u => !u.href.startsWith(home), r => {
    const [, from, to] = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '') ?? []
    if (!r.request().url().endsWith('.bin') || !to) return r.abort()
    return r.fulfill({status: 206, body: pack.subarray(+from, +to + 1), headers: {'access-control-allow-origin': '*'}})
  })
  await context.route('**/paper/tape.json*', r => r.fulfill({json: list}))
  try {
    await page.goto(home + 'paper/' + hash)
    await steps(page, asked)
  } catch (e) { ok(false, e.message.split('\n')[0]) }
  if (shots) await page.screenshot({path: join(shots, name.replaceAll(' ', '-') + '.png')})
  await context.close()
}
const text = (page, what) => page.$eval(what, e => e.textContent.trim().replace(/\s+/g, ' '))
const part = page => page.$eval('#crossing .pair:not([hidden]) .over', e => parseFloat(e.style.getPropertyValue('--x')))
const second = page => page.$eval('#descent input', e => +e.value)
// The clock under the window. The tape begins before the chart, and there the marker waits at the edge.
const shown = async page => (await text(page, '#descent .now span')).split(':').reduce((s, n) => 60 * s + +n, 0)
const free = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const middle = async (page, what) => {
  await page.$eval(what, e => e.scrollIntoView({block: 'center'}))
  await page.waitForTimeout(150)
  return page.locator(what).first().boundingBox()
}
// A finger, as the browser itself gets it: pressed, moved in steps, and lifted.
async function finger(page, from, to) {
  const touch = await page.context().newCDPSession(page), point = ([x, y]) => [{x, y}]
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: point(from)})
  for (let i = 1; i <= 8; i++) await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: point([from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8])})
  await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
  await page.waitForTimeout(250)
}

for (const [name, width, height, touch] of [['a small phone', 320, 640, true], ['a phone', 390, 844, true], ['a desk', 1280, 800, false]]) await visit(name, {viewport: {width, height}, hasTouch: touch, isMobile: touch}, async (page, asked) => {
  ok(await page.evaluate(() => innerWidth) === width && await free(page) <= 0, 'the page is wider than the window')
  ok(asked.every(a => !/descent\.webp|tape\.json|reel\.js|deck\.js/.test(a)), 'the top of the page loads what nobody has reached: ' + asked.filter(a => /descent\.webp|tape\.json|reel\.js|deck\.js/.test(a)))

  // Figure 9
  let box = await middle(page, '#crossing .over')
  ok(await part(page) === 50, 'the line does not start in the middle')
  const y = box.y + box.height / 2, x = f => box.x + box.width * f
  if (touch) {
    await finger(page, [x(.5), y], [x(.9), y + 4])
    ok(near(await part(page), 90, 2), 'a finger to the side leads the line to ' + await part(page))
    const before = await page.evaluate(() => scrollY)
    await finger(page, [x(.3), y], [x(.3) + 3, y - 160])
    ok(near(await part(page), 90, 2), 'whoever scrolls the page moves the line to ' + await part(page))
    ok(await page.evaluate(() => scrollY) > before + 60, 'the page cannot be scrolled over the picture')
    box = await middle(page, '#crossing .over')
    await page.touchscreen.tap(x(.2), box.y + box.height / 2)
    ok(near(await part(page), 20, 2), 'a tap leads the line to ' + await part(page))
  } else {
    await page.mouse.move(x(.5), y)
    await page.mouse.down()
    await page.mouse.move(x(.85), y + 90, {steps: 5})
    ok(near(await part(page), 85, 2), 'the mouse leads the line to ' + await part(page))
    await page.mouse.move(x(1.4), y)
    ok(await part(page) === 100, 'beyond the edge the line stands at ' + await part(page))
    await page.mouse.up()
    await page.mouse.move(x(.1), y)
    ok(await part(page) === 100, 'the line follows a mouse that is not pressed')
    await page.keyboard.press('ArrowLeft')
    ok(await part(page) === 98, 'the arrow key leads the line to ' + await part(page))
  }
  ok(/^\d+ percent photograph, \d+ percent our Moon$/.test(await page.$eval('#crossing input', e => e.getAttribute('aria-valuetext'))), 'a screen reader does not hear where the line stands')
  await page.click('#crossing button:nth-child(3)')
  ok(await page.$$eval('#crossing .pair', l => l.map(p => p.hidden).join()) === 'true,true,false' && await page.$$eval('#crossing button', l => l.map(b => b.getAttribute('aria-pressed')).join()) === 'false,false,true', 'the third photograph does not open')
  ok(/#frame=as11-40-5874$/.test(await page.$eval('#crossing .pair:not([hidden]) a', a => a.href)), 'the link leads to another photograph')
  ok(await page.$$eval('#crossing .pair:not([hidden]) img', async l => (await Promise.all(l.map(i => i.decode().then(() => i.naturalWidth === 1224 && i.naturalHeight === 1280, () => false)))).every(Boolean)), 'a picture is missing, or the two do not have the same size')

  // Figure 10
  box = await middle(page, '#descent .plot')
  await page.waitForFunction(() => !document.querySelector('#descent canvas').hidden, null, {timeout: 8000})
  ok(near(await second(page), STILL, .6), 'the marker starts at ' + clock(await second(page)))
  ok(await text(page, '#descent .said') === 'Buzz Aldrin “30 feet, 2½ down. Faint shadow.”', 'the window says ' + await text(page, '#descent .said'))
  ok(await page.$$eval('#crossing input, #descent input', l => l.length > 1 && l.every(e => !e.closest('[role=img]'))), 'a slider lies inside a picture, where a screen reader looks for nothing')
  // “Next” goes on past the last height, to the ground, and says when there is nothing more.
  const ends = () => page.$$eval('#descent .earlier, #descent .later', l => l.map(b => b.getAttribute('aria-disabled')).join())
  await page.click('#descent .later')
  ok(near(await second(page), CONTACT, .6) && /contact light/i.test(await text(page, '#descent .said')), 'the first “Next” leads to ' + await text(page, '#descent .said'))
  ok(await ends() === 'false,false', 'a way on looks closed at the contact light')
  await page.click('#descent .later')
  ok(near(await second(page), STOP, .6) && /On the ground/.test(await text(page, '#descent .now')) && await ends() === 'false,true', '“Next” ends at ' + await text(page, '#descent .now'))
  // Playwright does not press a button that says it is at its end. A person does.
  await page.click('#descent .later', {force: true})
  ok(near(await second(page), STOP, .6), 'there is something after the end: ' + clock(await second(page)))
  const [i, feet] = [6, calls[6][1]]
  const dot = await page.locator('#descent .plot i').nth(i).boundingBox(), aim = [dot.x + dot.width / 2, dot.y + dot.height / 2]
  if (touch) await page.touchscreen.tap(...aim); else await page.mouse.click(...aim)
  ok(near(await second(page), calls[i][0], .8), `a press on the dot of ${feet} feet leads to ${clock(await second(page))}`)
  const below = () => page.$eval('#descent .links', e => e.getBoundingClientRect().top - document.querySelector('#descent').getBoundingClientRect().top), links = await below()
  await page.click('#descent .later')
  ok(near(await second(page), calls[i + 1][0], .6) && (await text(page, '#descent .now')).includes(calls[i + 1][1] + ' feet'), '“Next” leads to ' + await text(page, '#descent .now'))
  ok(await page.$eval('#descent .unseen', e => e.getAttribute('role') === 'status' && e.textContent.length > 10 && e.offsetWidth < 2), 'nobody hears where “Next” leads, or everybody reads it twice')
  ok(near(await below(), links, 1.5), '“Next” pushes the page down')
  // Whoever wants to press “Stop” finds it in its place, however long the sentence of that second is.
  const places = await page.$eval('#descent', f => {
    const range = f.querySelector('input'), steer = f.querySelector('.steer'), was = range.value, places = new Set()
    for (let t = +range.min; t <= +range.max; t += .5) {
      range.value = t
      range.dispatchEvent(new Event('input', {bubbles: true}))
      places.add(Math.round(steer.getBoundingClientRect().top - f.getBoundingClientRect().top))
    }
    range.value = was
    range.dispatchEvent(new Event('input', {bubbles: true}))
    return [...places]
  })
  ok(places.length === 1, 'the buttons jump while the marker moves: ' + places)
  for (let n = 0; n < 9; n++) await page.click('#descent .earlier', {force: true})
  ok(near(await second(page), calls[0][0], .6) && await ends() === 'true,false', '“Previous” ends at ' + clock(await second(page)))
  await page.focus('#descent input')
  await page.keyboard.press('ArrowRight')
  ok(near(await second(page), Math.round(calls[0][0]) + 1, 1), 'the arrow key leads to ' + clock(await second(page)))
  await page.keyboard.press('End')
  ok(/On the ground/.test(await text(page, '#descent .now')), 'at the end stands ' + await text(page, '#descent .now'))
  await page.keyboard.press('Home')
  ok(await second(page) === FROM && !await page.$eval('#descent canvas', c => c.hidden), 'the marker does not go home')
  // Every word of the drawing can be read, and none has the light letters that lie on the photographs of figure 9.
  const light = c => c.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0)
  const [ground, ...inks] = await page.$$eval('html, #descent .feet, #descent .event b, #descent .hour', l => l.map((e, i) => getComputedStyle(e)[i ? 'color' : 'backgroundColor']))
  ok(inks.length > 10 && inks.every(c => (light(ground) + .05) / (light(c) + .05) > 4.5), 'words of the chart are too pale to read: ' + [...new Set(inks)])
  // The names of the three moments stay clear of the edge, of each other, and of the lines that belong to the others.
  const names = await page.$$eval('#descent .event b', l => l.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }))
  ok(names.every(r => r[0] >= 0 && r[2] <= width), 'a name leaves the window')
  ok(names.every((a, n) => names.every((b, m) => n >= m || a[2] < b[0] || b[2] < a[0] || a[3] <= b[1] || b[3] <= a[1])), 'two names lie on each other')
  const lines = await page.$$eval('#descent .event', l => l.map(e => { const r = e.getBoundingClientRect(); return [e.matches('[style^=right]') ? r.right : r.left, r.top, r.bottom] }))
  ok(names.every((a, n) => lines.every(([x, top, foot], m) => n === m || x < a[0] || x > a[2] || foot < a[1] || top > a[3])), 'a name lies across the line of another moment')

  // The tape: from the words at the marker on, quiet again at once, and on from there.
  ok(asked.every(a => !/tape\.json|\.bin/.test(a)), 'a tape was loaded that nobody wanted')
  await page.click('#descent .hear')
  await page.waitForTimeout(2500)
  const heard = await shown(page)
  ok(asked.some(a => /radio\/\d{4}\.bin$/.test(a)), 'no tape was asked for')
  ok(await text(page, '#descent .hear') === 'Stop' && heard > FROM - 3 && heard < FROM + 14, `the clock does not follow the tape: ${clock(heard)}, ${await text(page, '#descent .hear')}, ${await text(page, '#descent .fault')}`)
  await page.click('#descent .hear')
  const then = await shown(page)
  await page.waitForTimeout(400)
  ok(await text(page, '#descent .hear') === 'Hear it' && await shown(page) === then, 'the tape does not stop')
  ok(await page.$eval('#descent', f => f.querySelector('input').getAttribute('aria-valuetext').startsWith(f.querySelector('.now span').textContent + '.')), 'after a stop the slider tells another second than the clock')
  await page.click('#descent .hear')
  await page.waitForTimeout(700)
  ok(await text(page, '#descent .hear') === 'Stop' && (await text(page, '#descent .said')).startsWith('Buzz Aldrin'), 'after a stop the tape begins somewhere else: ' + await text(page, '#descent .said'))
  // One sound at a time: figure 8 ends the tape, and the tape ends figure 8.
  const sings = () => page.$eval('#listening .play', b => b.classList.contains('playing'))
  await page.click('#listening .play')
  await page.waitForTimeout(150)
  ok(await sings() && await text(page, '#descent .hear') === 'Hear it', 'figure 8 plays over the tape of the landing')
  await page.click('#descent .hear')
  await page.waitForTimeout(150)
  ok(!await sings() && await text(page, '#descent .hear') === 'Stop', 'the tape of the landing plays over figure 8')
  await page.click('#descent .hear')
  // The tape goes on after the landing: “The Eagle has landed.” So the end of the chart is no reason to begin anew.
  await page.$eval('#descent input', (e, at) => { e.value = at; e.dispatchEvent(new Event('input', {bubbles: true})) }, STOP)
  await page.click('#descent .hear')
  await page.waitForTimeout(700)
  ok(await text(page, '#descent .hear') === 'Stop' && await shown(page) >= Math.floor(STOP) - 1, 'at the engine stop the tape begins at ' + clock(await shown(page)))
  await page.click('#descent .hear')

  // The list of chapters
  if (touch) {
    await page.$eval('#sources', e => e.scrollIntoView())
    await page.waitForTimeout(200)
    await page.click('.toc summary')
    await page.waitForTimeout(200)
    ok(await page.evaluate(() => { const r = document.querySelector('.toc a[aria-current]').getBoundingClientRect(), b = document.querySelector('.toc').getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom + 1 }), 'the list opens somewhere else than at the chapter that is being read')
  } else {
    await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, document.body.scrollHeight) })
    await page.waitForTimeout(200)
    const low = await page.$eval('.toc', e => e.scrollTop)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(200)
    ok(low > 0 && await page.$eval('.toc', e => e.scrollTop) === 0, 'back at the top of the page the list has not come back to its first line')
  }
})

await visit('a tape that takes its time', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}, async (page, asked) => {
  let open, begin
  const gate = new Promise(done => { open = done }), early = new Promise(done => { begin = done })
  await page.context().route(/\.bin$/, async r => { await gate; return r.fallback() })
  await page.context().route('**/paper/tape.json*', async r => { await early; return r.fallback() })
  await middle(page, '#descent .steer')
  // Before even the list of the cuts is there.
  await page.click('#descent .hear')
  await page.click('#descent .hear')
  ok(await text(page, '#descent .hear') === 'Hear it', 'nobody can stop what has not begun')
  begin()
  await page.click('#descent .hear')
  await page.waitForFunction(() => document.querySelector('#descent .hear').textContent !== 'Stop', null, {timeout: 3000})
  ok(await text(page, '#descent .hear') === 'Loading …' && await text(page, '#descent .unseen') === 'The tape is loading.', 'nobody is told that the tape is on its way')
  ok(near(await second(page), STILL, .6), 'the marker leaves before the tape is there')
  ok(asked.filter(a => /tape\.json/.test(a)).length === 1, 'every press asks for the list of cuts again, and the last answer takes the place of the reel that plays')
  // Whoever gives up is not surprised by a voice later.
  await page.click('#descent .hear')
  ok(await text(page, '#descent .hear') === 'Hear it', 'a tape on its way cannot be called off')
  await page.click('#descent .hear')
  open()
  // It begins where the tape begins, with Houston's words, and the clock runs from there.
  await page.waitForFunction(() => /^Houston “Roger\. 1202\. We copy it\.”$/.test(document.querySelector('#descent .said').textContent.trim().replace(/\s+/g, ' ')), null, {timeout: 8000})
  const first = await shown(page)
  ok(first < FROM - 1 && await text(page, '#descent .hear') === 'Stop' && !await text(page, '#descent .unseen'), `the first words stand at ${clock(first)}, and the button says ${await text(page, '#descent .hear')}`)
  ok(await page.$eval('#descent .plot', e => parseFloat(e.style.getPropertyValue('--x'))) === 0, 'the marker does not wait at the edge of the chart')
  await page.waitForTimeout(1500)
  ok(await shown(page) > first, 'the clock stands still while the tape runs')
})

await visit('a tape that does not come', {viewport: {width: 1280, height: 800}}, async page => {
  await page.context().unroute('**/paper/tape.json*')
  let refuse, slow = true
  await page.context().route('**/paper/tape.json*', async r => {
    if (!slow) return r.fulfill({json: Object.fromEntries(Object.entries(list).map(([id, cut]) => [id, [...cut.slice(0, 3), 'f'.repeat(64), 0]]))})
    await new Promise(done => setTimeout(done, 700))
    return r.fulfill({status: 500})
  })
  const late = new Promise(done => { refuse = done })
  await page.context().route('**/docs/descent.webp', async r => { await late; return r.fulfill({status: 404}) })
  page.removeAllListeners('console')
  await middle(page, '#descent .plot')
  // A browser without Web Audio.
  await page.evaluate(() => { window.kept = [window.AudioContext, window.webkitAudioContext]; window.AudioContext = window.webkitAudioContext = undefined })
  await page.click('#descent .hear')
  await page.waitForTimeout(600)
  ok(/^The tape did not come/.test(await text(page, '#descent .fault')) && await text(page, '#descent .hear') === 'Hear it', 'without Web Audio the button says ' + await text(page, '#descent .hear'))
  refuse()
  await page.waitForTimeout(400)
  ok(/^The other pictures did not come\. This one is from 102:45:20\. The tape did not come\./.test(await text(page, '#descent .fault')) && await page.isVisible('#descent .window img'), 'neither pictures nor tape, but the reader is told: ' + await text(page, '#descent .fault'))
  await page.evaluate(() => { [window.AudioContext, window.webkitAudioContext] = window.kept })
  const refused = async what => {
    await page.click('#descent .hear')
    await page.waitForFunction(() => /tape did not come/.test(document.querySelector('#descent .fault').textContent), null, {timeout: 8000}).catch(() => {})
    ok(/tape did not come/.test(await text(page, '#descent .fault')) && await text(page, '#descent .hear') === 'Hear it', what + ' is not told in words: ' + await text(page, '#descent .fault'))
    ok(!await text(page, '#descent .unseen'), `after ${what} a screen reader still hears “${await text(page, '#descent .unseen')}”`)
  }
  await refused('a list of cuts that fails')
  slow = false
  await page.evaluate(() => { AudioContext.prototype.resume = () => Promise.reject(Error('No sound card')) })
  await refused('a player that does not wake up')
  await page.evaluate(() => { delete AudioContext.prototype.resume })
  await refused('a wrong tape')
  const [button, fault] = await page.evaluate(() => ['.hear', '.fault'].map(e => document.querySelector('#descent ' + e).getBoundingClientRect().bottom))
  ok(fault > button && fault < button + 60, 'the answer does not stand under the button')
})

await visit('a busy host', {viewport: {width: 1280, height: 800}}, async page => {
  let tries = 0
  await page.context().route('**/docs/descent.webp', r => tries++ ? r.fallback() : r.fulfill({status: 429}))
  page.removeAllListeners('console')
  await middle(page, '#descent .plot')
  ok(await page.waitForFunction(() => !document.querySelector('#descent canvas').hidden, null, {timeout: 5000}).then(() => true, () => false) && tries === 2 && !await text(page, '#descent .fault'), 'pictures that a busy host refused once never come')
})

for (const [width, height] of [[360, 780], [390, 844]]) await visit('large letters on a phone of ' + width, {viewport: {width, height}, isMobile: true, hasTouch: true}, async page => {
  await page.addStyleTag({content: 'html{font-size:200%}'})
  await page.click('#descent summary')
  await page.waitForTimeout(300)
  ok(await free(page) <= 0, `the page is ${await free(page)} points too wide`)
})

await visit('the tables on a phone of 360', {viewport: {width: 360, height: 780}, isMobile: true, hasTouch: true}, async page => {
  await page.click('#descent summary')
  const torn = await page.$$eval('td.number, #descent td', cells => cells.flatMap(cell => {
    const nodes = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT), words = []
    for (let node; node = nodes.nextNode();) for (const {index, 0: word} of node.data.matchAll(/[^\s—–-]+/g)) {
      const range = new Range()
      range.setStart(node, index)
      range.setEnd(node, index + word.length)
      if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) words.push(word)
    }
    return words
  }))
  ok(!torn.length, `${torn.length} numbers and words break in the middle: ${torn.slice(0, 6).join(', ')}`)
  ok(await free(page) <= 0, 'the page is wider than the window')
})

await visit('back from another page', {viewport: {width: 1280, height: 800}}, async page => {
  for (const what of ['#crossing input', '#descent input']) {
    await middle(page, what)
    await page.focus(what)
    await page.keyboard.press('End')
  }
  await page.goto(home + 'credits/')
  await page.goBack()
  await page.waitForTimeout(300)
  const across = await page.$eval('#crossing input', e => +e.value)
  ok(await part(page) === across, `figure 9 has its line at ${await part(page)} and its slider at ${across}`)
  ok(near(await second(page), await shown(page), 1), `figure 10 has its slider at ${clock(await second(page))} and its clock at ${clock(await shown(page))}`)
})

await visit('in high contrast', {viewport: {width: 1280, height: 800}, forcedColors: 'active'}, async page => {
  await middle(page, '#descent .plot')
  const [ground, ...drawn] = await page.evaluate(() => [['html'], ['#crossing .pair:not([hidden]) .knob'], ['#descent .knob'], ['#descent .plot i'], ['#descent .kinds span', '::before']].map(([what, part]) => getComputedStyle(document.querySelector(what), part).backgroundColor))
  ok(drawn.every(c => c !== ground && c !== 'rgba(0, 0, 0, 0)'), `the lines to pull or the dots have the colour of the page, ${ground}: ${drawn}`)
  const lost = await page.evaluate(([ground, marks]) => marks.filter(([what, part]) => {
    const {backgroundColor: colour, backgroundImage: picture} = getComputedStyle(document.querySelector(what), part)
    return picture === 'none' && [ground, 'rgba(0, 0, 0, 0)'].includes(colour)
  }).map(([what]) => what), [ground, [['#bins i'], ['.key span', '::before'], ['.columns i'], ['.pair-grid i'], ['.print-pair .reading', '::before'], ['.split li', '::before']]])
  ok(!lost.length, 'drawn in the colour of the page: ' + lost)
  const alike = await page.$$eval('.print-controls, .frame-controls, .band-controls, #bins', groups => groups.filter(group => {
    const line = pressed => getComputedStyle(group.querySelector(`button[aria-pressed=${pressed}]`)).borderBottomColor
    return line(true) === line(false)
  }).map(group => group.id || group.className))
  ok(!alike.length, 'no line tells which button is chosen: ' + alike)
})

await visit('without a script', {viewport: {width: 1280, height: 800}, javaScriptEnabled: false}, async page => {
  await page.locator('#crossing').scrollIntoViewIfNeeded()
  const [a, b] = [await page.locator('#crossing .ours img').first().boundingBox(), await page.locator('#crossing .scan img').first().boundingBox()]
  ok(b.x + b.width < a.x + 1 && near(a.y, b.y, 1), 'the photograph and our picture do not stand side by side')
  ok(!await page.isVisible('#crossing .print-controls') && !await page.isVisible('#descent .steer'), 'buttons that do nothing are shown')
  ok(await page.isVisible('#descent .window img') && await page.isVisible('#descent .plot path') && await page.isVisible('#descent .said'), 'the window, the curve or the words are missing')
  await page.click('#descent summary')
  ok(await page.$$eval('#descent tbody tr', l => l.length) === calls.length && await page.isVisible('#descent table'), 'the table of the heights does not open')
})

await visit('on paper', {viewport: {width: 800, height: 1100}}, async page => {
  await middle(page, '#descent .plot')
  await page.waitForFunction(() => !document.querySelector('#descent canvas').hidden, null, {timeout: 8000})
  await page.emulateMedia({media: 'print'})
  ok(await page.isVisible('#descent .window img') && !await page.isVisible('#descent canvas'), 'the moment that the figure begins with is not printed from the larger picture')
  await page.emulateMedia({media: 'screen'})
  await page.focus('#descent input')
  await page.keyboard.press('Home')
  await page.emulateMedia({media: 'print'})
  ok(!await page.isVisible('#descent .steer') && await page.$$eval('.knob, .pulled input', l => l.every(e => !e.getClientRects().length)), 'the paper shows a key')
  ok(!await page.isVisible('#descent .window img') && (await page.getAttribute('#descent canvas', 'aria-label')).includes(await text(page, '#descent .now span')), 'on paper the picture and the words are not of the same second')
  const [a, b] = [await page.locator('#crossing .ours img').first().boundingBox(), await page.locator('#crossing .scan img').first().boundingBox()]
  ok(b.x + b.width < a.x + 1 && near(a.y, b.y, 1), 'on paper the two pictures do not stand side by side')
})

await visit('on paper too early', {viewport: {width: 800, height: 1100}}, async page => {
  let come
  const later = new Promise(done => { come = done })
  await page.context().route('**/docs/window.webp', async r => { await later; return r.fallback() })
  await page.reload({waitUntil: 'domcontentloaded'})
  await middle(page, '#descent .plot')
  await page.waitForFunction(() => !document.querySelector('#descent canvas').hidden, null, {timeout: 8000})
  await page.emulateMedia({media: 'print'})
  ok(await page.isVisible('#descent canvas'), 'whoever prints before the larger picture has come gets an empty window')
  come()
})

await browser.close()
server.close()
console.log(faults.length ? `\n${faults.length} of ${checks} checks failed:\n` + faults.join('\n') : `\nAll ${checks} checks passed`)
process.exitCode = faults.length ? 1 : 0
