import * as T from 'three'

// A contact sheet for the same cumulative counts as docs/access.svg.
// The order of the marks represents counts, not individual photo IDs.
function pairs() {
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 960
  const c = canvas.getContext('2d')
  const ink = '#f7ecd4'
  const rows = [
    [192, 'Original display cases', '#86cfbd'],
    [102, 'Next frame on the roll', '#ebaf6c'],
    [4, 'Two similarity searches', ink],
    [218, 'Still out of reach', '#849798']
  ]
  c.fillStyle = '#0f2528'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#ebaf6c'
  c.font = 'bold 28px monospace'
  c.fillText('THE PHOTOGRAPHS    /    516 OVERLAPPING PAIRS', 79, 66)
  c.fillStyle = ink
  c.font = '82px Georgia, serif'
  c.fillText('Can you find the other print?', 76, 156)
  c.font = '36px sans-serif'
  c.fillText('Each square is a pair of photographs. A pair counts if either print leads you to the other.', 80, 217)

  let index = 0
  rows.forEach(([count, label, colour], i) => {
    c.fillStyle = colour
    for (let end = index + count; index < end; index++) {
      c.fillRect(79 + (index % 43) * 41, 265 + Math.floor(index / 43) * 41, 34, 34)
    }
    const left = 79 + i * 450
    c.font = 'bold 64px monospace'
    c.fillText((i === 1 || i === 2 ? '+' : '') + count, left, 847)
    c.fillStyle = ink
    c.font = '35px sans-serif'
    c.fillText(label, left, 905)
  })
  return canvas
}

function caption(reference, title, text) {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 240
  const c = canvas.getContext('2d')
  c.fillStyle = '#112324'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#ecb778'
  c.font = 'bold 28px monospace'
  c.fillText(reference, 48, 54)
  c.fillStyle = '#fff2da'
  c.font = '68px Georgia, serif'
  c.fillText(title, 45, 134)
  c.font = '38px sans-serif'
  c.fillText(text, 48, 202)
  return canvas
}

function surface(canvas) {
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Local spill on the flutes only. No extra light enters the baked room.
function wallWash() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 32
  const c = canvas.getContext('2d')
  const light = c.createLinearGradient(0, 0, 0, 32)
  light.addColorStop(0, '#de894800')
  light.addColorStop(.3, '#de894840')
  light.addColorStop(1, '#de894800')
  c.fillStyle = light
  c.fillRect(0, 0, 128, 32)
  c.globalCompositeOperation = 'destination-in'
  const mask = c.createLinearGradient(0, 0, 128, 0)
  mask.addColorStop(0, 'transparent')
  mask.addColorStop(.15, 'black')
  mask.addColorStop(.85, 'black')
  mask.addColorStop(1, 'transparent')
  c.fillStyle = mask
  c.fillRect(0, 0, 128, 32)
  return new T.MeshBasicMaterial({
    map: surface(canvas), transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false
  })
}

export function displays(scene, images) {
  const plane = new T.PlaneGeometry()
  const cube = new T.BoxGeometry()
  const iron = new T.MeshStandardMaterial({ roughness: .7, emissive: 0x080909 })
  const brass = new T.MeshStandardMaterial({ roughness: .36, metalness: .45, emissive: 0x23170e })
  const wash = wallWash()
  const lamp = new T.MeshBasicMaterial({ toneMapped: false })
  const blocks = new Map([[iron, []], [brass, []], [lamp, []]])

  // Each origin is the centre of the print. Local +Z faces the visitor.
  function hang(name, centre, yaw, bay, top, width, print, label) {
    const exhibit = new T.Group()
    exhibit.name = name
    exhibit.position.set(...centre)
    exhibit.rotation.y = yaw
    exhibit.updateMatrix()
    scene.add(exhibit)
    const base = -centre[1]
    const height = width / 2

    function box(material, tint, x, y, z, w, h, d) {
      const matrix = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z)
      blocks.get(material).push([matrix.premultiply(exhibit.matrix), tint])
    }

    function mount(map, y, h, lip) {
      box(iron, 0x181a1b, 0, y, -.064, width + 2*lip + .038, h + 2*lip + .038, .113)
      box(brass, 0xb58854, 0, y, -.019, width + 2*lip, h + 2*lip, .028)
      box(iron, 0x101515, 0, y, -.006, width + .016, h + .016, .009)
      const face = new T.Mesh(plane, new T.MeshBasicMaterial({ map, toneMapped: false }))
      face.scale.set(width, h, 1)
      face.position.y = y
      exhibit.add(face)
    }

    // The panel overlaps the jambs, floor and lintel. Vertical flutes return
    // into the plinth, under a warm picture light with a recessed diffuser.
    const middle = base + top/2
    box(iron, 0x111519, 0, middle, -.192, bay, top + .04, .13)
    const ribs = Math.floor(bay / .105)
    const pitch = bay / ribs
    for (let i = 0; i < ribs; i++) {
      const x = (i + .5 - ribs/2) * pitch
      box(iron, 0x363636, x, middle, -.115, pitch - .016, top - .04, .036)
    }
    box(iron, 0x1c2021, 0, base + .129, -.08, bay - .09, .26, .118)
    box(brass, 0xa07c52, 0, base + .26, -.066, bay - .09, .014, .092)

    const lightY = height/2 + .25
    for (const side of [-1, 1]) {
      box(brass, 0xc29b6a, side * width * .36, lightY, -.052, .042, .04, .194)
    }
    box(iron, 0x25282a, 0, lightY, .075, width * .86, .098, .126)
    box(brass, 0xad8658, 0, lightY + .045, .075, width * .86, .012, .132)
    box(lamp, 0xffe1b2, 0, lightY - .05, .08, width * .84, .019, .094)
    const spill = new T.Mesh(plane, wash)
    spill.scale.set(width * 1.08, .5, 1)
    spill.position.set(0, lightY - .15, -.096)
    exhibit.add(spill)
    mount(print, 0, height, .037)
    if (label) mount(surface(label), -height/2 - .155 - width/12, width/6, .019)
  }

  hang('Consecutive exposures', [-7.84, 1.87, 3.6], Math.PI/2, 3.22, 3.26, 2.6, images.frames,
    caption('MAGAZINE 40    /    5930 AND 5931', 'Where is the lunar module?',
      'Look for a sliver of gold at the right edge of the first photograph.'))
  hang('Shared ground', [7.84, 1.87, 3.6], -Math.PI/2, 3.22, 3.26, 2.6, images.alignment,
    caption('MAGAZINE 40    /    41 MATCHING POINTS', 'Where the photographs meet',
      'The gold circles mark details that appear in both photographs.'))
  hang('The Photographs', [0, 1.91, -7.65], 0, 2.96, 3.64, 2.48, images.cover,
    caption('SOUNDINGS    /    GALLERY VIEW', 'The Photographs',
      'There are 680 prints on each wall. Earth hangs at the far end.'))
  hang('Finding a pair', [0, 2.25, 7.81], Math.PI, 7.22, 4.42, 6.4, surface(pairs()))

  // Send all four sets of mouldings, flutes and fittings in three draws.
  for (const [material, parts] of blocks) {
    const mesh = new T.InstancedMesh(cube, material, parts.length)
    parts.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(tint))
    })
    scene.add(mesh)
  }
}
