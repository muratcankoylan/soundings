# The companion

Someone walks the museum with you. It has a small green lamp, footsteps of its own, [a voice](#its-voice) and, in the projector beam, a shadow. It needs no key, no microphone and no service. When a visitor adds the [live voice](voice-guide.md), the same companion listens as well.

It is a companion and not a narrator. It says one thing at a time, asks a question now and then, and is quiet for most of a visit. **Walk alone** in the pause page removes it.

## Rules

- Every sentence written for a room is in a `walk/lines-*.js` file, next to its source. A line without a source must be marked `host`, which means it makes no claim about the archive. Two gaps are left. The small talk in `walk/friend-talk.js` has no sources, and a few of its replies say what the recordings are, how the rooms are hung, how fast something here may flash and what the pause page can do. The short remarks about exhibits come from `walk/guide-map.js`, whose 284 facts don’t name sources yet.
- It never names a person by their looks, never invents a quotation and never says what somebody heard or felt.
- Machine captions are always called machine captions. Tape time and printed time stay separate. A tape is placed within ±2.5 seconds.
- Stillness is certainty and trembling is doubt. An unsure line has `sure:false`. The lamp trembles, the text dot trembles and the companion steps back.
- “Page 312” is a printed page. The scan numbers in `mission.js` are two higher. Always say which one you mean.
- A room’s scene never blocks the way. Walking off is always an answer. So is a question that somebody sends away, and the scene must then give the room back.
- “Leave me alone” holds in every room until the visitor asks for something, says “come back” or opens the guide again. It works like **Walk alone** and the lamp stays.
- A line stays up for as long as it takes to read. “What did you say?” brings the last one back.
- It stands on the side where the lamp is, if the window is at least 1,000 pixels wide, and never over a caption. Where a line says “step sideways”, the screen adds the keys of this visitor’s keyboard. The line itself has none, because the voice reads it too. Whoever has only fingers gets answers about fingers: `touch` in `friend-talk.js`.
- What was on this device before the visit is announced as someone’s and never as yours. Such a line has `private:true`. It is written on the page and never sent to the voice service.
- Somebody who remembers that day knows more than it does. It asks them to tell, answers each further sentence with one of two short lines until a question or a command comes, and keeps nothing of it.
- It stays on Earth when you go out to the Moon. It never says that it was there, and never speaks as Houston or as the crew.

## Parts

| Module | Role |
| --- | --- |
| [friend.js](../walk/friend.js) | Where the companion stands, when it speaks, one open question at a time |
| [friend-walk.js](../walk/friend-walk.js) | What the two of you have seen this visit. Kept in memory only |
| [friend-trip.js](../walk/friend-trip.js) | What an outing on the Moon has left behind, as ids and numbers. Kept in memory only |
| [friend-presence.js](../walk/friend-presence.js) | Lamp, floor light, footprints, the pose of the second shadow |
| [friend-aloud.js](../walk/friend-aloud.js) | Its recorded voice: which sentence can be heard, and when it keeps quiet |
| [friend-talk.js](../walk/friend-talk.js) | Small talk, and yes, no or not sure |
| [friend-lines.js](../walk/friend-lines.js) | Collects every reviewed line. It has no Three.js import, so the voice server reads the same file |
| [friend-paper.js](../walk/friend-paper.js) | The line to write on, under a question that asks for the visitor’s own words |
| `lines-<room>.js` | `{lines:{'room.id':{text,source,sure?,private?}},answers:[{ask:RegExp,id,room?,when?}]}` |
| [lines-outside.js](../walk/lines-outside.js) | The lines about the Moon, and when each of them is true |
| `scene-<room>.js` | The one thing two people can do in that room |
| [scene-door.js](../walk/scene-door.js) | A part of the scene in Shadow: the photograph that is a door, and coming home through it |

## Writing a scene

`scene(kit)` runs once, when the visitor enters the museum. It returns an object. Everything except `rooms` is optional.

```js
export function scene(kit){
  const {friend,walker,wings,annex,audio,ctx,read,record}=kit
  return {
    rooms:['The Descent'],        // names from guide-intent.js rooms
    enter(again,previous){},      // again: already visited this visit
    update(dt,me){},              // me: x z yaw pitch still calm seconds ahead busy
    leave(){},                    // put everything back. Also runs on “Walk alone”
    idle({ahead,still}){},        // a line id for a quiet moment, or null
    hint(){},                     // the text for “I’m lost”, or null
    hear(text){},                 // a request only this room understands: a line id or {text}, else null
    otherwise(text){},            // what no conversation understood, just before the commands: a reply, or null
    doubt(){return 0},            // 0 to 1, makes the lamp tremble
    busy(){return false},         // true while a game is on: nobody remarks on an exhibit
    touch(ray){},                 // what the visitor pointed at. True means that the scene has used it
    snapshot(){}                  // for tests, appears in house.snapshot().friend.scene
  }
}
```

`me.still` counts seconds without walking or turning, and `me.calm` seconds in which nobody has said, asked or played anything. `me.ahead` is an id from `guide-map.js` within five metres, or null.

| Call | Effect |
| --- | --- |
| `friend.say(id,{hold,after,sure,behind,valid})` | One line. Returns false while a question is open. `behind()` is true as long as the recording that the line is about can still be heard, and the line waits for its end. A line that had to wait is dropped when `valid()` is false |
| `friend.unsay(...ids)` | Withdraws a line that has stopped being true |
| `friend.ask({id,text,yes,no,words,unsure,silence,seconds,choices,how})` | A nod, a shake, Y, N, a button, a typed or a spoken answer. `words(text)` receives any other sentence and returns a line, or `false` to let the museum’s commands have it |
| `friend.go({x,z}\|fn,{seconds,leave,done,through})`, `friend.come()` | Stand somewhere, come back. `through` keeps leading across a doorway |
| `friend.lead([[x,z],…],{done})` | Walk ahead with the light. The visitor still does the walking |
| `friend.hold({exhibits,radio})`, `friend.hold(null)` | Keep the room’s other sounds silent during a scene |
| `friend.wave()`, `friend.reveal()`, `friend.tremble()` | Wave, light up all the footprints, show doubt |
| `friend.voicing` | True while a voice is saying a line, or about to. Wait for it before you play the recording a line has just asked about |
| `friend.aloud`, `friend.heard` | Its sentences can be heard at the moment. One of them is being heard |
| `friend.walk` | `visited`, `said`, `kept`, `keep(word,frame)`, `metres`, `longest()`, `trip` |
| `friend.suspend(value)` | The visitor steps out to the Moon, or is home again. Its clock stands still and its light stays where it waits |
| `friend.called({call,story,look})` | The answer to a call from the Moon, as `{id,text,source,title?,hold}` |
| `friend.smooth()` | The visitor has smoothed out their footprints outside. It forgets the outing, and every line it said about it |

**A nod** is read from the view itself, so it works with a mouse, a trackpad, a finger and the arrow keys. `gesture()` in [asking.js](../walk/asking.js) looks for three strokes or more on one axis, each at least three degrees long, all of about the same size, and none slower than .8 seconds. How large they are doesn’t matter. After the first two strokes the question says that it has seen half a nod. Whoever only looks around, aims at something or compares two prints makes no strokes of the same size, and gets no answer by accident. [The tests](../tests/asking.test.js) play all of these.

The friend must stay silent while a recording speaks. `me.busy` is true while any recording, answer or question is active.

## Its voice

A computer reads the companion’s sentences. They were recorded in advance, each of them in a small file of its own in [museum/companion](../museum/companion). Nothing is sent anywhere, and no model runs in the browser. The model is [Phonon](https://huggingface.co/gradium/phonon-31m-en) by Gradium, and the voice is the one that its makers call Everly. Both are free to use under the Apache License 2.0.

**Some sentences are only written.** [texts.mjs](../companion/texts.mjs) says which, and gives the reason. A sentence that quotes words of 1969, or what a machine made of them, is never read aloud. It may only name a single word, such as “battle”. The crew and Mission Control are heard on their own tapes and nowhere else. The voice also keeps quiet about anything that a visitor confided. When somebody types that they or their people are ill, sad, lost or frightened, the answer is only written, whatever it is. The [live voice](voice-guide.md) keeps to the rule about 1969 too. On the Moon the answers come by radio, as writing. The companion also writes out the creator credit, the plates of the dials and a question that names two tapes. A sentence with a number of your own in it, such as the metres you have walked, is only written too.

**A tape comes first.** The museum measures how loud the recordings are at the visitor’s ear. As long as one can be heard, the companion waits. After four seconds its sentence is only written. An answer to something you typed waits less than a second for its recording. When a tape begins, the voice stops, and the words stay until they are read. Whoever ticks *Listen to exhibits only*, *Listen to the original channel without room effects* or *Walk alone* hears no computer’s voice. The radio of the room grows quiet while the companion says something.

**One after the other.** A sentence waits for the one before it. So does a question: its buttons come with its words, and the time to answer begins when it has been read out.

**The words decide.** A recording is found by the text of its sentence. Change one letter of a line, and it is only written until somebody has recorded it again. [The tests](../tests/friend-aloud.test.js) fail until then.

**Reading is as good as listening.** Under each of the first three sentences it says whose voice this is, and *I’d rather read* turns it off. So does *Hear the companion* in the pause page, and the browser remembers it. Plain words do the same: type *stop reading* or *read to me*. Whoever asks *whose voice is that?* is told that it is a computer’s. Whoever has asked the browser to save data has to switch the voice on. A sentence whose file is late is only written. When the table or two files don’t come, or one of them can’t be played, the companion writes until somebody switches the voice on again.

To record new sentences, you need the two models. The head of [record.py](../companion/record.py) says where they come from.

```bash
python companion/record.py PHONON_DIR WHISPER_DIR WORK_DIR
```

A speech recogniser writes down every take, and what it didn’t understand is read again, until there are five takes at most. All recordings are made equally loud, at −20 LUFS. At the visitor’s ear the companion is then as loud as a tape two metres away. That was measured. No person has listened to all of them yet.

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
| `n` | 5 | A tape, but no sound on it there |
| `-` | 6 | No tape for this minute |

The gap between the copies is 1.378 seconds on the tape clocks. Its cause is unknown and no line may explain it. HR1.13 Surgeon R is the weakest match (r .35) and the machine labelled it noise.

Distance chooses what plays. From the wall, twelve matched tapes speak together. Within 6.9 metres of the drum’s centre the nearest dial holds the three seconds alone, up to three times. At the edge, inside 5.56 metres, the tape log opens after that dial has been heard. The mix lives in one gain, `audio.ring`, so a spoken guide can lower it.

The walk with the lights stays on one tape, HR1.03. Its voice starts at 24.64, stops after “mankind” at 33.09, returns at 47.86 and reaches “surface” at 51.07. The ±2.5 seconds of the museum clock move all four together, so the difference stands. The two printed lines on page 377 (scan 379) carry the same stamp, 109:24:48. These onsets were read from the waveform and from machine captions. Nobody has confirmed them by ear.

## The Photographs

**You decide.** A word sends the prints to the visitor. The companion says which one the room put first and asks if it fits. A nod, a shake, Y, N, a button, a typed or spoken answer and walking up to another print all decide. The chosen print stays, its nearest lookalikes come round it, and it returns once later in the visit. “You kept” is only ever said about `friend.walk.kept`. An answer that was on the device before this visit is announced as someone’s.

**The empty frame.** “Michael Collins”, “who is missing” or “the third man” parts the prints for a brass frame with nothing in it. No title names him, so nothing is shown in his place. [roll.js](../walk/roll.js) then turns AS11-44-6565 to 6643 by the metres the visitor walks. Stepping back rewinds, and a step to the side shows AS11-37-5443 to 5448, the view back from Eagle before landing. Frames 6601 to 6620 carry only “Lunar orbit” in the catalogue, so they tremble and their part of the ruler is dotted. The catalogue lists a longer lens up to 6599, a wider one for 6600 to 6605, the longer one again to 6620 and the wider one from 6621, so the plate says that the jump in size isn’t distance. After the last frame the prints go home and the empty frame stays, hung so that the Earth on the end wall is seen through it.

**The torn piece.** “A riddle”, the button *Find a photograph* or a yes to the companion’s offer gives the visitor a piece of one of 24 photographs. The rest of it hangs on one of the walls. The companion’s light is restless and grows calm as they come near, and five dots under the piece say the same. How warm a place is follows from two things in [riddle.js](../walk/riddle.js): how many metres away its print hangs, and how many lookalikes lie between it and the prints around the visitor. The metres count for more. On the way to the print the light never gets more restless, and the fifth dot lights up only while they face the place where the print hangs, high or low. So the light knows the answer, and no line may claim that the companion doesn’t. One second of looking at the print is enough, and so is a touch. A neighbour on the film that shows the same thing counts too. The companion never says “wrong”. It says that two prints look alike, that you’re near, or that you two should walk on a little. Whoever stands before the right wall and looks the other way is told to turn. After 45 seconds without getting warmer it gives a hint, and after 90 it offers to lead. The companion has the pieces, so there is no game with *Walk alone*. With reduced motion the light doesn’t tremble, so the companion speaks of the dots instead. In the middle of a game a few words are about the game: “stop” puts the piece away, “another one” brings a different one, and “a hint”, “lead me” and “is it this one?” get what they ask for.

The pieces are in [riddles.js](../walk/riddles.js), from easy to hard. An AI model looked at each of them beside its whole print and its lookalikes. No visitor has played the game yet. None shows a person, and none comes from the photographs that the word search keeps for people. Which ones were found stays on the device, and the pause page can forget it. A link with `#find=7` puts the seventh piece into somebody’s hand in Shadow. Under it stands on which side of them the door is, and the companion leads them to the room.

## Investigations

**Your call.** Every mark on the passage floor is one second. The tape gives the 1202 and the crew asks for a reading. Five lamps go out, one per second, while the companion asks for a go or a no go. A nod, Y, N, a button, a typed or spoken answer and walking on all count. The companion then plays the Flight and Guidance desks and asks again. Only after that does the printed reply sound and appear on the wall, beside the visitor’s own answer. Nobody marks it. [call.js](../walk/call.js) keeps the reply sealed until it has been heard, unless the visitor walks alone or asks for it.

The five seconds are the gap between two printed lines, 102:38:48 and 102:38:53. The alarm itself was printed 23 seconds before the reply. No line may say how long anybody in Houston had.

**The edge.** Frame 5930 has a scrap of gold at its right edge. The visitor guesses, sees what two searches found and steps right, and 5931 comes out from behind the picture. The 41 matched points show how the two pictures fit. They never show when they were taken.

**The blank label.** HR2.28 has no machine caption. The visitor may write one, then compares the tape with another. The sound search scores the pair at 0.836 and 15 of 480 shifted controls passed the same test, so the companion only ever says *maybe*.

## While you are on the Moon

The large photograph in Shadow is also a door, and you walk through it onto [Tranquility Base](tranquility.md). The companion stays at home. So it only says what can be known from there: what the hour gives, what the outing wrote down, and what hangs in the museum.

**The way out.** The companion mentions the door twice in a visit at most, with a minute and a half in between, and never over a question, a recording or another line. It tells somebody who stands near the photograph, it ends the game with the visor there, and it keeps one more line for a quiet moment. Each time the lamp goes ahead and waits beside the frame. Whoever has been outside is not invited again.

**A call.** Press E while you look at the Earth. The first answer is about the delay itself. After that come lines that are true at this moment. What lasts only a minute goes first. Then the place and the hour, what you did, and what you could look at next take turns. `rules` in [lines-outside.js](../walk/lines-outside.js) holds the condition of each line next to its id, and nothing is repeated until everything that fits has been said. After “leave me alone” the answer is “Still here.” Whoever walks alone reads that nobody answers. When the clock is turned on to this very minute, the lines about the crew, the low Sun and the hidden stars are left out, because they are no longer true. One step farther lies the next sunset or sunrise. There it says that you are ahead of it, because what you see has not happened yet.

Whoever asks at home how a mission out there is done gets the same answer as outside, after “On the Moon:”. “How do I call the Earth?” is asked in front of the door as well.

Press **G** to ask something yourself, typed or spoken. [How the words travel](voice-guide.md#while-you-are-on-the-moon). What you type stands above its answer, and the line stays open for the next question until you press Enter on it empty, press Escape or click into the picture. A question that nothing in the room answers goes to [the list for the Moon](../walk/guide-outside.js), and if that has no answer either, the guide says that it doesn’t know. At Eagle’s window the same words often mean something else: “35 degrees” is no temperature there. So `cabin` in [guide-abroad.js](../walk/guide-abroad.js) is asked first while Eagle comes down.

The page fills in the seconds, metres and kilometres. The voice gets only the id and says the reviewed text, so a line has to be true without its numbers. The Moon is not loaded with the museum, so its hours are written down here once more. [The tests](../tests/friend-outside.test.js) compare them with `walk/moon/`, and check every line at every quarter of a minute in which it can be said.

**Home again.** The order is fixed, so that each part has room:

1. The lamp waits beside the frame. It has noticed one thing that is new since you left, the rarest first (`notice`).
2. The photograph closes and shows your walk the way a television in 1969 would have. One line points to it.
3. When the picture is dark again and you stand still, one question: did you look up at the Earth? It is asked once in a visit. Walking towards the photograph sends it away, because an open question keeps the photograph shut.

You can ask as well. “Where were you?”, “Did you see me?”, “Are my footprints still there?” and “Was that the real Moon?” have answers once you have been outside. Other questions about the Moon are answered from [the list for the radio](voice-guide.md#while-you-are-on-the-moon), whether you have been there or not.

**In the other rooms** the outing changes what things mean. Each room has one line about it for the whole visit, after you have looked around and never in the way of its own scene. In The First Step you stood close to where the words were said, or turned the clock to them. In The Descent the crew talks about the Earth in their window, and the line depends on your answer to the question. In The Photographs the prints whose places you stood in come off the wall once. In Investigations it is about the alarm that came when nobody had stood there yet.

**What it knows** comes from `outside.story`, and a value that cannot be right counts as nothing. `today` holds what was done since the page was opened. `done`, `best` and `prints` may come from an earlier visit, so no line tells them as something you did today. Footprints that were there before this visit get one line, and it says *maybe they’re yours*. Somebody who only flew Eagle and never stepped out has not been there: their boots bring no dust in, and the other rooms say nothing. “Smooth out my footprints” on the pause page makes the companion forget as well.
