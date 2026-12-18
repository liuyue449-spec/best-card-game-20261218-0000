// cards.js — the Emberfall Duel card pool: five elements, creatures and spells.
// Every name, number and rule here is original to this game.

export const ELEMENTS = {
  ember: { label: 'Ember', color: '#ff6b35', deep: '#7a2408', shape: 'flame' },
  tide:  { label: 'Tide',  color: '#38b6ff', deep: '#0a3d63', shape: 'drop' },
  thorn: { label: 'Thorn', color: '#5fd35f', deep: '#1d4d1a', shape: 'leaf' },
  star:  { label: 'Star',  color: '#ffd23f', deep: '#6b4e00', shape: 'star' },
  void:  { label: 'Void',  color: '#b388ff', deep: '#341b63', shape: 'moon' },
};

// kind: 'creature' fights in a lane; 'spell' resolves at once.
// keywords: swift = attacks the turn it lands; guard = enemies must attack it first;
// bloom N = heal your hero N when played; echo = draw a card when played;
// spark N = deal N to the enemy hero when played; drain = its damage heals your hero.
export const CARDS = {
  cinderImp:    { name: 'Cinder Imp',    element: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, keywords: ['swift'],        art: 'imp',    text: 'Swift. A spark with opinions.' },
  lanternMoth:  { name: 'Lantern Moth',  element: 'star',  kind: 'creature', cost: 1, atk: 1, hp: 2, keywords: ['bloom1'],       art: 'moth',   text: 'Bloom 1: heal your hero 1.' },
  tidePup:      { name: 'Tide Pup',      element: 'tide',  kind: 'creature', cost: 2, atk: 2, hp: 3, keywords: [],               art: 'pup',    text: 'Fetches sticks. And ships.' },
  thornCub:     { name: 'Thorn Cub',     element: 'thorn', kind: 'creature', cost: 2, atk: 3, hp: 2, keywords: [],               art: 'cub',    text: 'All bite, no bark.' },
  emberKnight:  { name: 'Ember Knight',  element: 'ember', kind: 'creature', cost: 3, atk: 3, hp: 4, keywords: ['guard'],        art: 'knight', text: 'Guard. The lane stops here.' },
  mistOracle:   { name: 'Mist Oracle',   element: 'tide',  kind: 'creature', cost: 3, atk: 2, hp: 4, keywords: ['echo'],         art: 'oracle', text: 'Echo: draw a card.' },
  briarStag:    { name: 'Briar Stag',    element: 'thorn', kind: 'creature', cost: 4, atk: 4, hp: 5, keywords: ['bloom3'],       art: 'stag',   text: 'Bloom 3: heal your hero 3.' },
  stormRoc:     { name: 'Storm Roc',     element: 'star',  kind: 'creature', cost: 4, atk: 5, hp: 3, keywords: ['swift'],        art: 'roc',    text: 'Swift. Arrives with weather.' },
  ashGolem:     { name: 'Ash Golem',     element: 'void',  kind: 'creature', cost: 5, atk: 4, hp: 8, keywords: ['guard'],        art: 'golem',  text: 'Guard. Built from last winter.' },
  phoenixHerald:{ name: 'Phoenix Herald',element: 'ember', kind: 'creature', cost: 6, atk: 6, hp: 6, keywords: ['spark2'],       art: 'phoenix',text: 'Spark 2: deal 2 to the enemy hero.' },
  voidReaper:   { name: 'Void Reaper',   element: 'void',  kind: 'creature', cost: 6, atk: 7, hp: 5, keywords: ['drain'],        art: 'reaper', text: 'Drain: its damage heals your hero.' },
  tideLeviathan:{ name: 'Tide Leviathan',element: 'tide',  kind: 'creature', cost: 7, atk: 8, hp: 8, keywords: [],               art: 'leviathan', text: 'The deep, standing up.' },
  emberBolt:    { name: 'Ember Bolt',    element: 'ember', kind: 'spell', cost: 2, target: 'any',   art: 'bolt',   text: 'Deal 3 damage to any creature or hero.' },
  frostBind:    { name: 'Frost Bind',    element: 'tide',  kind: 'spell', cost: 2, target: 'enemy', art: 'frost',  text: 'Freeze an enemy creature: it skips its next attack. Draw a card.' },
  secondDawn:   { name: 'Second Dawn',   element: 'star',  kind: 'spell', cost: 3, target: 'none',  art: 'dawn',   text: 'Heal your hero 6. Draw a card.' },
  starfall:     { name: 'Starfall',      element: 'star',  kind: 'spell', cost: 5, target: 'none',  art: 'fall',   text: 'Deal 2 damage to every enemy creature.' },
  thornSnare:   { name: 'Thorn Snare',   element: 'thorn', kind: 'spell', cost: 1, target: 'enemy', art: 'snare',  text: 'Deal 1 damage to an enemy creature. Draw a card.' },
  voidPact:     { name: 'Void Pact',     element: 'void',  kind: 'spell', cost: 2, target: 'none',  art: 'pact',   text: 'Lose 2 life. Draw 2 cards.' },
};

// One shared 24-card recipe for both duelists: cheap openers, a real curve,
// removal, reach and two finishers. Element pairs reward holding a lane:
// two friendly creatures of one element side by side each gain +1 attack (Harmony).
export const DECK_RECIPE = [
  'cinderImp', 'cinderImp', 'lanternMoth', 'lanternMoth',
  'tidePup', 'tidePup', 'thornCub', 'thornCub',
  'emberKnight', 'emberKnight', 'mistOracle', 'thornSnare',
  'briarStag', 'stormRoc', 'emberBolt', 'emberBolt',
  'frostBind', 'secondDawn', 'ashGolem', 'voidPact',
  'phoenixHerald', 'voidReaper', 'starfall', 'tideLeviathan',
];

export function cardDef(id) {
  const def = CARDS[id];
  if (!def) throw new Error(`unknown card ${id}`);
  return def;
}

export function keywordLabel(keyword) {
  if (keyword === 'swift') return 'SWIFT';
  if (keyword === 'guard') return 'GUARD';
  if (keyword === 'echo') return 'ECHO';
  if (keyword === 'drain') return 'DRAIN';
  if (keyword.startsWith('bloom')) return `BLOOM ${keyword.slice(5)}`;
  if (keyword.startsWith('spark')) return `SPARK ${keyword.slice(5)}`;
  return keyword.toUpperCase();
}
