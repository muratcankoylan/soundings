import * as T from 'three'
import {darkroom} from '../walk/room.js'
import {atlas, photograph} from '../walk/finish.js'
import {body} from '../walk/body.js'
import {proximity, shadowAt} from '../walk/proximity.js'
import {displays} from './displays.js'
import {listening} from './sound.js'

const el = id => document.getElementById(id)
const canvas = el('room')
const progress = document.querySelector('progress')
const overlay = document.querySelector('.overlay')
const notice = message => { el('notice').textContent = message }

async function assets() {
  let total = 0, done = 0
  async function fetchAsset(path, convert) {
    progress.max = ++total
    const response = await fetch(path)
    if (!response.ok) throw Error('Unavailable exhibit: ' + path)
    const value = await convert(response)
    progress.value = ++done
    return value
  }
  async function light(name) {
    const bytes = await fetchAsset('./room/light-' + name + '.bin.gz', r => r.arrayBuffer())
    // A static host may have already decoded the gzip content.
    const raw = new Uint8Array(bytes)[0] === 0x1f && bytes.byteLength !== 4194304
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      : bytes
    if (raw.byteLength !== 4194304) throw Error('Incomplete lighting map')
    return atlas(raw)
  }
  const image = (path, repeat = false, linear = false) => fetchAsset(path, async response => {
    const element = new Image()
    element.src = URL.createObjectURL(await response.blob())
    try {
      await element.decode()
      return photograph(element, repeat, linear)
    } finally { URL.revokeObjectURL(element.src) }
  })
  const surfaces = {}
  const finishes = Object.entries({wood:'dark_wooden_planks', metal:'metal_plate_02', stone:'sandstone_blocks_04'})
  const materials = finishes.map(async ([name, folder]) => {
    const surface = surfaces[name] = {}
    await Promise.all(['diff','nor_gl','arm'].map(async key => {
      surface[key] = await image('./room/' + folder + '/' + key + '_1k.jpg', true, key !== 'diff')
    }))
  })
  const [spec, direct, bounce, portrait, shadow, pages, tapes, frames, alignment, cover] = await Promise.all([
    fetchAsset('./room/room.json', r => r.json()), light('DIRECT'), light('INDIRECT'),
    image('./media/portrait.jpg'), image('./media/shadow.jpg'),
    Promise.all(['317','318'].map(n => image('./media/' + n + '.jpg'))),
    Promise.all(['1','2'].map(n => fetchAsset('./media/' + n + '.mp3', r => r.arrayBuffer()))),
    image('../docs/frames.jpg'), image('../docs/alignment.jpg'), image('../docs/cover.jpg'),
    ...materials
  ])
  return {spec, surfaces, direct, bounce, portrait, shadow, pages, tapes, frames, alignment, cover}
}

function labelProjector({slip, brass}) {
  function print({c, map}, lines) {
    const {width, height} = c.canvas
    c.fillStyle = '#141615'
    c.fillRect(0, 0, width, height)
    c.textAlign = 'center'
    c.fillStyle = '#ffca7e'
    const pitch = height / lines.length
    c.font = '600 ' + Math.floor(.5 * pitch) + 'px monospace'
    lines.forEach((line, i) => c.fillText(line, width / 2, (i + .54) * pitch, width * .92))
    map.needsUpdate = true
  }
  print(slip, ['APOLLO 11   /   NASA KSC', 'SURFACE FOOTAGE', 'DVC 1560'])
  print(brass, ['LATER ON THE SURFACE', 'FILM AND RADIO', 'RUN SEPARATELY'])
}

function show(title, text) {
  el('subject').textContent = title
  el('caption').textContent = text
  el('guide').hidden = false
}

function fail(message) {
  overlay.hidden = true
  el('loading').hidden = false
  progress.hidden = true
  el('status').textContent = message
  el('fallback').hidden = false
}

async function openRoom() {
  const gl = canvas.getContext('webgl2', {antialias:true, powerPreference:'high-performance'})
  if (!gl) return fail('This room needs WebGL 2. You can still watch the museum tour.')
  const renderer = new T.WebGLRenderer({canvas, context:gl})
  const scene = new T.Scene()
  scene.background = new T.Color(0x080609)
  const camera = new T.PerspectiveCamera(60, 1, .035, 45)
  camera.position.set(1.72, 1.64, 4.69)
  // On narrow screens, frame the deck against the visor instead of losing it off the right edge.
  const portraitView = canvas.clientWidth < canvas.clientHeight
  camera.lookAt(portraitView ? 3.75 : -.55, portraitView ? 1.4 : 2.05, -6.30)
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.fov = T.MathUtils.clamp(2 * Math.atan(.924 / camera.aspect) * 180 / Math.PI, 60, 78)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w*h))))
    renderer.setSize(w, h, false)
  }
  resize()
  window.addEventListener('resize', resize)
  const film = document.createElement('video')
  film.muted = film.loop = film.playsInline = true
  film.addEventListener('error', () => notice('The projector film is unavailable. The other exhibits are open.'))
  film.src = './media/surface.mp4'
  function project() {
    if (!document.hidden && film.paused && !film.error) film.play().catch(() => {
      if (!document.hidden) notice('Tap the room to start the projector.')
    })
  }
  project()
  const media = await assets()
  const {spec} = media
  el('status').textContent = 'Lighting the gallery…'
  media.filmCredit = spec.film.plate
  media.video = new T.VideoTexture(film)
  media.video.colorSpace = T.SRGBColorSpace
  media.gate = {texture:{value:media.video}, fit:{value:new T.Vector2(1,1)}}
  const state = {turn:0, playing:false, reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
  const audio = listening(camera, media.tapes, state, notice, (i, finished = false) => {
    const r = spec.recordings[i]
    const text = finished ? 'Step back and return to hear the second call, 77 seconds later.'
      : r.note || 'Tape time is uncertain by ±2.5 seconds.'
    show('Transcript  ' + (i ? '102:45:21' : '102:44:04') + '  /  HR1.15', '“' + r.text + '” ' + text)
  })
  const room = darkroom(scene, spec.layout, media, {
    recordings:spec.recordings, state:() => state, play:audio.play
  })
  displays(scene, media)
  labelProjector(room.changer)
  const walker = body(T, camera, canvas, {
    reduced:state.reduced, onStep:audio.step,
    constrain(p,q) {
      room.constrain(p,q)
      // In this edition three framed exhibits occupy the connecting passages.
      p.x = T.MathUtils.clamp(p.x, -7.29, 7.29)
      p.z = Math.max(-7.15, p.z)
    }
  })
  const captions = {
    compare:['Contact prints','The two prints slide together as you approach. Look at the shadows on the ground.'],
    portrait:['AS11-40-5903  /  Visor','Look into the visor. Can you find the astronaut taking the photograph?'],
    projector:['NASA Kennedy Space Center  /  DVC 1560','This footage comes from later on the surface. The calls on the tape deck come from the descent.'],
    west:['Two exposures','Look for a sliver of gold beside the astronaut’s shadow. Turn around to see the frames joined.'],
    east:['Shared ground','The gold marks show where the same ground appears in both photographs.'],
    north:['The Photographs','A view into the full installation. These two walls hold 680 photographs each.'],
    south:['516 overlapping pairs','Offering the next exposure made 102 more pairs reachable.']
  }
  const visits = proximity({
    nearest(_, held) {
      const {x,z} = camera.position
      const hit = shadowAt(camera.position, held, [], [])
      if (hit) return hit
      if (Math.abs(x) > 5.45 && Math.abs(z - 3.6) < 1.8) return {id:x < 0 ? 'west' : 'east'}
      if (Math.abs(x) < 1.35 && z < -4.8) return {id:'north'}
      if (Math.abs(x) < 2.4 && z > 5.9) return {id:'south'}
    },
    arrive(hit) {
      canvas.dataset.exhibit = hit.id
      room.objects.focus(hit)
      room.objects.use(hit.id)
      if (captions[hit.id]) show(...captions[hit.id])
    },
    depart() {
      delete canvas.dataset.exhibit
      room.objects.focus(null)
      room.objects.withdraw()
      el('guide').hidden = true
      audio.stop()
    }
  })
  let moving = false
  function wake() {
    if (!moving) {
      moving = true
      setTimeout(() => {
        if (!visits.active) el('guide').hidden = true
        el('instructions').hidden = true
      }, 8500)
    }
    audio.start()
    project()
  }
  canvas.addEventListener('pointerdown', wake)
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') el('instructions').hidden = !el('instructions').hidden
    if (!e.repeat && !e.metaKey && !e.ctrlKey && /^(Key[WASDC]|Arrow|Space|Shift)/.test(e.code)) wake()
  })
  function pause() {
    film.pause()
    audio.suspend()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else {
      project()
      if (moving) audio.start()
    }
  })
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', project)
  canvas.addEventListener('webglcontextlost', () => {
    pause()
    renderer.setAnimationLoop(null)
    fail('The graphics connection was lost. Reload to return to Shadow.')
  })
  let last = performance.now()
  function frame(time) {
    if (document.hidden) return
    const dt = Math.min(.067, Math.max(0,(time-last)/1000))
    last = time
    walker.update(dt)
    visits.update(dt, 'Shadow')
    room.update(dt, time/1000, camera)
    audio.update(!film.paused)
    renderer.render(scene, camera)
  }
  frame(last)
  renderer.setAnimationLoop(frame)
  el('loading').hidden = true
  overlay.hidden = false
  canvas.focus({preventScroll:true})
}
openRoom().catch(error => {
  console.error(error)
  fail('The room could not finish loading. Try again or watch the tour.')
})
