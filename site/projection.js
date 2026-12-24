// The camera rotates through three principal components. Links use all 384
// dimensions. Endpoints are the same physical mounts as in The Photographs.
function rotate(x, y, z, yaw, pitch) {
  const depth = z * Math.cos(yaw) - x * Math.sin(yaw)
  return [x * Math.cos(yaw) + z * Math.sin(yaw),
    y * Math.cos(pitch) - depth * Math.sin(pitch),
    depth * Math.cos(pitch) + y * Math.sin(pitch)]
}

function ease(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

function draw(ctx, rows, atlas, t) {
  const points = rows.map(([x, y, z, u, v, w], i) => {
    const [a, b, d] = rotate(x, y, z, -.82 + .58 * t, -.13 + .26 * Math.cos(t))
    const [l, m, n] = rotate((u - 32) / 46, (v - 2.18) / 46, (w - 3.6) / 46, .87 + t * .06, -.44)
    const f = ease((t - 1.95 - .22 * (i % 680) / 680) / 1.28)
    const p = (1 - f) * 1010 / (1 - .7 * d)
    const q = f * 1250 / (1 - .95 * n)
    return {i, x:800 + a * p + l * q, y:398 - b * p - m * q, z:d * (1 - f) + n * f, size:p * .033 + q * .01}
  })
  ctx.fillStyle = '#081516'
  ctx.fillRect(0, 0, 1600, 800)
  ctx.beginPath()
  for (const p of points) {
    for (const j of [rows[p.i][6], rows[p.i][7]]) {
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(points[j].x, points[j].y)
    }
  }
  ctx.strokeStyle = 'rgba(151,229,212,' + .38 * (1 - ease(t - 1.9)) + ')'
  ctx.stroke()
  for (const {i, x, y, z, size} of points.sort((a, b) => t < 2.4 && (a.i === 0 || b.i === 0) ? b.i - a.i : a.z - b.z)) {
    const [, , , , , , , , left, top, w, h] = rows[i]
    const width = i === 0 ? size * (1 + 2.8 * (1 - ease(t - 1.4))) : size
    const height = width * h / w
    ctx.globalAlpha = i === 0 ? 1 : Math.max(.25, Math.min(1, .74 + z * 1.65))
    ctx.fillStyle = i === 0 || t > 3 ? '#ffcc88' : '#9cc4ba'
    ctx.fillRect(x - width / 2 - 1, y - height / 2 - 1, width + 2, height + 2)
    // The first one flies ahead, and the sheet has it larger below the others.
    if (i === 0 && width > w) ctx.drawImage(atlas, 192, 48 * 37, 192, 192, x - width / 2, y - height / 2, width, height)
    else ctx.drawImage(atlas, left, top, w, h, x - width / 2, y - height / 2, width, height)
  }
  ctx.globalAlpha = 1
}

// Ten numbers for each photograph, and its place on the sheet: see cloud.py.
export function table(bytes) {
  const v = new DataView(bytes)
  return Array.from({length: v.byteLength / 20}, (_, i) => {
    const at = k => v.getInt16(20 * i + 2 * k, true)
    return [at(0) / 5e4, at(1) / 5e4, at(2) / 5e4, at(3) / 500, at(4) / 500, at(5) / 500, at(6), at(7),
      48 * (i % 37), 48 * Math.floor(i / 37), v.getUint8(20 * i + 18), v.getUint8(20 * i + 19)]
  })
}

// The museum hangs its walls with the large sheet. It comes when this page has nothing else to do.
function ahead() {
  setTimeout(() => {
    const link = document.createElement('link')
    link.rel = 'prefetch'
    link.href = new URL('./museum/contact.jpg', import.meta.url).href
    document.head.append(link)
  }, 2000)
}

export async function preview(still) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (!still || reduced.matches || navigator.connection?.saveData || location.hash) return
  // The museum opens with the same two files, so whoever goes in has them already.
  const atlas = new Image()
  atlas.src = new URL('./cloud.avif', import.meta.url).href
  const [rows] = await Promise.all([
    fetch(new URL('./cloud.bin', import.meta.url)).then(r => r.arrayBuffer()).then(table),
    atlas.decode(), still.decode()
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 800
  canvas.className = still.className
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', '1,361 DINOv2 image embeddings move from a three-dimensional projection to the gallery walls.')
  const ctx = canvas.getContext('2d', {alpha:false})
  if (!ctx) return
  // Play once, under five seconds. Retain the original image for print,
  // slow connections, browsers without canvas and reduced motion.
  const start = performance.now()
  let last = -1
  function tick(now) {
    const t = (now - start) / 1000
    if (t >= 4.95 || reduced.matches || document.hidden || document.querySelector('dialog[open]')) {
      canvas.replaceWith(still)
      ahead()
      return
    }
    if (t - last >= 1 / 32) {
      draw(ctx, rows, atlas, t)
      if (t > 4.2) {
        ctx.globalAlpha = ease((t - 4.2) / .75)
        ctx.drawImage(still, 0, 0, 1600, 800)
        ctx.globalAlpha = 1
      }
      last = t
    }
    requestAnimationFrame(tick)
  }
  still.replaceWith(canvas)
  tick(start)
}
