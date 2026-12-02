# game-next: the staged Couch World (story round, 2026-11-28)

**WENT LIVE 2026-11-28** (repo 198a110, with ship rounds 1 to 3 of the house): this round is now the Couch World at the site root, and /mnt/project-files/game holds the same source. Built without VITE_STAGE; tools/couch-round/golive.cjs checks that scores written by the old live build open unchanged. The next Couch World round starts here again and goes live the same way (steps in /mnt/project-files/house-next/README_STAGING.md).

Luke (2026-11-28): nothing goes live until every ship round is done. The live Couch World (site root, source
/mnt/project-files/game) is untouched. This folder is the source for the STAGED Couch World.

- Started from /mnt/project-files/game as it stood on 2026-11-28 (repo ab41562), plus the Couch World story round.
- Staging build: `npm install`, then `VITE_STAGE=1 npm run build`. Copy `dist/keira.html` to repo folder
  `couch-next/index.html` and `dist/assets/*` to `couch-next/assets/`, push.
  Link: https://lukas411-netizen.github.io/up-to-no-good/couch-next/
- VITE_STAGE=1 gives the build its own saves, copied from the real ones on first run (src/save.ts, `K()`):
  keiramila.save.next, kmhouse.next.v1, ung_book.next, ung_book_seen.next, ung_hero.next, ung_runs.next, ung_daily.next.
  The run note for the house stays at the plain key `couch.lastRun.v1` (house-next's homecoming reads that key).
- The staged build's HOME button goes to `../house-next/` (or wherever `?back=` says).
  To make the staged house open the staged couch, build house-next with
  `VITE_JUMPER=../couch-next/index.html VITE_BACK=../house-next/` as well as VITE_STAGE=1.
- Going live at the end: build WITHOUT VITE_STAGE, copy `dist/keira.html` over the site root `index.html` and the assets
  to `assets/`, then copy this source over /mnt/project-files/game.

## What this round added

- No rocket. The big boost is a LOST THING GOING HOME (kite, umbrella or paper aeroplane: grab on, about 64 m, the
  four-note hum plays). The rare giant boost is THE WARM BREATH (Harold sighs: a star seat, about 80 m, dust and pennies
  swirl). A DUST BUNNY is a springier spring. Couch springs stay. Mila has no sunglasses, nobody has rocket boots.
- Couch finds as seats: popcorn kernel (pops once), fork (diving board, springier toward the far end), spoon on a thimble
  (catapult), comb (a ladder she runs up), old TV remote (landing changes the channel; channel 7 has one blip too many),
  the missing king (a sliding card), stale cheese puffs (crumble), 1974 TV dinner (STILL WARM).
- Creatures: inchworm sock (plain stripes, stomp it), fuzzy lollipop (sticky, never hurts), empty hamster ball,
  Grandpa's other teeth. The one-eyed lint creature is now called "Lint Peeper" so "Dust Bunny" can be the friendly one.
- Seen but not collected: Grandpa's car keys (jingle, drop 10 pennies, NOT YET, slip away) and the overdue library book
  (it IS The Book of Weird Things: far back, out of reach, gets a Book page when it drifts past).
- New finds for the house: bobbypin, earring, pick, die, jigsaw. The `sock` find is now the six-toed Odd Sock.
- Dimes (10) and quarters (25): silver, rarer the more they are worth, only above 16 m and 40 m. Still a score
  counted in pennies; nothing goes to the house wallet.
- Mila's tap move is a flying punch (one fist out front); Keira keeps the spin kick. Same rules for both.
  For the store version this is simply the second kid's move.
- Harold's lamp: a warm amber beam, soft sounds, SENT BACK! (no red laser, no ZAPPED).
- Consistency audit items for Couch World (M5, M6, M7, M9, S12, S13, S19, pennies wording): done here.
  Fonts ship inside the build (src/fonts.ts, @fontsource packages); nothing loads from the internet.
- A shader warm-up at boot (`warm()` in src/main.ts) so the first sister swap and first new thing do not stutter.

## Tests

`npx vite preview --port 4173`, then from tools/couch-round/ (needs the pre-installed Playwright):
- `node sc.cjs <name> [dpr]`: real-speed clips of one thing (punchR, punchL, kick, ride_kitemila, breath, spoon, comb,
  bunny, kernel, fork, keys, lolly, sock, ball, zoo, eye, coins, seats). Frames land in out/<name>/.
- `node sweep.cjs 16 1500`: generates 16 climbs of 3000 m and checks every step can be reached with a plain bounce.
- `node long.cjs 11`: 90 seconds of self-play (`?autopilot`) with frame times; `node hitch.cjs 11` lists long frames.
- `node fin2.cjs`, `fin3.cjs`, `fin4.cjs`: end screen from the house, the Book with every page, fonts and outside requests.

## Still open (not this round)

- The speaker button on the start screen should move into the shared Settings page (audit S11, round 6).
- The Book of Weird Things should open from the house notebook too (audit S14).
- The old Jet Set Go (Bob) page still builds from this source (index.html); its rocket code is behind `!BDAY`.

## Ship round 6b: the player's own two kids

The house keeps what the player made in its save (`kids` in kmhouse.v1; see house-next/README_STAGING.md). Couch World reads it and shows the same two kids.

- `src/boot.ts` is the FIRST import of main.ts: store names (`src/store.ts`), then who the kids are, then the words (`src/kids.ts`, `installText()`), then the two name tags and the portraits the house left in `kmhouse.kidfaces`.
- `src/kids.ts`, `src/look.ts`, `src/store.ts` are the SAME FILES as the house's. Change one, copy it to the other.
- Words: lines keep saying Keira and Mila and are changed where they reach the page. A word that depends on girl or boy is a token, `{A:she/he}` for the one being played (see the house readme for all five).
- Looks: `applyLook` on each of the two cast models before the first frame; the short cut comes from `src/crop_glb.ts` (made by `scripts/embed-crop.mjs` from public/cast/crop-*.glb, part of `npm run embed`).
- The second kid keeps the flying punch whoever they are: moves belong to the place (`mila`), not the name.
- Store build: `VITE_STORE=1 npx vite build --outDir dist-store`. Saves under `tth.` names, goes to the house (`VITE_HOUSE`, default `../store-next/`) if nobody has been made yet.
- Test: `node tools/round6b/c1.cjs` (a made pair: names, portraits, looks, climb) and `node tools/round6b/c1.cjs ready` (Keira and Mila exactly as before). Needs `npx vite preview --port 4175` on a VITE_STAGE=1 build.

## Ship round 6c: the consistency round

The Couch World items of the consistency list (M5, M6, M7, M9, S12, S13, S19, the pennies wording) were already done in the story round and were checked again here. Two things were added:

- SOUND IN ONE PLACE (S11): coming from the house (`?from=house`), Couch World follows the two switches on the house notebook's Settings page (`kmhouse.sound.off` for sounds, `kmhouse.music.off` for music; `audio.sfxOff` / `audio.musicOff`) and shows no speaker button. Opened on its own it keeps its button.
- THE BOOK FOR THE HOUSE (S14): `Book.forHouse()` in src/book.ts leaves the pages found so far as plain words in `ung_book.pages` (`ung_book.next.pages` on staging) every time the book is loaded or changes. The house notebook's Mystery page reads them. The book's own save `ung_book` is unchanged.
- Test: `node tools/round6c/c2.cjs` (needs `npx vite preview --port 4175` on a VITE_STAGE=1 build).
- LIVE since 2026-11-28 (repo e6b58a2) at the site root; staging f0b45f7, store test copy ddac93d. The saved speaker setting (`muted`) is never changed by coming from the house (couch-round/golive.cjs checks it).

## Ship round 7: polish and speed (2026-11-28)

- The cast models are packed smaller (house tools/round7/slim.py: normals and colours 16-bit, bone weights and joints 8-bit; same shape and moves). `src/cast_glb.ts` went from 5.0 MB to 3.5 MB, `crop_glb.ts` from 650 KB to 545 KB. `src/unpack.ts` (the same file as the house's) widens them back to floats as they load (`CastHero.load`, look.ts `loadCrop`). A new model from the studio: slim it, copy to public/cast, `npm run embed`.
- No real glass: the Swirly Marble used `transmission`, which makes three.js draw every solid thing twice while it is in view. It is plain see-through now. Do not use `transmission`.
- TEEN look: `Kid.teen` from the house save; look.ts makes that kid taller and slimmer here too. tools/round6b/c1.cjs takes TEEN=1 (its build check then fails on purpose: the hips number includes the teen's slimming).
- Sound follows the iPhone's silent switch (`navigator.audioSession.type = 'ambient'`), the same as the house.
- kids.ts, look.ts, unpack.ts, store.ts are the SAME four files as the house's. Change one, copy it.
- The leftover "rocket boots" names (boostPip, hudBolts, .nut, the Jet Set Go strings behind `!BDAY`, the package name) are internal only; nothing a Couch World player sees. One stray 'ROCKET RUSH!' pop now says 'WHOOSH!' in Couch World. Save keys are never renamed.
- LIVE since 2026-11-28 (repo 7252cdd) at the site root; staging 8d86f65, store test copy 1bfa7da. couch-round/golive.cjs passed (scores, Book pages and the house save written by the 6c live build open unchanged).
