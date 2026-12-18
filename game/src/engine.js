// engine.js — pure Emberfall Duel rules: state, turns, combat, spells and the
// Ash Warden's brain. No DOM here, so the same code is unit-tested under Node.
import { CARDS, DECK_RECIPE, cardDef } from './cards.js';

export const LANES = 3;
export const HERO_HP = 30;
export const MAX_ENERGY = 8;
export const HAND_LIMIT = 8;

let uid = 1;

export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = [...ids];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(name, rng) {
  return {
    name,
    hp: HERO_HP,
    energy: 0,
    maxEnergy: 0,
    deck: shuffled(DECK_RECIPE, rng),
    hand: [],
    board: [null, null, null],
    fatigue: 0,
  };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    rng,
    round: 0,
    turn: 'player',
    phase: 'title', // title | play | over
    winner: null,
    score: 0,
    player: makeSide('You — the Lantern Keeper', rng),
    enemy: makeSide('The Ash Warden', rng),
    log: [],
    intent: null,
  };
  for (let i = 0; i < 4; i++) drawCard(state, 'player', true);
  // The Warden moves second, so it opens with a fifth card to keep the duel honest.
  for (let i = 0; i < 5; i++) drawCard(state, 'enemy', true);
  return state;
}

export const other = (side) => (side === 'player' ? 'enemy' : 'player');

export function logLine(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}

export function drawCard(state, side, silent = false) {
  const me = state[side];
  if (me.deck.length === 0) {
    me.fatigue += 1;
    damageHero(state, side, me.fatigue, 'fatigue');
    if (!silent) logLine(state, `${me.name} is out of cards — fatigue ${me.fatigue}!`);
    return null;
  }
  const id = me.deck.pop();
  if (me.hand.length >= HAND_LIMIT) {
    if (!silent) logLine(state, `${cardDef(id).name} burned — hand full.`);
    return null;
  }
  me.hand.push(id);
  return id;
}

export function startTurn(state, side) {
  const me = state[side];
  state.turn = side;
  if (side === 'player') state.round += 1;
  me.maxEnergy = Math.min(MAX_ENERGY, me.maxEnergy + 1);
  me.energy = me.maxEnergy;
  for (const c of me.board) {
    if (!c) continue;
    c.ready = !c.frozen;
    c.frozen = false;
    c.justPlayed = false;
  }
  drawCard(state, side);
  if (side === 'player') state.intent = planIntent(state);
}

export function harmonyBonus(state, side, lane) {
  const me = state[side];
  const c = me.board[lane];
  if (!c) return 0;
  const el = cardDef(c.id).element;
  let bonus = 0;
  for (const n of [lane - 1, lane + 1]) {
    const nb = me.board[n];
    if (nb && cardDef(nb.id).element === el) bonus += 1;
  }
  return bonus;
}

export function effectiveAtk(state, side, lane) {
  const c = state[side].board[lane];
  if (!c) return 0;
  return cardDef(c.id).atk + harmonyBonus(state, side, lane);
}

function damageHero(state, side, amount, source = '') {
  const me = state[side];
  me.hp -= amount;
  if (side === 'enemy') state.score += amount * 10;
  if (me.hp <= 0 && state.phase !== 'over') {
    state.phase = 'over';
    state.winner = other(side);
    if (state.winner === 'player') state.score += 500 + Math.max(0, state.player.hp) * 10;
    logLine(state, side === 'enemy' ? 'The Ash Warden crumbles into cinders!' : 'Your lantern goes dark…');
  }
  return amount;
}

function healHero(state, side, amount) {
  const me = state[side];
  const healed = Math.min(amount, HERO_HP - me.hp);
  me.hp += Math.max(0, healed);
  return Math.max(0, healed);
}

export function guardsOf(state, side) {
  return state[side].board
    .map((c, lane) => (c && cardDef(c.id).keywords.includes('guard') ? lane : -1))
    .filter((lane) => lane >= 0);
}

// Returns { ok, why } — why is shown to the player when a play is refused.
export function canPlay(state, side, handIndex, lane = null) {
  const me = state[side];
  const id = me.hand[handIndex];
  if (!id) return { ok: false, why: 'No such card.' };
  const def = cardDef(id);
  if (def.cost > me.energy) return { ok: false, why: `Needs ${def.cost} embers — you have ${me.energy}.` };
  if (def.kind === 'creature') {
    if (lane === null) return { ok: false, why: 'Choose a lane.' };
    if (me.board[lane]) return { ok: false, why: 'That lane is occupied.' };
  }
  return { ok: true };
}

export function playCard(state, side, handIndex, lane = null, target = null) {
  const check = canPlay(state, side, handIndex, lane);
  if (!check.ok) return check;
  const me = state[side];
  const foe = state[other(side)];
  const [id] = me.hand.splice(handIndex, 1);
  const def = cardDef(id);
  me.energy -= def.cost;
  const events = [{ type: 'play', side, id, lane }];

  if (def.kind === 'creature') {
    me.board[lane] = {
      uid: uid++, id, hp: def.hp, maxHp: def.hp,
      ready: def.keywords.includes('swift'), frozen: false, justPlayed: true,
    };
    for (const kw of def.keywords) {
      if (kw.startsWith('bloom')) {
        const n = healHero(state, side, Number(kw.slice(5)));
        events.push({ type: 'heal', side, amount: n });
      } else if (kw.startsWith('spark')) {
        damageHero(state, other(side), Number(kw.slice(5)), id);
        events.push({ type: 'heroHit', side: other(side), amount: Number(kw.slice(5)) });
      } else if (kw === 'echo') {
        drawCard(state, side);
        events.push({ type: 'draw', side });
      }
    }
    logLine(state, `${me.name} plays ${def.name} in lane ${lane + 1}.`);
  } else {
    resolveSpell(state, side, id, target, events);
    logLine(state, `${me.name} casts ${def.name}.`);
  }
  sweepDead(state, events);
  return { ok: true, events, id };
}

function resolveSpell(state, side, id, target, events) {
  const foeSide = other(side);
  const foe = state[foeSide];
  if (id === 'emberBolt') {
    if (target?.hero) {
      damageHero(state, target.hero, 3, id);
      events.push({ type: 'heroHit', side: target.hero, amount: 3 });
    } else if (target && state[target.side].board[target.lane]) {
      hurtCreature(state, target.side, target.lane, 3, events);
    }
  } else if (id === 'frostBind') {
    const c = target && foe.board[target.lane];
    if (c) { c.frozen = true; c.ready = false; events.push({ type: 'freeze', side: foeSide, lane: target.lane }); }
    drawCard(state, side);
  } else if (id === 'thornSnare') {
    if (target && foe.board[target.lane]) hurtCreature(state, foeSide, target.lane, 1, events);
    drawCard(state, side);
  } else if (id === 'secondDawn') {
    const n = healHero(state, side, 6);
    events.push({ type: 'heal', side, amount: n });
    drawCard(state, side);
  } else if (id === 'starfall') {
    for (let lane = 0; lane < LANES; lane++) {
      if (foe.board[lane]) hurtCreature(state, foeSide, lane, 2, events);
    }
  } else if (id === 'voidPact') {
    damageHero(state, side, 2, id);
    events.push({ type: 'heroHit', side, amount: 2 });
    drawCard(state, side);
    drawCard(state, side);
  }
}

function hurtCreature(state, side, lane, amount, events) {
  const c = state[side].board[lane];
  if (!c) return;
  c.hp -= amount;
  events.push({ type: 'creatureHit', side, lane, amount, uid: c.uid });
}

export function sweepDead(state, events = []) {
  for (const side of ['player', 'enemy']) {
    for (let lane = 0; lane < LANES; lane++) {
      const c = state[side].board[lane];
      if (c && c.hp <= 0) {
        state[side].board[lane] = null;
        events.push({ type: 'death', side, lane, id: c.id, uid: c.uid });
        logLine(state, `${cardDef(c.id).name} falls.`);
        if (side === 'enemy') state.score += 40 + cardDef(c.id).cost * 10;
      }
    }
  }
  return events;
}

// Attack with the creature in `lane`. target: { hero: side } or { side, lane }.
export function attack(state, side, lane, target) {
  const me = state[side];
  const foeSide = other(side);
  const attacker = me.board[lane];
  if (!attacker || !attacker.ready) return { ok: false, why: 'That creature cannot attack yet.' };
  const guards = guardsOf(state, foeSide);
  if (guards.length && !(target.lane !== undefined && guards.includes(target.lane))) {
    return { ok: false, why: 'A Guard blocks the way — attack it first.' };
  }
  const events = [{ type: 'attack', side, lane, target }];
  const atk = effectiveAtk(state, side, lane);
  attacker.ready = false;

  if (target.hero) {
    damageHero(state, foeSide, atk, attacker.id);
    events.push({ type: 'heroHit', side: foeSide, amount: atk });
    logLine(state, `${cardDef(attacker.id).name} strikes ${state[foeSide].name} for ${atk}.`);
  } else {
    const defender = state[foeSide].board[target.lane];
    if (!defender) return { ok: false, why: 'Nothing there to attack.' };
    hurtCreature(state, foeSide, target.lane, atk, events);
    hurtCreature(state, side, lane, effectiveAtk(state, foeSide, target.lane), events);
    logLine(state, `${cardDef(attacker.id).name} trades blows with ${cardDef(defender.id).name}.`);
  }
  if (cardDef(attacker.id).keywords.includes('drain')) {
    const n = healHero(state, side, atk);
    if (n) events.push({ type: 'heal', side, amount: n });
  }
  sweepDead(state, events);
  return { ok: true, events };
}

// --- The Ash Warden -------------------------------------------------------
// Readable, not random: it telegraphs its biggest affordable play as an
// "intent" during your turn, then plays greedily, removes real threats with
// spells, and takes favourable trades before going for your hero.

export function planIntent(state) {
  const foe = state.enemy;
  const budget = Math.min(MAX_ENERGY, foe.maxEnergy + 1);
  const affordable = foe.hand
    .map((id) => cardDef(id))
    .filter((d) => d.cost <= budget)
    .sort((a, b) => b.cost - a.cost);
  if (!affordable.length) return { text: 'The Warden gathers embers…', element: 'void' };
  const top = affordable[0];
  return {
    text: `Warden intent: ${top.name} next turn (${top.cost} embers) — brace or race it.`,
    element: top.element,
    card: top.name,
  };
}

function bestLaneFor(state, side, def) {
  const me = state[side];
  const foe = state[other(side)];
  let best = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < LANES; lane++) {
    if (me.board[lane]) continue;
    let score = state.rng() * 0.5;
    // Harmony: stand beside a friend of the same element.
    for (const n of [lane - 1, lane + 1]) {
      const nb = me.board[n];
      if (nb && cardDef(nb.id).element === def.element) score += 2;
    }
    // Block the player's biggest attacker; hunt a killable creature.
    const opp = foe.board[lane];
    if (opp) {
      score += effectiveAtk(state, other(side), lane) * 0.4;
      if (def.atk >= opp.hp) score += 2.5;
      if (def.keywords.includes('guard')) score += 1.5;
    } else if (def.keywords.includes('swift')) score += 1;
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

export function enemyTakeTurn(state, onEvent = () => {}) {
  const foe = state.enemy;
  const events = [];
  const emit = (list) => { for (const e of list || []) { events.push(e); onEvent(e); } };

  // 1) Spells with a clear job first.
  let guard = 0;
  while (guard++ < 12 && state.phase !== 'over') {
    const idx = foe.hand.findIndex((id) => {
      const d = cardDef(id);
      if (d.kind !== 'spell' || d.cost > foe.energy) return false;
      if (id === 'starfall') return state.player.board.filter(Boolean).length >= 2;
      if (id === 'secondDawn') return foe.hp <= 16;
      if (id === 'voidPact') return foe.hp > 8 && foe.hand.length <= 3;
      if (id === 'emberBolt') {
        return state.player.board.some((c) => c && c.hp <= 3 && cardDef(c.id).atk >= 3)
          || state.player.hp <= 3;
      }
      if (id === 'frostBind') return state.player.board.some((c) => c && cardDef(c.id).atk >= 5);
      if (id === 'thornSnare') return state.player.board.some((c) => c && c.hp === 1);
      return false;
    });
    if (idx < 0) break;
    const id = foe.hand[idx];
    let target = null;
    if (id === 'emberBolt' && state.player.hp <= 3
        && !state.player.board.some((c) => c && c.hp <= 3 && cardDef(c.id).atk >= 3)) {
      target = { hero: 'player' };
    } else if (['emberBolt', 'frostBind', 'thornSnare'].includes(id)) {
      let lane = -1; let best = -1;
      state.player.board.forEach((c, l) => {
        if (c && cardDef(c.id).atk > best) { best = cardDef(c.id).atk; lane = l; }
      });
      target = { side: 'player', lane };
    }
    emit(playCard(state, 'enemy', idx, null, target).events);
  }

  // 2) Creatures, biggest first, while lanes and embers last.
  guard = 0;
  while (guard++ < 6 && state.phase !== 'over') {
    const options = foe.hand
      .map((id, i) => ({ id, i, def: cardDef(id) }))
      .filter((o) => o.def.kind === 'creature' && o.def.cost <= foe.energy)
      .sort((a, b) => b.def.cost - a.def.cost);
    if (!options.length) break;
    const pick = options[0];
    const lane = bestLaneFor(state, 'enemy', pick.def);
    if (lane < 0) break;
    emit(playCard(state, 'enemy', pick.i, lane).events);
  }

  // 3) Attacks: kill what it can kill and survive, else hit the hero.
  for (let lane = 0; lane < LANES && state.phase !== 'over'; lane++) {
    const c = foe.board[lane];
    if (!c || !c.ready) continue;
    const atk = effectiveAtk(state, 'enemy', lane);
    const guards = guardsOf(state, 'player');
    let target = { hero: 'player' };
    if (guards.length) {
      target = { side: 'player', lane: guards[0] };
    } else {
      let bestLane = -1; let bestValue = 0;
      state.player.board.forEach((opp, l) => {
        if (!opp) return;
        const kills = atk >= opp.hp;
        const survives = c.hp > effectiveAtk(state, 'player', l);
        const value = (kills ? cardDef(opp.id).cost * 2 : 0) + (kills && survives ? 4 : 0)
          - (survives ? 0 : cardDef(c.id).cost);
        if (kills && value > bestValue) { bestValue = value; bestLane = l; }
      });
      // Race when the player is nearly dead.
      if (bestLane >= 0 && state.player.hp > atk + 4) target = { side: 'player', lane: bestLane };
    }
    emit(attack(state, 'enemy', lane, target).events);
  }
  return events;
}

export { CARDS };
