# What happens when you ask to see the first steps?

[Open the museum](https://muratcankoylan.github.io/soundings/museum/) · [Run the voice guide](../guide-server/README.md#run-a-private-voice-visit) · [Inspect the scene logic](../ARCHITECTURE.md#following-a-photograph-with-the-guide)

In the opening room of Soundings, two doors lead to two good answers. On the left, *The First Step* has 52 clocks. You can listen to what different desks recorded during the same minute. On the right, *The Photographs* has 1,361 prints.

Press **G** and type **Show me the first steps** to go right. From the same starting position, **Take me to The First Step** takes you left to the clocks. This note follows the spoken version of the first request.

![Three photographs floating in the aisle, with the typed request and the guide’s answer below](first-steps.jpg)

*The same request, typed into the public museum. NASA photographs AS11-40-5880, 5866 and 5878, from left to right.*

## A question about a boot

After the prints came into view, the visitor asked whose boot made the mark. The guide could answer without another search. The current view included frame 5878, and the [exhibit notes](../guide-server/director.js) identify it as a print Aldrin photographed for a soil experiment. The tread alone couldn’t tell us who made it. None of these exposures establishes when Armstrong first stepped onto the Moon.

That follow-up depends on three things staying in sync. The conversation has a subject. The gallery has a set of prints. The visitor has a point of view that can change during a sentence.

## How the museum and guide stay in sync

```mermaid
flowchart TB
    Browser["Browser · Three.js and Web Audio"] <-->|WebRTC audio| Live["GPT Live 1.2"]
    Live <-->|Delegations and context| Director["Soundings server"]
    Director --> Router{"Decisions · GPT-6 Luna"}
    Router -->|Single clear control| Check["Check the action and its target"]
    Router -->|Needs context| Astra["GPT 6.3 Astra"]
    Astra -->|Action| Check
    Astra -->|Answer or clarification| Director
    Check -->|Named action| Browser
    Browser -->|View and actual outcome| Director
```

[GPT Live](../walk/guide-live.js) handles speech, interruptions and ordinary conversation. For a museum request it can [delegate to the server](https://developers.openai.com/api/docs/guides/live-delegation). The server joins the request to the transcript and the visitor’s view at the start of the turn. It gets landmark IDs in four directions, references to the current and previous prints and the id of a question the companion has open. The camera coordinates stay in the browser.

[Decisions](../guide-server/decisions.js) answers two questions in one request. Does the visitor want one action now? Which control fits? “Put these photographs away” can go straight to the gallery. “Show me the first steps” needs a subject search. The [director](../guide-server/director.js) gives Astra the room, recent conversation, confirmed results and a vocabulary of actions and catalogue terms. Astra can request a tool, answer in place or ask for clarification.

We use [client delegation with Decisions](https://developers.openai.com/api/docs/guides/decisions-voice) so the server can apply the same cancellation rules and usage limits to each path. The tradeoff is an extra request when Astra also has to interpret the turn.

### How the three photographs get here

A literal search for “first step” once returned an orbital rendezvous. For this particular question the [catalogue](../walk/guide-catalog.js) ranks prints within three reviewed groups from magazine 40. One group covers the ladder, one the boot and one the imprint. The browser picks one result from each. The groups are a curatorial choice.

For other subjects, the [search](../walk/guide-search.js) scores words against the collection. Once a print is selected, you can compare its closest DINOv2 image neighbour with the result of a SigLIP 2 search using its catalogue title. The browser uses precomputed rankings. [How the rankings were built](../ARCHITECTURE.md#following-the-same-print-across-searches)

The [route controller](../walk/guide-route.js) moves the visitor through the door. The [gallery](../walk/flock.js) brings the prints forward. The browser reports when each photograph has loaded and its centre and inset corners project into view. An arrival event alone tells us nothing about whether a photograph has appeared.

## One spoken turn, measured

These times come from the server during a Chrome visit with synthetic speech. The clock starts when the delegation arrives. It excludes the visitor’s speech and the time Live took to delegate.

| Elapsed | Event |
| ---: | --- |
| 0.00 s | Live delegates the request. The server waits briefly for trailing words. |
| 0.53 s | Decisions returns `other`. Astra gets the conversation and the catalogue vocabulary. |
| 2.10 s | The server sends `show_first_steps`. |
| 2.11 s | The browser confirms movement. |
| 7.11 s | The visitor crosses the threshold of *The Photographs*. |
| 9.73 s | The camera stops. |
| 12.67 s | The browser reports that all three prints are visible. |
| 13.50 s | The first fragment of the guide’s spoken explanation reaches the server as text. |

Separating those events fixed a problem in *The Descent*. On one walk the guide announced arrival 4.93 seconds before the browser confirmed the stop. We marked the doorway as part of the walk and held back the room description. On a repeat, the first arrival transcript came 0.87 seconds after the stop.

## When the companion speaks first

The museum has [a companion](companion.md) that walks beside the visitor and says short lines in a recorded voice. With the live voice, the page asks that voice to say them. It sends an id and never a sentence. A line that quotes words of 1969 stays on the page, in writing.

```mermaid
sequenceDiagram
    participant R as Room scene
    participant P as Page
    participant S as Soundings server
    participant L as GPT Live 1.2
    R->>P: say shadow.next
    P->>S: view (asking shadow.next), moment shadow.next
    S->>L: the reviewed sentence, once
    L-->>P: speech and its caption beside the lamp
    L-->>S: the visitor’s words
    S->>P: words, only while that question is open
    P->>R: is this an answer?
    P->>S: heard, with the companion’s reply
    S->>L: the reply
```

The [server](../guide-server/friend.js) looks the id up in the [same line file](../walk/friend-lines.js) the page uses. A line that rests on the archive is said word for word. Only lines marked `host`, which make no claim, can be reworded. A line marked `private` is about an earlier visit on this device. The page writes it and sends nothing.

A moment belongs to one second. Both sides check that nobody is talking, that no recording has the floor and that the last line was not too recent. If any check fails, the line is written in the usual place. If the voice is given a line and says nothing for 2.8 seconds, the page writes it too. Nothing waits in a queue, so the companion never comments on a room you have left.

### An answer out loud

A nod, a key and a button already answer a question. Speech is harder. “Go on then” is a yes. “Something about a battle” is neither yes nor no, but the room asked for exactly that. The room holds the knowledge of what counts, so the visitor’s own words go back to their page for as long as the question is open. The page either takes them and returns the next line, or hands them back. Then they continue as an ordinary request. “Take me to the Descent” still works in the middle of a question.

If Live delegates the same answer a moment later, the server knows it is settled. If the question closes while Decisions is thinking, the answer is dropped, because the action carries the id of the question it belonged to.

### What the two of you have seen

A visit opens with a short list of ids. It holds up to ten places, up to fourteen lines and the rooms and recordings you have been through together. The server turns the ids into names and gives them to Live as something to refer back to. New entries follow as they happen. The list has no coordinates and none of the visitor’s words.

### The last minute

At 50 seconds the server asks the voice to open nothing new. At 35 seconds it asks for one goodbye. It waits for a recording to end and for a sentence to finish. The page lights up both sets of footprints. When the time is up the page releases the microphone and leaves the route, the prints, the subject and the companion with its recorded voice as they were.

These paths are covered by [event tests](../guide-server/friend.test.js) and [page tests](../tests/friend-voice.test.js) with a stand-in for the model. They were written without access to a paid session. How the hello, the pauses and the goodbye sound has not been heard by anyone yet.

## When does a short request need context?

“Let’s finish that walk” could mean keep going or end the visit. In a text trial the highest-scoring control was disconnect, at 0.55. The score for a single direct request was 0.70. Both fell below the [routing thresholds](../guide-server/decisions.js). In a later voice trial the scores changed, but the request still went to Astra. The paused destination was available and the walk resumed.

| Synthetic text set | Clear requests handled directly | Other turns kept off the direct path |
| --- | ---: | ---: |
| Initial questions | 6 of 15 | 13 of 13 |
| Revised questions and thresholds, same phrases | 11 of 15 | 13 of 13 |
| Fresh phrases | 8 of 11 | 9 of 9 |

The remaining clear requests went to the contextual path. These small English examples test routing only. They do not measure transcription quality, the eventual response or general accuracy.

Five development visits in Chrome used synthesized English over WebRTC, three with Gleam and two with Delta. They totalled 414 seconds of reported usage and 25 browser actions. The median Decisions call took 263 ms across 29 calls. The median Astra call took 1,571 ms across eight calls. The models handled different work, and a fallback pays both costs. These visits spanned several revisions. They leave open how the guide sounds to real visitors and how it handles room noise.

## Test the transitions

| Try this | Check |
| --- | --- |
| Pause a walk, look at a different print, then continue. | The pause ID survives the glance. A different trip invalidates it. |
| Say “I’ll steer for now.” | Auto-walk switches off. A bounded check can yield control even if Live only answers with directions. |
| Ask to hear the Earth call. | The [audio controller](../walk/guide-floor.js) gives the tape the floor, then restores the microphone and room radio to their earlier settings. |
| Let the companion ask a question, then answer in your own words. | The words appear faintly in the panel. The room moves on or the request continues. The question closes once. |
| Talk over a line. | The line is written beside the lamp. It is not said later. |
| Stay until the voice runs out. | One goodbye. The prints and the walk remain. |
| Walk through the photograph in *Shadow* while the voice talks. | The rest of the sentence comes by radio, 2.6 seconds late. [What else happens out there](../guide-server/README.md#while-you-are-on-the-moon). |
| Ask what happens if you say “end the visit.” | The question leaves the microphone connected. An explicit request to disconnect releases it. |

[Run the offline tests](../guide-server/README.md#reproduce-the-checks) · [Diagnose a missed action](../guide-server/README.md#diagnosing-a-missed-action) · [Read the original design proposal](voice-guide.md)
