// v1 (Luke 2026-12-06): the pug is gone, so his lines only play with ?pug
const NOPUG_OK = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('pug');
// Round 11 (Luke 2026-12-02): "let's work on that funny banter when we get back to the couch after a run. I want it to be a
// big part of the game. Dad's the most tormented. Mom is proper and elegant, kind of old fashioned. Dad is a bit clumsy,
// never really knows what's going on, kind of dazed and tired from work and 'the pop' but lets the kids have their way
// mostly." The girls are as they always were: Iris (the older one) serious and studious, books, animals, piano;
// Lulu (the younger one) the clown and the gymnast, handstands, never still.
//
// A scene is a few lines, one bubble each, said in turn on the couch. 'me' is whoever just climbed.
// {m} is the height of the climb, {find} the name of something brought back.

export type Who = 'dad' | 'mom' | 'iris' | 'lulu' | 'geo' | 'me';
export type Line = [Who, string];
export interface Scene { id: string; when: (c: Ctx) => boolean; lines: Line[]; /** Mom shuts her eyes for the scene */ eyes?: boolean }
export interface Ctx {
  me: 'dad' | 'mom' | 'iris' | 'lulu'; m: number; best: boolean; find: string; remote: boolean; daily: boolean;
  /** round 14: the climb before this one (0 = none), where this one and the last one ended, the best before this climb */
  last?: number; floor?: string; lastFloor?: string; top?: number;
}

const kid = (c: Ctx) => c.me === 'iris' || c.me === 'lulu';
const short = (c: Ctx) => c.m < 40, mid = (c: Ctx) => c.m >= 40 && c.m < 600, long = (c: Ctx) => c.m >= 600;

/** after a climb: the climber lands back on the couch and the family has something to say */
export const AFTER: Scene[] = [
  // ---- Dad went down the couch himself. He is never ready for it.
  { id: 'd-lint', when: (c) => c.me === 'dad', lines: [['mom', 'Welcome back, dear. You have lint in your beard.'], ['dad', "I've seen things."], ['lulu', 'Did you find the remote?'], ['dad', '...I found a raisin.']] },
  // Luke 2026-12-03 picked these from a list of 30 ("hilarious")
  { id: 'd-bunny', when: (c) => c.me === 'dad', lines: [['dad', 'I met a dust bunny.'], ['lulu', 'Was it nice?'], ['dad', 'It took my wallet.']] },
  { id: 'd-button', when: (c) => c.me === 'dad', lines: [['mom', "There's a button stuck to your forehead, dear."], ['dad', 'Leave it.'], ['dad', "We've been through a lot together."]] },
  { id: 'd-snacks', when: (c) => c.me === 'dad', lines: [['lulu', 'Can I go next?'], ['dad', 'Take snacks. And a flashlight.'], ['dad', 'And tell your mother I love her.'], ['mom', "I'm right here, dear."]] },
  { id: 'd-song', when: (c) => c.me === 'dad', lines: [['iris', 'You were screaming.'], ['dad', 'That was singing.'], ['iris', 'The whole time?'], ['dad', 'It was a long song.']] },
  { id: 'd-popcorn', when: (c) => c.me === 'dad', lines: [['lulu', 'Your hat is full of popcorn.'], ['dad', 'Is it buttered?'], ['lulu', 'Yes.'], ['dad', "That's supper."]] },
  { id: 'd-feet', when: (c) => c.me === 'dad', lines: [['mom', 'Feet off the couch, dear.'], ['dad', 'I was just INSIDE the couch.'], ['mom', 'Feet off anyway.']] },
  { id: 'd-bean', when: (c) => c.me === 'dad', lines: [['lulu', "What's in your pocket?"], ['dad', 'A lima bean.'], ['dad', "I'm keeping it."]] },
  { id: 'd-ate', when: (c) => c.me === 'dad', lines: [['mom', "Supper's ready, dear."], ['dad', 'I already ate.'], ['mom', 'What did you eat?'], ['dad', "Don't ask."]] },
  { id: 'd-hurt', when: (c) => c.me === 'dad', lines: [['lulu', 'Did it hurt?'], ['dad', 'Only my feelings.'], ['dad', 'And my everything else.']] },
  { id: 'd-holiday', when: (c) => c.me === 'dad', lines: [['dad', 'I need a holiday.'], ['mom', 'Where would you go?'], ['dad', 'Not the couch.'], ['dad', '...Maybe the couch.']] },
  { id: 'd-gummy', when: (c) => c.me === 'dad', lines: [['iris', 'Did you find anything good?'], ['dad', 'A gummy bear.'], ['iris', 'Can I have it?'], ['dad', "He's been through enough."]] },
  { id: 'd-plan', when: (c) => c.me === 'dad', lines: [['iris', 'Dad, you went in head first.'], ['dad', 'That was the plan.'], ['mom', 'It was not the plan.']] },
  { id: 'd-again', when: (c) => c.me === 'dad', lines: [['lulu', 'Again! Do it again!'], ['dad', 'Give me a minute.'], ['dad', 'Or a week.']] },
  { id: 'd-flat', when: (c) => c.me === 'dad', lines: [['mom', 'Your pop has gone flat, dear.'], ['dad', 'Everything has gone flat.']] },
  { id: 'd-springs', when: (c) => c.me === 'dad', lines: [['dad', 'Who put springs in there?'], ['iris', "It's a couch, Dad. Couches have springs."], ['dad', '...Huh.']] },
  { id: 'd-pulled', when: (c) => c.me === 'dad', lines: [['dad', 'I think I pulled something.'], ['mom', 'You pulled the cushion off, dear.'], ['dad', 'That too.']] },
  { id: 'd-short', when: (c) => c.me === 'dad' && short(c), lines: [['iris', 'That was {m} metres.'], ['dad', 'Felt like more.'], ['lulu', 'It was not more.']] },
  // Luke 2026-12-04: "we need a new line instead of ... up... just up. lets keep the Where have you been." He picked these two
  // from ten ("haha i love ... lets use them both"); the picker takes them in turns.
  { id: 'd-long', when: (c) => c.me === 'dad' && long(c), lines: [['mom', 'Where have you been?'], ['dad', "Deep. There's a whole economy down there."]] },
  { id: 'd-long2', when: (c) => c.me === 'dad' && long(c), lines: [['mom', 'Where have you been?'], ['dad', 'I was gone five minutes.'], ['iris', "It's Tuesday."]] },
  { id: 'd-best', when: (c) => c.me === 'dad' && c.best, lines: [['lulu', 'DAD! That is your best ever!'], ['dad', 'Is it?'], ['dad', 'Write it down. Nobody will believe me.']] },
  { id: 'd-work', when: (c) => c.me === 'dad', lines: [['dad', 'I worked all day for this.'], ['mom', 'You worked all day so you could fall into a couch?'], ['dad', 'Apparently.']] },
  { id: 'd-dog', when: (c) => c.me === 'dad' && NOPUG_OK(), lines: [['geo', 'Woof.'], ['dad', "Don't you start."]] },

  // ---- Mom went down. A lady does not tumble.
  { id: 'm-undignified', when: (c) => c.me === 'mom', lines: [['mom', 'Well. That was undignified.'], ['dad', 'You looked great, hon.'], ['mom', 'My hair, dear. Look at my hair.']] },
  { id: 'm-float', when: (c) => c.me === 'mom', lines: [['lulu', 'Mom! You were flying!'], ['mom', 'A lady does not fly, darling.'], ['mom', 'She floats.']] },
  { id: 'm-dust', when: (c) => c.me === 'mom', lines: [['dad', 'How was it down there?'], ['mom', 'Dusty. Somebody ought to vacuum.'], ['dad', '...Somebody ought to.']] },
  { id: 'm-1974', when: (c) => c.me === 'mom', lines: [['mom', 'There are crumbs down there older than your father.'], ['iris', "That's not possible."], ['mom', 'And yet, darling.']] },
  { id: 'm-shoes', when: (c) => c.me === 'mom', lines: [['mom', 'I have lost a shoe.'], ['dad', 'You have both shoes on.'], ['mom', 'Then somebody else has lost a shoe.']] },
  { id: 'm-best', when: (c) => c.me === 'mom' && c.best, lines: [['iris', 'Mom, that was {m} metres.'], ['mom', 'Was it? How very nice.'], ['dad', 'She is better at this than me.'], ['mom', 'Everybody is, dear.']] },

  // ---- one of the girls went down
  { id: 'k-back', when: (c) => kid(c) && short(c), lines: [['dad', 'Back already?'], ['me', 'The couch spat me out.'], ['dad', 'It does that.']] },
  { id: 'k-remote', when: (c) => kid(c) && !c.remote, lines: [['dad', 'Any sign of the remote?'], ['me', 'No.'], ['dad', '...Could you look harder?'], ['mom', 'Let the child breathe, dear.']] },
  { id: 'k-tea', when: (c) => kid(c) && long(c), lines: [['mom', 'You were gone so long your tea went cold.'], ['me', "I don't drink tea."], ['mom', 'Well. It is cold anyway.']] },
  { id: 'k-ages', when: (c) => kid(c) && long(c), lines: [['dad', 'You were gone ages.'], ['me', 'I went really high.'], ['dad', 'How high?'], ['me', '{m} metres.'], ['dad', '...Is that a lot?'], ['mom', 'Yes, dear.']] },
  { id: 'k-best', when: (c) => kid(c) && c.best, lines: [['me', 'New best! {m} metres!'], ['dad', 'That is... a lot of metres.'], ['mom', 'Well done, darling. Now sit properly.']] },
  { id: 'k-find', when: (c) => kid(c) && !!c.find, lines: [['dad', 'What did you bring up?'], ['me', '{find}.'], ['dad', 'Not the remote, then.']] },
  { id: 'k-hands', when: (c) => !!c.find, lines: [['mom', 'Is that from down the couch?'], ['me', 'Yes.'], ['mom', 'Wash your hands before supper, please.']] },
  { id: 'k-pop', when: (c) => kid(c), lines: [['dad', 'You landed on my pop.'], ['me', 'Sorry, Dad.'], ['dad', "It's fine. It's fine."], ['dad', 'It was my last one.']] },
  { id: 'k-manners', when: (c) => kid(c), lines: [['mom', 'Feet off the cushions, please.'], ['dad', 'They fell out of the cushions.'], ['mom', 'Then feet off afterwards.']] },
  // Lulu: the clown and the gymnast
  { id: 'l-meant', when: (c) => c.me === 'lulu' && short(c), lines: [['lulu', 'I meant to do that.'], ['iris', 'You did not mean to do that.'], ['lulu', 'I meant to do that a LITTLE.']] },
  { id: 'l-flip', when: (c) => c.me === 'lulu', lines: [['lulu', 'I did a flip in there and nobody saw!'], ['dad', 'I saw.'], ['lulu', 'Your eyes were shut.'], ['dad', 'I saw it with my ears.']] },
  { id: 'l-taa', when: (c) => c.me === 'lulu', lines: [['lulu', 'Ta-da!'], ['mom', 'Bravo, darling. Bravo.'], ['dad', '*clap*']] },
  { id: 'l-again', when: (c) => c.me === 'lulu', lines: [['lulu', 'Again! Again! Again!'], ['dad', 'Okay.'], ['mom', 'You always say okay.'], ['dad', 'Okay.']] },
  { id: 'l-hand', when: (c) => c.me === 'lulu' && mid(c), lines: [['lulu', 'I did a handstand on a spring.'], ['mom', 'Please do not do handstands on springs.'], ['lulu', 'Too late!']] },
  // Iris: serious, studious, books and animals and the piano
  { id: 'i-unlucky', when: (c) => c.me === 'iris' && short(c), lines: [['iris', 'That was statistically unlucky.'], ['dad', 'Sure was, kiddo.'], ['iris', 'You don’t know what statistically means.'], ['dad', 'Sure don’t.']] },
  { id: 'i-notes', when: (c) => c.me === 'iris', lines: [['iris', 'I need to take notes.'], ['mom', 'What a sensible girl.'], ['lulu', 'Boring!']] },
  { id: 'i-hum', when: (c) => c.me === 'iris', lines: [['iris', 'The couch hums in B flat.'], ['dad', "That's the fridge."], ['iris', 'It is not the fridge.']] },
  { id: 'i-creatures', when: (c) => c.me === 'iris' && mid(c), lines: [['iris', 'There are animals down there nobody has named.'], ['dad', 'Name one after me.'], ['iris', 'There is a sock worm.'], ['dad', '...Not that one.']] },
  { id: 'i-best', when: (c) => c.me === 'iris' && c.best, lines: [['iris', '{m} metres. I knew it.'], ['lulu', 'Show-off.'], ['mom', 'Lulu. Manners.']] },
  // anybody
  { id: 'a-daily', when: (c) => c.daily, lines: [['dad', "Same couch as yesterday?"], ['iris', 'No, Dad. It’s a new one every day.'], ['dad', 'It looks the same.'], ['iris', 'It is the same couch.']] },
  { id: 'a-supper', when: () => true, lines: [['dad', 'Is it supper yet?'], ['mom', 'It is always "is it supper yet" with you.']] },
  { id: 'a-geo', when: (c) => c.me !== 'dad' && NOPUG_OK(), lines: [['geo', 'Woof.'], ['dad', 'George says well done.'], ['iris', 'George is asleep.'], ['dad', 'He says it in his sleep.']] },
];

/** on the start screen, now and then, when nobody is doing anything */
export const IDLE: Scene[] = [
  { id: 'remote', when: (c) => !c.remote, lines: [['dad', 'Anybody seen the remote?'], ['lulu', 'It went down the couch!'], ['dad', '...Somebody should go and get it.']] },
  { id: 'channel', when: (c) => c.remote, lines: [['dad', 'Who keeps changing the channel?'], ['mom', 'You are sitting on the remote, dear.']] },
  { id: 'sit', when: () => true, lines: [['mom', 'Girls. Sit up straight, please.'], ['lulu', 'I AM sitting!'], ['mom', 'That is not sitting, darling.']] },
  { id: 'longday', when: () => true, lines: [['dad', 'Long day.'], ['mom', 'You sat down at four, dear.'], ['dad', 'Long sit.']] },
  { id: 'myday', when: () => true, lines: [['mom', 'In my day, a couch was for sitting.'], ['iris', 'What was it for in Dad’s day?'], ['dad', 'Napping.']] },
  { id: 'pop', when: () => true, lines: [['dad', "Where's my pop?"], ['mom', 'In your hand, dear.'], ['dad', '...So it is.']] },
  { id: 'hole', when: () => true, lines: [['iris', 'I am reading about black holes.'], ['dad', 'Is the couch one?'], ['iris', '...I will look into it.']] },
  { id: 'clown', when: () => true, lines: [['lulu', 'When I grow up I am going to be a gymnast AND a clown.'], ['mom', 'A very elegant clown, I hope.']] },
  { id: 'feet', when: () => true, lines: [['mom', 'Feet off the coffee table, please.'], ['dad', "We don't have a coffee table."], ['mom', 'Then you will have no trouble.']] },
  { id: 'piano', when: () => true, lines: [['iris', 'I practised piano for an hour.'], ['dad', 'I heard. Lovely.'], ['iris', 'We do not have a piano.']] },
  { id: 'pug', when: () => NOPUG_OK(), lines: [['iris', 'Pugs were the dogs of emperors, you know.'], ['dad', 'Him?'], ['geo', 'Woof.']] },
  { id: 'hum', when: () => true, lines: [['mom', 'Is the couch humming?'], ['dad', "That's the fridge."], ['iris', 'The fridge is in the kitchen.'], ['dad', 'Long fridge.']] },
  { id: 'handstand', when: () => true, lines: [['lulu', 'Dad, watch me do a handstand!'], ['dad', 'Mm-hm.'], ['lulu', 'You are not watching.'], ['dad', 'I am watching with my heart.']] },
  { id: 'tea', when: () => true, lines: [['mom', 'Would anybody like a cup of tea?'], ['dad', 'Is there pop?'], ['mom', 'There is tea, dear.']] },
  { id: 'free', when: () => true, lines: [['iris', 'Why was the couch free?'], ['dad', 'People are generous.'], ['mom', 'People are suspicious, dear.']] },
  // ship plan B (Luke 2026-12-06): Mom takes it in stride, trying to stay sane, and now and then the front cracks; she shuts
  // her eyes sometimes. Dad stares, dazed. Written to the bar: deadpan, flat little answer
  { id: 'm-car', when: () => true, lines: [['mom', 'I sat in the car in the driveway for twenty minutes today.'], ['iris', 'Why?'], ['mom', 'It was quiet. A bird landed.']] },
  { id: 'm-eyes', eyes: true, when: () => true, lines: [['iris', 'Mom, are you asleep?'], ['mom', 'No.'], ['iris', 'Your eyes are closed.'], ['mom', 'They have seen enough.']] },
  { id: 'm-store', when: () => true, lines: [['mom', 'I am going to the grocery store.'], ['dad', 'Can I come?'], ['mom', 'No. It is my vacation.']] },
  { id: 'm-fine', when: () => true, lines: [['lulu', 'Mom, are you okay?'], ['mom', 'I am fine. I am counting to a thousand.'], ['lulu', 'What number are you on?'], ['mom', 'Four.']] },
  { id: 'm-cereal', when: () => true, lines: [['lulu', 'What’s for supper?'], ['mom', 'Cereal.'], ['iris', 'We had cereal for lunch.'], ['mom', 'Then it is a tradition.']] },
  { id: 'm-hear', eyes: true, when: () => true, lines: [['mom', 'I can hear you all.'], ['lulu', 'Nobody said anything.'], ['mom', 'I can hear you thinking about it.']] },
  { id: 'm-towel', when: () => true, lines: [['mom', 'I folded the same towel four times today.'], ['dad', 'Same towel?'], ['lulu', 'It’s my cape.']] },
  { id: 'm-hobby', when: () => true, lines: [['iris', 'Mom, what was your hobby before us?'], ['mom', 'Sleeping.'], ['iris', 'Like, all night?'], ['mom', 'All night.']] },
  { id: 'm-bath', eyes: true, when: () => true, lines: [['mom', 'I am going to lock myself in the bathroom for five minutes.'], ['dad', 'Five more minutes.'], ['mom', 'That is YOUR line.']] },
  { id: 'm-heat', when: () => true, lines: [['mom', 'The heating bill came.'], ['dad', 'How bad?'], ['mom', 'We are a sweater family now.']] },
  { id: 'd-wall', when: () => true, lines: [['iris', 'Dad, what are you looking at?'], ['dad', 'The wall.'], ['iris', 'Why?'], ['dad', 'It’s not asking me for anything.']] },
  { id: 'd-work', when: () => true, lines: [['iris', 'How was work, Dad?'], ['dad', 'I was there.'], ['iris', 'And?'], ['dad', 'Then I came here.']] },
];

// ---------------------------------------------------------------- round 14 (Luke: "the part that's addictive is seeing
// what funny stuff dad or the kids will say after the run"). New lines come with new heights, the family remembers your
// last climb, the others join in as they unlock, Dad stops for breath on the way up, and every line heard goes in the book.

/** the first time your best passes a height, the family has something new to say about it (and only then) */
export interface Height extends Scene { at: number }
export const HEIGHTS: Height[] = [
  // Luke 2026-12-02: rewritten to land like "I've seen things. / Did you find the remote? / ...I found a raisin."
  // Big setup, flat little answer. Dad dazed, Mom dry.
  // round 15: the floors stretched, so the lines about a floor (crumbs, springs, socks, coins) moved to that floor's new height; ids kept
  { id: 'h-25', at: 25, when: () => true, lines: [['lulu', 'How was it?'], ['dad', "There's a fry down there."], ['iris', 'Just one?'], ['dad', 'There WAS one.']] },
  { id: 'h-300', at: 60, when: () => true, lines: [['lulu', "Dad, what's down there?"], ['dad', 'A lamp.'], ['lulu', 'A lamp?'], ['dad', 'It was ON, Lulu.']] },
  { id: 'h-50', at: 150, when: () => true, lines: [['iris', "What's the Crumb Layer like?"], ['dad', 'Crumby.'], ['mom', "Don't."], ['dad', "I'm sorry. I've been through a lot."]] },
  { id: 'h-400', at: 220, when: () => true, lines: [['dad', 'I found a sandwich.'], ['mom', 'Whose?'], ['dad', 'Mine. From a Christmas party.'], ['iris', 'Which Christmas?'], ['dad', '...A good one.']] },
  { id: 'h-100', at: 300, when: () => true, lines: [['dad', 'I hit a spring and my whole life flashed before my eyes.'], ['mom', 'And?'], ['dad', 'Mostly this couch.']] },
  { id: 'h-550', at: 400, when: () => true, lines: [['mom', 'You were gone an hour, dear.'], ['dad', 'I had a little sit.'], ['mom', 'Inside the couch?'], ['dad', "It's very comfortable in there."]] },
  { id: 'h-160', at: 500, when: () => true, lines: [['dad', 'I found every sock we ever lost.'], ['mom', 'Where are they?'], ['dad', 'I left them there.'], ['dad', 'They looked happy.']] },
  { id: 'h-230', at: 700, when: () => true, lines: [['dad', 'I found forty cents.'], ['iris', 'Where is it?'], ['dad', 'I spent it.'], ['mom', 'On what, dear?'], ['dad', "I don't want to talk about it."]] },
  { id: 'h-750', at: 850, when: () => true, lines: [['dad', 'I found a TV guide from 1998.'], ['iris', "What's a TV guide?"], ['dad', '...I need to sit down.'], ['mom', 'You are sitting down, dear.']] },
  { id: 'h-1000', at: 1000, when: () => true, lines: [['lulu', 'A THOUSAND metres!'], ['dad', 'I was in there so long I missed supper.'], ['mom', 'It is three o\'clock, dear.'], ['dad', 'I missed A supper.']] },
  { id: 'h-1500', at: 1500, when: () => true, lines: [['iris', 'What was at the top?'], ['dad', 'More couch.'], ['iris', 'And above that?'], ['dad', "I didn't look. I was busy screaming."]] },
  { id: 'h-2000', at: 2000, when: () => true, lines: [['dad', 'I saw a light.'], ['mom', 'That was the lamp, dear.'], ['dad', 'I walked towards it.'], ['mom', 'You fell over it.']] },
  { id: 'h-3000', at: 3000, when: () => true, lines: [['dad', "There's a whole other family living in there."], ['lulu', 'What are they like?'], ['dad', "Their dad's lost the remote."], ['dad', 'Poor guy.']] },
  { id: 'h-4000', at: 4000, when: () => true, lines: [['mom', 'Did you find the remote, dear?'], ['dad', 'I found A remote.'], ['mom', 'Is it ours?'], ['dad', "It's for a garage door."], ['dad', "We don't have a garage."]] },
  { id: 'h-5000', at: 5000, when: () => true, lines: [['dad', 'I left a note in there for whoever goes next.'], ['iris', 'What does it say?'], ['dad', '"Go back."']] },
  { id: 'h-7000', at: 7000, when: () => true, lines: [['mom', 'Your boss telephoned, dear.'], ['dad', "Tell him I'm in the couch."], ['mom', 'I did.'], ['dad', 'And?'], ['mom', 'He said "again?"']] },
  { id: 'h-9000', at: 9000, when: () => true, lines: [['dad', 'I could see daylight.'], ['iris', 'What was it like?'], ['dad', 'Bright.'], ['dad', 'So I came back.']] },
];
/** the height scene to play after this climb: the highest one passed for the first time */
export function heightScene(prevBest: number, m: number): Height | null {
  let out: Height | null = null; for (const h of HEIGHTS) if (prevBest < h.at && m >= h.at) out = h; return out;
}

/** the others join in when they unlock (Luke: "fine, WE'LL go") */
export const OPENED: Record<string, Scene> = {
  iris: { id: 'u-iris', when: () => true, lines: [['iris', "Fine. I'll go."], ['dad', 'Thank you, sweetheart.'], ['iris', 'Mostly so you stop talking about the raisin.']] },
  lulu: { id: 'u-lulu', when: () => true, lines: [['lulu', "Fine! WE'LL go!"], ['dad', "You'll find the remote?"], ['lulu', "No. I'm going to do flips."], ['dad', "...That's fair."]] },
  mom: { id: 'u-mom', when: () => true, lines: [['mom', 'Honestly. I shall go myself.'], ['dad', 'You?'], ['mom', 'Somebody has to come back with something other than a raisin.']] },
};

/** the family remembers your last climb */
export const CALLBACK: Scene[] = [
  { id: 'c-same', when: (c) => !!c.last && !!c.floor && c.floor === c.lastFloor && c.m < (c.top ?? 0), lines: [['lulu', '{floor} AGAIN?'], ['me', 'I like it there.'], ['iris', 'You FELL there.'], ['me', 'I like falling there.']] },
  { id: 'c-same2', when: (c) => !!c.last && !!c.floor && c.floor === c.lastFloor && c.m >= 40, lines: [['iris', 'You fell in {floor} last time too.'], ['me', "It's a tradition now."], ['mom', 'We have quite enough traditions.']] },
  { id: 'c-better', when: (c) => !!c.last && c.m >= c.last! * 1.6 && c.m - c.last! >= 40, lines: [['mom', 'Much better than last time.'], ['me', 'Last time was {last} metres.'], ['dad', 'We do not talk about last time.']] },
  { id: 'c-worse', when: (c) => !!c.last && c.last! >= 60 && c.m <= c.last! * 0.4, lines: [['iris', 'Last time you did {last} metres.'], ['me', 'Last time I was younger.'], ['iris', 'It was four minutes ago.']] },
  { id: 'c-dad-worse', when: (c) => c.me === 'dad' && !!c.last && c.last! >= 40 && c.m <= c.last! * 0.5, lines: [['lulu', 'Dad, you did better last time.'], ['dad', 'Last time I believed in myself.']] },
  { id: 'c-close', when: (c) => !!c.last && c.m >= 30 && Math.abs(c.m - c.last!) <= 5, lines: [['iris', '{m} metres. Last time, {last}.'], ['dad', "That's called consistency."], ['mom', "That's called a rut, dear."]] },
];

/** a breather on the way up, every few floors: whoever is climbing sits on a seat, gets their breath back, says one thing */
export const PIT: Record<'dad' | 'mom' | 'iris' | 'lulu', string[]> = {
  dad: ['Just resting my eyes.', 'Found a raisin. Different raisin.', "Nobody tell your mother I sat down.", 'My knees just made the couch noise.',
    "I'm not lost. I'm exploring.", 'Who keeps putting floors in here?', "If anybody asks, I'm still climbing.", 'Is this a crumb? Is this MY crumb?',
    "I was told there'd be a remote.", 'Smells like 1974 in here.', 'This is further than the mailbox.', "I should've stretched. I should've done a lot of things.",
    'Most exercise I\'ve had since the wedding.', 'Found my car keys. No. Pretzel.', 'Back in my day, couches went DOWN.'],
  mom: ['A lady pauses. She does not stop.', 'Goodness. Somebody ought to vacuum.', 'My hair is holding up beautifully.', 'Is that a fry? Disgraceful.', "I've found your father's other sock."],
  iris: ['Altitude: considerable.', 'Note to self: lint has layers.', "I'm not tired. I'm collecting data.", "I've named this crumb Gerald."],
  lulu: ['Ta-da! Okay. Breathing.', "I'm not tired. I'm DONE being tired.", 'I did a flip. Nobody saw. AGAIN.', 'Wheeee. Phew.'],
};

/** Luke 2026-12-02: "every time you clear a floor maybe a fade in to a scene, more of a close up like the living room scene
 *  but in the game. Really make it fun." Dad sits down in the new floor and the family shouts down the crack at him.
 *  Index = the floor he has just climbed into. Anybody but Dad speaking is upstairs in the living room. */
export const FLOOR_SCENES: Record<number, Line[]> = {
  1: [['lulu', 'DAD! ARE YOU OKAY?'], ['dad', "I'M FINE!"], ['dad', "...I'm sitting on a cracker."]],
  2: [['mom', 'What is that noise, dear?'], ['dad', 'Springs!'], ['mom', 'And the other noise?'], ['dad', '...Also me.']],
  3: [['dad', 'Honey! I found my good socks!'], ['mom', 'You do not have good socks, dear.'], ['dad', '...I found socks.']],
  4: [['dad', "I'M RICH!"], ['iris', 'How rich?'], ['dad', 'Thirty-five cents!'], ['mom', 'Do not spend it all in one couch.']],
  5: [['lulu', 'Is the remote there?'], ['dad', 'I can hear it.'], ['lulu', "What's it saying?"], ['dad', "...It's on mute."]],
  6: [['dad', "There's a TV in here!"], ['mom', 'What is on?'], ['dad', 'Golf.'], ['dad', 'Even in here. Golf.']],
  7: [['mom', 'Where are you now, dear?'], ['dad', 'Behind the couch!'], ['mom', 'I am looking behind the couch.'], ['dad', '...Other behind.']],
  8: [['dad', "There's a bed in here!"], ['mom', 'Do NOT lie down.'], ['dad', '...'], ['dad', 'Too late.']],
  9: [['dad', "It's dark."], ['iris', 'Are you scared?'], ['dad', 'No.'], ['dad', '...Leave the hall light on.']],
  10: [['lulu', "What's it like in there?"], ['dad', 'Soft. Like a cloud.'], ['dad', 'A cloud that smells like feet.']],
  11: [['dad', "I can't see a thing!"], ['mom', 'Take your hat off your eyes, dear.'], ['dad', "...Still can't."]],
  12: [['iris', "Don't pull any threads, Dad."], ['dad', 'Why not?'], ['dad', '...Never mind why not.']],
  13: [['dad', "There's a penny here from 1962!"], ['iris', 'That could be valuable.'], ['dad', "...It's a penny."]],
  14: [['dad', 'OW.'], ['mom', 'Language, dear.'], ['dad', 'I said OW.'], ['mom', 'It was the tone.']],
  15: [['dad', "There's a draught in here."], ['mom', 'I told you to bring a sweater.'], ['dad', 'Into the COUCH?']],
  16: [['lulu', "What's in there?"], ['dad', 'Buttons. Hundreds.'], ['dad', "So THAT'S why my shirts don't close."]],
  17: [['dad', "I'm halfway!"], ['mom', 'Supper is in ten minutes.'], ['dad', '...Save me a plate.']],
  18: [['iris', 'What do you see?'], ['dad', 'Mountains. Made of crumbs.'], ['iris', 'Crumbs from what?'], ['dad', 'Thirty years of me.']],
  19: [['dad', "There's a hundred remotes in here!"], ['lulu', 'Is ours there?'], ['dad', '...They all look the same, Lulu.']],
  20: [['dad', 'Who left a lamp on in here?'], ['mom', 'Not me, dear.'], ['dad', "It's been on since 1974."], ['mom', 'Then it was your mother.']],
  21: [['dad', 'The couch is brown in here.'], ['iris', "It's brown out here."], ['dad', 'DIFFERENT brown.']],
  22: [['mom', 'Are you nearly done, dear?'], ['dad', "Can't talk."], ['dad', 'Bouncing.']],
  23: [['dad', 'AH-CHOO!'], ['mom', 'Bless you!'], ['dad', 'Thank you!'], ['dad', '...How did you hear that?']],
  24: [['dad', 'I can see a seam.'], ['iris', "Don't touch it."], ['dad', "I'm not."], ['dad', '...I touched it.']],
  25: [['lulu', "DAD! YOU'RE NEARLY OUT!"], ['dad', 'Out where?'], ['lulu', "We don't know!"], ['dad', '...Great.']],
  26: [['mom', 'Did you find the remote, dear?'], ['dad', '...'], ['dad', 'I knew I forgot something.']],
};

/** every scene and line there is, for the quotes book, with a hint for the ones not heard yet */
export interface Entry { id: string; lines: Line[]; hint: string; who: Who }
export function allEntries(): Entry[] {
  const hintFor = (s: Scene): string => {
    const id = s.id;
    if (id.startsWith('d-')) return 'Climb as Dad'; if (id.startsWith('m-')) return 'Climb as Mom';
    if (id.startsWith('l-')) return 'Climb as Lulu'; if (id.startsWith('i-')) return 'Climb as Iris';
    if (id.startsWith('k-')) return 'Climb as one of the girls'; if (id.startsWith('c-')) return 'Climb again, they remember';
    if (id === 'a-daily') return "Climb today's couch"; if (id.startsWith('a-')) return 'Climb as anybody';
    return 'Sit on the start screen a while';
  };
  const out: Entry[] = [];
  for (const h of HEIGHTS) out.push({ id: h.id, lines: h.lines.map(([w, t]) => [w, t.replace('{m}', h.at.toLocaleString())] as Line), hint: `Climb to ${h.at.toLocaleString()} m`, who: 'dad' });
  for (const [k, sc] of Object.entries(OPENED)) out.push({ id: sc.id, lines: sc.lines, hint: k === 'mom' ? 'Unlock Mom' : `Unlock ${k === 'iris' ? 'Iris' : 'Lulu'}`, who: k as Who });
  for (const sc of AFTER) out.push({ id: sc.id, lines: sc.lines, hint: hintFor(sc), who: sc.lines[0][0] });
  for (const sc of CALLBACK) out.push({ id: sc.id, lines: sc.lines, hint: hintFor(sc), who: sc.lines[0][0] });
  for (const sc of IDLE) out.push({ id: 'idle-' + sc.id, lines: sc.lines, hint: hintFor(sc), who: sc.lines[0][0] });
  for (const [k, ls] of Object.entries(FLOOR_SCENES)) out.push({ id: `f-${k}`, lines: ls, hint: `Reach floor ${Number(k) + 1} as Dad`, who: 'dad' });
  for (const [k, ls] of Object.entries(PIT)) ls.forEach((t, i) => out.push({ id: `p-${k}-${i}`, lines: [[k as Who, t]], hint: `Clear floors as ${k === 'dad' ? 'Dad' : k === 'mom' ? 'Mom' : k === 'iris' ? 'Iris' : 'Lulu'}`, who: k as Who }));
  return out;
}
// the book's save (round 14, new, never rename): quotes.v1, every entry id heard
export function heardLoad(): Set<string> { try { const a = JSON.parse(localStorage.getItem('quotes.v1') || '[]'); return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); } catch { return new Set(); } }
export function heardAdd(id: string): boolean { const s = heardLoad(); if (s.has(id)) return false; s.add(id); try { localStorage.setItem('quotes.v1', JSON.stringify([...s])); } catch { /* storage blocked */ } return true; }

/** pick a scene that fits, not one of the last few heard */
const heard: string[] = [];
export function pick(list: Scene[], c: Ctx): Scene | null {
  const ok = list.filter((s) => s.when(c));
  // the most fitting first: a scene that only fits this moment beats one that fits any moment
  const special = ok.filter((s) => !heard.includes(s.id) && !s.when({ ...c, m: 300, best: false, find: '', daily: false }));
  const fresh = ok.filter((s) => !heard.includes(s.id));
  const from = special.length && Math.random() < 0.7 ? special : fresh.length ? fresh : ok;
  if (!from.length) return null;
  const s = from[Math.floor(Math.random() * from.length)];
  heard.push(s.id); if (heard.length > 12) heard.shift();
  return s;
}
