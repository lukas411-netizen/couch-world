# Adding a new level

Everything that belongs to one level lives in **`src/levelkit.ts`** (its kit). The game asks `kit(n)` and never checks
"is this level 1?". A level without a kit gets `BLANK`: plain couches, no storm, no minis, and only lines that fit anywhere,
so nothing from level 1 leaks in. Open `?level=N` and the console lists what the level still lacks (`missing(n)`).

## Checklist

1. **levels.ts**: name, boss name, `ready: true`.
2. **Kit** in `src/levelkit.ts`, every field filled in for this level:
   - `seats` (what Dad lands on; add the look in couch.ts `styled()` and board.ts)
   - `wall` (a `Pat` in looks.ts)
   - `hassles` = N, and give the new climb hassles `lv: N` in life.ts
   - `minis` (three, bottom to top; pictures in public/minis/<id>/, cut with art/pipeline/minis/flat)
   - `story` (level card) and `startLines` (Dad's first line)
   - `openLines` (Dad's early remarks about where he is: about THIS place, not couches)
   - `breakPoof` (what flies off a breaking seat and what he says)
   - `restLines` (his line at a rest stop)
   - `storm` (the level's one event: banner, Dad's lines, drops, what strikes, hit word)
   - `win` (Mom's two calls, Dad's nap line, his line when yanked out)
3. **Boss**: the fight file, wired in main.ts where `LV.boss` picks the fight; the boss's last lines.
4. **Pictures first**: Luke picks from options before anything is built in.
5. **Play it from the bottom** with `?level=N` to the boss and read every line out loud: does it fit this level?
   Things to look at: the level card, first line, seats breaking, the storm, minis, rest stop, boss, win nap.
6. Console on `?level=N` says nothing is missing.
7. Test link, then a try-it link to Luke.

Shared on purpose (fits every level): living-room banter, Mom's hand ("I found a raisin"), dream lines after a fall,
finds lost in the couch, buttons and cheese puffs.
