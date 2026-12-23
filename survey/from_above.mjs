// What stood in the way of each photograph. from_above.py calls this first:
//
//     node from_above.mjs <folder>
//
// <folder>/order.json names the cameras. For each of them Eagle and the crew's things out of
// walk/moon are drawn as they stood at the second of the photograph, into a small picture of
// distances at half the size of the scan. Then the low things once more from straight above, and
// the heights of the ground.
// It takes half a minute.
import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import {moon} from '../tests/robot-moon.mjs'
import {RADIUS} from '../walk/moon/frame.js'

const folder = process.argv[2]
const order = JSON.parse(fs.readFileSync(path.join(folder, 'order.json')))
const names = ['', 'Eagle', 'television camera', 'tripod', 'flag', 'solar wind sheet', 'seismometer', 'reflector', 'tools', 'television cable']
const near = .12 // metres before the lens. What is closer is cut off
const site = await moon('/nonexistent', {issue: text => { throw Error(text) }})
const point = new site.T.Vector3(), one = new site.T.Matrix4(), where = new site.T.Matrix4()

const pack = (...lists) => zlib.deflateSync(Buffer.concat(lists.map(list => Buffer.from(list.buffer))))

// Every triangle of a thing, as places in metres. Lids and soil belong to the ground, not to the things on it.
function triangles(part, give) {
  part.traverseVisible(o => {
    if (!o.isMesh || ['lid', 'soil', 'for the Sun', 'shadow of the pin'].includes(o.name) || o.material?.name === 'soil') return
    const {index, drawRange, attributes: {position}} = o.geometry
    if (!position) return
    const count = index?.count ?? position.count, end = Math.min(count, drawRange.start + drawRange.count)
    for (let copy = 0; copy < (o.isInstancedMesh ? o.count : 1); copy++) {
      where.copy(o.matrixWorld)
      if (o.isInstancedMesh) {
        o.getMatrixAt(copy, one)
        where.multiply(one)
      }
      const places = []
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(where)
        places.push([point.x, point.y, point.z])
      }
      const at = i => places[index ? index.getX(i) : i]
      for (let i = drawRange.start; i + 2 < end; i += 3) give(at(i), at(i + 1), at(i + 2))
    }
  })
}

// Goes through all points of a picture that lie in a triangle, with their shares of its three corners.
function fill(a, b, c, width, height, paint) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  if (!(Math.abs(area) > 1e-9)) return
  const from = k => Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k])))
  const to = (k, size) => Math.min(size - 1, Math.floor(Math.max(a[k], b[k], c[k])))
  const right = to(0, width), bottom = to(1, height)
  for (let y = from(1); y <= bottom; y++) {
    for (let x = from(0); x <= right; x++) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area
      const v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area
      const w = 1 - u - v
      if (u > -1e-6 && v > -1e-6 && w > -1e-6) paint(y * width + x, u, v, w, x, y)
    }
  }
}

// --- the view of each camera
const width = 612, height = 640
fs.mkdirSync(path.join(folder, 'hide'), {recursive: true})
for (const {id, t, position, turn, focal, centre, scale} of order.cameras) {
  const f = focal / scale / 2, [left, up] = centre.map(v => v / scale / 2)
  const depth = new Float32Array(width * height).fill(1e9), who = new Uint8Array(width * height)
  const seen = place => {
    const d = place.map((v, i) => v - position[i])
    const along = k => d[0] * turn[0][k] + d[1] * turn[1][k] + d[2] * turn[2][k]
    return [along(0), along(1), -along(2)]
  }
  site.time(t)
  for (const part of site.world.standing.children) {
    const number = names.indexOf(part.name)
    if (number < 1 || !part.visible) continue
    part.updateMatrixWorld(true)
    triangles(part, (...corners) => {
      const cut = [], places = corners.map(seen)
      places.forEach((p, i) => {
        const q = places[(i + 1) % 3]
        if (p[2] >= near) cut.push(p)
        if (p[2] >= near !== q[2] >= near) {
          const r = (near - p[2]) / (q[2] - p[2])
          cut.push([p[0] + r * (q[0] - p[0]), p[1] + r * (q[1] - p[1]), near])
        }
      })
      const flat = cut.map(([x, y, z]) => [left + f * x / z, up - f * y / z, 1 / z])
      for (let i = 1; i + 1 < flat.length; i++) {
        const [a, b, c] = [flat[0], flat[i], flat[i + 1]]
        fill(a, b, c, width, height, (at, u, v, w) => {
          const far = 1 / (u * a[2] + v * b[2] + w * c[2])
          if (far < depth[at]) {
            depth[at] = far
            who[at] = number
          }
        })
      }
    })
  }
  const millimetres = Uint16Array.from(depth, (d, i) => who[i] ? Math.min(65535, Math.round(d * 1000)) : 0)
  fs.writeFileSync(path.join(folder, 'hide', id + '.z'), pack(millimetres, who))
}

// --- the low things from straight above, when all of them stood there
{
  const {box: [west, north, east, south], perMetre} = order.tops
  const width = (east - west) * perMetre, height = (south - north) * perMetre
  const top = new Float32Array(width * height).fill(-99), who = new Uint8Array(width * height)
  site.time(order.tops.t)
  for (const part of site.world.standing.children) {
    const number = names.indexOf(part.name)
    if (!['Eagle', 'seismometer', 'reflector', 'tools'].includes(part.name) || !part.visible) continue
    part.updateMatrixWorld(true)
    triangles(part, (...corners) => {
      const [a, b, c] = corners.map(([x, y, z]) => [(x - west) * perMetre - .5, (z - north) * perMetre - .5, y])
      fill(a, b, c, width, height, (at, u, v, w, i, j) => {
        const high = u * a[2] + v * b[2] + w * c[2], x = west + (i + .5) / perMetre, z = north + (j + .5) / perMetre
        const over = high + .075 * x + .003 * z // the ground falls to the east
        // Of Eagle only what lies at her feet. The masts of the seismometer are too thin to see from above.
        if (part.name === 'Eagle' ? Math.hypot(x, z) < 2.7 || over > .36 : over > .62) return
        if (high > top[at]) {
          top[at] = high
          who[at] = number
        }
      })
    })
  }
  fs.writeFileSync(path.join(folder, 'tops.z'), pack(Int16Array.from(top, (y, i) => who[i] ? Math.round(y * 1000) : 0), who))
}

// --- the ground, without the curve of the Moon, as the museum draws it
{
  const {west, north, step, columns, rows} = order.land
  const height = (x, z) => site.world.ground.height(x, z) - (x * x + z * z) / (2 * RADIUS)
  const at = Array.from({length: columns * rows}, (_, k) => [west + k % columns * step, north + Math.floor(k / columns) * step])
  fs.writeFileSync(path.join(folder, 'land.z'), pack(Float32Array.from(at, p => height(...p))))
}
process.exit(0)
