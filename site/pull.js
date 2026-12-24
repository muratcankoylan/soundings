// A line that the reader pulls over a picture. Under it lies an ordinary range, so the arrow keys and a screen reader
// work as well. Without this file both figures stand still, and nothing is missing from them.
export function pull(box, {min = 0, max = 100, step = 1, value, label}, show) {
  const range = document.createElement('input'), knob = document.createElement('span')
  Object.assign(range, {type: 'range', autocomplete: 'off', min, max, step, value})
  range.setAttribute('aria-label', label)
  knob.className = 'knob'
  box.append(range, knob)
  box.classList.add('pulled')

  let down = null
  const set = event => {
    const {left, width} = box.getBoundingClientRect()
    range.value = min + (max - min) * Math.min(1, Math.max(0, (event.clientX - left) / width))
    show(range.valueAsNumber)
  }
  box.addEventListener('pointerdown', event => {
    if (event.button || !event.isPrimary) return
    // A finger may only want to scroll the page. It has to move to the side, or to tap.
    down = {x: event.clientX, y: event.clientY, sure: event.pointerType !== 'touch'}
    if (!down.sure) return
    box.setPointerCapture(event.pointerId)
    event.preventDefault()
    range.focus({preventScroll: true})
    set(event)
  })
  box.addEventListener('pointermove', event => {
    if (!down) return
    const x = Math.abs(event.clientX - down.x), y = Math.abs(event.clientY - down.y)
    down.sure ||= x > 5 && x > y
    if (down.sure) set(event)
  })
  box.addEventListener('pointerup', event => {
    if (down) set(event)
    down = null
  })
  box.addEventListener('pointercancel', () => { down = null })
  range.addEventListener('input', () => show(range.valueAsNumber))
  return range
}
