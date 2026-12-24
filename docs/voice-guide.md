# Walking through Soundings with a voice

[Current guide and results](voice-harness.md) · [Run the guide](../guide-server/README.md)

Original design proposal · 18 December 2026 · [v0.5.0, 70679d1](https://github.com/muratcankoylan/soundings/tree/70679d1cb24bb69fb267eaabbfc364435b12378f)

**The first thing I want to try is following a photograph through the museum.** You pick out a face in a picture from Houston. The guide helps you find the same photograph on another wall. A question about what someone heard takes you to a tape and then to the desks where you can listen for yourself.

The guide lives in the [existing walk](../walk/walk.js). Keep the same five rooms, the same camera, the same recordings and every way of exploring alone. The guide earns its place by making a connection you can check in the room. It can also be quiet.

This document records the original design and its proposed evaluations. For the working guide, supported actions, limits and test commands, see [the implementation notes](../guide-server/README.md). The archive checks below describe the installation at the pinned revision.

[The companion speaks](#the-companion-speaks) · [First walk](#the-first-walk) · [Archive findings](#a-small-retrieval-test) · [SDK setup](#the-sdk-boundary) · [Actions](#the-action-contract) · [Deployment](#deployment-privacy-and-cost) · [Build sequence](#build-in-this-order) · [Tests](#verification-before-public-access)

## The companion speaks

Added 22 December 2026. The design below describes a guide you call for. The museum now has [a companion](companion.md) who walks with you from the start, without a key or a microphone. Its sentences are recorded. The live voice lets it listen and answer. These rules replace the ones further down where they differ.

| In the original design | Now |
| --- | --- |
| “You’re the AI guide in Soundings.” | The friend with the green lamp who was already there. It is still an AI, the consent panel says so and it says so when asked. |
| The visitor speaks first. | One short hello when the call opens, from the middle of the walk. It never introduces the museum. |
| The guide speaks only when asked. | It may say one reviewed line first, in a quiet moment. The browser sends the id of the line. |
| Silence while someone studies a print. | Still the rule. A line gives way to the visitor, the voice and every recording. It is written instead and never saved for later. |
| One dry, close voice. | Close and dry, placed a little to the side where the lamp is. |
| Captions in the control panel. | The companion’s words appear beside its lamp, marked AI. What it understood of yours appears faintly in the panel. |
| Past visits and typed history stay in the browser. | They still do. During one visit the browser also sends a capped list of ids for what the two of you have seen, and which action a typed request became. |
| Visitor text stays between Live, the server and Astra. | While the companion waits for an answer, the server returns the visitor’s words to their own page. The room decides what counts as an answer. |
| The connection ends at the limit. | It says one goodbye first. The walk, the prints and the companion with its recorded voice stay. |
| The guide leads the way. | In the museum it still does. On the Moon you walk alone, and it has only words. |
| The voice is as near as the lamp. | On the Moon it comes by radio, 2.6 seconds after it could have been heard at home. |

### What crosses each boundary now

| Boundary | What crosses |
| --- | --- |
| Browser to Live | Microphone audio, after consent. |
| Browser to guide server | The room, exhibit ids in four directions, frame numbers, distances and results. The id of an open question. The id of a line to say. At most 24 ids of places and lines, with the rooms, recordings and longest stop. The name of an action that came from typing. On the Moon the hour, the mission clock, the ids of what you look at and of the photograph you stand in, your distance from Eagle, whether you hold a stone or a tape plays, an offer that is still open and how much of your list is done. The list itself, with your longest jump and throw, only when you ask the voice what you have done. |
| Live to guide server | Transcript fragments and session events. |
| Guide server to browser | Named actions. The visitor’s own words while a question is open. The id of a line it let go. A goodbye signal. |
| Guide server to Decisions and Astra | The current words, bounded context, the open question and the names of places seen together. |
| Never | Camera, screen, coordinates, the path you walked, typed words, words you searched for, prints you kept, your footprints and pictures on the Moon. Earlier visits, except for the list just named. |

The consent panel says this in plain words before the browser asks for the microphone. The [full list](../guide-server/README.md#what-gets-sent) names every message.

Without a paid session these changes could be tested only against a stand-in for Live. Listen for four things. Does the hello arrive without prompting? Is a line said soon enough to belong to the moment? Do the archive lines stay word for word? Does the goodbye sound like a friend?

### While you are on the Moon

Added 22 December 2026. The large photograph in *Shadow* is also a door onto [Tranquility Base](tranquility.md). The companion does not come along. It stays at home and stays on the line, for a visitor who types as much as for one who talks.

**The delay is real.** Light needs about 1.3 seconds for one way, and the distance changes a little with the hour. So an answer comes twice that much later than it would in the museum. The whole wait lies behind the voice: Live hears a question at once, and the page holds the answer back for both ways. Out there nobody can tell the difference, because a question and its answer are the only way to notice it.

**It sounds like a radio.** The voice is cut to 300 to 3000 Hz and comes from the loudspeaker in the helmet. A short soft tone opens each turn and another closes it, 1480 and 1320 Hz, a quarter of a second each. On the tapes Houston’s words open and close with tones of about 2520 and 2475 Hz, measured on the cuts of the walk. The companion’s are lower, so nobody takes it for Houston. The switches for the original channel and for silent machinery take the tones away. A caption appears in the same moment as its sound.

**Typed words take the same way.** They stand there at once, above the place of the answer, and the page says once that they are under way. The answer appears after both ways, with one soft tone.

| What happens | What becomes of the words in the air |
| --- | --- |
| You interrupt | Your words need 1.3 seconds as well. What is already on its way still arrives. |
| An original tape begins | Nobody talks over it. The voice breaks off at once, and less than a second after the tape it begins the same phrase again. A phrase that is by then eight seconds older than its journey is dropped, sound and caption. An answer to typed words is still written, without a tone. |
| You go out in the middle of a sentence | The part that was said in the room has been heard. There is a gap as long as both ways, and the rest comes by radio. |
| You come home in the middle of a sentence | The sound that was still on its way is lost. Its caption is shown, so nothing is missing, and the voice goes on beside the lamp. |
| You come home before a typed answer | What you wanted to know is shown at once. An order for the clock, or a direction, has no meaning any more and is dropped. |
| You close the guide | You have hung up. The sound stops, and answers that were under way are not shown. |
| You walk through a photograph with the guide open | The panel folds away, so that nothing stands before your first look round. **G** opens it again. A voice call goes along, and the panel with it. |
| The files for the radio cannot be loaded | The page says so, and says that the photograph still brings you home. |

**What it can talk about** is one closed list, the same for typed and spoken words: the eleven hours on the ground, the landing before them, this very minute and the next sunset or sunrise after it, what stands there and when, where it is in metres and to which side, where Neil Armstrong and Buzz Aldrin were at that second, what you could do and what you have done, which key does what, where the photograph with these four digits was taken, and more than a hundred questions about the place, the day and the companion itself, such as why the sky is black. “Where is it?”, “Take me there” and “What is he doing?” mean whatever was named in the last minute, and “When was this taken?” the photograph that is up. “Tell me something interesting” gets a fact, and the next time another one. Each answer stands with its source in [guide-outside.js](../walk/guide-outside.js), and [the tests](../tests/guide-outside.test.js) compare every id with the Moon itself. It does not know what is not there. It never plays Houston or the crew, and it never offers a tape that the museum does not have. Whatever it does not understand gets a short and honest answer.

**Today is one of the hours.** Turned on to this very minute, the clock shows the place as nobody has seen it from the ground. The companion then says where the Sun stands now, or in how many days it comes up. At night the Earth is the lamp and the stars are out, and its answers know that. “Show me the sunset” turns the clock one step farther, to the next sunset or sunrise at the place, which may be two weeks ahead. [The tests](../tests/guide-outside.test.js) compare day and night with the drawn sky until the year 2100. It also says that the flag has fallen, that nobody knows what colour it has, and that how things lie there is a guess. Nobody has walked there since the crew left, so it promises no footprints and no stone to throw.

**Some things matter more than the Moon.** Whoever types that they feel sick is told to take a break. Whoever writes that they want to hurt themselves reads that this is only a program, and that they should tell somebody near them or call the emergency number where they are. Whoever is hurt by others is asked to tell a person they trust. Whoever asks about God or death hears that this is a question for people, and that it is worth talking about with somebody they trust. Whoever asks about flashing light gets no promise: nothing here is made to flash more than three times a second, and old film can still flicker. The voice has the same rules. Rude words get a calm answer. Asked to speak as Neil Armstrong, the companion says that it only speaks for itself.

**It knows what you did there.** How far did my stone fly, how high did I jump, where did I land, how many pictures did I take, whose footprints are these? The page has the numbers from your list and the marks on the ground, and the companion says them. It does not say how well you did. When a trail or a photograph came with a link, it knows that too, and says that a link carries no name. Of [a walk](tranquility.md#a-walk-for-somebody-else) that somebody laid out it knows only that there is one. The words on it, the title and the name reach neither the companion nor the service. The answers to typed questions stay in the page. A spoken answer goes through the service, so it leaves your numbers out unless you ask for them. See `deeds` in [guide-abroad.js](../walk/guide-abroad.js).

**At home it still knows all this.** When a typed question names the Moon and the museum has no answer, the companion answers from the same list, without the delay. If nobody wrote down an answer, it says that it does not know that one. Day and night on the Moon are then those of today. The files for that are fetched with the first such question, so the answer to it takes a moment longer. Nobody else pays for them.

**People type in a hurry.** “wheres teh flag”, “how r u” and “take me 2 the moon” are read as they are meant. A sentence that nobody understood is read a second time, with one slip of the finger allowed in each name: *Colombia*, *Armstong*, *seismomter*. What was understood the first time is never changed. See `clean`, `nearly` and `typed` in [guide-intent.js](../walk/guide-intent.js). Whoever adds a pattern should not let a repeated group read the same words in two ways. On a long sentence of such words the page would stand still, and [a test](../tests/guide-outside.test.js) looks for that.

**How the page works is a question too.** Keys, captions, a sound that does not come, small letters, a lost pointer, a black screen, a slow device, a game controller, a headset, a screen reader, the code for the voice and the way out: each has a short answer, at home and outside. See `asides` and `manual` in [friend-talk.js](../walk/friend-talk.js).

**Nobody gets a wrong exhibit for an answer.** “Who paid for it?” names nothing that hangs in the museum, so the guide explains neither the thing in front of the visitor nor the picture search. If the radio's list has an answer, it is given at home too. If not, the guide says that it does not know. See `elsewhere` and `points` in [guide-intent.js](../walk/guide-intent.js) and `known` in [guide-abroad.js](../walk/guide-abroad.js).

**Children ask about the people.** Where did they sleep, what did they eat, did they laugh, did they have children? NASA's transcript answers about twenty such questions. Each answer keeps to what is printed there and names the page. What they felt is not in it, and the companion does not guess.

**It gives you time.** Between a question and its answer lie 2.6 seconds, so the voice says one short thing and waits. It never repeats itself and never asks whether you are still there.

The voice outside has been tested against stand-ins for Live, and the nodes for the sound in a browser. Nobody has yet listened to it. Listen for three things. Is the radio voice easy to understand under the breath of the suit? Does the pause feel like distance, or like a fault? Does the voice keep to one short sentence?

## The first walk

The visitor chooses **Explore with voice** at entry or in Pause. A short disclosure explains the AI voice, microphone and cloud processing. The initial choice between **Walk with me** and **Point the way** is remembered for this visit. Default to directions for reduced motion. There the button for assisted walking says **Take me there** as long as the guide points somewhere. The screen goes dark for a moment, and the visitor stands at the stop without a moving view. Keep the microphone state and an accessible way to stop visible. No avatar, chat panel or equipment to operate at each exhibit.

| What you say | What happens in the room | What you might hear |
| --- | --- | --- |
| “I want to see photographs of the team.” | In *Shadow* the right-hand doorway picks up a thin line of light. In assisted mode you start down the aisle. The photo room is clear even though “team” is ambiguous. | “The crew in the spacecraft, or the people in Houston?” |
| “Houston.” | Three prints ease out of their actual mounts as you reach a clear spot in *The Photographs*. One shows visitors watching the landing, another shows the controllers at their desks. The rest of the wall stays in place. | A pause while you look. |
| “What’s interesting about that one?” | You’re looking at S69-39600. The edge of that print brightens. Its catalogue line comes into focus below it. If the focus is ambiguous, two candidates separate slightly and the guide asks which you mean. | “The catalogue says the Apollo 12 astronauts came to watch Apollo 11 land.” |
| “Where else is this?” | The selected print stays legible until you turn. A small copy travels with you through *Shadow*. At *The Descent* the matching wall mount lights up. The copy fades as the real print comes into view. | “There it is, above the tapes.” Only give a direction after checking the actual view. |
| “Can I hear what they heard?” | A small label identifies the link as a recording from the same event. You can see its channel and time. The guide yields the room to the original 2.56-second cut, then leaves a beat of silence. | “We don’t know what they heard. Here’s the crew asking Houston about an alarm during the descent.” |
| “What did Houston say?” | The guide takes you to *Twenty-three seconds* in *Investigations*, or points out the route. Two marks on the existing scale show the printed request and reply. The guide lets the recording answer when the matching audio is available. | “The two lines are five seconds apart in the transcript. Listen for ‘GO’.” |
| “Stay here. Play it again.” | Movement stops. The marks stay. Replay only the last confirmed selection. A side step gives you control of the desks again. | The tape. |

These lines illustrate the tone. Every claim about the room depends on the result of an action. “They” could refer to two different groups. The print identifies visitors in Houston. The transcript identifies a crew role. Neither identifies everyone on a tape or establishes what the people in the picture heard.

**If the visitor says “the crew,”** bring forward cabin views including Armstrong (AS11-36-5291), Aldrin (AS11-36-5393) and an unnamed crew member (AS11-36-5396). Keep the last person unnamed. A request for a photograph of all three together needs evidence for all three in one frame. Offer separate credited views if that cannot be established. If the visitor switches from Houston to the cabin halfway down the aisle, keep walking to the same room and swap the search. Never restart the walk to change a noun.

### Three other conversations worth building

1. **“Why those photographs?”** Hold 5930 in place. Let its closest whole-image match, 5941, settle alongside it. “Now use the title.” Replace just the companion with AS11-37-5502. “What was the next picture?” Bring in 5931. A fine line joins the shared gold edge. Move sideways and the two exposures slide into registration. The [existing comparison](../walk/lab/panorama.js) has 41 measured matches for this pair. The visible change is the explanation of the retrieval methods.
2. **“Can you hear it anywhere else?”** Start with the Earth call on HR1.15. Trace the same sound to the uncaptioned HR2.28 candidate in *The missing voice*. Keep the chosen cut outlined as the tapes reorder by caption, clock and sound. Solo the two cuts in sequence. A matching signal can be a relay of one exchange. The visitor should be able to hear why counting microphones would overstate the number of witnesses.
3. **“Show me what that looked like in motion.”** Return to the projector in *Shadow* for the 2.33-second Mission Control shot `record-ksc-dvc1560-5`. The floor reflection moves with the film. The guide can hold a frame to point out a detail, then release the projector. If the visitor asks about the ladder, cross to *The First Step* and compare one fixed second on different channels. Keep the film and tape clocks separately labelled.

After each exchange let the visitor lead. For “another room,” pick the closest unvisited stop with a verified link to the last exhibit. Name the connection once. If there is no such link, offer a specific alternative. Avoid an unsolicited running commentary or a question after every response.

## What already works, and what the example exposed

GitHub `main` and the checkout matched at the commit above. [The Photographs](../walk/photographs.js) already lets a word pull prints off the wall. [The question resolver](../site/questions.js) has reviewed routes, and [Investigations](../walk/lab/investigate.js) can refuse a question. [The walk audit](../tests/walkthrough.py) already crosses every doorway. Preserve these paths as controls for the experiment.

![The existing floating prints in The Photographs](asking.jpg)

### A small retrieval test

I ran [the shipping lexicon](../walk/words.js) on the staged word table with no visitor feedback. For each phrase I called `find` and `ask`, ran `consult` to completion and called `choose` with the answer’s feeling flag. I joined rows to frame IDs in the built hanging order. These are internal scores on this release. Their calibration against human judgements is unknown.

| Phrase | Observed result | Consequence for the guide |
| --- | --- | --- |
| “I want to see photographs of the team” | `team` is classed as a feeling. Seven results, none at 0.90. S69-39600 leads at 0.832. | Resolve which group the visitor means before making a claim about membership. |
| “crew” | Eleven results. The same visiting Apollo 12 astronauts lead at 0.929. | A synonym alone makes the wrong interpretation look more certain. |
| “mission control” | S69-39600 scores 0.992. S69-39601 and S69-39817 both score zero. | One phrase misses the controllers. A separate `controllers` query scores those prints 0.927 and 0.951. |
| “no people” | The parser keeps `people`. | Detect exclusions before reducing phrases to the word table. Refuse an unsupported exclusion. |
| “Michael Collins” | No matching named title. | Say what the catalogue lacks. Never identify a person from a likeness. The room now answers with [an empty frame](companion.md#the-photographs). |
| “rover” | Eleven candidates, none at 0.90. | Require catalogue support before presenting a concrete object as present. |
| “footprint” | Six prints, three over 0.90. AS11-40-5878 leads. | Keep this existing positive control. |

**A narrow check of the proposed fix.** I made three temporary allowlists from the six catalogue entries in the first walk. I ran the ordinary word calculation to completion, zeroed scores outside each list, called the existing selector, then interleaved lists by rank, skipping duplicates. The Houston list used `mission control` and `controllers`, the flight list used `crew`, and the controllers list used `controllers` alone.

| Requested group | First results in order |
| --- | --- |
| People in Houston | S69-39600, S69-39817, S69-39601 |
| Flight crew | AS11-36-5396, AS11-36-5393, AS11-36-5291 |
| Controllers only | S69-39817, S69-39601 |

The words ranked the candidates. I supplied membership by hand. This verifies that the existing selector can produce the intended groups under those constraints. The test says nothing about generalisation to other requests. Keep the original parser and use a held-out set to decide whether to ship the added rule.

**A useful discovery.** All 13 prints in the built `front.json` also occur in `plates.json` with matching frame, archive ID and SHA-256. I checked each gallery file’s bytes. This makes the cross-room handoff possible without new media. Build the join from `front.plates[].hash` and `plates.rows[].sha`, fail it closed if any identity changes, and render each copy with its own mount transform.

The [gallery check](../tests/gallery.mjs) found 632 linked photographs, 37 distinct eligible cuts and 34 exchanges. Of 131 prints with choices, the text preference changes 13 first choices. The whole archive contains 167,300 cuts. Never promise a recording for every photograph.

### Evidence for the Houston walk

| Role | Identity and limit |
| --- | --- |
| Print | `record-photo-s69-39600`, catalogue attribution to Apollo 12 astronauts watching from Houston. Exposure time unknown. |
| Linked cut | `radio-2-13-369000-8456192`, HR2.13, tape 102:38:48.512 ±2.5 s, duration 2.560 s. The [mission index](../walk/mission.js) has one candidate for this print alone. Recompute for the actual selected pair and history. |
| Printed request | `record-line-314-369528-2`, scan 314 (printed page 312), CDR, 102:38:48 ±1 s. The crew asks for a reading on the 1202 alarm. |
| Printed reply | `record-line-314-369533-3`, scan 314 (printed page 312), CC, 102:38:53 ±1 s. The transcript reports a go. The earlier cut ends before this line. |
| Second room | The same cut ID is in the time exhibit. Its printed marks are +18 s and +23 s from the exhibit start. Select the reply separately and verify playback. |
| Control | S69-39601 has a different default cut. AS11-36-5291 and AS11-36-5393 have no reviewed link. A silent exhibit is a valid outcome. |

## One museum, one voice, one owner for each action

Use [GPT-Live-1.2](https://developers.openai.com/api/docs/models/gpt-live-1.2) for conversation over WebRTC and [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) through Responses for questions that need careful interpretation. Keep the browser in charge of the current scene, retrieval scores, motion, permissions for movement and actual playback. A thin server runs the OpenAI SDK, prices a request before dispatch and checks the evidence for what the guide can say.

~~~mermaid
flowchart LR
    V[Visitor] <-->|speech| B[Browser audio]
    B <-->|WebRTC| L[GPT-Live 1.2]
    L <-->|Live sideband| G[Soundings guide server]
    G <-->|bounded question and evidence| A[GPT-6.3 Astra]
    G <-->|intent and receipt| H[Guide in the existing walk]
    H --> W[Body and collision]
    H --> F[Photo search and flock]
    H --> X[Timeline and drawings]
    H --> M[Projector and archive players]
    M --> B
    W --> S[Three.js scene]
    F --> S
    X --> S
    S --> V
~~~

### Why client delegation

[OpenAI describes two main ways to delegate](https://developers.openai.com/api/docs/guides/live-delegation). Managed Responses delegation is attractive for a conventional function loop. Here, a photograph can move while the answer is in flight. The visitor can change which one “that” means. A valid selection can still fail to decode. We need to drop stale results, check a render or playback receipt and sometimes answer from the existing resolver for free.

Choose `delegation.type = client` at session creation. In this mode “client” means Soundings owns the workflow. Only the trusted server processes delegations. The browser executes a small set of museum actions and can veto each one. A second voice agent, a second copy of the scene and a general-purpose agent with browser control add no useful capability here.

| Option | Decision and what would change it |
| --- | --- |
| GPT-Live with client delegation and selective Astra | First build. Measure factual answers, cancellation, delay to first visible change and cost per successful visit. |
| Managed Responses delegation | Compare later against the same recordings if transcript assembly causes lost corrections. A separate session is needed to switch modes. Keep identical action checks. |
| Local question and word search | Always available, and the baseline for task success. Use the local path for exact commands and explicit exhibit references. |
| Speech recognition followed by a text model and synthesized replies | Consider only for a mode requiring review of every spoken word before release. It makes simultaneous listening and interruption harder. |

### The SDK boundary

Pin the official [OpenAI JavaScript SDK v7.79.0](https://github.com/openai/openai-node/releases/tag/v7.79.0) for the first integration test. It includes the Live changes for speech eagerness and video. Keep the dependency and lockfile in a separate `guide-server/` package. Use its [browser transport](https://github.com/openai/openai-node/blob/main/docs/webrtc.md) in a lazy, self-hosted bundle containing only the browser helper. Test the installed exports in CI. Keep server code entirely out of the static bundle.

1. **Offer a capability.** With the feature off there is no SDK import, cloud request, microphone prompt or new connection. With it on, a user gesture unlocks audio and requests audio-only access. Stop any pending local recognizer first. Use a generation number to close late microphone grants after a cancellation. Default walking, typing, exhibits and local recognition remain available without an account.
2. **Create the session.** Use `OpenAILiveWebRTC` from `openai/live/webrtc`. Attach the mic, route the remote track once into the museum mixer and register listeners before connecting. The SDK’s `exchangeSdp` posts an SDP offer to the Soundings session endpoint. It returns the SDP answer. Follow the [Live WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
3. **Keep authority on the server.** Authenticate the visitor, bind a one-use attempt ID to the session and browser, check origin, content type, size and the audio-only media offer, and reserve budget. Call `client.live.create({session, transport: {type: "webrtc", sdp: offer}}, {maxRetries: 0})`. This uses `POST /v1/live/sessions`. Take `result.session.id` from the response. Attach the trusted [sideband](https://developers.openai.com/api/docs/guides/voice-server-controls?api=live) as in the [SDK example](https://github.com/openai/openai-node/tree/main/examples/live) before returning `result.transport.sdp`. Close a partially created session on failure. Never accept an arbitrary session ID supplied by a browser.
4. **Restrict the event channel.** Set `session.client.data_channel.allowed_client_events` to an empty list. Allow only the server events needed for status, captions and errors. The [pinned SDK types](https://github.com/openai/openai-node/blob/v7.79.0/src/resources/live/live.ts) take client event names and server selector objects. Test both a permitted caption and a rejected browser command. Sideband owns commands, delegation results and close. The museum and guide server use a separate authenticated application WebSocket for small observations, proposed actions, cancellations and receipts. Bind both transports to one visit. Never stream microphone audio through that socket.
5. **Start exactly once.** The HTTP exchange already started the Live session. Wait for `session.started` and the application connection before enabling actions. Keep the outbound microphone track disabled until ready. If either fails, release capture, preserve the visitor’s position and offer typing. Never use the Realtime calls endpoint or wait for Realtime response events in this adapter.
6. **End deliberately.** On end, hide, loss of permission or page exit, invalidate actions and stop microphone capture immediately. Register the final listener before sending `session.close` on the sideband. Keep transports available to drain `session.closed` where possible. The server also closes orphaned visits on heartbeat loss. After a bounded wait, mark usage incomplete and hold the reservation. Never open a new mic or paid session automatically.

Use this proposed starting configuration for the first SDK contract test.

~~~json
{
  "model": "gpt-live-1.2",
  "store": false,
  "speech_eagerness": "low",
  "audio": { "output": { "voice": "marin" } },
  "delegation": { "type": "client" },
  "client": {
    "data_channel": {
      "allowed_client_events": [],
      "allowed_server_events": [
        { "type": "session.started" },
        { "type": "session.closed" },
        { "type": "error" },
        { "type": "session.input_transcript.delta" },
        { "type": "session.output_transcript.delta" }
      ]
    }
  }
}
~~~

The current instructions are in [director.js](../guide-server/director.js). The first version read as follows. Add the following initial `instructions` and a small text summary of the current room and held item. Compare low and medium eagerness with spoken frame numbers. Voice and eagerness are startup choices. Keep standby out of the first test until wake latency and late tool results have been measured.

> You’re the AI guide in Soundings, an Apollo 11 museum. Walk with the visitor. Point out one detail they can check, then leave room to look or listen. Tell them when a connection is uncertain. Keep your own voice distinct from the historical recordings.
>
> **Backchannel policy**
>
> Acknowledge sparingly. Leave silence over tapes and while someone studies a print.
>
> **Interruption policy**
>
> Yield as soon as the visitor interrupts. Follow the correction. Never finish an old instruction just because it was underway.
>
> **Delegation policy**
>
> Delegate movement, exhibit selection, drawings, playback and historical questions to the museum. You can acknowledge a request immediately. Wait for confirmation before saying something has appeared or played. Use the supplied facts. Ask one short question when a choice matters. If a record is missing, say what you can show instead.

[Prompting guide](https://developers.openai.com/api/docs/guides/live-prompting) · [Session lifecycle](https://developers.openai.com/api/docs/guides/live-conversations) · [Differences from Realtime](https://developers.openai.com/api/docs/guides/live-migration)

### From a spoken phrase to an observable result

**Continuous speech.** Input and output transcripts arrive independently. Preserve their deltas, spaces and `start_ms/end_ms` in separate bounded in-memory buffers. Live supplies no definitive end-of-turn event. `session.delegation.created` contains an ID, target and `offset_ms`. It carries no task text. Match the delegation to the most recent relevant caller interval, the last unresolved question and a short history of focus changes. Keep original session time, browser monotonic time and mission elapsed time separate. Estimate the mapping between session and browser clocks using timestamped observations, retain the error bound and ask if two possible targets fall inside it.

**While the visitor speaks.** A partial phrase can prefetch an already public lookup or halt motion safely. It cannot start a tape or steer. On delegation, wait briefly for trailing fragments and check for negation or correction. Start with a 250 ms settling window, then a 1.2 s deadline for missing text. These are test values. A corrected or incomplete request gets a new revision or one clarifying question. “Stop” takes a priority path even without delegation. A manual stop always works locally.

**Choosing the action.** A clear request to visit a room, replay a tape, dismiss a print or compare known subjects goes straight to the existing resolvers. A passing mention of a room never initiates a walk. For an elliptical question, ambiguous correction or comparison across evidence sources, the server calls `client.responses.create` with `gpt-6.3-astra`, `store: false`, low reasoning effort and a [strict structured output](https://developers.openai.com/api/docs/guides/structured-outputs). Give it the current task, a short excerpt, available actions and at most six candidate records from a versioned catalogue. Return one action, references drawn from those candidates, evidence keys and any missing information. Allow one planner call per intent, with no external search. Validate even a schema-valid answer against the current exhibit and chronology. Timeouts, refusals, unknown IDs or incomplete JSON leave the room unchanged and offer an available alternative.

**Returning the result.** A short `session.thinking.append` can tell Live which object is in view without prompting a spoken line. Use `session.commentary.append` after the relevant receipt for information the visitor should hear. Include the same `delegation_id` for that task and `null` for session-wide context. Use `session.instructions.append` only for trusted changes in behaviour. Keep each update below 500 tokens, normally below 80. An append acknowledgement reports delivery to context. It cannot prove that audio played, a picture loaded or the visitor heard an answer.

**Speech needs its own checks.** A backend can reject a bad action while the voice is still talking. For the pilot, measure whether Live invents facts or announces arrival early. For claims requiring exact language, show the source text in the room, let the original recording speak and avoid reading back a generated quotation. If the pilot needs pre-playback enforcement, test a buffered guide channel with local speech detection, transcript review and discard-on-timeout. Measure the extra delay. The [server controls guide](https://developers.openai.com/api/docs/guides/voice-server-controls?api=live) explains the limits of intervening after audio has played.

**Corrections.** Sideband attachment can replay the preceding three seconds. Deduplicate event IDs, delegation IDs and action IDs independently. Reflected audio can arrive on the server, even before an input mute takes effect. Discard it immediately without logging. A gap beyond replay cancels uncertain work. Resynchronise state before accepting a fresh request. A current room snapshot and the last verified result survive a reconnect in browser memory. No full transcript is needed to start again.

## How the guide acts on the rooms

Keep one small controller inside [the frame loop](../walk/walk.js). `window.house` remains a read-only diagnostic. Each frame the guide can offer movement intent. The existing simulation decides where you actually stand. Only meaningful transitions go to the server. A turn of the head rarely needs a network request.

### The action contract

Use stable record IDs throughout. Compile the room, mount, print, source, tape, transcript, film and reviewed region references into a versioned index beside [the installer](../site/installation.py). Reject a mismatched version before taking control. Keys are short and typed. The model receives the keys available for the current request. It never supplies a path, external URL, raw mesh, camera pose, shader, volume, screen coordinate or executable code.

| Operation | Arguments | Observable completion |
| --- | --- | --- |
| `observe` | Current focus or current selection | Room, exhibit, visible candidate IDs in screen order, held and carried IDs, active film and cut, movement mode and revision. No raw image stream. |
| `find` | Subject, allowable facets, exclusions, optional reference ID, retrieval method | Ordered eligible IDs, reason per result, ambiguity or refusal. Read only. |
| `lead` | Authored destination and optional mount ID | Validated path and destination. Return `departed` separately from `arrived`. Direction mode waits for the actual crossing. |
| `present` | Search result handle or verified IDs, optional anchor | Visible IDs and seat order after placement and first successful texture render. Report missing decodes individually. |
| `focus` | ID in the current view and optional carry intent | The requested print is actually held or mounted, with its credited ID. Commit a carry only after selection. |
| `compare` | Anchor ID and `image`, `title`, `next`, `overlap`, `caption`, `clock` or `sound` | The visible companion or highlighted tape and its method-specific evidence. Reject incompatible modes. |
| `mark` | Reviewed region ID, feature-pair ID or time interval ID | A registered outline, correspondence or timeline appears on the visible exhibit. Return `not_visible` on occlusion. |
| `listen` | Reviewed cut or timed exhibit selection, with explicit replay flag | Distinguish `loading`, `started`, `ended`, `interrupted` and `unavailable`. Return clock, channel and transcript source. |
| `project` | Valid shot ID and `play`, `hold` or `release` | Committed shot and first rendered frame, or a labelled poster and failure. |
| `stop` | Motion, speech, media, marks, prints, or everything | Local immediate effect. Cancel the pending part of the visit and report what stayed selected. |

**Keep the model’s job small.** It can choose one intention such as “follow this tape.” A deterministic plan expands it to known steps. Do not send the table above as ten always-active tools. Each mode exposes the subset valid now. A visitor can ask a factual question during a walk without cancelling it. A new destination supersedes movement. A request to keep the current view cancels movement only. A request to stop everything has priority over every queue.

Here is a proposed Soundings request and the receipt the browser could return. The receipt lists the example display order.

~~~jsonl
{"visit":"v7","intent":12,"step":3,"id":"v7.12.3","expected":{"room":"The Photographs","selection":8},"op":"present","args":{"result":"houston.2","limit":3}}
{"id":"v7.12.3","state":"visible","selection":9,"frames":["S69-39601","S69-39600","S69-39817"],"held":"S69-39600"}
~~~

A result handle is scoped to one visit, catalogue revision and request. Resolve it locally, check eligibility again, and expire it when the query changes. Cache one terminal receipt per action ID. A duplicate returns the same receipt. Reusing an ID with different arguments fails. Reject unknown fields, excess items, invalid references, stale revisions and oversized content. On cancellation, invalidate the relevant generation before aborting work. Check again after every asynchronous wait and immediately before changing the scene. A doorway the guide intended to cross advances its route. An unexpected crossing invalidates it.

### Movement through the real building

- Put `guide-route.js` next to [body.js](../walk/body.js). Feed bounded forward and turn intent into its existing update before velocity integration. Keep [crossing.js](../walk/crossing.js), [museum.js](../walk/museum.js), body clearance, 90 Hz substeps and the normal 1.68 m/s walk. No teleports, locked mouse, pitch sweep or writes to the pose from a model.
- Start with a small graph of authored, unobstructed segments and approach poses. Reuse the walkthrough’s world `(x,z)` in metres. From `(0,3.6)`, approach The Photographs at `(12,3.6)`, The First Step at `(−9.9,3.6)` and The Descent at `(0,−12.417)`. Pass through `(0,10.3)` to `(0,18.5)` for the alarm. Beyond that, the tape and picture studies are near `(11.8,18.5)` and `(−8.75,18.5)`. These are test positions. Verify each final viewing angle and clearance in the scene.
- For a visitor already deep in a wing, connect to the closest reachable route segment. Simulate the entire connecting segment through the same collision rule. Route between wings through Shadow. Use the actual passage transform `(−x, 24.6 − z)` for Investigations. Stop and offer a visible bearing if no connector passes. A quarter metre from the waypoint is insufficient if a cabinet blocks the sightline.
- Look ahead to the next tangent. Ease into turns, cap angular velocity initially at 45°/s, brake before the destination and respect manual gaze. Stop assisted movement if progress falls below 10 cm over 1.5 s outside braking. Replan once, then point the way. Let a mouse drag, stick, key, touch movement or inspection override the guide in the same simulation tick. Clear only assisted velocity. No automatic resumption.
- The 12 m aisle takes roughly seven seconds at walking speed. Use that time to resolve “team” and load the short list. Start with a light on one jamb, then the next. In direction mode the visitor chooses the pace. Keep crouching, leaning and turning under visitor control.

### Floating photographs and pointing

[The existing word search](../ARCHITECTURE.md#asking-the-photographs) combines CLIP image and BGE title evidence, exchanges scores with eight DINOv2 neighbours for twelve rounds and handles feelings, colours and names separately. The image and title comparisons in Investigations use DINOv2 and SigLIP 2. Preserve these distinctions when someone asks which model made a choice.

1. Resolve names, frame IDs, negative constraints and subject groups before matching loose words. Start with a small reviewed list for flight crew, controllers and visitors in Houston. Keep links to catalogue entries. The group constrains eligibility. It cannot override the existing named-person and portrait restrictions.
2. For “the people in Houston,” issue separate approved probes for `mission control` and `controllers`. Interleave the top eligible result of each and fill a third slot by rank and diversity. For “controllers only,” exclude the visitors. For crew in flight, rank `crew` within the reviewed in-flight set. Never use an unconstrained nearest neighbour to fill an empty seat. Compare the proposed rule against the original search before claiming a gain.
3. Keep the original one-word path and its visible uncertainty. A guided, multi-query selection needs a separate display mode labelled by selection reason. Do not convert fused ranks into probabilities or silently feed them to `answer()`. Keep a visitor’s actual yes/no feedback local. Disable nod detection during assisted rotations and reset its sample history on release. A conversational “yes” answers the pending question only.
4. Extract a cancellable presentation function from [asking.js](../walk/asking.js). After `asked.load()`, verify room and intent again. Use the current [flock](../walk/flock.js) and update its readiness report. A handled request can be a refusal. A settled score can precede a visible print. Sort by projected position when referring to the print on the left. Wait for a readable texture, a visible quad and stable seating before referencing a side.
5. Respect the fixed end print, 0.74 m head clearance, 4.6 m departure and reduced-motion layout. Make `X` dismiss the prints and any attached marks. While a group is out, the normal lift and associated radio wait. For a carry, capture the held ID, return the others, wait for idle, promote that ID to the active easel and let [thread.js](../walk/thread.js) pass it onward. Guard against a newly focused neighbour replacing the requested ID.
6. For “this one,” prefer a deliberate lift or lock, then a stable gaze hit sampled near the utterance. Resolve “left” from projected visible centres at that time. If two quads compete or the visitor has turned away, ask or quietly mark the candidates. When a shot or print leaves view, retire its mark. Reuse the same underlying texture for the small carried print. Never move the original mount.

**Draw on the evidence.** A mark uses normalized coordinates from a reviewed source region and the source digest. Transform through the crop, texture orientation and current four corners produced by `flock.write`. On a moving print, the static wall point is wrong. Depth test marks and hide them behind a wall. At the table, use actual measured correspondences with [the panorama](../walk/lab/panorama.js). For radio, map real intervals to the same scale as the printed turns. Render uncertainty as a band with a text label. With no reviewed coordinates, outline the whole frame or omit the mark. Clear on dismissal, room change or a new focus.

**Let the visitor change the analysis.** Keep the anchor still while the companion or ordering changes. Use a small in-world legend, with the method name and one number beside the object it describes. The existing [projection](../site/projection.js) can supply a temporary view around the selected mount. Draw its two stored full-space edges and distinguish them from proximity in the three-axis projection. Those axes explain 28.6% of variance. “Go back” restores the previous comparison and selection. No re-embedding or rearrangement of the museum is needed.

### Audio and moving pictures

The hardest transition is the moment a visitor asks a question as a tape begins. The listener must be able to tell which voice came from 1969.

| Owner | Allowed sound | What gives it up |
| --- | --- | --- |
| Normal walk | Existing documentary, spatial sources and proximity rules | A new guide request, pause or explicit exhibit |
| Guide | One dry, close voice on a separate gain path, low room tone and steps | Visitor interruption, an exhibit grant, mute or disconnect |
| Archive | Original channel paths and intentional multi-channel exhibits as a single group | Real playback end, manual movement away, replay, interrupted load or failure |
| Paused or offline recovery | No guide audio or capture | Explicit re-entry. The normal walk can continue alone. |

Implement `guide-floor.js` as a single owner token checked before scheduling and after decoding. Stop an outgoing source and scheduled callbacks. Turning down an already advancing tape would misstate listening history. Guard [mounted contacts](../walk/contact.js) even when invitations are off, [receiver chains](../walk/relay.js) including their delayed next cue, [broadcast](../walk/radio.js), [the register](../walk/register.js), both wing players and [scheduled lab audio](../walk/lab/audio.js). Some paths go straight to the context destination. A gate on [the spatial mixer](../walk/acoustics.js) alone misses them.

- For an explicit tape, prepare the verified clip first. Yield the guide at a quiet point measured on the incoming audio track. Enforce non-overlap at the mixer even if another utterance begins. If speech persists, fade it out before starting the tape. Drop stale guide audio while the archive owns the floor. Wait for fresh silence before reopening the guide path. Live has no per-reply audio-done event.
- The default speaker mode disables the mic track locally during playback, shows “Listening to tape” and provides a keyboard or touch interrupt. Interrupt stops the tape before resuming input. Offer hands-free interruption with headphones only after testing leakage. Never route the museum output into the microphone track. A server input mute alone cannot prevent capture. Separate generated captions visibly from transcript quotes and machine captions.
- A player’s start promise can resolve before the sound ends. Use the actual transport terminal callback, preserve existing history rules and track start separately from audibility. Mark a failed clip unavailable, never synthesize a missing historical voice. After the guide yields, reevaluate current proximity after a dwell. Do not resurrect stale requests. Pause and hide stop pending speech, routes and future cues.
- Add a bounded selection method to [the film bench](../walk/print.js) around its existing transport. Hold auto-advance while the visitor examines a shot. A poster is a distinct state. Require a decoded frame on the screen before saying the film is playing. Release to the existing reel order when the visitor leaves. The film and its reflection share the actual texture.

## Deployment, privacy and cost

**Keep the existing public URL.** Serve the museum through its current Pages workflow. Run the guide server on a small, separate HTTPS service that supports long-lived WebSockets. Ship only the public endpoint and a disabled-by-default capability flag. Use an access-controlled pilot with a single server process and a durable reservation ledger. The media stays on the existing installation and radio hosts. A guide request should move a few IDs and timestamps, never a copy of the 3.2 GB collection.

For development, serve the staged museum with the same path prefix and the guide service on loopback. Keep [the demo server](../serve.js) and [the read-only preview server](../site/serve.py) separate from the credential boundary. For the hosted pilot, require an expiring invitation or authenticated session and a one-use connection ticket. Bind a random visit ID to that identity. Check the exact origin for HTTP and WebSocket upgrades. Origin checks alone cannot authenticate a user. Avoid tokens in URLs. Reject replay and cap concurrent sessions per identity and across the project. A public static site must never be an unlimited session mint.

| Boundary | What can cross |
| --- | --- |
| Browser to Live | Microphone audio after consent. No webcam, desktop capture, museum mix or camera stream in the first version. |
| Browser to guide server | Minimal event-driven state, current visible selection, method, IDs and action receipts. Keep precise pose, past visits, feedback, share links and typed history in the browser. |
| Live to guide server | Sideband events including reflected media. Drop audio immediately. Keep only short-lived text needed for corrections and questions. |
| Guide server to Astra | A bounded text question and relevant public record excerpts with allowed actions and evidence IDs. Never send visitor audio, cookies or the raw room. |
| Persistent metrics | Anonymous build ID, durations, operation type, cancellation reason, success category and accounted usage. Keep the billing identifier separate from analytics. No audio, SDP, raw questions or full conversation traces. |

The current text is in the [voice panel](../walk/index.html). The first consent text should say “You’ll hear an AI guide. Your microphone goes to OpenAI. Soundings processes the conversation to control exhibits. You can end voice at any time.” Link a short data notice explaining the server connection, optional Astra requests and retention. Keep the local-only claim scoped to local mode. [OpenAI’s data controls](https://developers.openai.com/api/docs/guides/your-data) list default abuse-monitoring retention of up to 30 days. `store: false` does not establish zero retention. Check actual project settings before opening access.

**Visual input is optional.** The browser already knows precisely which print is visible, which corner contains a match and which tape is sounding. Start there. If people frequently point at details with no reviewed region, test one clearly disclosed, cropped public exhibit image against the metadata-only baseline. Treat model-suggested locations as hypotheses. A later live museum-only video trial requires a new opt-in, a send-only video transceiver in the initial offer, a compatible H.264 path and a reliable way to exclude controls, private text and unrelated tabs. [WebRTC video setup](https://developers.openai.com/api/docs/guides/voice-webrtc) · [Live model capabilities](https://developers.openai.com/api/docs/models/gpt-live-1.2)

### Cost envelope for the first pilot

[Listed rates](https://developers.openai.com/api/docs/pricing) on the design date are $0.05 per active audio minute, $0.07 while sending video and $0.02 in standby. [Initialization and closing](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live) matter. The default 15-second WebRTC initialization charge is credited toward running time. Silence and a muted microphone can still be active time. [Astra short-context standard text](https://developers.openai.com/api/docs/models/gpt-6.3-astra) is $8 per million input tokens and $40 per million output tokens.

| Example workload | Arithmetic | Estimate |
| --- | --- | ---: |
| Five active audio minutes | 5 × $0.05 | $0.25 |
| Four Astra requests of 2,000 input and 500 total output tokens each | 4 × ($0.016 + $0.020) | $0.144 |
| One such visit | Audio plus reasoning | $0.394 |
| 100 such visits | Same assumptions | $39.40 |

These are examples for short uncached text, including reasoning in output counts. Verify cache write charges, service tier, duration, taxes, network and hosting separately. No fixed spend promise follows from a timer in a browser.

- Reserve against the existing project cap **before** creating a paid session. Plan the first pilot around five minutes, one concurrent session and at most four bounded Astra calls. Start with a conservative allowance above the estimate. Check the entire token and time allowance, startup cost, shutdown margin and prevailing rates before admission. If an enforceable upper bound is unavailable, keep paid public admission off.
- Use one authoritative reservation ledger across the project. For a cloud pilot, allocate a fixed slice in the existing ledger before deployment. Enforce that slice atomically in the hosted service. A server restart or a second client must never reallocate the slice. Check shutdown independently of the browser. Retain uncertain reservations. Never charge the same usage event twice.
- Replace cumulative `session.usage.updated` snapshots. Settle once from `session.closed` and account for Astra usage separately by response ID. Record failures without responses as uncertain. Set provider retries to zero for paid session creation. On authentication or spend-limit errors stop paid work and return to the standard walk. Keep rate limits distinct from a spending block.
- Later test speech wake and a 15-second `idle_timeout_s` against immediate readiness. Standby keeps the microphone and connection open. End a long idle visit instead of quietly paying for a connection after someone leaves.

## Build in this order

| Change | Files and scope | Exit test |
| --- | --- | --- |
| 1. Reproduce one visit without a model | Add `tests/guide-cases.json` and `tests/guide.test.js`. Extend [gallery.mjs](../tests/gallery.mjs) to verify the 13 joins, the two printed turns and the actual cut. Capture the current failures as fixtures. | A fake visitor can ask for the team, choose Houston, correct to crew and cancel. Zero network traffic for the guide. Original results unchanged with guide off. |
| 2. Make that visit physically possible | Add `walk/guide.js` and `walk/guide-route.js`. Wire [body](../walk/body.js), [asking](../walk/asking.js), [flock](../walk/flock.js), [thread](../walk/thread.js) and [Descent](../walk/descent.js). Add reviewed facets and the photo handoff. | Walk from several initial poses, stop halfway, resume by request, bring up three valid prints, carry one to its matching wall and walk back. One canvas throughout. |
| 3. Make the tape handoff trustworthy | Add `walk/guide-floor.js` and terminal receipts to the existing players. Route a synthetic guide track through the real mixer. | The 1202 request plays once. A visit to the timeline resolves the reply separately. No simultaneous guide and archive speech. Test actual samples in the destination mix. |
| 4. Connect GPT-Live | Build `guide-server/`, a separate browser adapter and the authenticated transport. Set the access gate, disclosures, sideband owner, expiry, cost ledger and cancellation rules. Test a recorded consented or synthetic utterance in a private session before any open pilot. | A real spoken request produces the same receipts as stage 2. Test mid-word corrections, denied mic, input loss, echo, 429, late grants, orphan cleanup and shutdown accounting. |
| 5. Add Astra only where it helps | Add a checked evidence catalogue, structured planner and record validator on the server. Test the same conversations with and without Astra. | Compare difficult requests, cost and latency. Keep Astra for request classes where a blind review finds a benefit. Exact commands never wait on it. |
| 6. Expand the visual vocabulary | Add `walk/guide-marks.js`, timeline marks, the 5930 comparison, one film hold and later the projection. Reuse [the investigation data](../walk/lab/investigate.js) and [existing figure sources](../site/figures.js). | The visitor can point, ask for evidence, switch comparison, undo and take manual control. Every mark has a source, transform test and dismissal path. |
| 7. Ship the same room | Extend [the site builder](../site/build.py), privacy copy, README, paper and deployment tests. Run preview, closed pilot, then staged availability. | Manual and guided runs travel the same route in the deployed build. Disabling the service restores the ordinary museum immediately. |

**Packaging trap.** [installation.py](../site/installation.py) substitutes [browser-address.js](../site/browser-address.js) for `walk/address.js`, rewrites modules containing `fetch(` to use the archive reader and packages files from [a hash manifest](../tests/walk-hashes.json). Put the network adapter in a separately reviewed site asset copied unchanged. Exercise it through the built site under `/soundings/museum/`. Update hashes only for reviewed walk files. Do not solve a failing test by dropping integrity checks. Keep the existing `#guide` route hint independent from the voice caption. Review the pause text that currently promises local-only questions.

### Verification before public access

Use [the continuous voice evaluation approach](https://developers.openai.com/cookbook/examples/audio/voice_agent_evaluation). Keep time running during interruptions and delayed work. Grade the visitor’s final state and what actually played. A good transcript alone cannot pass the test.

| Test | Required observation |
| --- | --- |
| “Team” → “Houston” → “Actually the crew” | One trip. The latest eligible group is visible. No stale Houston label, double arrival or automatic feedback vote. |
| “That one” during a head turn | The target is tied to the view when spoken. Ambiguity leads to a short question. No new person inferred. |
| “Those people talking?” | Catalogue attribution and printed speaker role remain separate. Unknown exposure time stays unknown. |
| “The next one” after a title search | The next frame on the roll and the next ranked result stay distinct. Ask if the referent remains ambiguous. |
| “No people,” “Michael Collins,” “rover” | No inverted exclusion, inferred face or claim that a lookalike proves presence. Correct rejection is a success. |
| “Play it” while the word group returns | No selection until the intended ID is committed. Verify the audible cut and its timing against the expected recording. |
| Leave at 0.89 s and 0.91 s of a contact dwell | Nothing stale starts after the visitor leaves, including decodes that complete after the threshold. |
| Interrupt during a receiver chain, lab mix or broadcast | No delayed next cue leaks. Intentional multi-track comparisons remain intact. Test both sides of the current listening-history threshold. |
| Stop during a turn, permission prompt, model request or load | No further assisted step or newly audible obsolete response. No live track survives exit. |
| Duplicate delegation, reconnect replay, malformed ID, mismatched digest | At most one execution. Reject stale or unverified records. A corrupt image or clip never replaces an approved source silently. |
| No credentials, service offline, microphone denied, blocked playback | All five rooms still work. The visitor can type, dismiss, use the pause menu and resume manual exploration. |
| Reduced motion, small screen, touch, keyboard and gamepad | No forced motion in directions mode. Marks remain attached at both aspect ratios. Local interrupt works during the loudest clip. |

**Initial targets, still unmeasured.** Manual intervention cancels assisted motion within one simulation tick. A local stop silences output within 100 ms. Target p95 under 1.5 s from the end of a clear spoken request to the first meaningful room change, excluding travel time. Track end-of-speech to confirmed stop separately, initially p95 under 800 ms. Preserve the walkthrough’s maximum position step below 0.28 m. Require zero stale executions, false arrival reports, unsupported identity claims and guide/recording overlaps in the release suite. A 95th percentile for one route requires repeated runs. Publish trial counts, failures and the slowest case.

**Run three comparisons.** First, blind-review the top three results for 30 held-out subject requests, including ten exclusions or absent objects. Compare the same catalogue and empty feedback state for the original search and the guided filter. Then replay ten correction-heavy dialogues across clean speech, background noise and speaker playback, three runs per condition, with the planner off and on. Budget each batch before starting. Finally, counterbalance a manual and a guided visit with six pilot visitors. Ask them to find the Houston observers, find the reply and explain what the photograph proves. Record wrong turns, interruptions, task completion and incorrect beliefs. Six visitors are a usability pilot. Report counts and examples.

**Instrument the boundary.** In tests record event offsets, task revision, action ID, room transition, visible frame, selected evidence, received and rejected actions, audio owner, first and last audible sample and token totals. Use synthetic trace IDs with consented fixtures. Compare the scene via `window.house.snapshot()` and the output mix independently. Keep production metrics aggregated. Disable the capability if access checks, stop behavior or the spending boundary fail.

### Checks at the time of the proposal

On the pinned checkout, 25 existing word, question and contact tests passed. The built gallery check passed. The word results, duplicate mounts and 1202 record links above came from the staged museum. Both requested OpenAI model IDs resolved in a metadata check. The bounded Astra routing probe returned HTTP 429 before producing an answer. Live conversation, browser integration, latency and visitor outcomes remain untested. The first deliverable is the repeatable Houston walk. Any claims about a better experience belong after that comparison.
