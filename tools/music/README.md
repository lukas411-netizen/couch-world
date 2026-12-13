# Road Trip music

`python3 tools/music/make.py [names...]` composes and renders every track into `public/music/` (mp3 + `manifest.json`).
Needs `pip install mido numpy scipy soundfile`, `apt install fluidsynth fluid-soundfont-gm`, and ffmpeg with libmp3lame.

- **Written here, note by note** (melodies, chords and parts are in `make.py`). No outside tunes, nothing copyrighted.
- **Played by the FluidR3 GM soundfont** by Frank Wen, released under the **MIT licence** (free for commercial use; the
  rendered audio carries no obligations). Source: Debian/Ubuntu package `fluid-soundfont-gm`.
- Tracks: `driveway`, `gas`, `highway`, `hail` (one per stop), `map` (the map's waltz). Each has a `_bed` (the theme) and a
  `_lift` (extra layer the game brings in during fever, the power plunge, a boss and the hail finale). `win` and `lose`
  are one-shot stingers.
- Loops: each file is a marker click, then exactly one loop, then the loop's first 0.25 s again. The game finds the click
  and loops from there, so it is seamless whatever the mp3 decoder does. The loop is the middle of three rendered passes.
- In the game: `src/roadmusic.ts` (fades, lift, ducking under hero sounds, the power freeze muffle, stingers) and the ♪
  button in `src/road.ts` (volume slider, saved as `cw.road.music`; `?nomusic` turns it off for tests).
- Hear them: `/music/listen.html` on the test link. In-game check: `node tools/music/ingame.cjs` (vite dev on PORT 5311,
  `FORCE=1 LV=1` forces power, fever and the win), records to /tmp/musictest/run.webm and logs what the music did.
