"""Check the built museum's real radio output in Chrome after npm run pages.

Run python3 -B tests/guide_audio.py with Python Playwright and Chrome installed.
All page requests stay in the local build. No mic, speakers or guide service.
"""
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1] / '_site'


def serve(route):
    url = urlsplit(route.request.url)
    path = (SITE / url.path.lstrip('/')).resolve()
    if url.netloc != 'soundings.test' or not path.is_relative_to(SITE):
        return route.abort()
    if url.path == '/museum/':
        return route.fulfill(body='<button>Visit</button>', content_type='text/html')
    if path.is_file():
        return route.fulfill(path=path)
    return route.abort()


CHECK = """async () => {
  const [{broadcast}, {createFloor}, {history}, {checked}] = await Promise.all(
    ['./radio.js', './guide-floor.js', './programme.js', './lab/stage.js'].map(src=>import(src)))
  const ctx = new AudioContext()
  await ctx.resume()
  // Meter the final mix before silencing it. The radio tap also measures
  // the archival signal alone when a synthetic remote voice is speaking.
  const meter = ctx.createAnalyser(), bed = ctx.createAnalyser(), silence = ctx.createGain()
  silence.gain.value = 0
  bed.connect(meter).connect(silence).connect(ctx.destination)
  function output(destination) {
    return new Proxy(ctx, {get(obj,key) {
      if (key === 'destination') return destination
      return typeof obj[key] === 'function' ? obj[key].bind(obj) : obj[key]
    }})
  }
  const memory = history(null)
  const radio = broadcast({read:checked, memory, enabled:()=>true, allow:()=>true,
    links:{}, listening:{}, wings:{bank:{stats:{}}, clock:{stats:{}}}, show(){}, record(){}, describe(){}})
  radio.init(output(bed))
  const floor = createFloor({ctx:output(meter), radio, read:checked, memory,
    bench:{releaseGuide(){}}, interrupt(){}, record(){}, describe(){}})
  floor.enter()
  const timer = setInterval(()=>{floor.update(); radio.update()}, 16)
  const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms))
  async function until(predicate) {
    for (let i=0; i<200; i++) {
      if (predicate(floor.snapshot())) return
      await wait(25)
    }
    throw Error(JSON.stringify({audio:floor.snapshot(), programme:radio.stats}))
  }
  async function measure() {
    await wait(120)
    const samples = new Float32Array(meter.fftSize)
    const power = node=>{
      node.getFloatTimeDomainData(samples)
      return samples.reduce((sum,x)=>sum+x*x,0)/samples.length
    }
    let total=0, background=0
    for (let i=0; i<24; i++) {
      total+=power(meter)
      background+=power(bed)
      await wait(20)
    }
    const a=floor.snapshot()
    return {rms:Math.sqrt(total/24), bed:Math.sqrt(background/24), level:a.radioLevel,
      id:a.broadcast?.id, mic:a.mic, speaking:a.speaking, owner:a.owner}
  }
  try {
    await until(a=>a.broadcast)
    const typed = await measure()
    const input = ctx.createMediaStreamDestination(), remote = ctx.createMediaStreamDestination()
    const tone = ctx.createOscillator(), level = ctx.createGain()
    level.gain.value = .08
    tone.connect(level).connect(remote)
    floor.connect(input.stream,remote.stream)
    const live = await measure()
    tone.start()
    await until(a=>a.speaking)
    const talking = await measure()
    tone.stop()
    const tape = await floor.listen('request')
    if (tape.state !== 'started') throw Error(JSON.stringify(tape))
    const requested = await measure()
    await until(a=>a.state==='ended' && a.broadcast)
    const resumed = await measure()
    floor.background(false)
    const off = await measure()
    return {typed, live, talking, requested, resumed, off}
  } finally {
    clearInterval(timer)
    floor.leave()
    await ctx.close()
  }
}"""


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        try:
            page = browser.new_page()
            page.route('**/*', serve)
            page.goto('https://soundings.test/museum/')
            page.click('button')
            result = page.evaluate(CHECK)
        finally:
            browser.close()
    print(result)
    for phase in ['typed', 'live', 'talking', 'resumed']:
        sample = result[phase]
        assert sample['id'] and sample['rms'] > 0 and sample['bed'] > 0
        assert sample['mic'] == (phase != 'typed')
    assert result['talking']['speaking']
    assert 0 < result['talking']['level'] < result['live']['level'] < result['typed']['level']
    tape = result['requested']
    assert tape['owner'] == 'archive' and tape['rms'] > 0 and tape['bed'] == 0 and not tape['mic']
    assert result['off']['rms'] == 0
