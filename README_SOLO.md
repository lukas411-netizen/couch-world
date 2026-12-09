# Couch World standalone app (started 2026-12-01)

Source of the standalone Couch World (Luke: ship Couch World FIRST as its own app). Forked from /mnt/project-files/game
on 2026-12-01 (same as game-next then). Plan doc: https://claude.ai/artifact/QjjDcuiPdBbzruJaP9Qxo6

- Build: `npm install`, then `VITE_SOLO=1 npm run build`. Copy `dist/keira.html` to repo folder `couch-solo/index.html`
  and `dist/assets/*` (not workshop-*) to `couch-solo/assets/`. Test link:
  https://lukas411-netizen.github.io/up-to-no-good/couch-solo/
- src/solo.ts: `SOLO` flag, the girls' store names (Iris = Keira's look, Lulu = Mila's look), the Lost and Found box
  (save `box.v1`). store.ts puts `cw.` in front of every save name in a SOLO build, so it never touches the family's
  game or the store game.
- Done in step 1: no house links (FROM_HOUSE off, no inbox, no run note, no Bertram key, no house save read), finds go
  to the box, one-of-a-kind finds stop once in the box, Grandpa's car keys and the overdue book removed, teeth renamed,
  Dad's TV Remote, Mom's earring text, end screen says "In your Lost and Found box".
- Done in round 2 (2026-12-01, repo e801f78, test copy only): the whole family plays. src/solo.ts holds FAMILY (five
  players, each with a move and a feel: Iris spin kick, Lulu somersault kick, George zoomies with one extra hop, Mom
  twirl and floats down, Dad cannonball), the unlocks (George at The Springs 100 m, Mom at The Coin Seam 230 m, Dad
  when his remote is in the box; `?all` opens everyone for testing), FLOORS (ten named floors, one goal each, counts
  kept in save `floors.v1`) and settings (`settings.v1`). src/family.ts builds the living room, the couch
  (public/cast/couch70.glb, tinted rust), Dad's can of pop, the curb scene and the FREE / please sign.
  src/intro_family.ts is the story (id `family`; `?intro` plays it again, `?nointro` skips it). Mom and Dad are
  public/cast/mom.glb and dad.glb, made in the Art Studio (/mnt/project-files/art/refined/family/README.md).
  New finds in src/couch.ts (hairtie, brick, granola, candle, earbud, carkeys, glasses, five). Dad's remote is the sure
  find from 300 m until it is in the box. Icon drawing: store/icon.svg and store/icon-1024.png.
- Testing: tools in tools/solo-round (s1 to s5 capture scripts). The dev server reloads the page on any source edit,
  so never edit while a capture is running.
- Still to do: the separate app project and app id (Luke confirms the id and developer name first), free or paid
  (Luke), real tablets, sound check of the settings switches on a device.
- Round 5 (2026-12-01, repo e09b0f2, test copy only): the "one more time" loop. src/meta.ts holds the penny jar
  (save `pennies.v1`), upgrades (`shop.v1`: springier cushions, stronger magnet, Caught You! pillow, the Elevator),
  13 find jars (progress read from `box.v1`, celebrated once in `jars.v1`), Dad's daily ask (`ask.v1`) and the
  20 stages of 500 m with their stacking twists (`knobs()`). world.ts reads the knobs (gaps, widths, creatures,
  sliding, crumbling, drifting and fading seats, creature speed); main.ts runs drafts, lint rain, flickering lights,
  rusty springs and the catch (twistStep, catchFall). FLOORS (solo.ts) go on to 9500 m (27 floors); the way out is at
  10,000 m. family.ts makeRewards() puts the jar rewards in the living room; main.ts applyRewards() changes the
  family (Dad's green flannel and reading glasses, Mom's pinned-up hair and pearls, Lulu's side ponytail).
  George is no longer playable (Luke): he stays asleep on the couch arm. Tests: tools/solo5 (title, climb with
  START/BEST for the elevator, outro at 10,000 m, catch).
- Round 6 (2026-12-02, repo 1dd1ef6, test copy only): the first "make it incredible" round. src/hand.ts and main.ts
  "round 6" block: Dad's hand comes down the couch (Mom's when Dad plays), grabs, hauls about 60 m, drops pennies;
  Channel 13 (fifth remote click in one climb: black and white, pennies x3 for 9 s); today's couch (calendar on the
  wall, seeded climb, streak pennies, save `daily6.v1` plus the old `ung_daily`); goal chip under the pause button;
  hit-stop, launch lens kick and spark trail, pennies fly to the counter, fall whistle and dust puff; one card per
  floor. Tests: tools/solo6 (hand.cjs, misc.cjs). Debug hook window.__r6.
- Round 7 (2026-12-02, repo f292777, test copy only): src/looks.ts gives each of the 27 floors its own look (LOOKS, in
  the order of FLOORS): one of 17 wall cloths drawn on a canvas (wallTex), what hangs in the air (MOTES), what drifts
  far back (mix, new far things in EXTRA: stuffing puff, tack, needle, aerial, bulb), the light tint and a wall
  brightness (gain). main.ts lookStep() blends this floor's wall into the next over the last 40 m; skyStops() gives each
  floor its own haze (it was near black above 1,200 m). A fall is startSpit(): the outro run with `spit: true`
  (cameOut() is the real way out). George's visit is GEO/geoStep (kids[2], not playable). audio.lift makes the tune a
  little quicker and fuller with height. Tests: tools/solo7 (heights, spit, george, flow; build, then
  `npx vite preview --port 4173`, so edits never reload a capture). Debug hook window.__r7.
- Round 8 (2026-12-02, repo 35a06c6, test copy only): main.ts roomStep `fam.jolt` is the family's reaction when a
  fall lands somebody back on the couch (everyone thrown off the seat in a wave, Dad's pop splashes and he says a
  short line, the sister is launched, George leaves the arm, the couch squashes, the lake picture swings on its nail
  and hangs a little more crooked each time: family.ts `frames`). src/landmarks.ts: one landmark per floor (MAKERS in
  the order of FLOORS; `bake` welds the still parts into one mesh per colour; anything that moves is marked
  `userData.live`), placed by main.ts lmStep/lmAt (once per climb, 45% up the floor or 70 m in), and makeShafts()
  for the light on The Way Out (from 9,500 m). shareCard()/shareRun(): the "share" button on the ticket (#shareBtn)
  draws a 1080x1350 picture and hands it to the phone's share sheet, or saves it. #teach: a finger that slides then
  taps, shown on the first two climbs on touch screens instead of the worded hint (`?teach` forces it).
  Tests: tools/solo8 (spit, marks, share, top, new). Debug hook window.__r8 (LM.dbg = 0..1 forces the light).
  Under software rendering the living room runs about ten times slower than real time: a stalled-looking test is slow.
- Hand fix (Luke 2026-12-02: "happens too often and usually drops you in the middle of nowhere so you die"): first hand
  at 240 to 320 m of a climb (was 115 to 160), then every 900 to 1,300 m (was 330 to 500). In the last half second of
  the haul handStep picks a plain solid seat 0.6 to 9 units above (H.to), carries her across to it, keeps hold until
  she is 0.9 above it, and lets go with a small hop (3.5) instead of a toss (14). No such seat: the old toss.
  Test: tools/solo8/hand.cjs (12 of 12 drops landed at 0, 1,500, 4,000 and 7,000 m).
- Round 9 (2026-12-02, test copy only): the one-more-go pull. src/pull.ts holds the saves and lists (new saves, never
  rename: `roll.v1`, `sights.v1`, `secrets.v1`, `warm.v1`, `fam9.v1`); main.ts block "round 9" (R9) holds the play.
  FRESH SEATS: every landing on a seat not sat on yet this climb adds to a run (seatLanded; chip #rollChip from 3; a note
  up the scale per seat, audio.note; every fifth pays pull.rollPay); the same seat twice, a bite or lint ends it.
  FINGERTIP SAVE: coming down up to EDGE (0.34) past a seat's edge still lands (edgeSave). SOMEWHERE TO COME DOWN:
  safeSeat() when a lost thing going home, the warm breath or the pillow lets go (a seat puffs up if none is in reach);
  NEVER STRANDED: nextUp()/wayOn() puff up seats when the second bounce in a row has nothing within a plain bounce
  above (a snapped rusty spring used to leave you stuck for good). Drafts show and sound for WIND_LEAD 0.5 s before they
  push; a fading seat never goes while she is right above it (world.ts); lights out is softer (#dim). YOUR BEST: tag
  #bestTag counts down from 40 m under it, newBest() when passed, then counts up in gold. TICKET: #overGap bar (nearest
  of your best, the next floor, a new elevator stop), rows for the run, secrets and sights; fitRecap() drops the least
  important rows so AGAIN is always on screen. SIGHTS: the first time a floor's landmark goes by (sightsStep, 10
  pennies, listed in the Floors sheet). SECRETS: 13 (pull.SECRETS, 25 pennies each), the note on the wall #noteBtn
  opens the sheet; three are pokes on the title (titlePoke: Dad, George, the lake picture). KINDER START: after three
  climbs in a row under 80 m, world.ts `kind` widens and closes up the first 100 m until one climb gets past 80 m.
  Fixed: the first climb from the title never showed its floor's landmark (lmReset in play()).
  Tests: tools/solo9 (stats.cjs = bot climbs without drawing via window.__r9.sim, with where and why each ended;
  look.cjs, ticket.cjs, twists.cjs, misc.cjs). tools/couch-round/lib.cjs takes PORT.
- Round 10 (2026-12-02, repo 7694a4a, test copy only): main.ts block "round 10" (R10; debug on window.__r9).
  DIFFICULTY: the test bot takes `?skill=0..1` (AP_SKILL: picks its seat late, aims off centre) so climbs can be measured
  for a child (0.15 to 0.3), an average player (0.5) and a good one (0.75); `?kind` forces the kinder start. Lint is
  burst, not bumped, while she rises faster than LINT_THROUGH (13). The kinder start (now after 2 short climbs,
  pull.warmOn) also gives one free pillow catch. CLOSE CALL: closeCall() when she lands on a seat lower than the last
  one and near the bottom edge (bubble, count on the ticket). LAST TIME: lastSet()/lastStep(), a chalk line where the
  last climb ended (save `last.v1`), +5 pennies for passing it. keepClear(): banners, sight tags, bubbles and FOUND
  labels never overlap each other or the card, and stay on the screen. Chip label "new seats in a row" the first three
  times (`rolltell.v1`). landmarks.ts LIFT (0.42): landmarks keep some of their own colour on dark walls. Lights-out
  fades as the light on The Way Out grows (LM.k). Title: tap Mom (poke.mom), Mom and Dad look at whoever is picked
  (fam.pickT), Dad's "1,240 m. Huh." after a new best (fam.bestSay). DAD in the air (cast.ts airLayer, dadStyle 0..2
  per bounce: dragged up bent double, tipped sideways with a leg out, belly first; dadPitch/dadRoll on the root, a ring
  after each take-off). Tests: tools/solo10 (marks.cjs, misc.cjs, dad.cjs), tools/solo9/stats.cjs with Q="&skill=0.5".
- Round 11 (2026-12-02, repo 6516ef2, test copy only). THE SPOTLIGHT (Luke: a spotlight room / workshop in the living
  room): src/spot.ts holds FITS (16 outfits, colours per model part, a 'hue' turn for Dad's check), EXTRAS (7: pencil,
  glasses, ponytail, shades, hair up, pearls, readers), what each person has on and what was bought (saves `wear.v1`,
  `fits.v1`, never rename). main.ts block "round 11": dress() replaces flannel() (vertex colours, originals kept),
  SP/stageStep/stageCam/openSpot/closeSpot: the picked one stands on the rug, the room lamp becomes the spotlight (no new
  light), the environment is turned down, the TV tray beside the rug is the workbench and shows the bought upgrades.
  Opened from the fifth polaroid "Spotlight" or the penny chip (Workshop drawer). Debug window.__r11.
  RARE PENNIES (Luke: too many): one placed penny every 14 to 24 up, out over the air beside a seat (world.ts
  sincePenny), one coin at the top of a ride, kicks and lint pay nothing, quarters 4%, rolls every 10th seat, goals
  5 + 3 x floor, sight 3, secret 10, Dad's ask 15; prices cut about seven times (meta.ts, spot.ts); coin floor goals
  3/2/8/3/12/4. Measured: a few to 60 pennies a climb (was 100 to 600). `?pen` logs where pennies came from.
  CALMER CLIMB (Luke: too fast): PACE 0.86 (the play state runs slower than the clock; `?pace=1` turns it off), calm
  stretches 2.0 to 3.1 apart, 10% wider, never more than 2.7 across from the last seat, a crowded stretch (old spacing)
  of about 20 m every 120 to 200 m. Bot at skill 0.5: median 472 m, no stuck climbs (same as before).
  BANTER (Luke: big part of the game; Dad tormented, Mom proper and old fashioned): src/banter.ts AFTER (scenes for the
  climber, height, best, finds, daily) and IDLE (start screen every 20 to 32 s). After a fall the ticket waits for the
  scene; a tap skips. talk() puts a bubble over the speaker's head ('say talk' pops last as long as the line needs).
  DAD (Luke: lands on his back the odd time): cast.ts dadStyle 3, about one bounce in six after the third: he rolls over
  flat and lands with a thump and a puff (main.ts land, CastHero.flopped). Tests tools/solo11.
- Round 13 (2026-12-02, test copy only; Luke's notes on Dad, the dive and the ticket). DAD'S MODEL (art/studio
  characters.js, look flags `fit` and `jeans`, re-exported to public/cast/dad.glb with art/family/slim.py): a fitted
  shirt (belly goes forward, not out into the sleeves; sharper skin weights, so raised arms no longer pull "wings"), a
  straight hem at 0.705 above the jeans (it used to run down between the legs like a swimsuit), and plain jeans (own calf
  and knee so the leg no longer pokes through the back, two back pockets and seams painted in). WOBBLE: DAD_WOBBLE 0.62,
  smaller ring, slower and smaller pedalling, a big pedal one bounce in three (cast.ts). FLOATING DAD FIX: Dad's tip and
  roll froze when the air ended (cast.ts airLayer); now they settle, and after a fall Mom and Dad drop back into their
  own seat (main.ts outroStep, CastHero.settle). DIVE (main.ts jumpStep): a sitter stands up first, hop onto the seat,
  turn to face the back, over head first, down into the crack; each player has a clip plane (setupClip/clipAt) that hides
  what is inside the couch, and their own place along the crack (crackX). WAY BACK OUT: shoots straight up out of the
  crack at full size, then the arc (a fall turns one tumble about the middle). TICKET: at most four rows (all rows have a
  data-p), and #recap scrolls inside itself so AGAIN and home are always on screen. Tests: tools/solo13 (dive, spit,
  recap, air; SHOTS sets the picture folder).
- Round 14 (2026-12-02, test copy only; Luke: "make Dad the main character", pit stops, a quotes book, ridiculous outfits,
  a new tap move, a better everyday Dad, a general fix for clashes). DAD FIRST: solo.ts unlocked(): Dad from the start,
  Iris at 50 m, Lulu at 160 m, Mom at 400 m (JOIN_M); anybody who played before round 14 keeps both girls and Mom at
  230 m (save `old14.v1`, decided once on first start). The story ends with the kids making Dad go in (intro_family.ts
  beats stare/chant/sigh). THE BIG SNEEZE replaces the cannonball (main.ts sneeze(), cast.ts sneezeLayer, audio.sneeze):
  every tap blows things away ("BLESS YOU!"), the first one of a jump lifts him a little. PIT STOPS (main.ts PIT_FLOORS,
  pitStart/pitStep/pitEnd): on floors 3, 6, 9... the next plain seat he lands on, he sits, pants and says a line
  (banter.PIT); the climb holds still in step(); a tap goes on. BANTER (banter.ts): HEIGHTS (new lines the first time
  your best passes 25, 50, 100 ... 9,000 m), OPENED (the girls and Mom join in), CALLBACK (the family remembers the last
  climb: gameOver reads pull.lastFall() before it is overwritten). QUOTES BOOK: tape button "Quotes" on the start screen,
  openSheet('quotes'); every scene and pit line heard is saved in `quotes.v1` (new, never rename); unheard ones show
  "? ? ?" and a hint. The Spotlight's button is now "Catwalk" (the girls sit and watch now). DAD'S OUTFITS (spot.ts):
  Old Football Gear, Beach Day, Wedding 1975, Ski Trip '86, with their bits made in main.ts dadKit()/onBone() (helmet,
  number 74, shades, speedo, ruffles and bow tie, goggles); new paints {solid}, {print}, {band}. DAD'S MODEL
  (art/studio/characters.js): trucker hat fitted to the skull (no more balloon), hair to the nape under it, the check
  woven into the shirt (finer, no raised layer), collar, placket, buttons and flap pockets, darker jeans with gold
  topstitch, front pockets and rolled cuffs. Parts placket/pockets/flaps/collar wear what the shirt wears, cuffs what
  the jeans wear (main.ts PART_AS). CLASH CHECK (src/clash.ts, tools/solo14/clash.cjs): the couch made solid (a 2 cm grid
  filled by rays), every skin and cloth point of everybody in every room pose checked against it; more than 5 cm inside
  the couch, hips off the seat or feet under the floor fails. Run it before anything goes on the test link. Debug hook
  window.__r14. Pictures: tools/solo14/look.cjs (PART=title,fits,play,quotes).
- Round 15 (2026-12-03, test copy only; Luke: "go through the whole game and really nit pick it... visually cohesive and
  easy to understand... the Catwalk UI is a mess... research good practices"). keira.html `<style id="r15">` is the last
  word on the look: one kit (paper cards, tape-label buttons at least 44 px tall (--tap), the yellow ticket only for the
  one big action, slab type for labels and numbers, typewriter for words, a red dot for "new"). START SCREEN: the Jars,
  Floors and Quotes labels and the secrets note on the wall are one SCRAPBOOK button (#scrapBtn) whose sheet has four
  tabs (main.ts SCRAP, scrapTabs; #sheetTabs); top right is just pennies and the cog (the pennies sat under the cog).
  The pennies open the upgrades sheet (openSheet('shop'), with pictures); the Catwalk is clothes only (openSpot('shop')
  redirects). Dad's ask tail now points at Dad (it was stuck inside a comment). Snapshots bigger on tablets. CATWALK
  (spotPaint, stageCam): name at the top, the people down the left, outfit tiles as cards with a tick for what is on and a
  price or jar count for what is not (no lock over the picture), the TV tray hidden (it stood across the star and Mom),
  landscape screens put the drawer at the right edge and the star in the rest (stageCam `side`). FLOORS tab opens on
  where you are (unreached floors fold into one row, `.frow.here`). TICKET: no climb ladder, no "you climbed to", no
  "Next:" line, no "No pennies" row. CLIMB: the tape's next thing up is its picture and height; a soft warm light behind
  the climber (backlight(), the player is the brightest thing on screen). Text: Dad's flannel jar says Big Sneeze, not
  cannonball. Research used (Google building for kids, NN/g children's touch targets, Apple HIG games, Unity mobile UI,
  Xbox contrast guideline, Game Developer visual confusion): targets 44 px plus, icons with every label, one look per
  kind of button, fewer words, the hero brightest. Pictures: tools/solo15/audit.cjs (PART, W/H, SHOTS, PORT).
- Round 16 (2026-12-03, test copy only; Luke: "the dad seems a bit amateur... he's the main character so he's got to look
  polished... go through each part of him"). DAD'S MODEL only (art/studio/characters.js, look flag `r16`; the girls and Mom
  are untouched). HAT: a real trucker (a tall flat foam front, fitted panels, a fine mesh, a snap strap at the back, a curved
  bill bent down at the sides with a green underside, a stitched orange patch with a navy pine tree). HAIR: a proper short
  haircut under the hat (warm brown clumps, a soft fade at the neckline, stops where the beard starts). FACE: heavy sleepy
  lids (part `lids`), a bigger rosy nose that keeps its own shading, ears, thicker brows, a groomed beard (soft clumps,
  lighter at the chin, a clean cheek line, sideburns in front of the ear) and a moustache, a thicker neck. SHIRT: a finer
  woven check with soft edges, sleeves rolled to mid-forearm (part `rolls`, wears what the shirt wears), a grey tee under
  the open collar (part `tee`), a collar band all the way round. BODY: the belly grows out of the chest in one curve (no
  ball under a shelf), sturdier forearms and bigger hands. JEANS: thicker legs, matte denim, a soft fade on the thighs and
  knees, no gold side stripe, rolled once above the boots. SOCKS: grey ribbed wool with two red rings (part `socks`, a
  whole foot inside, so the beach outfit paints it as bare feet; the old `sockband` part is gone). BOOTS: wheat work boots
  (`shoes` = the leather, `soles`, `bootcollar`, `laces`), round toe cap with a stitched seam. Game (main.ts): PAINTABLE
  adds socks and rolls, PART_AS rolls -> shirt, dadKit hides the boots for Beach Day; spot.ts outfits paint the socks.
  Export: `cd art && node studio/studio_run.mjs '[{"export":"dad","out":"out/dad.glb","budget":40000}]' && python3
  family/slim.py out/dad.glb ../public/cast/dad.glb` (needs `ln -s ../node_modules art/node_modules`). The studio has a
  'fam' line-up (Dad, Mom, Iris, Lulu) for side-by-side pictures.
- Round 15 floor spacing (Luke picked "stretch the early floors"): FLOORS m = 0, 150, 300, 500, 700, 900, 1150, 1400,
  1700, 2000, then every 450 m from 2,300 to 9,500 (the way out still 10,000). Unlocks follow: Iris 150 (Crumb Layer),
  Lulu 300 (The Springs), Mom 700 (The Coin Seam); pre-round-14 players keep theirs. banter HEIGHTS that talk about a
  floor moved to its new height (ids kept, list sorted by height).
- Round 18 (2026-12-03, Luke's notes on round 17). CHEESE BALL: the fresh puff is a round ball now, fluorescent orange
  and lit from inside (stuff.ts ballG/freshPuff; the pickup is still PowerKind 'puff', the book id still 'freshpuff').
  SOUNDS ("the little sfx don't fit well"): audio.ts voice() is gone; scream, yelp, burp, oof, snore, snort, yawn and the
  brick zombie are redone with the game's own sines, triangles and air, and are quieter. COMMENTS: heroSay is a still
  caption along the bottom edge with the speaker's face (.hsay), 3 s; nothing follows his head any more. DAD MOVES LIKE
  LULU: solo.ts Dad steer 11.5 / grip 14 / bounce 1.03 (Lulu's numbers), cast.ts DAD_WOBBLE 0.2 and BACKFLOP off. TILT:
  the #teach picture shows on the very first climb only, 4.5 s, as a rocking phone where tilt works (class tip), else the
  finger; the tilt row is off the pause card (?tiltrow brings it back; Both stays the feel). NINJA MOVES: Uppercut (the
  default, once a jump lifts him 13) and Horse Kick (0.3 s flat dash, then a hop) in main.ts dadTap, poses in cast.ts
  moveLayer ('upper', 'horse'), save `dadmove.v2` (v1 untouched); the four round 17 moves are still in the Shop.
  DAD'S ARMPITS: his bare upper arms came through the sleeves with his arms up; cast.ts slimUnderSleeves() thins the part
  of Dad_arms that is always inside a sleeve. THE CAN stays upright whatever his arm does (cast.ts canLayer), and tips
  only for a swig. THE SWIG: SIP was refitted so the can meets his lips (tools/solo18/view.ts fit()). Tools:
  tools/solo18 (view.html close-ups under `npx vite --port 5174`: dad(), air(), ball(), row(), zoom(), fit(); play.cjs
  PART=ball|upper|horse|hint|shop for phone pictures of the real game).
  Luke then chose "Drop all four": only Uppercut and Horse Kick are in the Shop (main.ts NINJA); the old moves' code is unreachable.
  Couch fixes (same round): Iris sits level with Lulu (her seat height is measured after a first pose update), the girls sit with hands
  in their laps so no arm crosses Dad's; the couch back is three plain cushions (family.ts plainBack); seats in a row are no longer
  counted, paid or sounded (main.ts ROLL_OFF; the 13-in-a-row secret cannot be earned while it is off); living room bubbles sit just
  above the speaker's head and ride with it every frame (roomSay + rowPlace), the Dad Asks card hides while one is up, and a bubble slides left of the wall calendar.
- Round 19 (2026-12-04, Luke's parked notes, on top of round 18). ONE RULE FOR CREATURES: touching one ends the climb
  unless it is a stomp from above or a power move (main.ts `dead`, killedBy(), STOMP_LOW; the stomp box is wider than the
  touch box on purpose). While `dead` runs he cannot steer, land, pick up or move, and falls out of the picture; the rest
  stop's one dream restart still applies. The Snap Cushion no longer bites a stomp. SIMPLER: the dust bunny is a plain
  grey bunny with two eyes that floats side to side (world.ts makeDustBunny; no more one-eyed stare, no chasing); the lint
  angler is out of the roster. WEAPONS: from 150 m, half the brick zombies carry a cocktail sword and half the crumbs a
  party toothpick (lost.ts; Hazard.armed reaches 0.9 instead of 0.5 the way it faces). THE EYE and its lamp beam are gone
  from Couch World (gaze is null in SOLO). THE HAND comes at most once a climb (H.came, cleared only when a climb starts)
  and no longer makes a fist: hand.ts pinch()/pinchAt(), cast.ts dangle, main.ts pinchHold() and `undies` (the white
  waistband cone). Its owner says "I found a raisin."; the hero answers from PINCH_LINES, in order from climb to climb
  (save `pinchsaid.v1`). The girls and Mom are held by the collar. Tools: tools/solo19 (view.html close-ups: foes(),
  hands(), dangle(); hand.cjs, die.cjs for phone pictures; stats.cjs bot climbs). Debug hook window.__r19 (spawn()).
  Follow-up the same day (Luke): the hand's owner says "I think I found a raisin." in the still caption with her own face
  (heroSay takes a `who`), then he answers; HAUL_TIME 2.3 so both fit. CREATURES STAND OUT: world.ts standOut() draws each
  one bigger (BIG table, growing from the feet on a seat), puts a red glow sprite behind it and moves it to the hero layer;
  Hazard.big / .lift feed the hit boxes (main.ts hazY). THE BRICK MONSTER replaces the brick zombie (lost.ts
  makeBrickMonster: a dozen bricks, chomping hinged jaw, eye bricks, horns, claws; still kind 'brick'). tools/solo19/foes.cjs.

### Round 19, the root story and the ten hassles (Luke 2026-12-04)

Luke's own words: Dad is "escaping the prison of family life ... He's not even looking for the remote anymore", and
"the hassles of everyday life are the enemies". So the old creatures are gone from Couch World and ten hassles take
their place (`src/life.ts`, `LIFE` table): lone sock, honey-do list, the bill, the WORK phone, garbage night, the
vacuum hose, the alarm clock, the chirping smoke detector, the dishes, the check engine light. A new one arrives every
couple of floors (`from`, in world units). Seat ones walk or hop, air ones float, the vacuum hangs from above. They are
hazard kind `life` with `h.life` naming which. The music is off in Couch World (`audio.ts NO_MUSIC`): "we need to calm
the scene and we want the sfx to pop". Pictures: `tools/solo19/life.cjs`; close-ups `window.lifeAll()` in the viewer.
Not in the game: dog's ball and RC car (maybes), permission slip (axed), the toy monsters in `src/toys.ts`.

### Round 20, Dad's way in and out of the couch (Luke 2026-12-04)
- Luke: "Dad just quickly and clunkily jumps in and out. I think he should reach his hand in, say something, then his head,
  say something again, then his legs are only sticking out and he says something else then finally all the way in. The girls
  say something funny. The first time he's in the game we should do a little scene ... where am I then he starts jumping."
- `src/entry.ts`: the poses (kneel, reach, headin, legs, gone; under, canup, headup, stand) and the scripts (ENTRY_FULL the
  first time, `entryQuick(n)` about three seconds with one rotating line after that, EXIT, FIRST_INSIDE). Poses are written
  from Dad's measured sizes (DAD). (First pass had his can arm pointing at the ceiling; gone, see the rework below.)
- `main.ts` ACT / actStart / actStep runs a script (move to a pose, a line, a pause); a tap hurries the line that is up.
  entryStep replaces the old dive for Dad; outroStep runs EXIT for Dad after a fall, then the old landing (jolt, talk, ticket).
  The girls sit and watch. (First pass zoomed in on Dad's end; Luke: "lose the zoom", so the camera stays put.)
- `cast.ts`: `ov` / `ovW` (a hand-set pose over everything else) and `tip`.
- First time inside: `firstInside` -> the launch drops him in sat, then a rest-stop style scene (pitStart first=true).
- Save: `cw.entry.v1` counts entries (0 = the long version and the first-inside scene). `?entrylong` and `?firstin` force them.
- Story fixes: Lulu kneels ON the cushion to look down the back (intro_family.ts KNEEL, knees measured onto the seat); the
  remote now lies on top of the couch back and drops down the face of the back cushion (it went through Mom's hand).
- Rework after Luke's look (2026-12-04): "he goes through the couch instead of behind the cushion. I'd like him to kind of
  slip between the back of the cushion and the face of the backrest. That goes for in and out and anybody else fishing
  around in there." -> main.ts GAP / gapSet(k): Dad's back cushion (`back_0`) tips back and a dark slot opens behind the seat
  cushion; every pose has `gap` 0..1 and goes in and out through that slot (DAD.EZ). Anyone else who goes in must use gapSet too.
- No zoom. Pop: canPark() stands it on the couch arm for the whole act, canBack() puts it in his hand when he sits (no more
  odd can hold or twisted armpit). He turns AWAY from Iris (YAW = -PI). Feet: Foot x negative so the toes point at the room.
- "Holes in his pants": his bare legs (Dad_skin) inside the jeans poked through when he folds over. Thinner near the hip
  (cast.ts slimUnderSleeves) and not drawn at all during the act unless he is in the beach outfit (main.ts legSkin).
- "Bouncing on his head in the game": the animation mixer remembers how a bone stood when a clip started and blends back to
  it, and his hips were upside down at that moment. cast.ts ovRest() puts held bones back to rest before any clip starts and
  when the pose is let go. tools/solo20/after.cjs prints his hips in the climb (must be 0,0,0).
- Tools: `tools/solo20` pose.cjs (hold one pose, four cameras), entry.cjs, exit.cjs, intro.cjs. They stub the renderer while
  fast-forwarding, so a whole strip takes about a minute.
- Third pass (Luke 2026-12-04: "his feet are still backwards when his torso is in there. can you make his bum a little more
  round when he's digging in the couch, looks like two triangles right now. also he can't appear to be floating when he turns
  around and jumps in the couch. when he comes out of the couch lets have his head only appear first with the side eye then he
  jumps fully out and lands on the couch. nice and smooth with a bit of a realistic bounce, no weird floaty stuff."):
  - Feet: in `legs` / `gone` his back is to the room (yaw 2*YAW): back pockets, heels and soles to the camera. Bent double he
    can only go in with his front to the room, so there is a pose `over` (legs straight up, front to the room) and from there he
    turns half a turn on the spot down the hole. Never lerp straight from a kneeling pose to `legs`: half way he lies sideways
    across the cushion with his head in Iris's lap.
  - Turn: pose `turn` (sat on his heels side on) then `kneel`; no hop, he never leaves the cushion.
  - Bum: main.ts bumSet / BUM_AT / BUM_R, two denim-coloured balls on his Hips bone, grown by the pose's `bum` (reach, headin 1,
    over 0.6). Their colour is the commonest vertex colour of Dad_shorts (his clothes are vertex coloured, no texture).
  - Out: EXIT = wait, `peek` (head only, `eye: 1`), a second, `{ leap: 1 }`: a ballistic throw (G 17) up out of the slot and
    forward into the sit, knees tucked (`tuck`, elbows in: arms out wide made him a glider), top of the throw just high enough for
    his soles to clear the cushion. Then outroStep's landing: the cushion gives 0.14 m and rings down (exp(-5.5 t) sin(12 t)).
  - Side eye: cast.ts eyeSide slides both eye bones 0.36 of the gap between them, and because his face is round the eye going
    toward his nose comes forward (it sank into his face) and the other goes back.
  - His pop looked like it floated above the couch arm on the way out: the per-frame can scale (round 18) ran while it was parked
    on the arm and shrank it about its handle. It is skipped while parked (CANP.parent).
  - Tools: `tools/couch-round/lib.cjs` env GPU=1 uses the real graphics card (and on Windows the installed Chrome); pictures go
    to the system temp folder (`tools/solo20/util.cjs`), the strips are made with sharp (no ImageMagick needed). entry.cjs /
    exit.cjs take CROP, COLS, CELL; pose.cjs takes CAM (one close camera) and BUM. The long entry strip: 14 s with the GPU on
    Luke's PC, 80 s with software GL on the same PC.

### Round 21, calm hassles, the pause card try-outs (Luke 2026-12-04)
- SPAWNING (Luke: "like doodle jump where there's like 30-40 jumps before you see an enemy then it starts ramping up", "dont spawn
  the same hassle close together"): world.ts counts rows of seats (`rows`, `nextHz`, `hzN`, `recent`). The first hassle is due on
  row 30 to 40 (about 220 to 265 m), the next about 13 rows on, closing to about 5 rows after a dozen. life.ts pickLife(h, avoid, r)
  never sends one of the last two kinds. tools/solo21/spawn.cjs prints the list for three seeds.
- THEY MOVE ONLY A LITTLE: walkers keep within half a metre of the middle of their seat; floaters keep to a home spot (Hazard.home)
  and drift 0.7 side to side or 0.45 up and down, never across the screen.
- THE VACUUM sits on a seat now (mode 'sit'): canister, a hose arm (parts.arm) with the floor head on the end, swinging over the top
  like a wiper. Stomping any part from above still flattens it.
- COLLIDERS follow the shape: life.ts shapeOf() slices each model into six bands as wide as the meshes really are there (marks drawn
  around it are left out: buzz arcs, stink lines, flies, dust, halo), lifeBoxes(h) gives them in world units plus squares along the
  vacuum's arm; main.ts lifeTouch() tests them against Dad's body. `?boxes` draws them, `?god` turns hits off (test pictures).
  tools/solo21/crops.cjs makes the sheet.
- FLIGHTS: while B.rush > 0 (kite, paper plane, the hand) hassles are skipped altogether. Springs are not flights.
- THE HAND: while it has him, steering does nothing (it used to drag the hand about).
- CHEESE BALL: the upward kick on eating it is gone (Luke: "sometimes i get a bounce off the cheeseball").
- DIALOGUE: a tap is the next line. After a fall banterSkip() shows the next line at once (ticket after the last); in Dad's way in,
  actTap ends the line and runs the moves 2.5 times faster until the next line; the story's pauses are cut to 0.3 s after a tap.
- SIGHTS are never announced or listed (no pop, no ticket row, not in the Scrapbook). Still saved in sights.v1.
- WIND: audio.gust(), a whoosh as long as the gust (three options on the sound board).
- THE SOUND BOARD IS IN THE GAME: audio.ts SFX (every sound from the round 19 board with all its options, plus Wind). The game plays
  through audio.sfx(id), so a pad on the pause card and the sound in the climb are the same code. Picks saved in `sfxpicks.v1`.
  The silent keep-alive file is now made at the audio rate (it was 8,000 Hz, which can dull all sound on an iPhone).
- TEN JUMP FEELS on the pause card (main.ts FEELS, save `feel.v1`, `?feel=id`): each is a tilt curve plus steer, grip, tempo and
  bounce. Tempo runs the up and down faster or slower in time without changing any height, so the climb is never out of reach.
  "Like now" is round 18's Lulu feel. New tilt curve `doodle`.
- PHONE VS DESKTOP (Luke: on phone "he looks like he's leaning back"): same code and camera. A held key is full speed, so he leaned
  17 degrees into his travel; a phone leaned 5 degrees was a sixth of that, so he stood bolt upright. On tilt his body lean now
  follows the phone's lean (main.ts leanV). tools/solo21/lean.cjs makes the side by side.
- Tools: tools/solo21 (crops, boxes, spawn, lean, pause, talk). Debug hook window.__r21.

### The boss fight (Luke 2026-12-05)
Luke: "every 1000 meters you reach a new Hassle ... one big platform stretching the full distance of the screen ... you lose your
bounce and youre just running along the screen ... tap is now jump and whatever weapon you have you can use. health bars for both
... music qued. the first boss will be maybe 10 hits ... if you die start over, if you win a celebration and keep going. now you
start at that level until you exit the game." One boss so far.
- WHERE: `BOSS_MARKS` in main.ts (1000 m). `?boss` is the link straight to it (one tap, then Dad starts 24 m under it, and AGAIN
  comes back there). `?bossm=60` puts it at 60 m in a normal climb.
- THE BOSS is `src/boss.ts`: THE HONEY-DO LIST, the list off the fridge with a pen. Ten chores (`CHORES`), one ticked off per hit.
  Moves: sticky notes thrown at marked spots, a red line ruled along the floor (jump it), a slam that leaves it stuck and dizzy
  (the opening), and coming down to gloat (also an opening). It is out of reach while it hovers. Three ticks an opening at most.
  At five left: PAGE TWO (quicker, five notes, two lines). All its words are in the lists at the top of the file.
- DAD in the fight is main.ts (`bossBegin`, `bossStep`, `bossTap`, `bossWon`, `bossLost`). No bounce: he runs (keys, tilt or drag)
  and a tap on the ground is a jump; a tap in the air is his usual move (kick, or the football with that outfit). Coming down on
  its head counts too. Five health; a hit makes him safe for 1.3 s. There is no run animation in his model, so the run is a leg
  cycle laid over his idle (`BF.legs`) and he is tipped forward with `tip`.
- THE CUSHION: `arena` (made by `bossArm` at the start of a climb). `bossClear` keeps seats, hassles and pennies away from it and
  makes sure there is a plain seat 2.3 under it. The camera stops there. Coming down onto it starts the fight.
- WIN: paper burst, LIST DONE card, 25 pennies, lines from Dad and Mom, then a big bounce; seats are put in up to the couch's own;
  the cushion stays as a trampoline. `bossCp` = climbs start there until the page is closed (not saved). LOSE: the usual ticket.
- SOUND: audio.ts `BOSS_TUNES` (three, picked as the sound "Boss music"), `startBoss` / `stopBoss` on the music bus (the Music
  switch still turns it off), and 14 sounds in `SFX` under the Studio shelf "Boss fight".
- Tools: tools/boss (fight.cjs the whole fight in pictures, LOSE=1 to lose; climb.cjs the walk up to it, the new start, AGAIN;
  stance.cjs close-ups of Dad). Debug hook window.__boss (`begin()`, `hit(n)`).

### The road to the first boss (Luke 2026-12-05)
0 to 250 m no hassles. 250 to 500 hassles. 500 to 750 hassles and wind. 750 to 1000 the storm: wind, rain, thunder, no hassles,
and lightning. A bright strip crackles for about a second where the bolt will land; still in it when it lands and the climb is over.
Then the boss at 1000 m. Nothing is saved before the first boss is beaten: no restart from the 500 m nap and no elevator stops.
Beating it is kept for good (`cw.boss.v1`): climbs then start at 1000 m, and the start button on the home screen switches to the bottom.
Marks are in `src/meta.ts` (`CALM_TO`, `STORM_FROM`, `BOSS_AT`). The storm is in `src/main.ts` (search `STORM`). Sounds: Studio shelf "Storm".
Test: `GPU=1 PORT=5185 node tools/boss/storm.cjs` (`ZAP=1`, `FROM=`, `CALM=`); `?from=760` starts a climb at 760 m.

### Buttons and plaid shirts (Luke 2026-12-05)
"we lose everythign in the shop and the pennies too. buttons are the currency and for the first release 10 buttons buys you a
different color plaid shirt." The wallet is buttons, kept in `cw.buttons.v1` the moment one is picked up (`meta.buttonsAdd`). The old
penny payouts (kicks, goals, secrets, sights, Dad's ask, jars) pay nothing; `cw.pennies.v1` and `cw.shop.v1` are left alone and unread.
The Workshop is closed (`meta.UPGRADES` is empty, `upLevel` is 0): no springier cushions, magnet upgrade or elevator.
The shop is the Spotlight with four shirts for Dad (`spot.FITS`): Classic Red, Green, Blue, Yellow, 10 buttons each (`SHIRT_PRICE`).
No other outfits, extras or move picker; Dad's move is the kick. The first boss pays 5 buttons. Button drawing: `coins.ts buttonFace`.

### The second boss and the kick (Luke 2026-12-05)
"also do another boss for 2000 meters. it can be a totally different setup. the first boss earns you the kick."
- The kick is won from the first boss (`kickOwned()` in main.ts: a boss beaten, kept in `cw.boss.v1`). Before that a tap in a climb does
  nothing, and the Honey-Do List is beaten by jumping on it: its slam leaves it lying flat on the cushion for about three seconds.
- THE BIG CHEESE at 2000 m (`src/boss2.ts` the fight, `src/cheese.ts` the body; same outside shape as `BossFight`). Luke turned down a
  vacuum, a remote and a truck first, then asked for "a stinky block of cheese ... he's been down there for a long time". The smell is the
  fight: a green cloud round him that Dad cannot stand in (cough, shoved out, a heart if he stays); the SNIFF sucks it all in and leaves
  the cushion clear for about 2.7 s (run in and kick, two kicks at most); the BURP blows Dad back. Between sniffs: flies that hang over Dad
  then dive (kick them or step aside), and a string of cheese that sticks to him and reels him in (any kick snaps it, a jump dodges it).
  Every kick knocks a chunk off: he shrinks, that is his health. 8 kicks, then a mouse carries the last cube away.
- Its sounds are on the Studio's "Boss fight" shelf (ids starting `chz`); its music is the next boss tune along from the one picked.
- `src/truck.ts` (a 1980 pickup) is left over from the try before and is not used.
