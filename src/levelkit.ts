// THE LEVEL KIT (Luke 2026-12-08): "we should set up level development so we dont have to fix the same bugs everytime we do a
// level. for example the comments should be different ... right now im playing level 2 and dads saying 'every couch i ever sat
// on, they're all in here', doesnt make sense since its cheese and crackers. not only that but anything else that might need to
// change in a level".
//
// EVERYTHING THAT BELONGS TO ONE LEVEL LIVES HERE, in that level's kit. The game asks kit(n) and never checks "is this level 1?".
// A level with no kit of its own gets BLANK: plain seats and walls, no storm, no minis, and only lines that fit anywhere, so
// nothing from level 1 leaks into it. missing(n) lists what a level still lacks (the game prints it in the console on ?level=N).
//
// ADDING A LEVEL: see docs/new-level.md (the checklist). In short: levels.ts (name, boss, ready), a kit below, its pictures
// (seats, wall, hassles, minis, boss), and play it from the bottom with ?level=N looking for anything that isn't its own.
import type { Pat } from './looks';
import type { MiniId } from './minis';

export interface StormKit {
  /** the banner when it starts, and Dad's two lines: as it starts, and a few seconds later */
  banner: string; startLines: string[]; laterLines: string[];
  /** the drops: colour, and true = they float up (bubbles) instead of falling */
  rain: number; rise: boolean;
  /** the strike that is called on where Dad is: 'bolt' lightning, 'cork' a champagne cork */
  strike: 'bolt' | 'cork'; core: number; glow: number;
  /** the word when it gets him, and the room going dim (css colours) */
  hitWord: string; dim: string;
}
export interface LevelKit {
  n: number;
  /** what Dad climbs on: '' the little couches, 'cracker' level 2's crackers */
  seats: '' | 'cracker';
  /** the wall behind the climb: null = the couch's own walls (level 1) */
  wall: Pat | null;
  /** which climb hassles turn up (life.ts LIFE entries with this lv) */
  hassles: number;
  /** the three mini bosses, bottom to top, or null for none */
  minis: MiniId[] | null;
  /** the level card's line of story, and Dad's first line on the level */
  story: string; startLines: string[];
  /** Dad's early observations about where he is (two a climb, going round the list) */
  openLines: string[];
  /** a seat that breaks under him: what flies off and what he says */
  breakPoof: { colors: number[]; lines: string[] } | null;
  /** Dad's one line when he sits down at a rest stop (every 500 m). null = level 1's floor scenes and couch lines (banter.ts PIT) */
  restLines: string[] | null;
  /** true: the old floor names ("SOCK COUNTRY", "THE CRUMB LAYER"...) pop up as he climbs. Level 1's only */
  floorNames: boolean;
  /** level 2's fondue flood (src/flood.ts): how fast it rises at the bottom and top of the climb (world units a second), and
   *  Dad's lines when it starts and when it gets close. null = no flood */
  flood: { slow: number; fast: number; startLines: string[]; closeLines: string[] } | null;
  /** the one storm a level gets (wind, drops, strikes), or null */
  storm: StormKit | null;
  /** after the boss: Dad naps on the floor cushion, Mom calls down twice, yanks him out, he says his line */
  win: { mom1: string; mom2: string; dad: string; yank: string };
}

/** lines and endings that fit any level: what a level without its own gets */
const ANY_OPEN = ['Deeper than I thought.', "If I'm not back by supper, I live here now.", "Huh. Gravity's optional.", 'Still no remote.'];
const ANY_REST = ['Just resting my eyes.', "Nobody tell your mother I sat down.", "I'm not lost. I'm exploring.", "If anybody asks, I'm still climbing."];
const ANY_WIN = { mom1: 'Honey? Where did you go?', mom2: 'I can see your socks.', dad: 'I was resting my eyes.', yank: 'I can taste the elastic.' };

export const BLANK: LevelKit = {
  n: 0, seats: '', wall: null, hassles: 1, minis: null, story: '', startLines: [], openLines: ANY_OPEN, breakPoof: null, restLines: ANY_REST, floorNames: false, flood: null, storm: null, win: ANY_WIN,
};

const KITS: Record<number, LevelKit> = {
  // ---------------------------------------------------------------- LEVEL 1: FIVE MORE MINUTES (the little couches)
  1: {
    n: 1, seats: '', wall: null, hassles: 1, minis: ['hamper', 'can', 'rack'],
    story: 'Dad needs five minutes. The house has other plans.',
    startLines: ['Five minutes. Nobody will notice.', 'Five more minutes. Then the list.', "I'm not hiding. I'm resting somewhere else."],
    // Luke 2026-12-06 kept these nine of twelve drafts
    openLines: ['So this is where the remote goes.', "There's weather in here.", 'Smells like 1987.', 'Nobody vacuums down here. I respect that.',
      'Eleven years in this house. Never seen this room.', "Buttons. So that's where they all went.", "If I'm not back by supper, I live here now.",
      "Every couch I ever sat on. They're all in here.", "Huh. Gravity's optional."],
    breakPoof: { colors: [0xffffff, 0xf6efe2, 0xe8dfd0], lines: ['A puff of fluff!', 'Huh. Fluff.', 'That one was mended.'] },
    restLines: null, floorNames: true, flood: null,
    // ship plan C (Luke's v1 answers): wind = the furnace, rain = Dad's spilled pop, lightning warns and shows where it hits
    storm: { banner: 'THE FURNACE KICKED ON', startLines: ['Furnace kicked on. There goes forty bucks.', 'Who touched the thermostat?'],
      laterLines: ['Is that my pop?', 'That was a full pop.', 'Somebody knocked my pop over. I know who.'],
      rain: 0xf0c45a, rise: false, strike: 'bolt', core: 0xffffff, glow: 0xffe873, hitWord: 'ZAPPED!', dim: 'linear-gradient(#1c1008cc,#2a1a0caa 60%,#1c100888)' },
    win: { mom1: 'Honey? Page three.', mom2: 'I can see your socks.', dad: 'I was resting my eyes.', yank: 'I can taste the elastic.' },
  },
  // ---------------------------------------------------------------- LEVEL 2: CHEESE AND CRACKERS (the Christmas party tray)
  2: {
    n: 2, seats: 'cracker', wall: 'pine', hassles: 2, minis: ['olive', 'nib', 'pickle'],
    story: 'A party tray fell down the couch at Christmas, 1998. It never came back up.',
    startLines: ["Is that... a cheese plate? Somebody's party is down here.", 'Christmas party. I was never invited to this part.', 'So that is where the crackers went.'],
    openLines: ['A whole cheese plate. Nobody missed it.', 'Smells like Christmas, 1998.', 'These crackers are older than the kids.',
      'I remember this party. Barely.', "So that's where the toothpicks go.", 'Good crackers. Stale. But good.',
      "If anyone asks, I'm at a party.", 'Somebody brought a pickle tray. To Christmas.'],
    breakPoof: { colors: [0xf1d9a0, 0xd9a85a, 0xfff3d0], lines: ['Crumbs.', 'Stale.', 'That one was a saltine.'] },
    floorNames: false,
    restLines: ['Just resting my eyes.', 'Is this a crumb? Is this MY crumb?', 'Somebody left a toothpick. In me.', 'Nobody tell your mother I sat down.',
      "I'm not lost. I'm at a party.", 'This cracker has seen things.', 'Pass the dip. No. Nobody pass anything.', 'Most exercise I\'ve had since the wedding.'],
    // Luke 2026-12-09 picked the Fondue Flood as level 2's own way to play: hot cheese rising from below, race it up
    flood: { slow: 1.3, fast: 2.6,
      startLines: ['Is that... fondue? Coming UP?', 'Somebody left the fondue on.', "That's not a hot tub."],
      closeLines: ['Hot. Hot. HOT.', 'My socks are melting.', 'Not the good socks.', 'I can feel it in my heels.', 'Up. Up up up.'] },
    // Luke's v1 answers: "No wind/rain: something else that fits the scene". The party's bubbly: fizz floats up through the
    // cushions and corks come down where the sign says
    storm: null,   // the flood is this level's event; the bubbly (BUBBLY below) was too much with it. Put BUBBLY back here to bring it back
    win: { mom1: 'Who ate the cheese plate?', mom2: 'I can see the crumbs, honey.', dad: 'It was already open.', yank: 'There is a cracker in my waistband.' },
  },
};

/** level 2's champagne storm, parked when the fondue flood came in (Luke 2026-12-09). Fizz rises, corks come down */
export const BUBBLY: StormKit = { banner: 'SOMEBODY POPPED THE BUBBLY', startLines: ['Somebody opened the bubbly.', 'Uncle Gary found the champagne.'],
      laterLines: ['Champagne. On the good couch.', 'That was a nineteen dollar bottle.', 'Watch the corks.'],
      rain: 0xfff1b0, rise: true, strike: 'cork', core: 0xf3e2b8, glow: 0xfff6cf, hitWord: 'CORKED!', dim: 'linear-gradient(#0c1a10cc,#14261aaa 60%,#0c1a1088)' };

export function kit(n: number): LevelKit { return KITS[n] ?? { ...BLANK, n }; }
/** what this level still lacks: anything it borrows from BLANK */
export function missing(n: number): string[] {
  const k = KITS[n]; if (!k) return ['the whole kit (src/levelkit.ts)'];
  const out: string[] = [];
  if (!k.seats && n !== 1) out.push('seats');
  if (!k.wall && n !== 1) out.push('wall');
  if (k.hassles !== n) out.push('climb hassles (life.ts lv)');
  if (!k.minis) out.push('minis');
  if (!k.story) out.push('story line');
  if (!k.startLines.length) out.push("Dad's first lines");
  if (k.openLines === ANY_OPEN) out.push("Dad's own observations");
  if (!k.breakPoof) out.push('breaking seat poof');
  if (!k.storm && !k.flood) out.push('storm / event');
  if (k.restLines === ANY_REST) out.push('rest stop lines');
  if (k.win === ANY_WIN) out.push('win lines');
  return out;
}
