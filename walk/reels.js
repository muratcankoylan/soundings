// The caller verifies the registry digest before binding it. The two wheels operate
// on a dry selection, so spinning through several positions costs no media reads.
export function reels(registry) {
  const {shots, reels: groups, origin} = registry
  const byId = new Map(shots.map(row => [row.id, row]))
  const places = new Map()
  for (const [group, {ids}] of groups.entries()) {
    for (const [index, id] of ids.entries()) {
      if (!byId.has(id) || places.has(id)) throw Error('Ambiguous reel')
      places.set(id, {group, index})
    }
  }
  if (shots.length !== 96 || places.size !== 96 || !byId.has(origin)) throw Error('Incomplete reels')
  function lookup(id) {
    if (!byId.has(id)) throw Error('Unknown shot')
    return byId.get(id)
  }
  function turn(id, wheel, direction) {
    if (!places.has(id) || ![-1, 1].includes(direction)) throw Error('Unknown detent')
    const {group, index} = places.get(id)
    const ids = groups[group].ids
    if (wheel === 'reel') return groups[(group + direction + groups.length) % groups.length].ids[0]
    if (wheel === 'shot') return ids[(index + direction + ids.length) % ids.length]
    throw Error('Unknown wheel')
  }
  function comparisons(id) {
    // The same view can have both a reviewed cue and a fitted association.
    // Give it one physical position while keeping both explanations.
    const destinations = new Map()
    for (const edge of lookup(id).links) {
      if (!destinations.has(edge.to)) destinations.set(edge.to, {row:lookup(edge.to), evidence:[]})
      destinations.get(edge.to).evidence.push(edge)
    }
    return [...destinations.values()]
  }
  return {origin, lookup, turn, comparisons}
}

// A ticket is a decoded first frame ready for presentation. position() returns
// excerpt seconds. The read adapter verifies SHA-256. The decode adapter owns
// cancellation until it resolves and supplies release() for every issued ticket.
// Neither read nor decode may leave an aborted operation unsettled indefinitely.
function validate(row, ticket, seek) {
  const {duration, width, height} = ticket
  if (!Number.isFinite(duration) || Math.abs(duration - row.duration) > .05 ||
      !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      (row.dimensions && (width !== row.dimensions[0] || height !== row.dimensions[1])) ||
      typeof ticket.release !== 'function') throw Error('Unexpected transfer')
  const t = position(ticket)
  if (seek !== undefined && Math.abs(t - seek) > .05) throw Error('Wrong opening frame')
}
function position(ticket) {
  const t = ticket.position()
  if (!Number.isFinite(t) || t < 0 || t > ticket.duration) throw Error('Invalid playhead')
  return t === ticket.duration ? 0 : t
}

// One active projection and one in-flight operation. New selections supersede
// pending ones. The next read waits for the previous decode to relinquish memory.
export function projection(index, {initial, read, decode, commit, issue}) {
  const held = new Map()
  let row = index.lookup(index.origin)
  let current = initial
  validate(row, current)
  let wanted = null, draining = false, stopped = false, previous = null
  function release(ticket) {
    try { ticket.release() } catch (error) { issue(error) }
  }
  function cancel() {
    const job = wanted
    if (!job) return
    wanted = null
    job.control.abort()
    job.resolve(false)
  }
  async function drain() {
    if (draining) return
    draining = true
    try {
      while (wanted) {
        const job = wanted
        const {target, control: {signal}} = job
        let candidate
        try {
          const bytes = await read(target.url, target.sha, signal)
          if (signal.aborted) continue
          if (bytes.byteLength !== target.bytes) throw Error('Wrong movie size')
          // A few 15 fps MP4 transfers begin on a positive presentation timestamp.
          // Their first visible frame is also the earliest valid return position.
          const seek = Math.max(target.firstFrame ?? 0, held.get(target.id) ?? 0)
          candidate = await decode(target, bytes, seek, signal)
          if (signal.aborted) continue
          validate(target, candidate, seek)
          const time = position(current)
          // commit is an atomic synchronous handoff. No state changes by the
          // host on rejection, no reentry, no pending texture work on return.
          commit(target, candidate, current)
          const old = current
          held.set(row.id, time)
          previous = row.id
          current = candidate
          candidate = null
          row = target
          wanted = null
          job.resolve(true)
          release(old)
        } catch (error) {
          if (!signal.aborted) {
            wanted = null
            job.resolve(false)
            issue(error)
          }
        } finally {
          if (candidate) release(candidate)
        }
      }
    } finally {
      draining = false
    }
  }
  function select(id) {
    if (stopped) return Promise.resolve(false)
    const target = index.lookup(id)
    if (wanted?.target === target) return wanted.promise
    cancel()
    if (target === row) return Promise.resolve(true)
    const job = {target, control: new AbortController()}
    job.promise = new Promise(resolve => {job.resolve = resolve})
    wanted = job
    void drain()
    return job.promise
  }
  function stop() {
    if (stopped) return
    stopped = true
    cancel()
    release(current)
    current = null
    held.clear()
  }
  return {select, cancel, stop, get active() {return current && row},
    get previous() {return previous}, get pending() {return wanted?.target ?? null}}
}
