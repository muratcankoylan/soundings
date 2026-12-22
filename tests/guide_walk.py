"""Exercise the actual built museum using its keyboard controls. No paid calls."""
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from walkthrough import ROOT, Handler, OBSERVE


def run(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('websocket', lambda _: errors.append('unexpected voice connection'))
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('window.house && house.snapshot().running', timeout=120000)
    page.evaluate(OBSERVE)
    page.wait_for_function('house.snapshot().music')
    page.keyboard.press('g')
    assert page.locator('#guide-mic').is_hidden()

    def ask(text):
        print(text, flush=True)
        page.fill('#guide-query', text)
        page.press('#guide-query', 'Enter')

    def wait(predicate):
        try:
            page.wait_for_function('''() => {
                const s=house.snapshot(), g=s.guide, a=g.audio, c=g.catalog, r=g.route
                return (''' + predicate + ')}', timeout=120000)
        except Exception:
            print(page.evaluate('house.snapshot().guide'), page.evaluate('house.snapshot().music'), errors)
            raise

    # Bring the three team prints and hold one of them by its place.
    def hold(frame):
        ask('Show me photographs of the team')
        wait("c.ready && c.kind==='team' && !s.asked.word")
        frames = page.evaluate('house.snapshot().guide.catalog.frames')
        assert sorted(frames) == ['AS11-36-5396', 'S69-39600', 'S69-39817'], frames
        ask(['left', 'middle', 'right'][frames.index(frame)])
        wait("c.held==='"+frame+"'")

    # Ask from the opening pose, using the same commands the voice tools send.
    # Changing the view must leave the visitor's feet where they started.
    wait("g.active && s.location==='Shadow'")
    wait("s.music.enabled && s.music.room==='Shadow' && s.music.playing && s.music.position>0")
    wait("a.background && a.broadcast && a.broadcast.id===s.continuation.playing && a.radioLevel>0")
    assert page.locator('#trace-notice').is_hidden()
    ask('What recordings can we listen to?')
    page.locator('#guide-radio').wait_for(state='visible', timeout=5000)
    assert page.locator('[data-tape]').count() == 6
    page.click('#room-music')
    wait('!s.music.enabled && s.music.level===0 && a.background && a.radioLevel>0')
    page.click('#room-sound')
    wait('!a.background && !a.radioLevel && !s.continuation.playing && !s.music.enabled')
    page.click('#room-music')
    wait('s.music.enabled && s.music.playing && s.music.level>0 && !a.background && !a.radioLevel')
    page.click('#room-sound')
    wait('a.background && a.radioLevel>0 && s.music.enabled')
    page.click('#radio-menu')
    assert page.locator('#guide-radio').is_hidden()
    origin = page.evaluate('house.snapshot().pose')
    answer = page.locator('#guide-answer')
    marks = page.locator('#guide-vision')
    ask('Show me what you see')
    wait('g.sight.scanning')
    marks.wait_for(state='visible', timeout=5000)
    assert 'AS11-40-5903' in marks.get_attribute('aria-label')
    ask('What’s marked on the right?')
    assert '5903' in answer.inner_text() or 'tape deck' in answer.inner_text(), answer.inner_text()
    ask('Hide labels')
    marks.wait_for(state='hidden', timeout=5000)
    ask('What’s happening on our right side?')
    assert 'The Photographs' in answer.inner_text()
    assert page.evaluate('house.snapshot().guide.point') == 'doorPhotos'
    ask('What is on my left?')
    first = answer.inner_text()
    assert 'The First Step' in first and '52' in first, first
    ask('Tell me more')
    second = answer.inner_text()
    assert second != first and 'dial' in second and '52' not in second, second
    assert page.evaluate('house.snapshot().guide.point') == 'doorStep'
    ask('Turn toward it')
    wait("r.state==='arrived' && g.scene.ahead==='doorStep'")
    turned = page.evaluate('house.snapshot().pose')
    assert all(abs(turned[i]-origin[i]) < .01 for i in (0, 2)), (origin, turned)
    assert page.evaluate('house.snapshot().guide.scene.right') == 'doorDescent'
    ask('Take me there')
    wait("r.state==='arrived' && r.destination==='step' && s.location==='The First Step'")
    assert page.evaluate('house.snapshot().pose[0]') < -8

    ask('Show me photographs of the team')
    wait("r.state==='moving'")
    page.keyboard.down('w')
    wait("g.paused==='photographs'")
    page.wait_for_timeout(350)
    page.keyboard.up('w')
    ask('Continue')
    wait("!g.paused && r.state==='moving'")
    wait("c.ready && c.kind==='team' && g.last==='visible'")
    wait("s.location==='The Photographs' && s.music.room===s.location && s.music.playing && s.music.position>0")
    assert sorted(page.evaluate('house.snapshot().guide.catalog.frames')) == [
        'AS11-36-5396', 'S69-39600', 'S69-39817']
    # A single word goes to the room. The prints that might fit leave the wall.
    ask('Houston')
    wait("s.asked.out && s.asked.word==='houston' && s.asked.count>0 && !c.kind")
    start = page.evaluate('house.snapshot().pose')
    page.keyboard.down('w')
    wait('s.pose[0] > '+str(start[0]+.8))
    page.keyboard.up('w')
    assert page.evaluate("house.snapshot().asked.word") == 'houston'
    assert page.evaluate('house.snapshot().pose[0]') > start[0]+.75
    ask('Actually the crew')
    wait("c.ready && c.kind==='crew' && !s.asked.word")
    assert page.evaluate('house.snapshot().pose[0]') > start[0]+.75
    wait("c.held==='AS11-36-5396'")
    ask('Show me similar photographs')
    ask('Photographs')
    wait("c.ready && c.kind==='related' && g.anchor==='AS11-36-5396'")
    ask('Take me to the embeddings room')
    ask('Why these photographs?')
    assert all(number in answer.inner_text() for number in ('5396', '5390', '5529')), answer.inner_text()
    assert sorted(page.evaluate('house.snapshot().guide.catalog.frames')) == [
        'AS11-36-5390', 'AS11-36-5396', 'AS11-37-5529']
    assert page.evaluate('house.snapshot().pose[0]') > start[0]+.75
    hold('S69-39600')
    ask('Where else is this?')
    wait("r.state==='arrived' && c.matched && c.mounted==='S69-39600'")
    wait("s.location==='The Descent' && s.music.room===s.location && s.music.playing && s.music.position>0")
    ask('What am I looking at?')
    title = page.evaluate('house.snapshot().guide.catalog.detail')
    assert title and title in answer.inner_text() and 'S69-39600' in answer.inner_text(), answer.inner_text()
    ask('Can I hear what they heard?')
    wait("a.cue==='request' && a.state==='ended'")
    ask('What did Houston say?')
    wait("s.location==='Twenty-three seconds' && a.cue==='reply' && a.state==='ended'")
    wait("s.music.room==='Investigations' && s.music.playing && s.music.level>0")
    # A slow renderer can present a complete 2 s clip between two driver polls.
    # Inspect the transport receipts as well as the final state.
    heard = page.evaluate("""house.snapshot().events.filter(e=>e.type==='guide-tape' &&
        ['started','ended'].includes(e.id.state)).map(e=>[e.id.state,e.id.cut])""")
    assert heard == [[state, 'radio-2-13-369000-'+cut] for cut in ('8456192','8535552')
                     for state in ('started', 'ended')], heard
    ask('Stay here. Play it again.')
    wait("s.events.filter(e=>e.type==='guide-tape' && e.id.state==='ended').length===3")
    ask('Go to The First Step')
    wait("r.state==='moving'")
    page.keyboard.down('w')
    wait("r.state==='cancelled'")
    page.keyboard.up('w')
    ask('Compare 5930')
    wait("c.ready && c.frames.includes('AS11-40-5941')")
    ask('Use the title')
    wait("c.ready && c.frames.includes('AS11-37-5502')")
    ask('Next frame')
    wait("c.ready && c.frames.includes('AS11-40-5931')")
    ask('Show me the film')
    wait("g.last==='playing'")
    ask('Hold that frame')
    wait("g.last==='held' && s.paused")
    ask('Release')
    wait("g.last==='released' && !s.paused")
    ask('What am I missing?')
    assert 'taking the picture' in answer.inner_text(), answer.inner_text()
    page.locator('#guide-pin').wait_for(state='visible', timeout=5000)
    ask('Turn toward it')
    wait("r.state==='arrived' && g.scene.ahead==='portrait'")
    ask('Take me there')
    wait("r.state==='arrived' && g.scene.ahead==='portrait' && s.pose[2] < -3")
    ask('What am I looking at?')
    assert 'AS11-40-5903' in answer.inner_text(), answer.inner_text()
    ask('Find frame five nine three zero')
    wait("r.state==='moving' && g.sight.tracking==='AS11-40-5930'")
    ask('How far to go?')
    assert 'metres' in answer.inner_text(), answer.inner_text()
    wait("r.state==='arrived' && g.sight.frame==='AS11-40-5930'")
    ask('Show me the connections')
    wait("g.anchor==='AS11-40-5930' && document.querySelector('#guide-vision').ariaLabel?.includes('DINOv2')")
    wait("c.ready && c.kind==='related' && g.last==='visible'")
    assert sorted(page.evaluate('house.snapshot().guide.catalog.frames')) == [
        'AS11-37-5502', 'AS11-40-5930', 'AS11-40-5941']
    strip = marks.get_attribute('aria-label')
    assert all(value in strip for value in ('5930','5941','5502','5931','41 pts')), strip
    ask('Take me to the visual match')
    wait("r.state==='moving' && g.sight.tracking==='AS11-40-5941'")
    # Leave the route after the comparison has already started inside the gallery.
    page.keyboard.down('d')
    wait("g.paused==='photographs'")
    before = page.evaluate('house.snapshot().pose')
    wait("Math.hypot(s.pose[0]-("+str(before[0])+"),s.pose[2]-("+str(before[2])+")) > .35")
    page.keyboard.up('d')
    ask('Please continue the walk')
    wait("!g.paused && r.state==='arrived' && g.sight.frame==='AS11-40-5941'")
    assert page.evaluate("house.snapshot().guide.anchor") == 'AS11-40-5930'
    ask('What did we just pass?')
    assert page.evaluate('house.snapshot().guide.sight.last') in answer.inner_text()
    ask('Take me to the title match')
    wait("r.state==='arrived' && g.sight.frame==='AS11-37-5502' && g.anchor==='AS11-40-5930'")
    ask('Next frame')
    wait("r.state==='arrived' && g.sight.frame==='AS11-40-5931'")
    ask('Why that one?')
    assert all(value in answer.inner_text() for value in ('725', '292', '41')), answer.inner_text()
    wait("document.querySelector('#guide-vision').ariaLabel?.includes('Image rank 725, title rank 292')")
    ask('Back to the starting print')
    wait("r.state==='arrived' && g.sight.frame==='AS11-40-5930'")
    ask('Hide labels')
    marks.wait_for(state='hidden', timeout=5000)
    ask('Bring me frame 5903')
    wait("c.ready && c.kind==='related' && g.anchor==='AS11-40-5903'")
    assert sorted(page.evaluate('house.snapshot().guide.catalog.frames')) == [
        'AS11-37-5515', 'AS11-40-5903', 'AS11-40-5951']
    page.click('#radio-menu')
    page.click('[data-tape=earth]')
    wait("a.cue==='earth' && a.state==='ended' && a.radioLevel>0 && c.ready && g.anchor==='AS11-40-5903'")
    page.click('#radio-menu')
    page.keyboard.press('Escape')
    wait('!s.running && !g.active && !a.mic')
    wait('!g.sight.frame && !g.sight.last && !g.sight.tracking && !g.anchor')
    audit = page.evaluate('window.walkAudit')
    assert not errors and not audit['failures'] and not audit.get('replaced'), (errors, audit)
    assert audit['maxJump'] < .28 and not audit['overlaps'], audit
    print(audit)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        server.site = ROOT/'_site'
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', headless=True)
                try:
                    run(browser.new_page(viewport={'width': 1080, 'height': 720}),
                        f'http://127.0.0.1:{server.server_port}/soundings/museum/')
                finally:
                    browser.close()
        finally:
            server.shutdown()
