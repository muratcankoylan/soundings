# The listening room

Three invented prints share a score. The gold cursor runs across each waveform at the same speed. Approach the middle print, stop the cursor and carry that second of music sideways to the other two.

With Node 22 or later, run these commands from the package root.

```sh
npm ci
npm start
```

Open [the room](http://127.0.0.1:8077/demo/). Use a browser with WebGL 2 and Web Audio.

1. Walk forward with **W**. The first brass line starts a 4.8-second phrase.
2. Cross the second line. The amber band marks one second of the waveform. This excerpt plays once. Moving between prints with **A** or **D** plays that same second on a different voice.
3. Take a short step back with **S** to resume. Step farther back until the title clears. Return for the next variation.
4. Drag to turn around and read the score on the back wall. Each row gives six pitch ratios. Multiply by the frequency under a print to reconstruct its melody. Hold **Space** to inspect a detail.

On touch screens, drag on the left to move and on the right to turn.

## What this reproduces

The room uses the museum's [walking controller](../walk/body.js), [proximity handoff](../walk/proximity.js) and [level rule](../walk/programme.js). The [score](score.js) uses the audio clock. Moving from one print to another changes the selected channel while preserving the time and variation. If the phrase has less than a second left, the held interval starts at 3.8 seconds.

Each waveform comes directly from its generated 24 kHz samples. The [prints](plates.js) are drawn in the browser. The three pitches and positions were composed by hand. This example requires no Apollo recording, photograph, model or archive server. The [museum source](../walk/) includes the full four-desk and 52-path investigation.

Run `node --test demo/approach.test.js` to check all three prints, time retention, backward motion, boundary jitter and generated signal levels.
