// render.js — draws the whole Emberfall Duel table from engine state:
// heroes, life bars, ember crystals, lanes, hands, intent and the log.
import { ELEMENTS, cardDef, keywordLabel } from './cards.js';
import { effectiveAtk, harmonyBonus } from './engine.js';
import { cardArt, elementIcon, heroPortrait } from './art.js';

const $ = (id) => document.getElementById(id);

export function cardHTML(id, opts = {}) {
  const def = cardDef(id);
  const el = ELEMENTS[def.element];
  const classes = ['card', ...(opts.classes || [])];
  const atk = opts.atk ?? def.atk;
  const hp = opts.hp ?? def.hp;
  const keywords = (def.keywords || [])
    .map((kw) => `<span class="keyword">${keywordLabel(kw)}</span>`).join('');
  const stats = def.kind === 'creature'
    ? `<div class="stat-badge stat-atk" title="Attack">${atk}</div>
       <div class="stat-badge stat-hp ${hp < def.hp ? 'hurt' : ''}" title="Health">${hp}</div>`
    : '';
  const harmony = opts.harmony
    ? `<div class="harmony-badge" title="Harmony: +${opts.harmony} attack">♥ +${opts.harmony}</div>` : '';
  const frozen = opts.frozen ? '<div class="frozen-veil">❄</div>' : '';
  const keyHint = opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : '';
  return `<div class="${classes.join(' ')}" style="--deep:${el.deep}" ${opts.attrs || ''}>
    <div class="card-head"><span class="cost-gem" title="Ember cost">${def.cost}</span>
      <span>${def.name}</span>${elementIcon(el.shape, el.color, 17)}</div>
    ${cardArt(def.art, el)}
    <div class="keyword-row">${keywords}</div>
    <div class="card-text">${def.text}</div>
    ${harmony}${keyHint}${stats}${frozen}
  </div>`;
}

function heroMeta(state, side) {
  const me = state[side];
  const pct = Math.max(0, Math.min(100, (me.hp / 30) * 100));
  const embers = Array.from({ length: me.maxEnergy }, (_, i) =>
    `<span class="${i < me.energy ? 'on' : 'off'}">◆</span>`).join('');
  return `
    <div class="hero-name">${me.name}</div>
    <div class="life-bar"><div class="life-fill ${side === 'player' ? 'ally' : ''}" style="width:${pct}%"></div>
      <div class="life-text">♥ ${me.hp} / 30</div></div>
    <div class="embers" title="Embers">${embers || '<span class="off">◆</span>'}
      <span class="deck-info">${me.energy}/${me.maxEnergy} embers · deck ${me.deck.length} · hand ${me.hand.length}</span></div>`;
}

function boardRow(state, side, ui) {
  return state[side].board.map((c, lane) => {
    if (!c) {
      const playable = side === 'player' && ui.selectedCard !== null
        && cardDef(state.player.hand[ui.selectedCard]).kind === 'creature';
      return `<div class="lane-slot ${playable ? 'playable' : ''}" data-lane="${lane}" data-side="${side}">
        <span class="lane-mark">${playable ? '＋' : '✦'}</span></div>`;
    }
    const def = cardDef(c.id);
    const classes = [side === 'enemy' ? 'enemy-card' : ''];
    if (side === 'player' && c.ready && state.turn === 'player' && !ui.busy) classes.push('ready');
    if (ui.selectedAttacker === lane && side === 'player') classes.push('selected');
    if (side === 'enemy' && ui.targeting) classes.push('targetable');
    if (ui.shakeUid === c.uid) classes.push('shake');
    if (ui.lungeUid === c.uid) classes.push(side === 'player' ? 'lunge-up' : 'lunge-down');
    return `<div class="lane-slot" data-lane="${lane}" data-side="${side}">${
      cardHTML(c.id, {
        classes, atk: effectiveAtk(state, side, lane), hp: c.hp,
        harmony: harmonyBonus(state, side, lane), frozen: c.frozen,
        attrs: `data-uid="${c.uid}" title="${def.name}"`,
      })}</div>`;
  }).join('');
}

export function render(state, ui) {
  $('enemy-hero').innerHTML = heroPortrait('enemy');
  $('player-hero').innerHTML = heroPortrait('player');
  $('enemy-hero').classList.toggle('targetable', Boolean(ui.targetingHero));
  $('enemy-meta').innerHTML = heroMeta(state, 'enemy');
  $('player-meta').innerHTML = heroMeta(state, 'player');
  $('enemy-hand').innerHTML = state.enemy.hand
    .map(() => '<div class="card-back">✦</div>').join('');
  $('intent').textContent = state.phase === 'play' && state.turn === 'player' && state.intent
    ? `⚠ ${state.intent.text}` : '';
  $('enemy-board').innerHTML = boardRow(state, 'enemy', ui);
  $('player-board').innerHTML = boardRow(state, 'player', ui);

  $('player-hand').innerHTML = state.player.hand.map((id, i) => {
    const def = cardDef(id);
    const classes = [];
    if (def.cost > state.player.energy) classes.push('unaffordable');
    if (ui.selectedCard === i) classes.push('selected');
    if (ui.dealtIndex === i) classes.push('dealt');
    return cardHTML(id, { classes, keyHint: String(i + 1), attrs: `data-hand="${i}"` });
  }).join('');

  $('log').innerHTML = state.log.map((line) => `<div>${line}</div>`).join('');
  $('scorebar').innerHTML =
    `ROUND ${Math.max(1, state.round)}<br>SCORE ${state.score}`;
  $('end-turn').disabled = ui.busy || state.phase !== 'play' || state.turn !== 'player';
  $('hint').textContent = ui.hint;
}

export function floaterAt(element, text, kind = '') {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `floater ${kind}`;
  div.textContent = text;
  div.style.left = `${rect.left + rect.width / 2}px`;
  div.style.top = `${rect.top + rect.height / 2}px`;
  $('floaters').appendChild(div);
  setTimeout(() => div.remove(), 1150);
}

export function renderTitleCards() {
  $('title-glyphs').innerHTML = Object.values(ELEMENTS)
    .map((el) => elementIcon(el.shape, el.color, 34)).join('');
  $('title-cards').innerHTML = ['phoenixHerald', 'emberKnight', 'tideLeviathan']
    .map((id) => cardHTML(id)).join('');
}
