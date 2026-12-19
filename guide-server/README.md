# Walk with the guide

Open [Soundings](https://muratcankoylan.github.io/soundings/museum/), press **G** and try the requests below, one at a time. Each one works as text in the public museum. The optional service in this directory adds a live conversation to the same walk.

| Ask | What to look for |
| --- | --- |
| Show me what you see → What’s marked on the right? → Hide labels | Read a label in the current view. Marks require a hit on a known exhibit. |
| Find frame 5930 → Show me the connections → Take me to the visual match | The gold outline stays on 5930 while the guide finds 5941 on its wall. |
| Take me to the title match → Next frame → Why that one? | From the same starting print, the title leads to 5502. The next frame is 5931. Its two search ranks are 725 and 292. |
| Back to the starting print → How far to go? | The floor light follows the route. The distance counts the remaining bends. |
| What did we just pass? → Take me back to the one we just passed | The guide remembers the previous photograph held in the centre of the view. A quick glance can be too short. |
| What’s happening on our right? → Tell me more → Take me there | From the initial view, the right door leads to *The Photographs*. Ask about the left once you arrive. |
| What am I missing? → Turn toward it → What am I looking at? | Start in *Shadow*. Look for the photographer reflected in Aldrin’s visor in frame 5903. |
| Which way to The missing voice? → Take me there | From the photo gallery the marker picks out the first door. The walk continues through *Shadow* to the study. |
| Tell me about the alarm → Go on → Give me a tour → Next chapter | Each “Go on” adds a detail. Each “Next chapter” advances one stop, leaving time to listen. |
| Show me photographs of the team → Houston | Three prints gather in the gallery. Look for S69-39600, the Apollo 12 observers. |
| Middle → Where else is this? | A small copy travels with you. Brass corners mark the other copy in *The Descent*. Select by position if the order changes. |
| Can I hear what they heard? → What did Houston say? | Two cuts from HR2.13. Read the two lines on page 314 in *Investigations*. The photograph cannot establish what those observers heard. |
| Show me the 1202 timeline | Five seconds separate the printed request and reply. The entire exchange starts earlier. |
| Compare 5930 → Use the title → Next frame | Keep 5930 in view. The other print changes from 5941 to 5502 to 5931. Look for the line joining a measured point in both scans. |
| Hear the Earth call → Hear the same sound elsewhere | Compare HR1.15 and HR2.28. The second channel has no machine caption. |
| Show me the film → Hold that frame → Release | The projector in *Shadow* holds the image while the rest of the room keeps moving. |

**Walk with me** steers through doorways. Move to take over. **Directions only** gives you a bearing and leaves the camera alone. Reduced motion uses directions. Press **G** to put the cursor back in the question field. **Stop** or **X** interrupts an action. **End** releases the microphone and restores ordinary exhibits. Pausing the walk or leaving the page also ends voice.

When three photographs float in front of you, **the one on the right** selects a print. **What’s on my right?** describes the room. A marker at the edge of the screen points towards something outside your view. You can turn to check. Read about [how the bearings work](../ARCHITECTURE.md#which-way-is-right).

## Run a private voice visit

1. [Build the full museum](../CONTRIBUTING.md#build-the-website) with Node 22 or newer. Reuse an existing verified installation pack if available. The standalone listening demo does not include this guide.
2. Make `OPENAI_API_KEY` available to the server process through your environment. Use a project with access to `gpt-live-1.2` and `gpt-6.3-astra`. Keep secrets outside the checkout and the static site.
3. From the repository root run

```sh
npm ci --prefix guide-server --ignore-scripts
npm test --prefix guide-server
SOUNDINGS_VISITS=1 node guide-server/server.js
```

4. Open [the loopback museum](http://127.0.0.1:8079/soundings/museum/) in Chrome. Choose **Guide → Voice**, enter the temporary code printed in your terminal and choose **Start voice**. Allow the microphone. Headphones help keep your own speakers out of the conversation. **Mic on** toggles capture. During a tape the microphone is disabled. **End** disconnects even during a tape.
5. Quit the server with Control-C. Restarting rotates the code. Omitting `SOUNDINGS_VISITS` serves the typed museum alone.

This is a single-machine pilot. Keep it bound to loopback. The short code protects a local session. Internet hosting would require authenticated invitations, a shared admission ledger and separate controls for abuse and billing.

### What gets sent

The [browser](../walk/guide-live.js) imports the [OpenAI WebRTC client](https://github.com/openai/openai-node/blob/main/docs/webrtc.md) only after joining the private service. The microphone goes to OpenAI. The server negotiates the call and receives session events over a [sideband connection](https://developers.openai.com/api/docs/guides/voice-server-controls?api=live). The guide uses transient transcript fragments, the room, landmarks in four directions, the current destination, up to three visible frame IDs, a selected or carried print, the current and previous focused photographs, the comparison source, the tracked print, remaining distance, label state and action results. Coordinates stay in the browser. There is no webcam or screen capture.

The [voice instructions](director.js) follow the [Live prompting guide](https://developers.openai.com/api/docs/guides/live-prompting). The browser keeps the current view for delegated questions. Changes within a room are grouped for up to 1.5 seconds before reaching the voice as silent context. Distance changes alone send no new model note. A spoken answer can interrupt an earlier one. Asking about a direction alone cannot start a walk or a recording. The computer alarm story draws on [NASA’s account of the landing](https://www.nasa.gov/missions/apollo/apollo-11/wide-awake-on-the-sea-of-tranquillity/) and the [printed times](../PAPER.md#walking-through-23-seconds).

Live handles conversation. A [delegated request](https://developers.openai.com/api/docs/guides/live-delegation) first goes through the English interpreter shared with typed visits. For unclear speech the [director](director.js) can send up to 320 characters and the current exhibit context to Astra. It uses a [restricted output schema](https://developers.openai.com/api/docs/guides/structured-outputs). The browser rejects expired actions. A model can still mishear a request, ask for clarification or speak inaccurately. Check the printed sources in the room.

Both requests use `store: false`. The pilot records visit reservations, elapsed seconds, close status and token counts. It does not save microphone audio, conversations or access codes. See [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) for provider retention. On the public site, pressing **G** starts no voice connection. The separate **V** shortcut uses on-device recognition where available.

### Cost and recovery

- The visit limit is cumulative across restarts, from 1 to 10 in this checkout. Set it to the total number you have budgeted. The server admits one visitor at a time. A five-minute timeout starts before the provider call. Muting does not stop billing.
- Each attempt reserves a whole slot in `.visits/` before contacting Live, including failed connections. Do not remove these files to restart a visit. A matching `.closed` file records the last known usage. If settlement fails, check provider usage before restarting. Closing the tab during setup can still consume a slot.
- Each slot carries a **$1 planning allowance**. The service limits duration, disables automatic API retries and allows at most four Astra attempts of up to 384 output tokens each. These are application limits. Check [pricing](https://developers.openai.com/api/docs/pricing) and project usage for actual costs. A process crash or provider disconnect can leave usage unconfirmed.
- Permission denied, stale credentials or a provider outage leave typing available. If the input has focus, press Escape to leave the guide. Return with **G**.

## Reproduce the checks

```sh
npm test
npm test --prefix guide-server
node tests/gallery.mjs
node tests/guide-mounts.mjs
python3 -B tests/guide_walk.py
python3 -B tests/walkthrough.py
```

The gallery and browser checks need a built site. The two Python walks require Playwright and Chrome. They use no paid credentials. The guided walk checks the canvas, room transitions, print identities, two distinct tape events, manual interruption, comparison results and projector state. The server suite simulates replayed events, stale results, disconnection during setup, failed settlement and exhausted admissions.

The first voice checks used prerecorded synthetic microphone input in Chrome. One admission failed before usage could be confirmed. Two sessions closed with confirmed usage, including a three-turn session that reached the 1202 recording.

In a later check, the voice identified the door on the right but lost it on “Tell me more”. After the [fix for direct answers](../ARCHITECTURE.md#which-way-is-right), the same four utterances led through the door to *The Photographs*. The final question about the left picked out bay 2 and the crater floor in frame 5955. A separate run followed the visor clue to AS11-40-5903. All three spatial sessions closed with confirmed usage. These are individual runs. They leave open how often visitors interrupt successfully in a noisy room or distinguish a recorded voice from the guide. See [the original design and proposed visitor studies](../docs/voice-guide.md).
