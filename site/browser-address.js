import {resolve} from './questions.js'

const language = 'en-US'
const unavailable = 'On-device English speech is unavailable. Press Escape to type a question in Pause.'
const unheard = 'I couldn’t hear a clear question. Try again or type it in Pause.'

// The static edition resolves questions in the browser. Only the resulting
// exhibit IDs and timing are recorded. No transcript enters the visit history.
export function address({show, interrupt, play, record, local}) {
  let request, voice, clear

  function status(text, ms) {
    clearTimeout(clear)
    show(text)
    if (ms) clear = setTimeout(() => show(''), ms)
  }

  function endVoice() {
    if (!voice) return
    const {mic, timer} = voice
    voice = null
    clearTimeout(timer)
    if (mic) {
      mic.onstart = mic.onresult = mic.onerror = mic.onend = null
      mic.abort()
    }
  }

  function stop() {
    endVoice()
    request?.abort()
    request = null
    local().stop()
    status('')
  }

  async function submit(text) {
    const began = performance.now()
    const controller = request = new AbortController()
    const current = () => controller === request
    const update = (...args) => { if (current()) status(...args) }
    const elapsed = () => performance.now() - began
    const deadline = setTimeout(() => controller.abort(), 8000)
    status('Locating the recording…')
    try {
      const answer = resolve(text)
      // “What can I hear here?” depends on the visitor's position and gaze.
      if (await local().respond(answer, controller.signal, elapsed, update)) return
      if (!current() || controller.signal.aborted) return
      if (!answer.path.length) {
        status('No passage matched. Try the alarm, the countdown or the first step.', 4200)
        record('unanswered', null)
        return
      }
      status('')
      record('answer', {intent:answer.intent, path:answer.path, resolveMs:elapsed()})
      await play(answer.path, answer.reason)
    } catch {
      update('This passage is unavailable. Try another recording.', 3400)
    } finally {
      clearTimeout(deadline)
      if (current()) request = null
    }
  }

  function type(query) {
    stop()
    const text = query.trim()
    if (!text) return
    interrupt()
    return submit(text)
  }

  function release() {
    if (!voice || voice.finishing) return
    // A release while checking the language pack or waiting for permission
    // must never start a delayed microphone session.
    if (!voice.started) {
      endVoice()
      status('')
      return
    }
    const session = voice
    session.finishing = true
    clearTimeout(session.timer)
    session.timer = setTimeout(() => session.fail(unheard), 3000)
    status('Finishing the question…')
    try { session.mic.stop() }
    catch { session.fail(unheard) }
  }

  // Older engines can accept arbitrary properties while still sending audio
  // off device. Require the actual API before setting the local-only flag.
  function recogniser() {
    const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition
    return Recognition?.prototype && 'processLocally' in Recognition.prototype &&
      typeof Recognition.available === 'function' ? Recognition : null
  }

  async function press() {
    stop()
    const Recognition = recogniser()
    if (!Recognition) return status(unavailable, 4200)
    interrupt()
    const session = voice = {
      fail(message) {
        if (voice !== session) return
        endVoice()
        status(message, 4200)
      }
    }
    status('Checking on-device speech…')
    session.timer = setTimeout(() => session.fail(unavailable), 7000)
    try {
      const state = await Recognition.available({langs:[language], processLocally:true})
      if (voice !== session) return
      if (state !== 'available') return session.fail(unavailable)
      const mic = new Recognition()
      mic.processLocally = true
      if (mic.processLocally !== true) return session.fail(unavailable)
      mic.lang = language
      mic.continuous = false
      mic.interimResults = false
      mic.onstart = () => {
        if (voice !== session) return
        clearTimeout(session.timer)
        session.started = true
        status('Listening on this device')
        record('listening', null)
        session.timer = setTimeout(release, 7000)
      }
      mic.onresult = event => {
        if (voice !== session) return
        const result = event.results[event.resultIndex]
        if (!result?.isFinal) return
        const text = result[0]?.transcript?.trim()
        if (!text || text.length > 200) return session.fail(unheard)
        endVoice()
        return submit(text)
      }
      mic.onerror = event => session.fail(event.error === 'no-speech' ? unheard : unavailable)
      mic.onend = () => session.fail(unheard)
      session.mic = mic
      status('Microphone requested')
      mic.start()
    } catch {
      session.fail(unavailable)
    }
  }

  return {get voice() { return !!recogniser() }, get busy() { return !!(voice || request) }, held:value => value ? press() : release(), type, stop}
}
