// The museum opens with some 140 scripts, and a single one that does not arrive keeps all of it shut. Then this page
// fetches what is missing, as patiently as patience.js, and opens the museum by itself.
export async function start(open, {page = document, place = location, past = history, get = (url, how) => fetch(url, how), hear = (kind, f) => addEventListener(kind, f)} = {}) {
  const [line, recovery, status] = ['opening', 'recovery', 'status'].map(id => page.getElementById(id)), before = line.textContent
  const address = new URL(place.href), anew = address.searchParams.has('again'), leave = new AbortController()
  if (anew) {
    // Nobody wants this in an address that they send to somebody.
    address.searchParams.delete('again')
    past.replaceState(past.state, '', address.href)
  }
  const bring = async url => {
    const answer = await get(url, {signal: leave.signal})
    if (!answer.ok) throw Error('HTTP ' + answer.status + ' for ' + url)
    await answer.arrayBuffer()
  }
  // Whoever knows that it can take a while does not load the page again, which would only make the archive busier.
  const say = seconds => {
    line.textContent = seconds < 10 ? 'The archive is busy. The museum opens by itself in a moment.'
      : 'The archive is still busy. The museum opens by itself, but that can take a few minutes.'
  }
  // The museum also waits for its plans and pictures before it opens.
  hear('busy', ({detail}) => { if (!status.hidden && recovery.hidden) say(detail) })
  const fail = (error, text) => {
    line.textContent = text
    recovery.hidden = false
    console.error('Soundings failed to load its modules', error)
  }
  const old = 'This browser couldn’t read the museum’s software. Please try again, or use a newer browser.'
  try { return await open() } catch (error) {
    // Everything has arrived, and asking again would change nothing.
    if (error instanceof SyntaxError) return fail(error, old)
    console.warn('Soundings: a script did not arrive. The museum asks again.', error)
  }
  let here = false
  try {
    say(0)
    // The browser keeps them. What is here already is not sent again.
    await Promise.all([...page.querySelectorAll('link[rel=modulepreload]')].map(({href}) => bring(href)))
    here = true
    line.textContent = before
    return await open()
  } catch (error) {
    // Some browsers never ask again for a script that was refused once. A new page does, and finds them all.
    // That page is fetched first too, or its visitor could meet the host's refusal instead of a museum.
    address.searchParams.set('again', '1')
    if (here && !anew && await bring(address.href).then(() => true, () => false)) return place.replace(address.href)
    // Nobody waits for the others any more.
    leave.abort()
    fail(error, error instanceof SyntaxError ? old : /^HTTP/.test(error?.message) ? 'The archive is too busy at the moment. Please try again in a few minutes.'
      : 'The museum software couldn’t load. Check your connection and try again.')
  }
}
