"""Walk through the photograph onto the Moon and home again, with real keys in Chrome.

Requires Python Playwright and Chrome. Run after building with npm run pages, or
give the address of a museum that is running already.
"""
from http.server import ThreadingHTTPServer
from math import atan2, hypot
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from walkthrough import ROOT, Handler

SAID = """() => ['chapter','source','line','aside','act','hour'].map(id => {
  const e = document.getElementById(id)
  return e && !e.closest('[hidden]') ? e.textContent.trim() : ''}).filter(Boolean).join(' | ')"""


def outing(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.set_default_timeout(30000)

    def wait(condition, timeout=30000):
        try:
            page.wait_for_function('()=>{const s=window.house?.snapshot(),m=s?.moon;return !!(s?.running&&('+condition+'))}', timeout=timeout)
        except Exception:
            print('Waiting for', condition, 'at', page.evaluate('({at:house.snapshot().pose,moon:house.snapshot().moon})'), errors, flush=True)
            raise

    def go(key, axis, target):
        sign = 1 if target > page.evaluate('n=>house.snapshot().pose[n]', axis) else -1
        page.keyboard.down(key)
        try:
            wait(f's.pose[{axis}]*{sign}>={target*sign-.11}')
        finally:
            page.keyboard.up(key)
        page.wait_for_timeout(360)

    def show(name):
        print(name, page.evaluate(SAID)[:220], flush=True)

    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    wait('s.drawn>3', 120000)
    page.focus('#room')
    # From the first sight of the film to a view along the room: see walkthrough.py.
    page.mouse.move(320, 350)
    page.mouse.down()
    page.mouse.move(320+round(atan2(2.87, 10.99)/.0026), 350, steps=6)
    page.mouse.up()
    page.wait_for_timeout(190)
    # Round the table and the bench, to the middle of the large photograph.
    go('a', 0, .95)
    go('w', 2, -3.2)
    go('d', 0, 4.38)
    # A slow machine loads the Moon only for somebody who stands this close.
    go('w', 2, -4.1)
    wait("m.state==='ready'", 90000)

    # Whoever walks on against the photograph goes through it.
    page.keyboard.down('w')
    wait('m.active', 60000)
    first = page.evaluate('house.snapshot().moon')
    x, _, z = first['pose']
    wait(f'Math.hypot(m.pose[0]-({x}),m.pose[2]-({z}))>1.6', 60000)
    page.keyboard.up('w')
    show('Outside')
    wait("s.location==='Tranquility Base' && m.clock>"+str(first['clock']))
    out = page.evaluate('house.snapshot().moon')
    walked = hypot(out['pose'][0]-x, out['pose'][2]-z)
    assert out['prints'] > first['prints'], (first, out)
    # Whoever stands still has their head turned to Eagle, once. Then they turn it back.
    wait(f"Math.abs(m.yaw-({first['yaw']}))>1", 150000)
    aside = None
    while aside != (aside := page.evaluate('house.snapshot().moon.yaw')):
        page.wait_for_timeout(1500)
    page.mouse.move(900, 350)
    page.mouse.down()
    page.mouse.move(900-round((first['yaw']-aside)/.0026), 350, steps=12)
    page.mouse.up()
    wait(f"Math.abs(m.yaw-({first['yaw']}))<.05")
    print('Turned', round(aside-first['yaw'], 2), 'to Eagle, and back by hand', flush=True)
    assert {'lander', 'flag', 'television', 'left'} <= set(out['parts']), out['parts']
    # The picture is a sunlit ground under a black sky.
    sky, ground = page.evaluate("""() => new Promise(done => requestAnimationFrame(() => {
      const room = document.getElementById('room'), c = document.createElement('canvas'), g = c.getContext('2d')
      c.width = c.height = 32
      g.drawImage(room, 0, 0, 32, 32)
      const row = y => {const d = g.getImageData(0, y, 32, 1).data; let sum = 0; for (let i = 0; i < 128; i += 4) sum += d[i]; return sum/32}
      done([row(3), row(26)])
    }))""")
    print('Sky', round(sky), 'ground', round(ground), 'prints', out['prints'], 'metres', round(walked, 1), flush=True)
    assert sky < 40 < ground, (sky, ground)

    # The first mission is on the card and on the left cuff, and M shows all of them.
    page.keyboard.press('q')
    page.wait_for_timeout(800)
    show('Cuff')
    page.keyboard.press('q')
    wait("!document.getElementById('mission').hidden", 60000)
    show('Mission')
    page.keyboard.press('m')
    wait("document.querySelectorAll('#missions button.now').length===1 && document.querySelectorAll('#missions button').length>=13")
    page.keyboard.press('Escape')
    wait("document.getElementById('missions').hidden && !document.getElementById('pause').open")
    # From here on without them, so that the lines below come as they always did.
    page.evaluate("document.getElementById('cuff').click();document.getElementById('missions-away').click()")
    wait("document.getElementById('mission').hidden && document.getElementById('missions').hidden")
    page.keyboard.press(']')
    wait('m.clock>'+str(first['clock']+60), 60000)
    show('Later')

    # The crew's photographs under the boots, and then the museum's own ground again.
    page.keyboard.press('p')
    wait("document.getElementById('line').textContent.includes('photographs lie on the ground')", 60000)
    show('Photographs underfoot')
    page.keyboard.press('p')
    wait("document.getElementById('line').textContent.includes('own ground again')")

    # Backwards through the frame, home into the warm room.
    page.keyboard.down('s')
    wait("!m.active && s.location==='Shadow'", 90000)
    page.keyboard.up('s')
    home = page.evaluate('house.snapshot()')
    assert home['moon']['state'] == 'ready' and abs(home['pose'][0]-4.38) < 1.2, home['pose']
    assert not [e for e in home['events'] if e['type'] == 'unavailable'], home['events'][-12:]
    assert not errors, errors
    print('Home', [round(v, 2) for v in home['pose']], flush=True)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        server.site = ROOT/'_site'
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', headless=True)
                try:
                    outing(browser.new_page(viewport={'width': 1280, 'height': 800}),
                           sys.argv[1] if len(sys.argv) > 1 else f'http://127.0.0.1:{server.server_port}/soundings/museum/')
                finally:
                    browser.close()
        finally:
            server.shutdown()
