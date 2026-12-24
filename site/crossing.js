// Figure 9. A photograph of the crew, and our Moon from the place where the camera stood. The reader pulls a line across.
// The scan is NASA's, made smaller and not retouched. survey/figures.mjs drew the other side.
import {pull} from './pull.js'

const figure = document.getElementById('crossing')
const pairs = [...figure.querySelectorAll('.pair')], buttons = [...figure.querySelectorAll('button')]
for (const pair of pairs) {
  const box = pair.querySelector('.over')
  const range = pull(box, {step: 2, value: 50, label: 'How much of the photograph is shown'}, show)
  function show(part) {
    box.style.setProperty('--x', part + '%')
    range.setAttribute('aria-valuetext', part + ' percent photograph, ' + (100 - part) + ' percent our Moon')
  }
  show(50)
}
buttons.forEach((button, i) => {
  button.onclick = () => {
    pairs.forEach((pair, n) => { pair.hidden = n !== i })
    buttons.forEach((other, n) => other.setAttribute('aria-pressed', n === i))
  }
})
buttons[0].parentElement.hidden = false
