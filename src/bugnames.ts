// WHAT THE BUGS ARE CALLED (Luke 2026-12-13 picked option C): every kind has a big printed name, the kind a field guide or a
// trading card would use, and Dad's own pet name scribbled in pen under it ("Crystal Firebug. (Lou.)"). The first time Dad
// meets a kind he names it out loud with one deadpan line. Kid/Mom lines and other game text use the printed (or plain)
// name, never the first name alone. The special ones are known by Dad's names (Bert, Gail, Rod, Gus).
// ONE TABLE: a new bug goes here under its CRIT key (road.ts), with all three.
export interface BugName { epic: string; pet: string; meet: string }
export const NAMES: Record<string, BugName> = {
  grub: { epic: 'Grinning Goo Grub', pet: 'Doug', meet: 'That one’s a Doug. Big smile. No thoughts.' },
  moth: { epic: 'Windwalker Moth', pet: 'Linda', meet: 'She’s a Linda. You can just tell.' },
  fuzz: { epic: 'Scowling Lava Beetle', pet: 'Gary', meet: 'That one’s a Gary. Look at him.' },
  beetle: { epic: 'Cross-Eyed Jade Beetle', pet: 'Stan', meet: 'Stan. That’s a Stan.' },
  puff: { epic: 'Pink Puff Bomber', pet: 'Pam', meet: 'We’ll call her Pam. She’s holding it in.' },
  spike: { epic: 'Crimson Spike Punk', pet: 'Rick', meet: 'That’s a Rick. Don’t make eye contact.' },
  bean: { epic: 'Drowsy Bean Weevil', pet: 'Walt', meet: 'That’s Walt. Walt’s tired.' },
  tick: { epic: 'Jittery Rust Tick', pet: 'Gord', meet: 'Twitchy one. That’s a Gord.' },
  skeeter: { epic: 'Bottomless Swamp Skeeter', pet: 'Dwayne', meet: 'That one’s a Dwayne. He’s hungry.' },
  firefly: { epic: 'Crystal Firebug', pet: 'Lou', meet: 'Ooh. That’s a Lou. Fancy.' },
  stink: { epic: 'Stink-Eye Shield Bug', pet: 'Earl', meet: 'That’s Earl. Earl smells.' },
  dot: { epic: 'Royal Seven-Spot', pet: 'Dot', meet: 'That’s a Dot. The kids’ll want to keep her.' },
  fly3: { epic: 'Thousand-Eye Housefly', pet: 'Barry', meet: 'Every eye on me. Hi, Barry.' },
  aphid: { epic: 'Fretful Leaf Aphid', pet: 'Sue', meet: 'That’s a Sue. She’s worried.' },
  honey: { epic: 'Honey Barrel Ant', pet: 'Bev', meet: 'Look at Bev. Full of honey.' },
  maggot: { epic: 'Legless Wonder Maggot', pet: 'Kyle', meet: 'No legs. That’s a Kyle.' },
  june: { epic: 'Summer Sun Beetle', pet: 'June', meet: 'That one’s a June. In December.' },
  cricket: { epic: 'Dusty Trail Cricket', pet: 'Clint', meet: 'Squinty fella. That’s a Clint.' },
  roach: { epic: 'Unkillable Alley Roach', pet: 'Ray', meet: 'Ugh. That’s a Ray.' },
  batbug: { epic: 'Midnight Bat Bug', pet: 'Vlad', meet: 'Red eyes. He’s a Vlad.' },
  angler: { epic: 'Lantern Lure Creeper', pet: 'Marlene', meet: 'That’s Marlene. Don’t follow the light.' },
  pillbug: { epic: 'Armoured Roll-Up Bug', pet: 'Phil', meet: 'Shy one. That’s a Phil.' },
  molecricket: { epic: 'Iron-Claw Mole Cricket', pet: 'Dale', meet: 'Little miner. That’s a Dale.' },
  porc: { epic: 'Quill-Back Porcupine Bug', pet: 'Gus', meet: 'Quills. We’ll call him Gus.' },
  thorn: { epic: 'Thorn-Crowned Hopper', pet: 'Trent', meet: 'Thinks he’s cool. That’s a Trent.' },
  jack: { epic: 'Jackhammer Weevil', pet: 'Bert', meet: 'That’s Bert. Bert brought tools.' },
  zap: { epic: 'Crackling Volt Beetle', pet: 'Rod', meet: 'Sparky. That’s a Rod.' },
  storm: { epic: 'Thunderhead Storm Spider', pet: 'Gail', meet: 'Here comes Gail.' },
  hopper: { epic: 'Lumpy-Headed Treehopper', pet: 'Norm', meet: 'That’s a Norm. Don’t mention the head.' },
  stalk: { epic: 'Periscope Stalk-Eye Fly', pet: 'Lyle', meet: 'Eyes on sticks. That’s a Lyle.' },
  devil: { epic: 'Grinning Horned Devil', pet: 'Rocco', meet: 'Horns. That’s a Rocco.' },
  peanut: { epic: 'Peanut-Headed Lanternfly', pet: 'Wade', meet: 'Peanut head. He’s a Wade.' },
  herc: { epic: 'Titan Rhino Beetle', pet: 'Hank', meet: 'Big boy. That’s a Hank.' },
  rosy: { epic: 'Sherbet Maple Moth', pet: 'Rosie', meet: 'Pink and fluffy. She’s a Rosie.' },
  leaf: { epic: 'Walking Leaf Bug', pet: 'Cliff', meet: 'That leaf’s a Cliff.' },
};
