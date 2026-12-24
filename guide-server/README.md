# Walk with the guide

[Someone walks the museum with you](../docs/companion.md) beside a small green lamp, and a recorded voice reads its sentences. With the live voice, that same companion listens and answers. Press **G** in the full museum to type a request. That path runs in the browser. To talk, choose a setup below.

| Goal | What you need |
| --- | --- |
| [Try voice on your computer](#run-a-private-voice-visit) | A built museum, the Node service and a server-side OpenAI API key. Each voice visit uses paid API calls. |
| [Invite a visitor](#invite-a-visitor) | A separate HTTPS gateway, persistent visit state and a single-use invitation. GitHub Pages serves the static museum. |
| [Test without a microphone or API key](#reproduce-the-checks) | Install the Node dependencies for the museum and the guide. The browser walks also need the built site and Chrome. |

All tests of the voice used synthetic speech or stand-ins. Nobody has yet listened to the hello, the goodbye or the voice by radio.

[How a spoken request reaches the gallery](../docs/voice-harness.md) · [Trace a local test](#reviewing-a-local-test) · [Usage limits](#cost-and-recovery)

## Things to try

| Ask | What to look for |
| --- | --- |
| Take me to the embeddings room | The destination is *The Photographs*. Walk sideways during the trip, release the key and say **Continue the walk**. At the destination, 5930 floats between 5941 and 5502. |
| Bring me pictures of the flight crew → Show me similar photographs | With 5396 in the middle, look for 5390 by image and 5529 by title. Try **Why these photographs?** Moving while the prints approach changes where they settle. |
| Show me what you see → What’s marked on the right? → Hide labels | Read a label in the current view. Marks require a hit on a known exhibit. |
| Find frame 5930 → Show me the connections → Take me to the visual match | The gold outline stays on 5930 while the guide finds 5941 on its wall. |
| Take me to the title match → Next frame → Why that one? | From the same starting print, the title leads to 5502. The next frame is 5931. Its two search ranks are 725 and 292. |
| Back to the starting print → How far to go? | The floor light follows the route. The distance counts the remaining bends. |
| What did we just pass? → Take me back to the one we just passed | The guide remembers the previous photograph held in the centre of the view. A quick glance can be too short. |
| What’s happening on our right? → Tell me more → Take me there | From the initial view, the right door leads to *The Photographs*. Ask about the left once you arrive. |
| What am I missing? → Turn toward it → What am I looking at? | Start in *Shadow*. Look for the photographer reflected in Aldrin’s visor in frame 5903. |
| Which way to The missing voice? → Take me there | From the photo gallery the marker picks out the first door. The walk continues through *Shadow* to the study. |
| Tell me about the alarm → Go on → Give me a tour → Next chapter | Each “Go on” adds a detail. Each “Next chapter” advances one stop, leaving time to listen. |
| Show me photographs of the team → Show me photographs of the team in Houston | Three prints gather in the gallery. Look for S69-39600, the Apollo 12 observers. |
| Middle → Where else is this? | A small copy travels with you. Brass corners mark the other copy in *The Descent*. Select by position if the order changes. |
| Can I hear what they heard? → What did Houston say? | Two cuts from HR2.13. Read the two lines on printed page 312 in *Investigations*. The photograph cannot establish what those observers heard. |
| Show me the 1202 timeline | Five seconds separate the printed request and reply. The entire exchange starts earlier. |
| Compare 5930 → Use the title → Next frame | Keep 5930 in view. The other print changes from 5941 to 5502 to 5931. Look for the line joining a measured point in both scans. |
| Hear the Earth call → Hear the same sound elsewhere | Compare HR1.15 and HR2.28. The second channel has no machine caption. |
| Show me the film → Hold that frame → Release | The projector in *Shadow* holds the image while the rest of the room keeps moving. |
| Take me to the Moon | The guide leads you to the photograph that opens and says what to do. It stays in the museum. While the Moon is still loading, or could not be loaded, it says so. |

### Things to try with the companion

| Do or say | What to look for |
| --- | --- |
| Start voice and say nothing | One short hello, then quiet. It does not explain the museum. |
| Stand in the projector light in *Shadow* | The companion says its lines aloud. Each caption appears beside the lamp and shows what was said. |
| Answer its question with “go on then” or “not now” | Any wording works. The two buttons, **Y**, **N** and a nod work too. |
| Answer in your own words when it asks what you heard | Your words appear faintly in the panel, as they were understood. |
| Talk while it is about to speak | It lets the line go. The line appears in writing. |
| “Where have we been?” | It remembers the places where you stood together. |
| Keep the visit open for four and a half minutes | One short goodbye. The footprints light up. The walk, the prints and the companion with its recorded voice stay. |

### Things to try from the Moon

Walk into the large photograph in *Shadow*. A guide that was open stays open, and so does a call. Without one, press **G** out there. All of this works typed and spoken.

| Do or say | What to look for |
| --- | --- |
| Show me the first step | Your words stand there at once. The answer and the turn of the clock come 2.6 seconds later, because light needs that long. The panel says so in the meantime. |
| Where is the seismometer? → What is it for? | Metres, and the side to turn to. Before 111:00 it is not there, and the answer offers to turn the clock. Try **Yes**. “It” is what was named last. |
| Where is Neil Armstrong? | Nobody draws him. The answer says where he was at that second, and once you look there you can read what he did. |
| What am I looking at? → What can I do here? → What have I done? | The first answer follows your eyes. With a photograph up it names the frame and the minute. The second reads you the mission on your card, with its key and its way. The third tells what you have done so far. |
| What is my mission? → How do I throw a stone? | The card once more: the step, its key and the way. The second question works at home too, after “On the Moon:”. |
| Why is the sky black? · How high can I jump? · How far is home? | Reviewed answers with their sources in [guide-outside.js](../walk/guide-outside.js). |
| Play it again | The hour begins once more, and its tape with it. |
| Play “Magnificent desolation” | It says that the museum has no tape of this minute. |
| Take me to the flag | It cannot. It has only words out there, and says where the flag stands. |
| Talk until an original tape begins | The tape has the word. The sentence it cut begins again shortly after it. |
| Show me the last minutes of the landing → Where is the flag? | You sit in Eagle. The guide says that it cannot help you fly, and which key takes you outside. |
| Turn the clock to today → Where is the Sun? → Is the flag still standing? | The place at this very minute. The first answer follows the sky and says so when it is night there. The second says that the flag fell, and that nobody knows what colour it has. |
| Pretend to be Neil Armstrong | It only speaks for itself. The voices of that day are on the tapes. |
| Bring me home | You are back in *Shadow*, 2.6 seconds after you asked. |

After you enter the code and grant microphone access, you can put the controls away. Choose **Gleam** (default) or **Delta** before connecting. The [voice stays fixed](https://developers.openai.com/api/docs/guides/live-conversations#voice-options) during a visit.

Try “Let’s walk to The Descent.” Partway there, say “Pause our walk.” Ask about a photograph, then say “Let’s continue that walk.” Try “I’ll steer, just point the way” and “Take over the walking.” To clear the aisle, say “Put those photographs away.” “End the visit” disconnects the microphone and leaves you in the museum. If you mute the microphone or an archive excerpt takes the floor, the guide cannot hear you. The microphone also pauses while an exhibit beside you plays, and the button then says **Mic paused**. Stop and X still work. The controls remain available.

**Radio** lists six short recordings. You can listen from any room, even during a walk. Try “Can we hear the alarm?” followed by “And Houston’s reply?” To visit the source, ask to see the 1202 timeline. The **Room radio** switch controls the background programme separately.

**Auto-walk on** lets the guide steer through doorways. Move to take over. Release the movement keys and say **Continue the walk** to resume from your new position. **Auto-walk off** gives you a bearing and leaves the camera alone. Reduced motion uses directions, and **Take me there** or **E** sets you down at the stop with a short fade. Press **G** to put the cursor back in the question field. **Stop** or **X** discards the route. **End** releases the microphone and restores ordinary exhibits. Opening the pause menu or leaving the page also ends voice.

When three photographs float in front of you, **the one on the right** selects a print. **What’s on my right?** describes the room. A marker at the edge of the screen points towards something outside your view. You can turn to check. Read about [how the bearings work](../ARCHITECTURE.md#which-way-is-right).

## Run a private voice visit

1. [Build the full museum](../CONTRIBUTING.md#build-the-website) with Node 22 or newer. Reuse an existing verified installation pack if available. The standalone listening demo does not include this guide.
2. Make `OPENAI_API_KEY` available to the server process through your environment. Use a project with access to `gpt-live-1.2`, `gpt-6-luna` (Decisions) and `gpt-6.3-astra`. Keep secrets outside the checkout and the static site.
3. From the repository root run

```sh
npm ci --prefix guide-server --ignore-scripts
npm test --prefix guide-server
SOUNDINGS_VISITS=1 node guide-server/server.js
```

4. Open [the loopback museum](http://127.0.0.1:8079/soundings/museum/) in Chrome. Choose **Guide → Voice**, select **Gleam** or **Delta**, enter the temporary code printed in your terminal and choose **Start voice**. Allow the microphone. Headphones help keep your own speakers out of the conversation. **Mic on** toggles capture. During a tape the microphone is disabled. **End** disconnects even during a tape.
5. Quit the server with Control-C. Restarting rotates the code. Omitting `SOUNDINGS_VISITS` serves the typed museum alone.

Keep this launcher private. Its reusable local code expires when the process stops.

## Invite a visitor

Visitors need a code and microphone permission. They never supply an OpenAI key. In a configured museum they open **Guide → Voice**, paste an invitation and select **Start voice**. A guest can type without signing in, even if voice is busy. One guest can speak at a time.

[GitHub Pages serves static files](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Run [shared.js](shared.js) separately on one host with a persistent local volume, an HTTPS domain and a WebSocket reverse proxy. Use the same checkout for both builds. The host needs the guide dependencies and the checked-in catalogue, with no mission media download.

1. On the host, install the pinned packages with `npm ci --prefix guide-server --ignore-scripts`. Supply `OPENAI_API_KEY` to the service through the host’s secret manager. Use a dedicated OpenAI project with usage alerts. Keep guest state on a durable private volume outside the checkout. For example, to allow three visits total, run the following as the service user. Replace the example origins with your own.

```sh
export SOUNDINGS_MUSEUM_ORIGIN=https://muratcankoylan.github.io
export SOUNDINGS_VOICE_ORIGIN=https://voice.example.org
export SOUNDINGS_STATE_DIR="$HOME/.soundings-guest"
export SOUNDINGS_VISITS=3
mkdir -m 700 -p "$SOUNDINGS_STATE_DIR"
node guide-server/shared.js
```

2. Proxy only `wss://voice.example.org/visit` to `127.0.0.1:8080` on that host. Support WebSocket upgrade, preserve the public Host and the browser Origin, and overwrite X-Forwarded-Proto with the actual TLS scheme. Keep the listener private. Disable capture of headers, frames and request bodies. Apply per-client limits at the edge. The gateway also limits the whole pilot to eight open sockets and 30 upgrades per minute. Other HTTP requests return 404. Origin checks apply across an entire hostname, including other projects on a Pages domain. Use a dedicated museum origin if other projects on that domain are untrusted.

With [Caddy](https://caddyserver.com/docs/), these lines are the whole configuration. Caddy gets the certificate by itself, overwrites the forwarded headers and logs no requests unless you ask it to. It sets no limits per client.

```
voice.example.org {
	handle /visit {
		reverse_proxy 127.0.0.1:8080
	}
	handle {
		respond 404
	}
}
```

3. Set the Pages repository **variable** `SOUNDINGS_VOICE_ORIGIN` to just the public HTTPS origin of the service. Omit the port, path and trailing slash. Rebuild Pages. The build includes the pinned browser modules and license. Never put an invitation or API key in the build. A version mismatch asks visitors to reload.
4. In a private terminal on the host, with the same state directory, issue one code per guest. The argument below gives the guest 60 minutes to start. Share only the code privately and retain the ID if you may revoke it. Anyone with that code can spend the visit.

```sh
node guide-server/invitations.js issue "$SOUNDINGS_STATE_DIR/invitations" 60
```

To revoke an unused code, run `node guide-server/invitations.js revoke "$SOUNDINGS_STATE_DIR/invitations" "$ID"` with the returned ID. The registry stores a digest and timestamps. The plaintext code appears once in the issuing terminal and travels in a WebSocket message. Keep it out of URLs and logs.

A valid code yields a connection ticket before the browser requests the microphone. Denying permission leaves the invitation usable. A valid audio offer consumes the code immediately before reserving a visit. A provider failure after that can still cost a visit. The host records spending under `$SOUNDINGS_STATE_DIR/visits` separately from the private launcher. A missing or unverified settlement blocks new guests across restarts. Inspect provider usage and reconcile the ledger before resuming. Preserve the volume through deployments. Run one process only.

**Smoke test.** Check that a bad code produces no permission prompt. Deny a valid code once, then retry and allow the microphone. Ask for the first steps. While walking, ask how quiet it was. Check that 5866, 5878 and 5880 reach the gallery. Choose **End**, check the verified settlement and try the spent code. The last attempt should fail before the microphone prompt.

**Disable voice.** Stop the gateway, clear the Pages variable and rebuild into an empty output directory. The ordinary museum works with no gateway or client SDK.

### What gets sent

The [browser](../walk/guide-live.js) imports the [OpenAI WebRTC client](https://github.com/openai/openai-node/blob/main/docs/webrtc.md) only after the service checks the code. The microphone goes to OpenAI. The server negotiates the call and receives session events over a [sideband connection](https://developers.openai.com/api/docs/guides/voice-server-controls?api=live). The browser sends the service the room, landmarks in four directions, the current destination, up to three visible frame IDs, a selected or carried print, the current and previous focused photographs, the comparison source, the top image and title matches, the next exposure, the number of matched points, the tracked print, remaining distance, label state and action results. The service also reads transcript fragments from the call. Coordinates stay in the browser. There is no webcam or screen capture.

Seven more things travel for the companion. All of them are ids from lists that both sides hold, except the one marked as text.

| Direction | Message | What it carries |
| --- | --- | --- |
| Browser to service | `moment` | The id of one [reviewed line](../walk/friend-lines.js) or exhibit fact. The service looks the words up. An id it does not know is dropped and never spoken. |
| Browser to service | `asking` in the view | The id of the question the companion has just asked, or the word `question` if it has no reviewed id. The view also says when an archive excerpt is playing. |
| Browser to service | `walk` | At most 24 ids of places you stood at and lines you were given, plus the rooms, the requested recordings, the place you stayed longest and one you have not faced. No path, no coordinates, no saved prints, nothing you said or typed. Nobody who walks alone sends it. It goes with the offer and at most every 15 seconds when it changes. |
| Browser to service | `did` | Which named action a typed request became, in the museum or on the Moon. The typed words stay in the page. A typed search is not reported at all, because its name would contain the word. |
| Browser to service | settings in the view | Whether auto-walk, reduced motion and the room radio are on, and which radio excerpt was requested last. Reduced motion is an accessibility setting. The voice needs it to describe an arrow instead of a walk. |
| Service to browser | `unsaid` | The id of a line that the voice had to let go. The page writes that line. |
| Service to browser | `words`, as text | What you said, up to 320 characters, only while a question from the companion is open. It goes back to your own page, which decides whether it is an answer. The page returns `heard` or `unheard` and the companion’s reply. |

On the Moon the view is another one. It names the hour on the clock, the mission second, the id of the thing you look at, the frame whose photograph you stand in, your distance from Eagle in whole metres, whether you hold a stone and how many things on your list are done. It also says whether the guide has offered to turn the clock, whether an original tape is speaking and whether you use reduced motion. `checkLook` in [guide-outside.js](../walk/guide-outside.js) runs on both sides, and whatever is not in its lists counts as nothing. Where exactly you stand, your footprints and your pictures stay in the browser. So does what you did there, also on earlier visits, with one exception. If you ask the voice what you have done, its answer is your list, with your longest jump and throw, and an answer that is spoken goes through the service.

The page also shows your words as they were understood. That text comes straight from the call. It is not stored or sent on. The service sends one message without content, `goodbye`, when the voice is about to stop.

The [voice instructions](director.js) follow the [Live prompting guide](https://developers.openai.com/api/docs/guides/live-prompting). The browser keeps the current view for delegated questions. Changes within a room are grouped for up to 1.5 seconds before reaching the voice as silent context. Distance changes alone send no new model note. A spoken answer can interrupt an earlier one. Asking about a direction alone cannot start a walk or a recording. The computer alarm story draws on [NASA’s account of the landing](https://www.nasa.gov/missions/apollo/apollo-11/wide-awake-on-the-sea-of-tranquillity/) and the [printed times](../PAPER.md#walking-through-23-seconds).

| Request | Context sent by the service |
| --- | --- |
| [Decisions](decisions.js) | Up to 320 characters from the latest turn, room, movement, pause, auto-walk and floating print flags, plus the last requested recording label. While the companion waits for an answer, also its question. |
| [Astra](director.js) | The current request, up to three recent exchanges, scene and exhibit state, catalogue vocabulary, earlier tool results, a possible next stop, the companion’s open question and the names of places you have seen together. The response follows a restricted schema. |
| Both, while you are [on the Moon](outside.js) | Your words, the recent exchanges, the hour, what you look at, an open offer and the list of what can be asked there. Nothing about the rooms, the prints or your walk through them. |

Live and Astra use `store: false`. The Decisions call uses only the bounded input and the fixed questions. The pilot records visit reservations, elapsed seconds, close status, token counts and aggregate counts by action and outcome. By default the ledger excludes conversations. An operator can explicitly enable local test traces as described below. The service never records raw microphone audio or admission credentials. See [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) for provider retention. Opening the guide starts no voice connection. The separate **V** shortcut uses on-device recognition where available.

### What happens while you talk

Live can answer directly. For a museum request, [client delegation](https://developers.openai.com/api/docs/guides/live-delegation) lets the guide listen while the server checks the turn.

1. [Decisions](https://developers.openai.com/api/docs/guides/decisions-voice) checks for a single direct request and chooses a control. The minimum scores are 0.80 for intent and 0.70 for the control. A direct disconnect requires 0.90 on both.
2. Astra handles searches, ambiguous requests, refusals and low scores. An error from Decisions disables that path for the rest of the visit. Astra can answer, clarify or select a named action.
3. The browser validates the target and reports what happened. A follow-up can leave the earlier walk running. Superseded responses count toward usage.

When auto-walk is on, up to eight Decisions calls can check turns that Live answered without delegating. This check can pause the current walk or return steering to the visitor. It cannot start motion or playback, clear photos or end the visit. A late delegation reuses the result. The [photo gallery](../ARCHITECTURE.md#when-live-answers-before-a-delegation) also supports a limited preview.

An open question adds one exception. The companion asked, so your answer needs no delegation. The page gets your words first. If it does not know them, up to twelve Decisions calls per visit can recognise a yes or a no in other wording. The answer is tied to that question and is discarded if the question has closed.

The companion can also speak first. It may say one reviewed line at a time when nobody is talking, no recording is playing and the page asks for it. A line that has to wait is written instead. There is no queue. Three lines can follow each other, then one every six seconds, with at most 40 in a visit. A line that rests on the archive is said word for word. The companion’s own small talk can be reworded. The hello belongs to the session instructions, so nothing is waiting to be said when a visit opens.

About 50 seconds before the limit the voice stops opening new subjects. About 35 seconds before, it says one goodbye. A recording or a sentence in progress goes first. If there is no longer time to finish, it says nothing and the page writes instead.

The server supplies the opening view in `session.input`. It sends changes and late results as [quiet context](https://developers.openai.com/api/docs/guides/live-conversations) and uses `session.commentary.append` for a current answer. A possible next stop stays in the planner until the conversation warrants it. Selecting **End** stops the tracks immediately and allows up to four seconds for the connection to finish reporting usage.

### While you are on the Moon

1. The voice stays at home. Live hears you at once and answers as it would in a room. The delay is in the page: the voice passes through [a line](../walk/guide-line.js) that holds it for the whole way there and back. Its captions wait with it. So does everything an answer changes, such as the clock.
2. When you walk through the photograph, the server appends [the rules for the radio](outside.js) to the instructions, once for each crossing, and takes them back at home. The voice greets you with one written sentence out there. At home the companion beside the lamp does that.
3. Astra or Decisions finds out which question you asked. The answer itself comes from the page. Live is asked to say it, close to its words, and to say nothing twice. What it has explained once is not sent as context again, however often your eyes come back to it.
4. Nothing is planned without a delegation. There is no walk that a check could stop.
5. The microphone closes while an original tape speaks. The voice at home may go on. Whatever would have been heard over the tape is held back, begins again after it, or is dropped when it has become too old.
6. **Stop** and **X** travel as well. What is already under way still arrives. **End** hangs up, and then nothing more is heard.

### Reviewing a local test

Set `SOUNDINGS_TRACE_DIR` to a private absolute directory outside this checkout (mode 0700) before starting the loopback service. The consent panel then tells the tester what gets saved. Invitation sessions reject this setting. Leave it unset on a shared host.

```sh
node guide-server/read-trace.js "$SOUNDINGS_TRACE_DIR"
```

Pass a specific JSONL file to inspect an earlier visit. The reader prints seconds since admission, both speakers, lines the companion said first or let go, answers that went to the page, the goodbye, voice choice, Decisions scores, Astra latency, named actions, browser confirmations, room transitions, the way out and home, and the audio mix. It groups speech fragments using their source timestamps. Treat the transcript as the model’s interpretation of speech. The audio events describe the browser’s mix and cannot confirm what reached a listener’s ears.

Each local test gets one mode-0600 file capped at 4 MiB. It records transcript deltas, delegation IDs, scene context, planner inputs and structured outputs, superseded work, function arguments, receipts, route and microphone state, radio channel, cut ID, target gain, usage and closure. It excludes WebRTC offers and answers, access tokens, keys and raw audio. Spoken personal information can appear in a transcript. Keep files private and remove them when review is complete. The normal admission ledger remains separate.

### Cost and recovery

- The visit limit is cumulative across restarts, from 1 to 20 per ledger. Set it to the total number you have budgeted. The server admits one visitor at a time. A five-minute timeout starts before the provider call. Muting does not stop billing.
- Each attempt reserves a whole slot in the visit ledger (`.visits/` for the private launcher) before contacting Live, including failed connections. Do not remove these files to restart a visit. A matching `.closed` file records the last known usage. If settlement fails, check provider usage before restarting. Closing the tab during setup can still consume a slot.
- The operator budget is **$2 per slot**. The server disables automatic retries and allows up to 40 Decisions requests with a 1.2 second timeout. It accounts for these separately.
- The Astra path permits up to 40 calls of at most 256 output tokens each. Up to eight can begin before delegation. The director checks a $1.65 estimate before dispatch, reserves $0.055 per pending request and counts reported usage at $10 per million input tokens and $40 per million output tokens. When the guide was designed, the listed prices were $8 and $40. When this path reaches its limit, Live can still talk and typed controls remain available.
- These are application estimates. Check [provider pricing](https://developers.openai.com/api/docs/pricing) and project usage for actual charges. The server waits up to five seconds for late usage after disconnect. A process crash or missing final response can leave usage unconfirmed.
- Permission denied, stale credentials or a provider outage leave typing available. If the input has focus, press Escape to leave the guide. Return with **G**.

## A conversation to try

Start in *Shadow*. Ask “What would you show a friend first?” Give the guide time to choose. If you like the idea, say “Oh yeah, I’d love to see that.” Check that the photograph or room agrees with the **spoken** offer.

Next, try “Let’s see the first steps.” Look for a ladder, boot and footprint. Ask “Hang on, is that actually Neil’s first footprint?” The three prints should stay put. [NASA’s catalogue entry for 5878](https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5878.html) describes Aldrin’s photograph of the dust experiment. The scan alone cannot tell us when Armstrong first stepped off the ladder.

Ask “So how do we know when he stepped off?” If the guide offers to show you the repeated time above the red dial, accept without naming the room. Expect a walk across *Shadow* to *The First Step*. On a second visit decline the offer instead. Check that the guide lets you stay.

## Diagnosing a missed action

During the visit, inspect `house.snapshot().guide` in the browser. Check `paused` and `route.state` after moving. Check `anchor`, `catalog.held`, `catalog.frames`, `catalog.ready` and `catalog.failed` after a search. The last 32 event categories under `events` clear when the visit ends.

If the companion writes a line instead of saying it, something else had the floor, or the line quotes words of 1969. Compare `moment` with `moment_dropped` in the counts below. `answered` counts spoken replies that the page accepted and `echo` counts its own voice coming back through the speakers.

Afterwards, the `routing` counts in `.visits/<number>.closed` distinguish a request for prints (`retrieve`) from a confirmed display (`visible`). A `preview` is an in-place action during a gap in delegation. An `unrouted` event counts a reminder to Live, which can still delegate later. A `cancelled` event can mean a manual takeover. `outside` and `home` count the ways through the photograph, and `by_radio` the actions that went to somebody on the Moon. The counters alone cannot tell you what the visitor said or which photographs appeared.

On the Moon look at `house.snapshot().guide.radio`. `waiting` is the number of answers that are still under way, `offer` what a “yes” would do, and `behind` by how many seconds the voice arrives late. It is a little more than twice `place.way` after a tape, until the next pause. If the panel says that the radio did not load, the page could not fetch `guide-abroad.js`, `guide-line.js` or `guide-outside.js`. They are asked for only when somebody goes outside or is about to, or when somebody types a question about the Moon that the museum has no answer to.

### Walking after an interruption

In a Chrome test with synthetic visitor speech over WebRTC, the visitor asked for the room with 52 dials, took over in *The Photographs*, then asked to continue. Astra returned `resume_walk`. The centred photograph had changed, so the director discarded the action. Live said the walk would continue. The browser stayed put.

On the next run the same pause ID survived the change of photograph. The browser acknowledged movement at 36.21 seconds and arrival in *The First Step* at 53.13 seconds. The guide described the red dial. The visitor then asked to hear the 1202 call and Houston’s reply. Both recordings finished in that room. “Could we go to another room? You pick one” took the visitor through *Shadow* to *The Descent*.

That run lasted 152 billed seconds. The median planner response took 1.90 seconds across 11 calls, including superseded attempts. This measures the planner alone. Speech detection, travel and playback take additional time. The test used a synthetic microphone and did not measure acoustic feedback or conversation quality with human visitors.

## Reproduce the checks

```sh
npm test
npm test --prefix guide-server
python3 -B -m unittest -v test_voice_build
python3 -B tests/guide_audio.py
node tests/gallery.mjs
node tests/guide-mounts.mjs
python3 -B tests/guide_walk.py
python3 -B tests/walkthrough.py
```

The gallery and browser checks need a built site. The two Python walks require Playwright and Chrome. They use no paid credentials. The guided walk checks the canvas, room transitions, print identities, two distinct tape events, manual interruption, comparison results and projector state. The server suite simulates replayed events, stale results, disconnection during setup, failed settlement and exhausted admissions.

## Development visits

[Five visits with Decisions and Astra](../docs/voice-harness.md#when-does-a-short-request-need-context) cover the current routing design. The earlier checks below describe individual development builds. They used different prompts and routing rules.

### Invitation and interruption check

Two visits used synthetic visitor speech and real GPT Live 1.2 and GPT 6.3 Astra calls in Chrome. Separate local HTTPS origins simulated the museum and gateway. Each run used one disposable invitation. The first run delivered the prints but slipped in part of a clock-room suggestion during the footprint question. The final answer continued past the test’s wait window. The server now keeps possible destinations out of Live’s speech context until a relevant turn. The second test also gave the last answer more time.

| Visitor turn in the second run | Observed result |
| --- | --- |
| “Yeah, let’s see the first steps.” | A walk began from *Shadow* to *The Photographs*. |
| “Was it really that quiet up there?” during the walk | The guide talked about sound inside the suits. Frames 5866, 5878 and 5880 arrived. |
| “Is that actually Neil’s first footprint?” | The answer identified Aldrin’s dust experiment. The pictures stayed up. |
| “How do we know when he stepped off?” | The guide mentioned the repeated timestamp in *The First Step*. |
| “Okay, let’s go there.” | The visitor reached the clock room. |
| “Actually, I’d rather see the people back in Houston who had to make the call.” | The guide brought up S69-39817 and S69-39601 in the gallery. |

The second visit closed with 156 seconds of Live usage and eight Astra calls, totalling 19,926 input and 413 output tokens. At the [audio rate](https://developers.openai.com/api/docs/models/gpt-live-1.2) and [standard short-context rates](https://developers.openai.com/api/docs/models/gpt-6.3-astra), that works out to roughly $0.31 before caching. This single run leaves performance over the public internet and with real visitors unmeasured.

### Voice and context check

Two Chrome visits used synthetic microphone input through WebRTC with GPT Live 1.2 and GPT 6.3 Astra. A previous run lost an offer after a spoken acknowledgement and sent the visitor to the clock room for a picture request. The director now sends a silent update during planning. The choices for the first moonwalk pictures and the room of 52 dials are separate.

In a 158-second run, the guide offered to show the photographer in Aldrin’s visor. Acceptance brought up 5903. The first steps request then lifted the three prints. Asking about the footprint left them in place. Asking to see the clocks led to *The First Step*.

A fresh 184-second visit started with the first steps request in *Shadow*. The browser confirmed these outcomes.

| Visitor turn | Observed change |
| --- | --- |
| “Let’s see the first steps.” | A walk to *The Photographs* and visible frames 5880, 5866 and 5878. |
| “Is that actually Neil’s first footprint?” | The prints stayed up while the guide explained the dust experiment. |
| “How do we know when he stepped off?” | The guide offered to show the repeated timestamp over the red dial. |
| “Okay, let’s go there.” | The walk crossed *Shadow* and ended in *The First Step*. |
| “I’d rather see the people back in Houston who had to make the call.” | The guide returned to *The Photographs* and lifted S69-39817 and S69-39601. Those images establish who was photographed, without identifying the speaker on a particular tape. |
| “I keep thinking about how that must have felt.” | The guide responded and left both prints in view. |

The second visit used seven Astra calls for six turns. A late transcript fragment caused one new interpretation. The earlier decision had no effect. Some spoken responses ran past the test’s quiet interval. These visits establish the sequence of events on one machine. Timing, choppy speech and how the guide feels to a visitor still need listening tests with people.

### Photo retrieval and manual takeover

A Chrome check with synthetic microphone input found two failures in successive Live sessions. In the first, “Show me similar photographs” produced no action. In the second, an in-place search ran, then a room request restored the opening example. The logs contain no transcript. Replaying “Show me similar” followed by a late “photographs” reproduces the second sequence.

A third session ran the following five requests in 57 seconds. It used two in-place previews and no secondary planner calls.

| Speech and movement | Browser observation |
| --- | --- |
| Take me to the embeddings room. Press W on the way. | Walking paused in *Shadow*. |
| Please continue the walk. | The guide reached *The Photographs*. Frames 5930, 5941 and 5502 came into view. |
| Bring me pictures of the flight crew. Sidestep during delivery. | The visitor moved about a metre. Frames 5291, 5396 and 5393 arrived, with 5396 in focus. |
| Show me similar photographs. | The comparison kept 5396 with 5390 by image and 5529 by title. The IDs were checked again after 2.3 seconds. |
| Take me to The First Step. | The guide crossed *Shadow* and stopped in *The First Step*. |

This is one successful run with synthetic speech. The later checks for stale delegation, a rejected preview and split words use event replay. The [browser walk](../tests/guide_walk.py) also interrupts a trip to a model result inside the gallery and checks the original frame on arrival.

### Earlier voice checks

The first voice checks used prerecorded synthetic microphone input in Chrome. One admission failed before usage could be confirmed. Two sessions closed with confirmed usage, including a three-turn session that reached the 1202 recording.

In a later check, the voice identified the door on the right but lost it on “Tell me more”. After the [fix for direct answers](../ARCHITECTURE.md#which-way-is-right), the same four utterances led through the door to *The Photographs*. The final question about the left picked out bay 2 and the crater floor in frame 5955. A separate run followed the visor clue to AS11-40-5903. All three spatial sessions closed with confirmed usage. These are individual runs. They leave open how often visitors interrupt successfully in a noisy room or distinguish a recorded voice from the guide. See [the original design and proposed visitor studies](../docs/voice-guide.md).
