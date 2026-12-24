// GitHub keeps these pages, and it refuses whoever asks for too many files at once. A whole school class can stand
// behind one address. So every page carries these lines in its head. What a host refused is asked for again, later each
// time, for two and a half minutes, and meanwhile nobody else on the page crowds that host. Until a file is refused
// they change nothing.
{
  const ask = window.fetch, hosts = new Map(), hands = 6, careful = 200
  const keeper = ({host}) => {
    if (!hosts.has(host)) hosts.set(host, {shy: 0, step: 0, since: 0, going: 0, held: 0, pause: null, line: []})
    return hosts.get(host)
  }
  const busy = status => [429, 502, 503, 504].includes(status)
  const wait = tries => Math.min(30, 2 ** tries / 2)
  const seconds = s => new Promise(go => setTimeout(go, 1000 * s * (.7 + .6 * Math.random())))
  // A visitor who walks away does not wait to the end.
  const unless = (signal, work) => signal ? new Promise((go, stop) => {
    const leave = () => stop(signal.reason)
    if (signal.aborted) return leave()
    signal.addEventListener('abort', leave, {once: true})
    work.then(() => { signal.removeEventListener('abort', leave); go() })
  }) : work

  window.fetch = async (input, options) => {
    if (!/^get$/i.test(options?.method ?? input?.method ?? 'get')) return ask(input, options)
    const signal = options?.signal ?? input?.signal, url = new URL(input?.url ?? input, document.baseURI), at = keeper(url)
    // Whoever has touched a tape stands there and listens. They should hear within seconds that it does not come.
    const most = /\.(mp3|bin)$/.test(url.pathname) ? 4 : 10
    // The companion can write as well. Whoever refuses its voice holds nobody up.
    const extra = /\/museum\/companion\//.test(url.pathname)
    let held = false
    try {
      for (let tries = 0; ; tries++) {
        while (at.pause || at.shy && at.going >= hands) await unless(signal, at.pause ?? new Promise(go => at.line.push(go)))
        let answer
        at.going++
        // The second time the browser does not look into its own store, where the refusal may lie.
        try { answer = await ask(input, tries ? {...options, cache: 'reload'} : options) } finally {
          at.going--
          for (const go of at.line.splice(0)) go()
        }
        if (!busy(answer.status)) {
          at.step = at.since = 0
          if (at.shy) at.shy--
          return answer
        }
        if (extra) {
          if (tries === 2) return answer
          answer.body?.cancel().catch(() => {})
          await unless(signal, seconds(wait(tries)))
          continue
        }
        if (!held) { held = true; at.held++ }
        // That is enough for one file. For the host it is enough when nothing at all came out of it for four minutes.
        const now = performance.now()
        at.since ||= now
        if (tries === most || now - at.since > 24e4) return answer
        answer.body?.cancel().catch(() => {})
        at.shy = careful
        // The whole page never rests longer than some twelve seconds, or it would not see that the host is well again.
        at.pause ??= seconds(Math.min(60, +answer.headers.get('Retry-After')) || Math.min(12, wait(at.step++))).then(() => { at.pause = null })
        // start.js tells the visitor for how many seconds nothing has come.
        dispatchEvent(new CustomEvent('busy', {detail: (now - at.since) / 1000}))
        // Others may be luckier meanwhile. So each file waits on its own as well, or it would use up its tries in no time.
        await unless(signal, seconds(wait(tries)))
      }
    } finally {
      // Whoever gives up last takes the count along. The next one who asks begins anew.
      if (held && !--at.held) at.step = at.since = 0
    }
  }

  // A style, a script or a picture that stands in the page itself.
  const again = new WeakMap(), whole = new Promise(go => addEventListener('DOMContentLoaded', go))
  addEventListener('error', ({target: part}) => {
    const kind = part?.tagName, url = part?.src || part?.href
    if (!/^http/.test(url)) return
    keeper(new URL(url)).shy = careful
    if (!(kind === 'SCRIPT' || kind === 'IMG' || kind === 'LINK' && part.rel === 'stylesheet')) return
    const tries = again.get(part)?.url === url ? again.get(part).tries : 0
    if (tries > 5) return
    again.set(part, {url, tries: tries + 1})
    // A script counts on a page that is there to its end.
    Promise.all([seconds(wait(tries)), kind === 'SCRIPT' && whole]).then(() => {
      if (!part.isConnected || (part.src || part.href) !== url || part.naturalWidth) return
      if (kind === 'IMG') return part.setAttribute('src', part.getAttribute('src'))
      // A script runs once, a style does not fetch the address that it has already, and some browsers never ask again
      // for what was refused. So a new one takes the place, under an address that nobody was refused yet.
      const next = document.createElement(kind), anew = new URL(url)
      for (const {name, value} of part.attributes) next.setAttribute(name, value)
      anew.searchParams.set('again', tries + 1)
      next.setAttribute(kind === 'LINK' ? 'href' : 'src', anew.href)
      again.set(next, {url: anew.href, tries: tries + 1})
      part.replaceWith(next)
    })
  }, true)
}
