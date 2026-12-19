# What happens when you ask to see the first steps?

[Open the museum](https://muratcankoylan.github.io/soundings/museum/) · [Run the voice guide](../guide-server/README.md#run-a-private-voice-visit) · [Inspect the scene logic](../ARCHITECTURE.md#following-a-photograph-with-the-guide)

In the opening room of Soundings, two doors lead to two good answers. On the left, *The First Step* has 52 clocks. You can listen to what different desks recorded during the same minute. On the right, *The Photographs* has 1,361 prints.

Press **G** and type **Show me the first steps** to go right. From the same starting position, **Take me to The First Step** takes you left to the clocks. This note follows the spoken version of the first request.

![Three photographs floating in the aisle during a voice test](first-steps.jpg)

*From a browser test with Delta. NASA photographs AS11-40-5880, 5866 and 5878, from left to right.*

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

[GPT Live](../walk/guide-live.js) handles speech, interruptions and ordinary conversation. For a museum request it can [delegate to the server](https://developers.openai.com/api/docs/guides/live-delegation). The server joins the request to the transcript and the visitor’s view at the start of the turn. It gets landmark IDs in four directions and references to the current and previous prints. The camera coordinates stay in the browser.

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
| Ask what happens if you say “end the visit.” | The question leaves the microphone connected. An explicit request to disconnect releases it. |

[Run the offline tests](../guide-server/README.md#reproduce-the-checks) · [Diagnose a missed action](../guide-server/README.md#diagnosing-a-missed-action) · [Read the original design proposal](voice-guide.md)
