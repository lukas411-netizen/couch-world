# Couch World: handoff for the new project

Written 2026-12-02 when Couch World moved out of the "Bob Mobile Game" project into its own project.
Everything a new Claude thread needs is in this file and this repository. You should not have to ask Luke
anything that is answered here.

## What the game is

Couch World is a vertical climber (a "jumper") for tablets first, phones too. A family picks up a free couch from
the curb (cardboard sign "FREE / please"). At home it hums, Dad's TV remote slides down the back, and Dad says
"somebody go and get it. I'm comfortable." Whoever you pick dives head first down the back of the couch, shrinks, and
climbs back up through 27 named floors of couch insides to the way out at 10,000 m. Falling spits you back out onto
the couch in the living room, where the family reacts. Finds go into a Lost and Found box and fill "jars" that change
the family's looks and the living room. Pennies are rare and buy upgrades in the Spotlight (the living room as a
workshop).

Luke's goal (2026-12-01): ship Couch World FIRST as its own app, before the bigger house game ("The Thirteenth Hour"),
polished enough to publish within days. 2026-12-02 he asked to "make it incredible, the best vertical jumper of all
time", as many rounds as needed.

## Where things are

| What | Where |
|---|---|
| Source (the only copy that matters now) | GitHub `lukas411-netizen/couch-world` (public), branch `main` |
| Test link (new) | https://lukas411-netizen.github.io/couch-world/ (every push to `main` rebuilds the `gh-pages` branch, which GitHub serves; never edit `gh-pages` by hand) |
| Old test link (kept working, frozen) | https://lukas411-netizen.github.io/up-to-no-good/couch-solo/ (repo up-to-no-good, commit 1b0c35f) |
| Build steps and code map | `README.md`, then `README_SOLO.md` (every round's code, save names, debug hooks) |
| Family models (Mom, Dad, girls, George, the 70s couch) | `public/cast/*.glb`; how Mom and Dad were made: `art/family/README.md`, the Art Studio code in `art/studio/` |
| Icon drawing | `store/icon.svg`, `store/icon-1024.png` |
| Test scripts per round | `tools/solo3` ... `tools/solo12` |
| Plan doc for the standalone (Claude's picks, never formally approved) | https://claude.ai/artifact/QjjDcuiPdBbzruJaP9Qxo6 |
| Store kit for the house game (Luke's to-do list, costs, forms) | https://claude.ai/artifact/7Ea5TvqFVdm63WwAUCHT1p |
| Release and marketing plan (house game, but the accounts are shared) | https://claude.ai/artifact/V8t91ts4Eh8XfV4uAgYqDh |

The old project's shared folder (`/mnt/project-files/couch-solo` in "Bob Mobile Game") still has round pictures
(`shots/`) but is not reachable from the new project. Work from this repository.

How to ship a change: edit, `VITE_SOLO=1 npm run build`, test (see below), push to `main`, wait for the "Test link"
workflow to go green, then open the test link yourself before telling Luke. Do NOT push to `up-to-no-good` any more
for Couch World standalone; that repo is the house game's site.

## Where each round stands (all on the test link)

Every round below is built and on the test link. Luke has played some of it and commented only where noted.

1. Step 1 (12-01): split from the house game, own saves (`cw.` prefix), finds go to the Lost and Found box.
2. Round 2: the whole family plays, title is the family on the rust 70s couch, story opening, floors with goals.
3. Round 3: new fork, higher diagonal launches with a flail, background pushed back (nothing in the background may
   share a shape or colour with a pickup or a seat).
4. Round 4: 7 new platforms (bubble wrap, rubber band, recliner footrest, slipper, battery, spinning quarter,
   zipper), the way out, best-height ribbon, Dad's wobble. Luke: "yes!" to the list.
5. Round 5 (Luke: "Build it as written"): 13 find jars, penny upgrades, the Elevator, 20 stages of 500 m to 10,000 m,
   27 floors, Dad's daily ask.
6. Round 6: Dad's hand comes down and hauls you up, Channel 13, today's couch (daily climb), goal chip, hit feel.
7. Round 7: each floor its own look, a fall spits you back onto the couch, George drops in for a visit, music builds.
8. Round 8: family thrown off the couch when you land, one landmark per floor, light on the last floor, share picture,
   wordless first-climb teaching. Luke: the hand came too often and dropped you over nothing: FIXED (first hand at
   240 to 320 m, then every 900 to 1,300 m, always lets go over a solid seat).
9. Round 9: fresh-seat runs, fingertip save, never stranded, your-best tag, ticket "just 2 m to ...", sights, 13 secrets.
10. Round 10: difficulty measured with a bot, close calls, last-time chalk line, Dad wobbles every way (Luke asked:
    "laughing at him not with him").
11. Round 11: the Spotlight room (16 outfits, 7 extras, upgrades on Dad's TV tray), pennies made rare (about 1 per
    20 m), calmer pace, 40 after-climb banter scenes plus 15 idle ones, Dad sometimes flops on his back.
    Luke: "Dad's funny now" (leave him alone).
12. Round 12: pillow save removed entirely (Luke's ask). Tilt steering reworked: the feel "Both" (steady near level,
    fast on a big lean) is the DEFAULT (Luke liked steady for small moves and fast for long jumps, "can we have both").

WAITING ON LUKE'S LOOK: his verdict on the "Both" tilt feel (if he likes it, drop the tilt row from the pause card),
and anything he has not commented on from rounds 5 to 11 (Spotlight, banter, rare pennies, pace).

Known weak spots (Claude's list): nothing checked on a real tablet or phone yet (hit-stop, Channel 13 filter, wall
brightness on dark floors, landmark cost on a Fire tablet, the share sheet); speech bubbles have no tail; the calendar
sits in front of bubbles; Dad's TV tray sits in front of Mom on the couch; Lulu keeps bouncing behind the Spotlight
star; old test saves still hold big penny jars from before round 11.

## The family (cast and decisions)

- Playable: IRIS (older girl, Keira's look: straight dark brown hair, serious, studious; spin kick, the baseline),
  LULU (younger girl, Mila's look: blonde wavy hair, playful clown, gymnast; somersault kick, quicker sideways),
  MOM (twirl, floats down, wide reach; unlocks at 230 m best), DAD (cannonball: heavy, slow to steer, big bounce,
  tap drops and flattens; unlocks when his remote is in the box, a sure find from 300 m).
- The store game uses the made-up names Iris and Lulu, not the real girls' names (Luke's call 2026-12-01).
  Mom and Dad are just Mom and Dad.
- GEORGE the pug is NOT playable (Luke 2026-12-01). He naps on the couch arm, drops into climbs for a visit, and must
  stay index 2 in `kids[]` (never reorder it).
- Dad: beard, trucker hat, red check shirt, sunk in the couch, holds a CAN OF POP (never beer: Luke's call, keeps the
  age rating low). Most tormented, clumsy, dazed, tired from work, lets the kids have their way.
- Mom: brunette, mustard dress, proper, elegant, old fashioned, blissfully happy.
- Pillow save: REMOVED (Luke 2026-12-02). Do not bring it back.
- Tilt: "Both" is the default (save `tiltfeel.v2`).
- It stays a vertical climber, no sideways scroller. The music is right; changes to it stay slight.
- Photos of the real family (IMG_1803, IMG_6735 in the old project) are reference only. They never go into a repo,
  a test link, or anywhere outside.

## Luke's standing rules (apply to every round)

- Luke runs a heavy equipment contracting business (road building, highway maintenance, brushing, forestry). He is
  not a coder: Claude makes every technical call and writes all the code; Luke approves looks. Plain words.
- He works mostly from his iPhone (use Safari-friendly links), sometimes a desktop. Keira plays on a laptop
  touchscreen, Mila on a Fire tablet: TOUCH FIRST, tablets first.
- LOOK at every picture before sending it: people sitting ON seats, feet on floors, nothing floating, sunk, clipping or
  the wrong size. Take a close-up as well as the game camera, and name the faults you see first.
- Every message about a fix or change includes the try-it link.
- Test every change before it goes on the link; capture phone and tablet size frames to judge visuals.
- FEWER WORDS: young kids play. Status as pictures; words only for dialogue and short labels.
- One tap does the thing. No confirm dialogs.
- Tasteful, not cheap or childish. No rainbows, butterflies or balloons. Movement looks physical but faked.
- Free of anything in your face: no ads, no paying for progress, the game collects nothing, no outside analytics.
- Never rename or wipe a save key (all saves are `cw.<name>`; the list is in README_SOLO.md).
- Luke drops rough ideas; Claude decides do, axe or later, and says where each went.
- USAGE: Luke batches his notes into one list per round. After each round, close the thread and start the next round
  in a fresh thread with a short handoff (long threads cost a lot).

## 3D art: Meshy and Blender (still works here)

Luke picked this pipeline on 2026-11-29: Meshy (AI) makes a model's shape and paint, then Blender scripts finish it
(palette, size, origin, triangle budget). Blender runs in the cloud container as a Python module, no Mac needed:
`pip install bpy` (Blender 5.3, Python 3.13, about 430 MB). Render checks with Cycles on CPU (Workbench needs a GPU).

Recipes and scripts copied from the old project into `art/pipeline/`:
- `boat/README.md` (asset 1, the first full recipe) and `boat/tools/grade.py`: THE SHARED FINISH for every AI texture.
  It pulls each colour the AI painted onto the game palette, keeps the grain, shrinks to 1024. `look.py` renders any GLB
  from four sides.
- `furniture/` (asset 2, big furniture; `grade2.py` colour families) and `small/` (asset 3, 23 small things: queue
  runner `runq.py` with the prompts, `finish_small.py` weld, thin to ~2500 triangles, fit to size, grade, JPEG 512).
- The Art Studio for the family characters is separate: `art/studio/` and `art/family/` (code-built, not AI).

Meshy account: Luke pays for Meshy Pro (about US$20 a month, 1,100 credits a month, resets on the 29th; about 280
were left on 2026-11-30). Costs: preview 5 credits with ai_model `meshy-6-lite` (20 with `meshy-6`), refine 10. Max 10
jobs queued at once. The API key is NEVER typed into code or chat: it is a Network secret in the cloud environment for
host `api.meshy.ai`, and the proxy adds the key itself, so scripts call `https://api.meshy.ai/openapi/v1/...` with no
key (check: `GET /openapi/v1/balance`). The network must also allow `assets.meshy.ai` (downloads).
IF THE NEW PROJECT USES A DIFFERENT CLOUD ENVIRONMENT, Luke has to add that secret and those two hosts to it (Claude
can read the environment docs and give him the button). If the new project uses the same Default environment, it
already works.

Lessons: ask Meshy for the object alone; an AI mesh is one fused shell (fix by moving vertices, not deleting parts);
AI lamp shades and thin parts come out torn, rebuild them by script; a multi-material GLB loads as a Group, so find
the node by name.

LUKE'S TASTE FOR MODELS: clean, bright, stylised, smooth tidy shapes. NOT realistic, gritty, dirty or worn
(2026-11-30 he rejected the AI dog bed: "i dont want things looking like super realistic like a dirty dog bed i just
want them to look good"; he preferred the code-built navy velvet bed with gold piping). Show him pictures first; new
models go on the test link before anything else.

## Test method that works

Build, then `npx vite preview --port 4173` (so edits never reload a capture mid-run). Playwright and Chromium are in
the cloud container. For timed scenes use Playwright's clock (`page.clock.runFor`): software rendering runs the living
room about 10x slower than real time. Tilt needs `DeviceOrientationEvent.requestPermission` stubbed to 'granted'
(`tools/solo12/tilt.cjs`). `?all` unlocks everyone, `?nointro` skips the story, `?intro` forces it.

## Store steps only Luke can do

Nothing is uploaded to any store yet. The Capacitor app wrapper in the old project was made for the house game
(app id `com.thirteenthhour.game`); Couch World needs its OWN app id, icon and store listing. Do not create any store
record until Luke confirms the app id and the developer name, because Apple locks both at the first app record.

Open decisions for Luke:
1. Free or paid. Claude recommends FREE (no ads, nothing to buy).
2. Studio name (Claude's earlier pick: Dabbler Post Games; Luke floated "CouchWorld Studios"). Sell under his
   incorporated company with the studio as a registered BC trade name ($30 name request, then register as a DBA).
3. App id for Couch World (suggest `com.<studio>.couchworld`, decided once the studio name is set).

Steps only Luke can do, in order (costs as checked 2026-11-28, Luke is in British Columbia):
1. D-U-N-S number for his company (free, up to 30 days).
2. Pick and register the studio trade name.
3. A web address and one email (about $15 a year), for the privacy page.
4. Apple developer account as a company (US$99 a year); he can borrow his wife's Mac for the iOS build.
5. Google Play as an organization (US$25, needs a real Android 10+ phone for verification).
6. Amazon Appstore (free, tax interview).
7. Bank and tax forms in each store (GST/HST number, US W-8BEN-E).
8. Paste the signing secrets into GitHub (a Claude thread cannot set secrets).
9. Create the Apple app record and give the go for the first test upload.
10. Try it on the family's real devices.

Ratings found 2026-12-01: Apple counts any alcohol as 13+ (hence the pop can); cartoon violence infrequent is 9+.

## Public or private

This repository is public, because GitHub's free plan only gives a test link (GitHub Pages) to public repositories,
and the same game was already public at the old link. If Luke later makes Couch World paid or wants the code hidden,
make the repo private and either pay for GitHub Pro (about US$4 a month, keeps the link) or move the test link
elsewhere. The house game repo `up-to-no-good` is a separate, still-open question from the store kit.
