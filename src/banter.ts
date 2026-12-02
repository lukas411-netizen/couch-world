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
export interface Scene { id: string; when: (c: Ctx) => boolean; lines: Line[] }
export interface Ctx { me: 'dad' | 'mom' | 'iris' | 'lulu'; m: number; best: boolean; find: string; remote: boolean; daily: boolean }

const kid = (c: Ctx) => c.me === 'iris' || c.me === 'lulu';
const short = (c: Ctx) => c.m < 40, mid = (c: Ctx) => c.m >= 40 && c.m < 600, long = (c: Ctx) => c.m >= 600;

/** after a climb: the climber lands back on the couch and the family has something to say */
export const AFTER: Scene[] = [
  // ---- Dad went down the couch himself. He is never ready for it.
  { id: 'd-lint', when: (c) => c.me === 'dad', lines: [['mom', 'Welcome back, dear. You have lint in your beard.'], ['dad', "I've seen things."], ['lulu', 'Did you find the remote?'], ['dad', '...I found a raisin.']] },
  { id: 'd-plan', when: (c) => c.me === 'dad', lines: [['iris', 'Dad, you went in head first.'], ['dad', 'That was the plan.'], ['mom', 'It was not the plan.']] },
  { id: 'd-again', when: (c) => c.me === 'dad', lines: [['lulu', 'Again! Do it again!'], ['dad', 'Give me a minute.'], ['dad', 'Or a week.']] },
  { id: 'd-flat', when: (c) => c.me === 'dad', lines: [['mom', 'Your pop has gone flat, dear.'], ['dad', 'Everything has gone flat.']] },
  { id: 'd-springs', when: (c) => c.me === 'dad', lines: [['dad', 'Who put springs in there?'], ['iris', "It's a couch, Dad. Couches have springs."], ['dad', '...Huh.']] },
  { id: 'd-pulled', when: (c) => c.me === 'dad', lines: [['dad', 'I think I pulled something.'], ['mom', 'You pulled the cushion off, dear.'], ['dad', 'That too.']] },
  { id: 'd-short', when: (c) => c.me === 'dad' && short(c), lines: [['iris', 'That was {m} metres.'], ['dad', 'Felt like more.'], ['lulu', 'It was not more.']] },
  { id: 'd-long', when: (c) => c.me === 'dad' && long(c), lines: [['mom', 'Where on earth have you been?'], ['dad', 'Up.'], ['mom', 'Up where?'], ['dad', 'Just... up.']] },
  { id: 'd-best', when: (c) => c.me === 'dad' && c.best, lines: [['lulu', 'DAD! That is your best ever!'], ['dad', 'Is it?'], ['dad', 'Write it down. Nobody will believe me.']] },
  { id: 'd-work', when: (c) => c.me === 'dad', lines: [['dad', 'I worked all day for this.'], ['mom', 'You worked all day so you could fall into a couch?'], ['dad', 'Apparently.']] },
  { id: 'd-dog', when: (c) => c.me === 'dad', lines: [['geo', 'Woof.'], ['dad', "Don't you start."]] },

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
  { id: 'a-geo', when: (c) => c.me !== 'dad', lines: [['geo', 'Woof.'], ['dad', 'George says well done.'], ['iris', 'George is asleep.'], ['dad', 'He says it in his sleep.']] },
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
  { id: 'pug', when: () => true, lines: [['iris', 'Pugs were the dogs of emperors, you know.'], ['dad', 'Him?'], ['geo', 'Woof.']] },
  { id: 'hum', when: () => true, lines: [['mom', 'Is the couch humming?'], ['dad', "That's the fridge."], ['iris', 'The fridge is in the kitchen.'], ['dad', 'Long fridge.']] },
  { id: 'handstand', when: () => true, lines: [['lulu', 'Dad, watch me do a handstand!'], ['dad', 'Mm-hm.'], ['lulu', 'You are not watching.'], ['dad', 'I am watching with my heart.']] },
  { id: 'tea', when: () => true, lines: [['mom', 'Would anybody like a cup of tea?'], ['dad', 'Is there pop?'], ['mom', 'There is tea, dear.']] },
  { id: 'free', when: () => true, lines: [['iris', 'Why was the couch free?'], ['dad', 'People are generous.'], ['mom', 'People are suspicious, dear.']] },
];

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
