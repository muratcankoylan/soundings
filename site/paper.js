const contents = document.querySelector('.toc details')
const narrow = matchMedia('(max-width:60rem)')
const items = [...contents.querySelectorAll('a')].map(link => ({
  link, target: document.querySelector(link.hash)
}))

const place = contents.querySelector('.place'), rail = contents.parentElement
function layout() {
  contents.open = !narrow.matches
}
layout()
narrow.addEventListener('change', layout)

contents.addEventListener('keydown', event => {
  if (event.key === 'Escape' && contents.open) {
    contents.open = false
    contents.querySelector('summary').focus()
  }
})

for (const {link,target} of items) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (narrow.matches) contents.open = false
    target.tabIndex = -1
    target.focus({preventScroll:true})
  })
}

let active, pending = false
function highlight() {
  pending = false
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  let current = items[0]
  for (const item of items) {
    if (!bottom && item.target.getBoundingClientRect().top > 96) break
    current = item
  }
  if (active === current) return
  active?.link.removeAttribute('aria-current')
  current.link.setAttribute('aria-current', 'location')
  place.textContent = current.link.lastChild.textContent
  if (contents.open && !narrow.matches && !contents.contains(document.activeElement)) {
    const row = current.link.getBoundingClientRect()
    const bounds = rail.getBoundingClientRect()
    if (row.bottom > bounds.bottom) rail.scrollTop += row.bottom - bounds.bottom
    if (row.top < bounds.top) rail.scrollTop -= bounds.top - row.top
    // The word above the list comes back with its first line.
    if (current === items[0]) rail.scrollTop = 0
  }
  active = current
}
function requestHighlight() {
  if (!pending) requestAnimationFrame(highlight)
  pending = true
}
window.addEventListener('scroll', requestHighlight, {passive:true})
window.addEventListener('resize', requestHighlight)
highlight()

// On a phone the list is longer than the screen. It opens at the chapter that somebody is reading.
contents.addEventListener('toggle', () => {
  if (!contents.open || !narrow.matches) return
  const row = active.link.getBoundingClientRect(), box = rail.getBoundingClientRect()
  rail.scrollTop += row.top - box.top - (box.height - row.height) / 2
})

// The normal image link remains available without JS or native dialogs.
const viewer = document.getElementById('diagram-viewer')
const stage = document.getElementById('stage')
const zoom = document.getElementById('zoom')
const image = stage.querySelector('img')
let opener

function magnify(event) {
  // Keep the point of interest under the visitor's eye on a click or tap.
  const r = image.getBoundingClientRect()
  const pointed = event.target === image
  const x = pointed ? (event.clientX - r.left) / r.width : .5
  const y = pointed ? (event.clientY - r.top) / r.height : .5
  const enlarged = stage.classList.toggle('zoomed')
  zoom.textContent = enlarged ? 'Fit' : 'Zoom in'
  stage.scrollLeft = x * image.clientWidth - stage.clientWidth / 2
  stage.scrollTop = y * image.clientHeight - stage.clientHeight / 2
  if (enlarged) stage.focus({preventScroll:true})
}

if (typeof viewer.showModal === 'function') {
  for (const link of document.querySelectorAll('.enlarge')) {
    link.setAttribute('aria-haspopup','dialog')
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      opener = link
      image.src = link.href
      image.alt = link.querySelector('img').alt
      document.getElementById('view-title').textContent = link.nextElementSibling.querySelector('strong').textContent
      stage.classList.remove('zoomed')
      zoom.textContent = 'Zoom in'
      viewer.showModal()
      stage.scrollTo(0,0)
    })
  }
  zoom.addEventListener('click', magnify)
  image.addEventListener('click', magnify)
  document.getElementById('close').addEventListener('click', () => viewer.close())
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return
    const r = viewer.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) viewer.close()
  })
  viewer.addEventListener('close', () => opener?.focus({preventScroll:true}))
}
