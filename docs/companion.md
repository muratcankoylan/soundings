# The companion

Someone walks the museum with you. It has a small green lamp, footsteps of its own and, in the projector beam, a shadow. It needs no key, no microphone and no network. When a visitor adds the [live voice](voice-guide.md), the same companion speaks.

It is a companion and not a narrator. It says one thing at a time, asks more than it explains and is quiet for most of a visit. **Walk alone** in the pause page removes it.

## Rules

- Every sentence written for a room is in a `walk/lines-*.js` file, next to its source. A line without a source must be marked `host`, which means it makes no claim about the archive. Two gaps are left. The small talk in `walk/friend-talk.js` has no sources, and two of its replies say what the recordings are and how the rooms are hung. The short remarks about exhibits come from `walk/guide-map.js`, whose 284 facts don’t name sources yet.
- It never names a person by their looks, never invents a quotation and never says what somebody heard or felt.
- Machine captions are always called machine captions. Tape time and printed time stay separate. A tape is placed within ±2.5 seconds.
- Stillness is certainty and trembling is doubt. An unsure line has `sure:false`. The lamp trembles, the text dot trembles and the companion steps back.
- “Page 312” is a printed page. The scan numbers in `mission.js` are two higher. Always say which one you mean.
- A room’s scene never blocks the way. Walking off is always an answer. So is a question that somebody sends away, and the scene must then give the room back.
- “Leave me alone” holds in every room until the visitor asks for something, says “come back” or opens the guide again. It works like **Walk alone** and the lamp stays.
- A line stays up for as long as it takes to read. “What did you say?” brings the last one back.

## Parts

| Module | Role |
| --- | --- |
| [friend.js](../walk/friend.js) | Where the companion stands, when it speaks, one open question at a time |
| [friend-walk.js](../walk/friend-walk.js) | What the two of you have seen this visit. Kept in memory only |
| [friend-presence.js](../walk/friend-presence.js) | Lamp, floor light, footprints, the pose of the second shadow |
| [friend-talk.js](../walk/friend-talk.js) | Small talk, and yes, no or not sure |
| [friend-lines.js](../walk/friend-lines.js) | Collects every reviewed line. It has no Three.js import, so the voice server reads the same file |
| [friend-paper.js](../walk/friend-paper.js) | The line to write on, under a question that asks for the visitor’s own words |
| `lines-<room>.js` | `{lines:{'room.id':{text,source,sure?}},answers:[{ask:RegExp,id,room?}]}` |
| `scene-<room>.js` | The one thing two people can do in that room |

## Writing a scene

`scene(kit)` runs once, when the visitor enters the museum. It returns an object. Everything except `rooms` is optional.

```js
export function scene(kit){
  const {friend,walker,wings,annex,audio,ctx,read,record}=kit
  return {
    rooms:['The Descent'],        // names from guide-intent.js rooms
    enter(again,previous){},      // again: already visited this visit
    update(dt,me){},              // me: x z yaw pitch still seconds ahead busy
    leave(){},                    // put everything back. Also runs on “Walk alone”
    idle({ahead,still}){},        // a line id for a quiet moment, or null
    hint(){},                     // the text for “I’m lost”, or null
    hear(text){},                 // a request only this room understands: a line id or {text}, else null
    otherwise(text){},            // what no conversation understood, just before the commands: a reply, or null
    doubt(){return 0},            // 0 to 1, makes the lamp tremble
    snapshot(){}                  // for tests, appears in house.snapshot().friend.scene
  }
}
```

`me.still` counts seconds without walking or turning. `me.ahead` is an id from `guide-map.js` within five metres, or null.

| Call | Effect |
| --- | --- |
| `friend.say(id,{hold,after,sure})` | One line. Returns false while a question is open |
| `friend.unsay(...ids)` | Withdraws a line that has stopped being true |
| `friend.ask({id,text,yes,no,words,unsure,silence,seconds,choices,how})` | A nod, a shake, Y, N, a button, a typed or a spoken answer. `words(text)` receives any other sentence and returns a line, or `false` to let the museum’s commands have it |
| `friend.go({x,z}\|fn,{seconds,leave,done,through})`, `friend.come()` | Stand somewhere, come back. `through` keeps leading across a doorway |
| `friend.lead([[x,z],…],{done})` | Walk ahead with the light. The visitor still does the walking |
| `friend.hold({exhibits,radio})`, `friend.hold(null)` | Keep the room’s other sounds silent during a scene |
| `friend.wave()`, `friend.reveal()`, `friend.tremble()` | Wave, light up all the footprints, show doubt |
| `friend.voicing` | True while the live voice is saying a line, or about to. Wait for it before you play the recording a line has just asked about |
| `friend.walk` | `visited`, `said`, `kept`, `keep(word,frame)`, `metres`, `longest()` |

The friend must stay silent while a recording speaks. `me.busy` is true while any recording, answer or question is active.

## The Descent

Thirty-four of the 98 tapes match one sentence by sound. The test is a cutoff and not a proof, so a line says *sound like* or *match*. [chorus.js](../walk/chorus.js) loops it on a clock that never restarts, and the visitor’s position only chooses the tape. The strip of paper shows the machine caption of the whole cut and says so.

Ten matching tapes have no caption. At the first one the companion asks what the visitor hears. Their words stay on that tape for the visit, in another colour and marked as theirs. The tape then moves beside the machine caption that shares the most words in the same order. That is the only rule, and the sleeve prints it. A tape whose words match nothing stays where it was.

The long piece at the far end is HR1.15 without a cut, from the remark about Earth to the 1202. The page gives the first part six seconds. The tapes sound in two groups about 1.4 seconds apart. The cause is unknown and no line may explain it.

## The First Step

Every dial holds the same three seconds. [sentence.js](../walk/sentence.js) keeps one letter per dial, in ring order. Each installed cut from the minute was decoded and cross-correlated with HR1.03.

| Letter | Dials | What the tape has in those seconds |
| --- | --- | --- |
| `a` | 18 | The copy that starts at 24.600 |
| `b` | 20 | The copy that starts at 25.978 |
| `x` | 2 | Both copies on one tape, HR1.16 INCO and HR1.14 CAPCOM L |
| `o` | 1 | Other talk, HR2.15 Computer support |
| `n` | 5 | A tape, but no sound was kept there |
| `-` | 6 | No tape for this minute |

The gap between the copies is 1.378 seconds on the tape clocks. Its cause is unknown and no line may explain it. HR1.13 Surgeon R is the weakest match (r .35) and the machine labelled it noise.

Distance chooses what plays. From the wall, twelve matched tapes speak together. Within 6.9 metres of the drum’s centre the nearest dial holds the three seconds alone, up to three times. At the edge, inside 5.56 metres, the tape log opens after that dial has been heard. The mix lives in one gain, `audio.ring`, so a spoken guide can lower it.

The walk with the lights stays on one tape, HR1.03. Its voice starts at 24.64, stops after “mankind” at 33.09, returns at 47.86 and reaches “surface” at 51.07. The ±2.5 seconds of the museum clock move all four together, so the difference stands. The two printed lines on page 377 (scan 379) carry the same stamp, 109:24:48. These onsets were read from the waveform and from machine captions. Nobody has confirmed them by ear.

## The Photographs

**You decide.** A word sends the prints to the visitor. The companion says which one the room put first and asks if it fits. A nod, a shake, Y, N, a button, a typed or spoken answer and walking up to another print all decide. The chosen print stays, its nearest lookalikes come round it, and it returns once later in the visit. “You kept” is only ever said about `friend.walk.kept`. An answer that was on the device before this visit is announced as someone’s.

**The empty frame.** “Michael Collins”, “who is missing” or “the third man” parts the prints for a brass frame with nothing in it. No title names him, so nothing is shown in his place. [roll.js](../walk/roll.js) then turns AS11-44-6565 to 6643 by the metres the visitor walks. Stepping back rewinds, and a step to the side shows AS11-37-5443 to 5448, the view back from Eagle before landing. Frames 6601 to 6620 carry only “Lunar orbit” in the catalogue, so they tremble and their part of the ruler is dotted. The catalogue lists a longer lens up to 6599, a wider one for 6600 to 6605, the longer one again to 6620 and the wider one from 6621, so the plate says that the jump in size isn’t distance. After the last frame the prints go home and the empty frame stays, hung so that the Earth on the end wall is seen through it.

## Investigations

**Your call.** Every mark on the passage floor is one second. The tape gives the 1202 and the crew asks for a reading. Five lamps go out, one per second, while the companion asks for a go or a no go. A nod, Y, N, a button, a typed or spoken answer and walking on all count. The companion then plays the Flight and Guidance desks and asks again. Only after that does the printed reply sound and appear on the wall, beside the visitor’s own answer. Nobody marks it. [call.js](../walk/call.js) keeps the reply sealed until it has been heard, unless the visitor walks alone or asks for it.

The five seconds are the gap between two printed lines, 102:38:48 and 102:38:53. The alarm itself was printed 23 seconds before the reply. No line may say how long anybody in Houston had.

**The edge.** Frame 5930 has a scrap of gold at its right edge. The visitor guesses, sees what two searches found and steps right, and 5931 comes out from behind the picture. The 41 matched points show how the two pictures fit. They never show when they were taken.

**The blank label.** HR2.28 has no machine caption. The visitor may write one, then compares the tape with another. The sound search scores the pair at 0.836 and 15 of 480 shifted controls passed the same test, so the companion only ever says *maybe*.
