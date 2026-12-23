// The museum opens with some 140 scripts, and a single one that does not arrive keeps all of it shut. Then this page
// fetches what is missing, as patiently as patience.js, and opens the museum by itself.
export async function start(open, {page = document, place = location, past = history, get = url => fetch(url)} = {}) {
  const line = page.getElementById('opening'), before = line.textContent
  const address = new URL(place.href), anew = address.searchParams.has('again')
  if (anew) {
    // Nobody wants this in an address that they send to somebody.
    address.searchParams.delete('again')
    past.replaceState(past.state, '', address.href)
  }
  const bring = async url => {
    const answer = await get(url)
    if (!answer.ok) throw Error('HTTP ' + answer.status + ' for ' + url)
    await answer.arrayBuffer()
  }
  let here = false
  try { return await open() } catch (error) { console.warn('Soundings: a script did not arrive. The museum asks again.', error) }
  try {
    line.textContent = 'The archive is busy. The museum opens by itself in a moment.'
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
    line.textContent = 'The museum software couldn’t load. Check your connection and try again.'
    page.getElementById('recovery').hidden = false
    console.error('Soundings failed to load its modules', error)
  }
}
