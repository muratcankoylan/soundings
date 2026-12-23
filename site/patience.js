// GitHub keeps these pages, and it refuses whoever asks for too many files at once. A whole school class can stand
// behind one address. So every page carries these lines in its head. What a host refused is asked for again, later each
// time, for a minute and a half, and meanwhile nobody else on the page crowds that host. Until a file is refused
// they change nothing.
{
  const ask = window.fetch, hosts = new Map(), hands = 6, careful = 200
  const keeper = url => {
    const {host} = new URL(url, document.baseURI)
    if (!hosts.has(host)) hosts.set(host, {shy: 0, step: 0, going: 0, pause: null, line: []})
    return hosts.get(host)
  }
  const busy = status => [429, 502, 503, 504].includes(status)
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
    const signal = options?.signal ?? input?.signal, at = keeper(input?.url ?? input)
    for (let tries = 1; ; tries++) {
      while (at.pause || at.shy && at.going >= hands) await unless(signal, at.pause ?? new Promise(go => at.line.push(go)))
      let answer
      at.going++
      try { answer = await ask(input, options) } finally {
        at.going--
        for (const go of at.line.splice(0)) go()
      }
      if (!busy(answer.status)) {
        at.step = 0
        if (at.shy) at.shy--
        return answer
      }
      if (tries > 8) return answer
      answer.body?.cancel().catch(() => {})
      at.shy = careful
      at.pause ??= seconds(Math.min(60, +answer.headers.get('Retry-After')) || Math.min(30, 2 ** at.step++ / 2)).then(() => { at.pause = null })
    }
  }

  // A style, a script or a picture that stands in the page itself.
  const again = new WeakMap()
  addEventListener('error', ({target: part}) => {
    const kind = part?.tagName, url = part?.src || part?.href
    if (!/^http/.test(url)) return
    keeper(url).shy = careful
    if (!(kind === 'SCRIPT' || kind === 'IMG' || kind === 'LINK' && part.rel === 'stylesheet')) return
    const tries = again.get(part)?.url === url ? again.get(part).tries : 0
    if (tries > 5) return
    again.set(part, {url, tries: tries + 1})
    seconds(2 ** tries / 2).then(() => {
      if (!part.isConnected || (part.src || part.href) !== url || part.naturalWidth) return
      const name = kind === 'LINK' ? 'href' : 'src'
      if (kind !== 'SCRIPT') return part.setAttribute(name, part.getAttribute(name))
      // A script runs once, so a new one takes its place.
      const next = document.createElement('script')
      for (const {name, value} of part.attributes) next.setAttribute(name, value)
      again.set(next, again.get(part))
      part.replaceWith(next)
    })
  }, true)
}
