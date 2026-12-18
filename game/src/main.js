// main.js — Emberfall Duel's table manners: input, turn flow, the Warden's
// animated turn, floating combat text, ember particles and screenshot scenes.
import {
  attack, canPlay, enemyTakeTurn, guardsOf, logLine, newGame, playCard, startTurn,
} from './engine.js';
import { cardDef } from './cards.js';
import { floaterAt, render, renderTitleCards } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let state = newGame(seed);
const ui = {
  selectedCard: null, selectedAttacker: null, targeting: false,
  targetingHero: false, busy: false, hint: 'Pick a card, then a lane.',
  shakeUid: null, lungeUid: null, dealtIndex: null,
};
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function draw() { render(state, ui); }

function setHint(text) { ui.hint = text; draw(); }

function clearSelection() {
  ui.selectedCard = null;
  ui.selectedAttacker = null;
  ui.targeting = false;
  ui.targetingHero = false;
}

function slotElement(side, lane) {
  return document.querySelector(`.lane-slot[data-side="${side}"][data-lane="${lane}"] .card`)
    || document.querySelector(`.lane-slot[data-side="${side}"][data-lane="${lane}"]`);
}

async function showEvents(events) {
  for (const e of events || []) {
    if (e.type === 'attack') {
      const c = state[e.side].board[e.lane];
      ui.lungeUid = c ? c.uid : null;
      sfx.hit();
      draw();
      await sleep(300);
      ui.lungeUid = null;
    } else if (e.type === 'creatureHit') {
      ui.shakeUid = e.uid;
      draw();
      floaterAt(slotElement(e.side, e.lane), `-${e.amount}`);
      await sleep(260);
      ui.shakeUid = null;
    } else if (e.type === 'heroHit') {
      floaterAt($(e.side === 'enemy' ? 'enemy-hero' : 'player-hero'), `-${e.amount}`);
      sfx.heroHit();
      await sleep(320);
    } else if (e.type === 'heal' && e.amount > 0) {
      floaterAt($(e.side === 'enemy' ? 'enemy-hero' : 'player-hero'), `+${e.amount}`, 'heal');
      sfx.heal();
      await sleep(280);
    } else if (e.type === 'death') {
      sfx.death();
      floaterAt(slotElement(e.side, e.lane), '✦');
      await sleep(220);
    } else if (e.type === 'freeze') {
      floaterAt(slotElement(e.side, e.lane), '❄');
      await sleep(240);
    } else if (e.type === 'play') {
      sfx.play();
      await sleep(200);
    }
    draw();
  }
}

function checkEnd() {
  if (state.phase !== 'over') return false;
  const won = state.winner === 'player';
  $('end-glyph').textContent = won ? '🏮' : '🌑';
  $('end-title').textContent = won ? 'VICTORY!' : 'DEFEAT';
  $('end-title').style.color = won ? '#ffd23f' : '#ff7a6b';
  $('end-text').textContent = won
    ? `The Ash Warden crumbles, and every lantern in the court flares back to life. You finished with ${state.player.hp} life in round ${state.round}.`
    : 'Your lantern gutters and goes dark. The Warden keeps the court — this time.';
  $('end-score').textContent = `Final score ${state.score}`;
  setTimeout(() => {
    $('end-screen').classList.remove('hidden');
    if (won) sfx.win(); else sfx.lose();
  }, 650);
  return true;
}

async function beginPlayerTurn() {
  startTurn(state, 'player');
  ui.dealtIndex = state.player.hand.length - 1;
  sfx.draw();
  setHint(state.round === 1
    ? 'Your move: click a card (or press 1–8), then a glowing lane.'
    : 'Your move — the Warden has shown its intent. Counter it!');
  await sleep(420);
  ui.dealtIndex = null;
  draw();
}

async function endPlayerTurn() {
  if (ui.busy || state.phase !== 'play' || state.turn !== 'player') return;
  clearSelection();
  ui.busy = true;
  logLine(state, '— The Ash Warden moves —');
  setHint('The Ash Warden moves…');
  startTurn(state, 'enemy');
  draw();
  await sleep(650);
  const queue = [];
  enemyTakeTurn(state, (e) => queue.push(e));
  draw();
  await showEvents(queue.slice(0, 14));
  ui.busy = false;
  if (checkEnd()) { draw(); return; }
  sfx.turn();
  await beginPlayerTurn();
}

async function tryPlay(handIndex, lane = null, target = null) {
  const result = playCard(state, 'player', handIndex, lane, target);
  if (!result.ok) {
    sfx.error();
    setHint(result.why);
    return;
  }
  clearSelection();
  ui.busy = true;
  draw();
  await showEvents(result.events);
  ui.busy = false;
  if (!checkEnd()) setHint('Nice. Attack with a glowing creature, play more, or end your turn.');
  draw();
}

async function tryAttack(lane, target) {
  const result = attack(state, 'player', lane, target);
  if (!result.ok) {
    sfx.error();
    setHint(result.why);
    return;
  }
  clearSelection();
  ui.busy = true;
  draw();
  await showEvents(result.events);
  ui.busy = false;
  if (!checkEnd()) setHint('The lane shudders. Anything else before you end the turn?');
  draw();
}

function selectHandCard(index) {
  if (ui.busy || state.phase !== 'play' || state.turn !== 'player') return;
  const id = state.player.hand[index];
  if (!id) return;
  const def = cardDef(id);
  const check = canPlay(state, 'player', index, def.kind === 'creature' ? 0 : null);
  clearSelection();
  if (def.cost > state.player.energy) {
    sfx.error();
    setHint(`${def.name} needs ${def.cost} embers — you have ${state.player.energy}.`);
    return;
  }
  ui.selectedCard = index;
  sfx.select();
  if (def.kind === 'creature') {
    setHint(`Place ${def.name} in a glowing lane (Q / W / E).`);
  } else if (def.target === 'none') {
    tryPlay(index);
  } else {
    ui.targeting = true;
    ui.targetingHero = def.target === 'any';
    setHint(def.target === 'any'
      ? `Aim ${def.name}: click an enemy creature or the Warden.`
      : `Aim ${def.name}: click an enemy creature.`);
  }
  draw();
}

function selectAttacker(lane) {
  const c = state.player.board[lane];
  if (!c) return;
  if (!c.ready) {
    sfx.error();
    setHint(c.frozen
      ? `${cardDef(c.id).name} is frozen solid this turn.`
      : `${cardDef(c.id).name} just arrived — it attacks next turn (Swift ones strike at once).`);
    return;
  }
  clearSelection();
  ui.selectedAttacker = lane;
  ui.targeting = true;
  const guards = guardsOf(state, 'enemy');
  ui.targetingHero = guards.length === 0;
  sfx.select();
  setHint(guards.length
    ? 'A Guard blocks the way — click it to attack.'
    : `Send ${cardDef(c.id).name} at an enemy creature, or straight at the Warden!`);
  draw();
}

function onTableClick(event) {
  if (ui.busy || state.phase !== 'play' || state.turn !== 'player') return;
  const handCard = event.target.closest('[data-hand]');
  if (handCard) { selectHandCard(Number(handCard.dataset.hand)); return; }

  const slot = event.target.closest('.lane-slot');
  if (slot) {
    const lane = Number(slot.dataset.lane);
    const side = slot.dataset.side;
    if (side === 'player' && ui.selectedCard !== null
        && cardDef(state.player.hand[ui.selectedCard]).kind === 'creature') {
      tryPlay(ui.selectedCard, lane);
      return;
    }
    if (side === 'enemy' && ui.selectedCard !== null && ui.targeting) {
      tryPlay(ui.selectedCard, null, { side: 'enemy', lane });
      return;
    }
    if (side === 'enemy' && ui.selectedAttacker !== null) {
      tryAttack(ui.selectedAttacker, { side: 'enemy', lane });
      return;
    }
    if (side === 'player') { selectAttacker(lane); return; }
  }

  if (event.target.closest('#enemy-hero')) {
    if (ui.selectedCard !== null && ui.targetingHero) {
      tryPlay(ui.selectedCard, null, { hero: 'enemy' });
    } else if (ui.selectedAttacker !== null) {
      tryAttack(ui.selectedAttacker, { hero: 'enemy' });
    }
  }
}

function startDuel() {
  state = newGame(Math.floor(Math.random() * 1e9));
  state.phase = 'play';
  clearSelection();
  ui.busy = false;
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  logLine(state, 'The duel begins. Keep the lantern lit!');
  beginPlayerTurn();
}

// --- Screenshot scenes: deterministic, real game states (never mock-ups) ---
function stageShot(kind) {
  state = newGame(20261218);
  state.phase = 'play';
  const put = (side, lane, id, hp, ready = true) => {
    const def = cardDef(id);
    state[side].board[lane] = {
      uid: 900 + lane + (side === 'enemy' ? 10 : 0), id,
      hp: hp ?? def.hp, maxHp: def.hp, ready, frozen: false, justPlayed: false,
    };
  };
  put('enemy', 0, 'emberKnight', 3);
  put('enemy', 1, 'stormRoc', 3);
  put('enemy', 2, 'mistOracle', 2);
  put('player', 0, 'emberKnight', 4);
  put('player', 1, 'cinderImp', 1);
  put('player', 2, 'briarStag', 4);
  state.player.hp = 24;
  state.enemy.hp = 19;
  state.round = 5;
  state.score = 640;
  state.player.maxEnergy = 5;
  state.player.energy = 3;
  state.enemy.maxEnergy = 5;
  state.enemy.energy = 0;
  state.player.hand = ['emberBolt', 'phoenixHerald', 'tidePup', 'secondDawn', 'thornCub'];
  state.enemy.hand = ['ashGolem', 'frostBind', 'voidPact', 'lanternMoth'];
  state.intent = {
    text: 'Warden intent: Ash Golem next turn (5 embers) — brace or race it.',
    element: 'void',
  };
  state.log = [
    'Phoenix Herald is coming — the Warden telegraphs its Golem.',
    'Storm Roc strikes you for 5.',
    'Briar Stag blooms: you heal 3.',
    'Cinder Imp trades blows with Mist Oracle.',
  ];
  ui.hint = 'Your move — Ember Bolt can finish the Mist Oracle, or save it for the Golem.';
  ui.selectedCard = 0;
  ui.targeting = true;
  ui.targetingHero = true;
  $('title-screen').classList.add('hidden');
  if (kind === 'win' || kind === 'loss') {
    state.phase = 'over';
    state.winner = kind === 'win' ? 'player' : 'enemy';
    if (kind === 'win') { state.enemy.hp = 0; state.player.hp = 14; state.score = 1780; }
    else { state.player.hp = 0; state.enemy.hp = 9; state.score = 720; }
    ui.selectedCard = null;
    ui.targeting = false;
    ui.targetingHero = false;
    draw();
    checkEnd();
    $('end-screen').classList.remove('hidden');
    return;
  }
  draw();
}

// --- Ember particles drifting up the table ---
function startParticles() {
  const canvas = $('embers');
  const ctx = canvas.getContext('2d');
  let motes = [];
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    motes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2,
      v: 0.18 + Math.random() * 0.55,
      drift: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener('resize', resize);
  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y -= m.v;
      m.drift += 0.012;
      m.x += Math.sin(m.drift) * 0.35;
      if (m.y < -6) { m.y = canvas.height + 6; m.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 178, 92, .55)';
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}

// --- Wiring ---
$('table').addEventListener('click', onTableClick);
$('end-turn').addEventListener('click', endPlayerTurn);
$('start-btn').addEventListener('click', startDuel);
$('again-btn').addEventListener('click', startDuel);
const toggleHelp = (show) => $('help-screen').classList.toggle('hidden', !show);
$('help-btn').addEventListener('click', () => toggleHelp(true));
$('title-help-btn').addEventListener('click', () => toggleHelp(true));
$('help-close').addEventListener('click', () => toggleHelp(false));
$('mute-btn').addEventListener('click', () => {
  setMuted(!isMuted());
  $('mute-btn').textContent = `Sound: ${isMuted() ? 'off' : 'on'} (M)`;
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { toggleHelp($('help-screen').classList.contains('hidden')); return; }
  if (key === 'm') { $('mute-btn').click(); return; }
  if (key === 'r' && state.phase !== 'title') { startDuel(); return; }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { startDuel(); return; }
  if (state.phase !== 'play' || ui.busy) return;
  if (/^[1-8]$/.test(key)) selectHandCard(Number(key) - 1);
  else if (key === 'enter') endPlayerTurn();
  else if (key === 'escape') { clearSelection(); setHint('Pick a card, then a lane.'); }
  else if (['q', 'w', 'e'].includes(key)) {
    const lane = 'qwe'.indexOf(key);
    if (ui.selectedCard !== null
        && cardDef(state.player.hand[ui.selectedCard]).kind === 'creature') {
      tryPlay(ui.selectedCard, lane);
    } else selectAttacker(lane);
  }
});

renderTitleCards();
startParticles();
const shot = params.get('shot');
if (shot === 'table' || shot === 'win' || shot === 'loss') stageShot(shot);
else if (shot === 'title') { draw(); }
else draw();
