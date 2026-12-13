// Times refer to the final 60-second edit, not to the mission clock.
const chapters = [
  [0, 'The walk', 'We shortened the gaps between eight radio excerpts. Each excerpt plays continuously.'],
  [12.5, 'Two channels', 'Six frequency bands aligned the two recordings of “Earth”. The other six gave a correlation of 0.836.'],
  [16, 'The alarm', 'Houston answers “1202” after 4.3 seconds in this edit. The transcript puts the calls 23 seconds apart.'],
  [22.5, 'The gallery', 'The film shows the first layout. The cloud projects CLIP onto three principal components. The lines connect neighbours in all 512 dimensions.'],
  [31, 'Two frames', 'In the original CLIP search from 5930, the next frame ranked 259th by image and 565th with catalogue text.'],
  [39, 'First step', 'The drum holds 52 recorder paths. Several paths can carry the same voice.']
]
const notes = [
  ...chapters.map(([start, , note]) => [start, note]),
  [27.5, 'On average, 2.46 of each print’s ten closest neighbours stayed close. Shuffling within subjects left 0.41.'],
  [34, 'The gold marks trace shared ground in frames 5930 and 5931. The prints hang 7.87 metres apart.'],
  [51.5, 'The radio and projector run on separate clocks. We don’t know the exact mission time of each film frame.']
].sort((a, b) => b[0] - a[0])

function stamp(seconds) {
  return '00:' + String(seconds).padStart(2, '0')
}

function screen(link, start) {
  const dialog = document.createElement('dialog')
  dialog.id = 'film-viewer'
  dialog.setAttribute('aria-labelledby', 'film-title')
  dialog.innerHTML = `
    <div class="film-heading">
      <h2 id="film-title">Museum tour</h2><span>01:00</span>
      <button type="button" data-film-close autofocus aria-label="Close film">Close</button>
    </div>
    <video id="film-player" controls playsinline aria-label="A walk through the Apollo 11 museum">
      <track kind="subtitles" label="English" srclang="en" default>
    </video>
    <p class="film-status" role="status"></p>
    <div class="film-chapters" role="group" aria-label="Play from a chapter">
      ${chapters.map(([time, label]) => `
        <button type="button" data-film-jump="${time}" aria-controls="film-player">
          <span>${stamp(time)}</span>${label}
        </button>`).join('')}
    </div>
    <p class="film-note"></p>
    <div class="film-credits">
      <span>NASA audio digitized by UT Dallas · Music by Soundings</span>
      <a href="https://github.com/muratcankoylan/soundings/blob/main/docs/film.md#credits">Credits</a>
      <a class="film-entry" href="${new URL('./museum/', import.meta.url).href}">Enter the museum</a>
      <a class="film-download" download>Download MP4</a>
      <a href="https://github.com/muratcankoylan/soundings#readme">Watch on GitHub</a>
    </div>`

  const video = dialog.querySelector('video')
  const status = dialog.querySelector('.film-status')
  const note = dialog.querySelector('.film-note')
  const jumps = dialog.querySelectorAll('[data-film-jump]')
  dialog.querySelector('.film-download').href = link.href
  dialog.querySelector('track').src = new URL('./dialogue.vtt', import.meta.url).href

  function follow(time) {
    const text = notes.find(([at]) => at <= time)[1]
    if (note.textContent === text) return
    note.textContent = text
    jumps.forEach((button, i) => {
      const until = chapters[i + 1]?.[0] ?? Infinity
      if (time >= chapters[i][0] && time < until) button.setAttribute('aria-current', 'time')
      else button.removeAttribute('aria-current')
    })
  }

  function unavailable() {
    status.textContent = 'The film could not load here. Download the MP4 or watch on GitHub below.'
    dialog.querySelector('.film-chapters').hidden = true
    note.hidden = true
  }

  function play(time) {
    follow(time)
    video.currentTime = time
    video.play().catch(error => {
      if (!dialog.open || error.name === 'AbortError') return
      if (error.name === 'NotAllowedError') status.textContent = 'Press Play in the video to start.'
      else unavailable()
    })
  }

  jumps.forEach(button => button.onclick = () => play(Number(button.dataset.filmJump)))
  video.onplaying = () => { status.textContent = '' }
  video.onerror = unavailable
  video.ontimeupdate = video.onseeking = () => follow(video.currentTime)
  dialog.querySelector('[data-film-close]').onclick = () => dialog.close()
  dialog.onclose = () => {
    video.pause()
    video.removeAttribute('src')
    video.load() // Stop buffering the full film when a reader returns to the page.
    dialog.remove()
    link.focus({preventScroll: true})
  }

  document.body.append(dialog)
  dialog.showModal()
  document.dispatchEvent(new Event('soundings:film'))
  video.src = link.href
  // Call play inside the click gesture, including when opening partway through.
  play(start)
}

if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  for (const link of document.querySelectorAll('a[data-film]')) {
    const time = Number(link.dataset.film)
    if (!(time >= 0 && time < 60)) continue
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      screen(link, time)
    })
  }
}
