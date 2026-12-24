"""Drive the built museum with keyboard and pointer input in Chrome.

Requires Python Playwright and Chrome. Run after building with npm run pages.
"""
from http.server import ThreadingHTTPServer
from math import atan2, pi
from pathlib import Path
import sys
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'site'))
from serve import Handler


# Observe the original floor coordinates on each displayed frame, including
# both ends of every passage. The client supplies the positions. No poses or records are replaced.
OBSERVE = """() => {
  const visitor = window.house, canvas = document.querySelector('#room')
  const audit = window.walkAudit = {rooms:[], maxJump:0, failures:[], overlaps:0, frames:0}
  let prior
  function tick() {
    const s = visitor.snapshot(), m = s.museum
    if (visitor !== window.house || canvas !== document.querySelector('#room')) audit.replaced = true
    if (s.location !== audit.rooms.at(-1)) audit.rooms.push(s.location)
    if (prior) audit.maxJump = Math.max(audit.maxJump, Math.hypot(s.pose[0]-prior[0],s.pose[2]-prior[2]))
    const a = s.guide?.audio
    const foreground = a?.owner === 'archive' || a?.state === 'loading' || m.audio
    if ((s.continuation.playing || s.continuation.pending) &&
        (foreground || (m.loc && !s.guide?.active))) audit.overlaps++
    const issue = s.bank.lastError || s.clock.error || s.vault.lastError || m.failed?.[0]
    if (issue && !audit.failures.includes(issue)) audit.failures.push(issue)
    prior = s.pose
    audit.frames++
    requestAnimationFrame(tick)
  }
  tick()
}"""

STATE = """() => {
  const s = window.house?.snapshot(), m = s?.museum
  if (!s) return {status:document.getElementById('status')?.innerText}
  return {room:s.location, pose:s.pose.map(x=>+x.toFixed(3)), drawn:s.drawn, film:s.film,
    sound:s.sound, active:s.proximity, desks:s.clock.channels, spoken:s.clock.decoded,
    tapes:s.bank.count, played:s.bank.plays, pinned:m.pinned, prints:s.vault.printed,
    easel:s.vault.active, paired:s.vault.paired, carried:m.carried, selection:m.picked,
    mode:m.mode, ids:m.ids, zone:m.loc, scheduled:m.scheduled, failed:m.failed,
    unavailable:s.events.filter(e=>e.type==='unavailable').map(e=>e.id),
    reason:document.getElementById('reason')?.innerText}
}"""


def opening(browser, base):
    # A failed graphics request used to report a missing archive, with
    # both recovery links passing pointer events through to the canvas.
    page = browser.new_page(viewport={'width':390, 'height':844})
    page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(kind, options) {
        if (kind === 'webgl2' && (options?.powerPreference === 'high-performance' || !sessionStorage.getItem('retry')))
          return null
        return get.call(this, kind, options)
      }""")
    page.goto(base+'museum/')
    page.get_by_text('WebGL 2', exact=False).first.wait_for()
    page.get_by_role('link', name='Watch the film').click(trial=True)
    page.evaluate("sessionStorage.setItem('retry','yes')")
    page.get_by_role('link', name='Retry').click()
    page.wait_for_function("window.house?.snapshot().running", timeout=90000)
    assert page.evaluate("house.snapshot().location") == 'Shadow'
    page.close()


def walk(page, base):
    url = base + 'museum/'
    errors, stops = [], []
    def problem(text):
        print('Browser error', text[:210], flush=True)
        errors.append(text[:210])

    def response(r):
        if r.status >= 400:
            problem(str(r.status)+' '+urlsplit(r.url).path)
        elif r.url.startswith(('https:', 'http:')) and not r.url.startswith(base):
            problem('Outside project '+urlsplit(r.url).path)

    page.on('response', response)
    page.on('pageerror', lambda error: problem(str(error)))
    page.on('console', lambda m: problem(m.text) if m.type == 'error' else None)
    page.set_default_timeout(30000)

    def wait(condition, timeout=30000):
        script = """()=>{
          const s=window.house?.snapshot(), m=s?.museum
          if (!s && /unavailable|could not load/i.test(document.getElementById('status')?.textContent||''))
            throw Error('Museum could not load')
          return !!(s?.running && (""" + condition + '))}'
        try:
            page.wait_for_function(script, timeout=timeout)
        except Exception:
            print('Waiting for', condition, 'at', page.evaluate(STATE), flush=True)
            raise

    def capture(label, room):
        wait('s.location === '+repr(room))
        assert page.url == url, page.url
        state = page.evaluate(STATE)
        assert state['room'] == room and state['sound'] == 'running', state
        assert not state['failed'], state
        stops.append(dict(label=label, **state))
        print(label, room, state['pose'], state.get('mode'), state.get('active'), flush=True)
        return state

    def drag(dx):
        # A full quarter-turn fits inside the canvas at the desktop viewport.
        start = 320 if dx > 0 else 960
        page.mouse.move(start, 350)
        page.mouse.down()
        try:
            page.mouse.move(start + dx, 350, steps=6)
        finally:
            page.mouse.up()
        page.wait_for_timeout(190)

    def move(key, axis, target):
        start = page.evaluate('n=>window.house.snapshot().pose[n]', axis)
        distance = target-start
        if abs(distance) < .17:
            return
        # Leave room for velocity decay after the key is released.
        sprint = abs(distance) > 5
        sign = 1 if distance > 0 else -1
        stop = target - sign*(.20 if sprint else .11)
        if sprint:
            page.keyboard.down('Shift')
        page.keyboard.down(key)
        try:
            wait(f's.pose[{axis}] {">=" if sign>0 else "<="} {stop}')
        finally:
            page.keyboard.up(key)
            if sprint:
                page.keyboard.up('Shift')
        page.wait_for_timeout(360)
        actual = page.evaluate('n=>window.house.snapshot().pose[n]', axis)
        assert abs(actual-target) < .45, (key, axis, target, actual)

    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    try:
        wait('s.drawn>3', 120000)
        page.keyboard.press('Shift')
        wait("s.sound==='running' && s.film>0 && !s.paused")
        page.evaluate(OBSERVE)
        shadow = capture('01-shadow', 'Shadow')
        assert [shadow[k] for k in ('prints','desks','tapes')] == [1361,52,98], shadow
        assert abs(shadow['pose'][0]-1.25)<.02 and abs(shadow['pose'][2]-4.11)<.02, shadow

        # The desktop starting sightline in walk.js and pointer gain in body.js.
        quarter = round(pi/2/.0026)
        drag(round(atan2(2.87,10.99)/.0026))
        move('a', 0, 0)
        move('w', 2, -12.417)
        move('d', 0, .84)
        # A tape speaks in the doorway to whoever walks straight in. After some seventeen seconds the radio of the
        # first room has begun, and the doorway does not talk over it. Then the sentence at the rail is the first.
        wait('s.bank.plays>0')
        capture('02-descent', 'The Descent')
        move('a', 0, 0)
        # What was heard goes along with a visitor who turns round and looks where they walk.
        drag(-quarter)
        drag(-quarter)
        move('w', 2, 3.6)
        wait("s.location==='Shadow' && !!m.pinned")
        tape = page.evaluate('window.house.snapshot().museum.pinned')
        drag(quarter)
        drag(quarter)

        drag(quarter)
        move('w', 0, 12)
        capture('03-photographs', 'The Photographs')
        # A visitor can enter without activating the guide. The companion asks
        # for a word and nothing leaves the wall before there is one.
        wait("s.friend.asking==='photographs.word'")
        assert page.evaluate("house.snapshot().guide.catalog.frames") == [] and \
            not page.evaluate("house.snapshot().asked.out")
        # A word brings the prints that fit it. X sends every print home.
        page.keyboard.press('/')
        page.keyboard.type('footprint')
        page.keyboard.press('Enter')
        wait("s.asked.out && s.asked.settled && s.asked.held?.frame==='AS11-40-5878'")
        capture('03-footprint', 'The Photographs')
        page.keyboard.press('x')
        wait('!s.asked.moving && s.asked.word===null')
        move('a', 2, 1.53)
        drag(-quarter)
        wait('s.vault.active && s.vault.detail===2 && m.carried!=null')
        capture('04-easel', 'The Photographs')
        move('s', 2, 3.6)
        move('a', 0, 0)
        wait("s.location==='Shadow' && m.carried!=null")
        carried = page.evaluate('window.house.snapshot().museum.carried')

        drag(-quarter)
        move('w', 0, -11.62)
        wait('s.clock.hits>0 && s.clock.decoded>0')
        capture('05-first-step', 'The First Step')
        move('s', 0, 0)
        wait("s.location==='Shadow'")

        drag(-quarter)
        capture('06-doorway', 'Shadow')
        move('w', 2, 10.3)
        capture('07-investigations', 'Investigations')
        move('w', 2, 18.5)
        wait("m.loc==='time' && m.mode==='flow' && m.ready && m.scheduled>0")
        capture('08-1202', 'Twenty-three seconds')
        move('a', 0, 11.8)
        wait("m.loc==='voice' && m.mode==='sound' && m.events.at(-2)?.key==='voice sound'")
        voice = capture('09-voice', 'The missing voice')
        assert voice['pinned'] == tape and voice['pinned'] in voice['ids'], voice
        move('d', 0, -8.75)
        wait("m.loc==='photo' && m.mode==='compare' && m.comparison==='IMAGE' && m.loaded?.every(Boolean)")
        photo = capture('10-comparison', 'Beyond the photograph')
        assert photo['selection'] == carried and len(photo['ids']) == 2, photo
        move('a', 0, 0)
        move('s', 2, 4.7)
        capture('11-return', 'Shadow')

        audit = page.evaluate('walkAudit')
        print('Route', audit, flush=True)
        assert audit['rooms'] == [
            'Shadow','The Descent','Shadow','The Photographs','Shadow','The First Step',
            'Shadow','Investigations','Twenty-three seconds','The missing voice',
            'Twenty-three seconds','Beyond the photograph','Twenty-three seconds','Investigations','Shadow'
        ], audit
        assert not audit.get('replaced') and audit['maxJump'] < .28, audit
        assert not errors and not audit['overlaps'] and not audit['failures'], (errors, audit)
        assert not any(stop['unavailable'] for stop in stops), stops[-1]
    except Exception:
        print('Failed at', page.evaluate(STATE), page.evaluate('window.walkAudit'))
        raise


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        server.site = ROOT/'_site'
        if not (server.site/'museum/walk.js').is_file():
            raise SystemExit('Run npm run pages first.')
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', headless=True)
                try:
                    base = f'http://127.0.0.1:{server.server_port}/soundings/'
                    opening(browser, base)
                    walk(browser.new_page(viewport={'width':1280,'height':800}), base)
                finally:
                    browser.close()
        finally:
            server.shutdown()
