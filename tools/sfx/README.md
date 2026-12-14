# Road Trip sound effects

`python3 tools/sfx/make.py [names...]` renders every sound into `public/sfx/road/<name>_<take>.mp3` and `manifest.json`
(needs numpy, scipy, soundfile, ffmpeg with libmp3lame). Recipes are in `make.py`; the DSP parts in `dsp.py`.

- Real recordings: `raw/` holds CC0 (public domain) clips from Freesound, fetched 2026-12-12. Source, author and link for each
  are in `raw/CREDITS.csv`. CC0 means free for commercial use with no credit needed; the list is kept anyway.
- Each sound layers those recordings with modelled parts (bubbles, goo "oo", rubber squeaks, glass ringing) for length,
  juice and variety. Several takes per sound; the game picks a different one each time and nudges pitch and level.
- In the game: `src/roadsfx.ts` (buses, ducking, takes, voice limits) and the `snd()` calls in `src/road.ts`.
  Until the files load, the old synth sounds in `src/audio.ts` play instead.
- Try them all: `/sfx/board.html` on the test link.
- `node tools/sfx/ingame.cjs` (vite dev on PORT, default 5311): plays a stop with the bot, logs every sound, records the
  output to /tmp/sfxtest/run.webm. `FORCE=1 LV=1` forces wiper, power, fever, tiers and the win.

## Mix pass (2026-12-14)
- `python3 tools/sfx/loud.py` measures every take (full range + phone speaker band) and writes `src/roadmix.ts` (per-take
  trims). Re-run it after `make.py` changes a sound.
- Mix changes live in `src/roadsfx.ts` (`MIX` table: levels, phone virtual bass `vb`, tone colour, doubles, music dips,
  priority; `MAXV`/`BURST` traffic limits) and `src/roadmusic.ts` (`talk()` under lines, `big()` for big moments).
  `?oldmix` plays the approved mix from before, `?vb` / `?novb` force the phone bass on/off.
- Listen page: `/mix.html` (old vs new, phone speaker filter). Offline check: `npx vite --port 5312`, then
  `node tools/sfx/mixcheck.cjs && python3 tools/sfx/mixcheck.py` (every take through the real engine, old/new/phone).
