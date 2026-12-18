"use strict";
/* Emberfall Duels — an original solo deckbuilding card game.
   Climb 8 duels, draft a card after every win, read enemy intents,
   chain 3-card combos. Vanilla JS, seeded RNG, synthesized sound. */
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
let seed = (parseInt(params.get("seed") || "0", 10) || ((Math.random() * 1e9) | 0)) >>> 0;
function rng() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- card pool ---------- */
/* fx fields: dmg, hits, block, heal, poison, draw, energy, str, vuln, weak, lifesteal, exhaust */
const CARDS = {
  strike:   { name: "Ember Strike", icon: "🗡️", cost: 1, kind: "attack", rarity: "starter", text: "Deal 6 damage.", fx: { dmg: 6 } },
  guard:    { name: "Cinder Guard", icon: "🛡️", cost: 1, kind: "skill", rarity: "starter", text: "Gain 6 Block.", fx: { block: 6 } },
  bolt:     { name: "Ember Bolt", icon: "🔥", cost: 2, kind: "attack", rarity: "common", text: "Deal 11 damage.", fx: { dmg: 11 } },
  aegis:    { name: "Aegis Wall", icon: "🏰", cost: 2, kind: "skill", rarity: "common", text: "Gain 12 Block.", fx: { block: 12 } },
  venom:    { name: "Venom Kiss", icon: "☠️", cost: 1, kind: "skill", rarity: "common", text: "Apply 4 Poison.", fx: { poison: 4 } },
  flurry:   { name: "Twin Fangs", icon: "🐺", cost: 1, kind: "attack", rarity: "common", text: "Deal 4 damage twice.", fx: { dmg: 4, hits: 2 } },
  mend:     { name: "Phoenix Mend", icon: "🪶", cost: 1, kind: "skill", rarity: "common", text: "Heal 7 HP. Exhaust.", fx: { heal: 7, exhaust: true } },
  surge:    { name: "Mana Surge", icon: "⚡", cost: 0, kind: "skill", rarity: "common", text: "Gain 1 energy. Draw 1. Exhaust.", fx: { energy: 1, draw: 1, exhaust: true } },
  expose:   { name: "Expose Weakness", icon: "🎯", cost: 1, kind: "skill", rarity: "common", text: "Apply 2 Vulnerable. Draw 1.", fx: { vuln: 2, draw: 1 } },
  sap:      { name: "Sap Strength", icon: "🌫️", cost: 1, kind: "skill", rarity: "common", text: "Enemy loses 2 Strength. Gain 5 Block.", fx: { weak: 2, block: 5 } },
  insight:  { name: "Star Insight", icon: "🔮", cost: 1, kind: "skill", rarity: "uncommon", text: "Draw 3 cards.", fx: { draw: 3 } },
  drain:    { name: "Soul Drain", icon: "🧛", cost: 2, kind: "attack", rarity: "uncommon", text: "Deal 8 damage. Heal for half of it.", fx: { dmg: 8, lifesteal: true } },
  tempest:  { name: "Blade Tempest", icon: "🌪️", cost: 2, kind: "attack", rarity: "uncommon", text: "Deal 3 damage 4 times.", fx: { dmg: 3, hits: 4 } },
  ironwill: { name: "Iron Will", icon: "💪", cost: 1, kind: "power", rarity: "uncommon", text: "Gain 2 Strength for this duel. Exhaust.", fx: { str: 2, exhaust: true } },
  plague:   { name: "Plague Bloom", icon: "🦠", cost: 2, kind: "skill", rarity: "uncommon", text: "Apply 7 Poison. Draw 1.", fx: { poison: 7, draw: 1 } },
  bastion:  { name: "Bastion Stance", icon: "🧱", cost: 1, kind: "skill", rarity: "uncommon", text: "Gain 8 Block and 1 energy next turn.", fx: { block: 8, nextEnergy: 1 } },
  execute:  { name: "Executioner", icon: "🪓", cost: 2, kind: "attack", rarity: "rare", text: "Deal 10 damage, or 22 if the foe is below half HP.", fx: { dmg: 10, execute: 22 } },
  meteor:   { name: "Meteor Call", icon: "☄️", cost: 3, kind: "attack", rarity: "rare", text: "Deal 24 damage. Exhaust.", fx: { dmg: 24, exhaust: true } },
  phoenix:  { name: "Phoenix Heart", icon: "❤️‍🔥", cost: 2, kind: "power", rarity: "rare", text: "Heal 12 HP. Gain 3 Strength. Exhaust.", fx: { heal: 12, str: 3, exhaust: true } },
  gambit:   { name: "Dragon Gambit", icon: "🐉", cost: 1, kind: "attack", rarity: "rare", text: "Deal 5–16 damage at random. Draw 1.", fx: { dmgMin: 5, dmgMax: 16, draw: 1 } },
};
const DRAFT_POOL = Object.keys(CARDS).filter((k) => CARDS[k].rarity !== "starter");
const RARITY_CLASS = { starter: "", common: "", uncommon: "r-power", rare: "r-rare" };

/* ---------- foes of the Ash Court ---------- */
const FOES = [
  { name: "Ash Imp", emoji: "👹", hp: 34, moves: [["attack", 6], ["attack", 8], ["buff", 2]] },
  { name: "Bog Witch", emoji: "🧙‍♀️", hp: 44, moves: [["attack", 8], ["poison", 3], ["attack", 10], ["defend", 10]] },
  { name: "Stone Golem", emoji: "🗿", hp: 62, moves: [["attack", 9], ["defend", 14], ["attack", 13]] },
  { name: "Vampire Countess", emoji: "🧛‍♀️", hp: 58, moves: [["attack", 10], ["drain", 8], ["buff", 2], ["attack", 12]] },
  { name: "Storm Djinn", emoji: "🧞", hp: 66, moves: [["attack", 7], ["multi", 3], ["attack", 14], ["defend", 12]] },
  { name: "Plague Doctor", emoji: "🎭", hp: 74, moves: [["poison", 4], ["attack", 11], ["defend", 12], ["attack", 15]] },
  { name: "Ash Knight", emoji: "♞", hp: 92, moves: [["attack", 13], ["defend", 16], ["buff", 3], ["attack", 17]] },
  { name: "The Ember Dragon", emoji: "🐲", hp: 128, moves: [["attack", 15], ["multi", 4], ["buff", 3], ["attack", 21], ["defend", 18]] },
];
const MODES = {
  story:    { label: "Story", hpMul: 0.8, dmgMul: 0.8, heal: 12, scoreMul: 0.8 },
  normal:   { label: "Normal", hpMul: 1, dmgMul: 1, heal: 8, scoreMul: 1 },
  hardcore: { label: "Hardcore", hpMul: 1.25, dmgMul: 1.3, heal: 5, scoreMul: 1.5 },
};

/* ---------- state ---------- */
let G = null;
function freshGame(mode) {
  return {
    mode, stage: 0, score: 0, turn: 0, cardsPlayed: 0, combos: 0, kills: 0,
    player: { hp: 72, maxHp: 72, block: 0, str: 0, poison: 0 },
    deck: ["strike", "strike", "strike", "strike", "guard", "guard", "guard", "bolt", "venom", "surge"],
    drawPile: [], hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, nextEnergy: 0, playedThisTurn: 0, comboDone: false,
    enemy: null, busy: false, over: false,
  };
}
function spawnEnemy() {
  const f = FOES[G.stage], m = MODES[G.mode];
  const hp = Math.round(f.hp * m.hpMul);
  G.enemy = { name: f.name, emoji: f.emoji, hp, maxHp: hp, block: 0, str: 0, poison: 0, vuln: 0, moves: f.moves, intent: null };
  rollIntent();
}
function rollIntent() {
  const e = G.enemy, mv = pick(e.moves);
  e.intent = { type: mv[0], value: mv[1] };
}
function intentText() {
  const { type, value } = G.enemy.intent, m = MODES[G.mode];
  const atk = Math.round(value * m.dmgMul) + G.enemy.str;
  if (type === "attack") return `⚔️ Attacks for ${atk}`;
  if (type === "multi") return `⚔️ Strikes 3× for ${Math.round(value * m.dmgMul) + G.enemy.str}`;
  if (type === "defend") return `🛡️ Gains ${value} Block`;
  if (type === "buff") return `💪 Gains ${value} Strength`;
  if (type === "poison") return `☠️ Poisons you (${value})`;
  if (type === "drain") return `🧛 Drains ${atk} HP`;
  return "…";
}

/* ---------- sound (synthesized, no assets) ---------- */
let audio = null, muted = false;
function beep(freq, dur, type, vol, slide) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, audio.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* audio unavailable */ }
}
const sfx = {
  play: () => beep(520, 0.12, "triangle", 0.07, 780),
  hit: () => beep(160, 0.18, "sawtooth", 0.09, 70),
  block: () => beep(300, 0.14, "square", 0.05, 220),
  heal: () => { beep(660, 0.16, "sine", 0.07); setTimeout(() => beep(880, 0.2, "sine", 0.07), 90); },
  combo: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.16, "triangle", 0.08), i * 70)),
  win: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.28, "triangle", 0.09), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.34, "sine", 0.09), i * 170)),
  hurt: () => beep(220, 0.2, "sawtooth", 0.08, 110),
};

/* ---------- particles & floating numbers ---------- */
const fx = $("#fx"), fctx = fx.getContext("2d");
let parts = [];
function sizeFx() { fx.width = innerWidth; fx.height = innerHeight; }
addEventListener("resize", sizeFx); sizeFx();
function burst(x, y, colors, n) {
  for (let i = 0; i < (n || 26); i++) parts.push({
    x, y, vx: (rng() - 0.5) * 7, vy: -rng() * 6 - 1, life: 1,
    size: 2 + rng() * 4, color: pick(colors),
  });
}
(function loopFx() {
  fctx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.life -= 0.02;
    fctx.globalAlpha = Math.max(p.life, 0); fctx.fillStyle = p.color;
    fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 7); fctx.fill();
  }
  fctx.globalAlpha = 1;
  requestAnimationFrame(loopFx);
})();
function floatNum(el, text, color) {
  const r = el.getBoundingClientRect(), d = document.createElement("div");
  d.className = "float-num"; d.textContent = text; d.style.color = color;
  d.style.left = (r.left + r.width / 2 - 24 + (rng() - 0.5) * 50) + "px";
  d.style.top = (r.top + 24) + "px";
  document.body.appendChild(d); setTimeout(() => d.remove(), 1100);
}
function centerOf(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

/* ---------- rendering ---------- */
const screens = ["menu", "battle", "draft", "end"];
function show(name) { for (const s of screens) $("#screen-" + s).classList.toggle("hidden", s !== name); }
function log(msg) {
  const box = $("#log"), d = document.createElement("div");
  d.textContent = msg; box.prepend(d);
  while (box.children.length > 6) box.lastChild.remove();
}
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 1900);
}
function cardEl(id, opts) {
  opts = opts || {};
  const c = CARDS[id], b = document.createElement("button");
  b.className = "card r-" + c.kind + " " + (RARITY_CLASS[c.rarity] || "");
  b.innerHTML = `<span class="cost">${c.cost}</span>${opts.key ? `<span class="key">${opts.key}</span>` : ""}
    <div class="art">${c.icon}</div><div class="name">${c.name}</div>
    <div class="type">${c.kind}</div><div class="text">${c.text}</div>
    <div class="rarity">${c.rarity === "starter" ? "◆ starter" : c.rarity === "rare" ? "★ rare" : c.rarity === "uncommon" ? "◆ uncommon" : "● common"}</div>`;
  return b;
}
function statusChips(list) {
  return list.filter(([, , v]) => v > 0).map(([icon, label, v]) =>
    `<span class="status" title="${label}">${icon} ${v}</span>`).join("") || `<span class="status" style="opacity:.45">no effects</span>`;
}
function render() {
  if (!G) return;
  $("#score-chip").textContent = "★ " + G.score;
  $("#stage-track").innerHTML = FOES.map((f, i) =>
    `<i class="${i < G.stage ? "done" : i === G.stage && !G.over ? "now" : ""}" title="${f.name}">${i < G.stage ? "✓" : f.emoji}</i>`).join("");
  const e = G.enemy, p = G.player;
  if (e) {
    $("#enemy-emoji").textContent = e.emoji;
    $("#enemy-name").textContent = `${e.name} · duel ${G.stage + 1}/8`;
    $("#enemy-hp-fill").style.width = Math.max(0, e.hp / e.maxHp * 100) + "%";
    $("#enemy-hp-text").textContent = `❤️ ${Math.max(0, e.hp)} / ${e.maxHp}`;
    $("#enemy-status").innerHTML = statusChips([["🛡️", "Block", e.block], ["💪", "Strength", e.str], ["☠️", "Poison", e.poison], ["🎯", "Vulnerable", e.vuln]]);
    const intent = $("#intent");
    intent.textContent = "Intent: " + intentText();
    intent.classList.toggle("calm", e.intent.type === "defend" || e.intent.type === "buff");
  }
  $("#player-hp-fill").style.width = Math.max(0, p.hp / p.maxHp * 100) + "%";
  $("#player-hp-text").textContent = `❤️ ${Math.max(0, p.hp)} / ${p.maxHp}`;
  $("#player-status").innerHTML = statusChips([["🛡️", "Block", p.block], ["💪", "Strength", p.str], ["☠️", "Poison", p.poison]]);
  $("#energy").innerHTML = Array.from({ length: Math.max(G.maxEnergy, G.energy) }, (_, i) =>
    `<span class="orb ${i < G.energy ? "" : "spent"}">⚡</span>`).join("");
  document.querySelectorAll(".combo-pips i").forEach((el, i) =>
    el.classList.toggle("lit", G.playedThisTurn > i));
  $("#draw-count").textContent = G.drawPile.length;
  $("#discard-count").textContent = G.discard.length;
  const hand = $("#hand"); hand.innerHTML = "";
  G.hand.forEach((id, i) => {
    const el = cardEl(id, { key: i + 1 });
    const tilt = (i - (G.hand.length - 1) / 2) * 3.2;
    el.style.setProperty("--tilt", tilt + "deg");
    el.style.setProperty("--lift", Math.abs(i - (G.hand.length - 1) / 2) * 7 + "px");
    el.classList.add("dealt"); el.style.animationDelay = (i * 0.05) + "s";
    el.disabled = G.busy || G.over || CARDS[id].cost > G.energy;
    el.title = CARDS[id].cost > G.energy ? "Not enough energy" : "Play " + CARDS[id].name;
    el.addEventListener("click", () => playCard(i, el));
    hand.appendChild(el);
  });
  $("#end-turn").disabled = G.busy || G.over;
}

/* ---------- battle flow ---------- */
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!G.drawPile.length) {
      if (!G.discard.length) return;
      G.drawPile = shuffle(G.discard); G.discard = [];
      log("♻️ Discard shuffled back into the draw pile.");
    }
    if (G.hand.length < 9) G.hand.push(G.drawPile.pop());
  }
}
function startDuel() {
  spawnEnemy();
  G.drawPile = shuffle([...G.deck]); G.hand = []; G.discard = []; G.exhaust = [];
  G.player.block = 0; G.player.str = 0; G.player.poison = 0;
  G.turn = 0; show("battle");
  $("#log").innerHTML = "";
  log(`⚔️ Duel ${G.stage + 1}: ${G.enemy.name} blocks your path!`);
  startTurn();
}
function startTurn() {
  G.turn++; G.busy = false; G.playedThisTurn = 0; G.comboDone = false;
  G.player.block = 0;
  G.energy = G.maxEnergy + G.nextEnergy; G.nextEnergy = 0;
  if (G.hand.length < 5) drawCards(5 - G.hand.length);
  $("#turn-banner").textContent = `Your turn · ${G.turn}`;
  render();
}
function damageEnemy(amount, source) {
  const e = G.enemy;
  let dmg = amount;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  const port = $("#enemy-portrait");
  port.classList.add("hit"); setTimeout(() => port.classList.remove("hit"), 220);
  floatNum(port, blocked && !dmg ? "🛡️ blocked" : "-" + dmg, "#fda4af");
  burst(...centerOf(port), ["#ff7a3c", "#f5c451", "#fb7185"], 22);
  sfx.hit();
  log(`${source} hits ${e.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ""}.`);
  return dmg;
}
function damagePlayer(amount, source) {
  const p = G.player;
  const blocked = Math.min(p.block, amount); p.block -= blocked;
  const dmg = amount - blocked; p.hp -= dmg;
  const zone = $("#player-zone");
  zone.classList.add("hit"); setTimeout(() => zone.classList.remove("hit"), 380);
  floatNum(zone, blocked && !dmg ? "🛡️ blocked" : "-" + dmg, "#fca5a5");
  if (dmg > 0) { burst(...centerOf(zone), ["#fb7185", "#f5c451"], 18); sfx.hurt(); } else sfx.block();
  log(`${source} hits you for ${dmg}${blocked ? ` (${blocked} blocked)` : ""}.`);
  return dmg;
}
function playCard(index, el) {
  if (!G || G.busy || G.over) return;
  const id = G.hand[index], c = CARDS[id];
  if (!c || c.cost > G.energy) { toast("⚡ Not enough energy!"); return; }
  G.energy -= c.cost; G.hand.splice(index, 1);
  G.cardsPlayed++; G.playedThisTurn++;
  if (el) { el.classList.add("playing"); el.disabled = true; }
  sfx.play();
  const fxv = c.fx, e = G.enemy, p = G.player;
  let dealt = 0;
  if (fxv.dmg || fxv.dmgMin) {
    let base = fxv.dmgMin ? ri(fxv.dmgMin, fxv.dmgMax) : fxv.dmg;
    if (fxv.execute && e.hp < e.maxHp / 2) base = fxv.execute;
    for (let h = 0; h < (fxv.hits || 1); h++) dealt += damageEnemy(base + p.str, c.icon + " " + c.name);
    if (fxv.lifesteal && dealt > 0) { const heal = Math.ceil(dealt / 2); p.hp = Math.min(p.maxHp, p.hp + heal); floatNum($("#player-zone"), "+" + heal, "#4ade80"); }
  }
  if (fxv.block) { p.block += fxv.block; floatNum($("#player-zone"), "🛡️ +" + fxv.block, "#7dd3fc"); sfx.block(); log(`🛡️ You gain ${fxv.block} Block.`); }
  if (fxv.heal) { p.hp = Math.min(p.maxHp, p.hp + fxv.heal); floatNum($("#player-zone"), "+" + fxv.heal, "#4ade80"); sfx.heal(); log(`🪶 You heal ${fxv.heal} HP.`); }
  if (fxv.poison) { e.poison += fxv.poison; floatNum($("#enemy-portrait"), "☠️ +" + fxv.poison, "#a3e635"); log(`☠️ ${e.name} gains ${fxv.poison} Poison.`); }
  if (fxv.vuln) { e.vuln += fxv.vuln; log(`🎯 ${e.name} is Vulnerable for ${fxv.vuln} turns.`); }
  if (fxv.weak) { e.str = Math.max(0, e.str - fxv.weak); log(`🌫️ ${e.name} loses ${fxv.weak} Strength.`); }
  if (fxv.str) { p.str += fxv.str; floatNum($("#player-zone"), "💪 +" + fxv.str, "#f5c451"); log(`💪 Your Strength rises to ${p.str}.`); }
  if (fxv.energy) { G.energy += fxv.energy; log(`⚡ +${fxv.energy} energy.`); }
  if (fxv.nextEnergy) { G.nextEnergy += fxv.nextEnergy; log("🧱 You will gain +1 energy next turn."); }
  if (fxv.draw) drawCards(fxv.draw);
  (fxv.exhaust ? G.exhaust : G.discard).push(id);
  if (G.playedThisTurn === 3 && !G.comboDone) {
    G.comboDone = true; G.combos++; G.energy += 1;
    G.score += Math.round(25 * MODES[G.mode].scoreMul);
    toast("🔥 COMBO! +1 energy, +25 score"); sfx.combo();
    burst(innerWidth / 2, innerHeight * 0.42, ["#f5c451", "#ff7a3c", "#fff3d6"], 44);
    log("🔥 Three-card combo ignites! +1 energy.");
  }
  G.score += Math.round(2 * MODES[G.mode].scoreMul);
  setTimeout(render, el ? 240 : 0);
  if (e.hp <= 0) setTimeout(winDuel, 480);
}
function endTurn() {
  if (!G || G.busy || G.over || G.enemy.hp <= 0) return;
  G.busy = true;
  G.discard.push(...G.hand); G.hand = [];
  $("#turn-banner").textContent = G.enemy.name + " acts…";
  render();
  setTimeout(enemyAct, 620);
}
function enemyAct() {
  const e = G.enemy, p = G.player, m = MODES[G.mode];
  if (e.poison > 0) {
    e.hp -= e.poison;
    floatNum($("#enemy-portrait"), "☠️ -" + e.poison, "#a3e635");
    log(`☠️ Poison deals ${e.poison} to ${e.name}.`);
    e.poison = Math.max(0, e.poison - 1);
    if (e.hp <= 0) { render(); return setTimeout(winDuel, 500); }
  }
  e.block = 0;
  const { type, value } = e.intent;
  const atk = Math.round(value * m.dmgMul) + e.str;
  const port = $("#enemy-portrait");
  if (type === "attack" || type === "drain" || type === "multi") {
    port.classList.add("attacking");
    setTimeout(() => port.classList.remove("attacking"), 340);
  }
  if (type === "attack") damagePlayer(atk, e.emoji + " " + e.name);
  else if (type === "multi") { for (let i = 0; i < 3; i++) setTimeout(() => { damagePlayer(atk, e.emoji + " " + e.name); render(); }, i * 240); }
  else if (type === "drain") { const d = damagePlayer(atk, e.emoji + " " + e.name); e.hp = Math.min(e.maxHp, e.hp + d); if (d) log(`🧛 ${e.name} drains ${d} HP back.`); }
  else if (type === "defend") { e.block += value; floatNum(port, "🛡️ +" + value, "#7dd3fc"); log(`🛡️ ${e.name} gains ${value} Block.`); }
  else if (type === "buff") { e.str += value; floatNum(port, "💪 +" + value, "#f5c451"); log(`💪 ${e.name} gains ${value} Strength.`); }
  else if (type === "poison") { p.poison += value; floatNum($("#player-zone"), "☠️ +" + value, "#a3e635"); log(`☠️ You are poisoned (${value}).`); }
  if (e.vuln > 0) e.vuln--;
  render();
  setTimeout(() => {
    if (p.poison > 0) {
      p.hp -= p.poison;
      floatNum($("#player-zone"), "☠️ -" + p.poison, "#a3e635");
      log(`☠️ Poison deals ${p.poison} to you.`);
      p.poison = Math.max(0, p.poison - 1);
    }
    if (p.hp <= 0) return gameOver(false);
    rollIntent();
    startTurn();
  }, type === "multi" ? 950 : 620);
}
function winDuel() {
  if (G.over) return;
  G.kills++;
  const gained = Math.round((120 + G.stage * 40 + Math.max(0, G.player.hp)) * MODES[G.mode].scoreMul);
  G.score += gained;
  burst(...centerOf($("#enemy-portrait")), ["#f5c451", "#ff7a3c", "#4ade80", "#7dd3fc"], 70);
  sfx.win();
  if (G.stage >= FOES.length - 1) return gameOver(true);
  const heal = MODES[G.mode].heal;
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + heal);
  G.stage++;
  $("#draft-title").textContent = `🏆 ${FOES[G.stage - 1].name} defeated!`;
  $("#draft-sub").textContent = `+${gained} score · healed ${heal} HP · next: ${FOES[G.stage].emoji} ${FOES[G.stage].name}. Draft one card into your deck (${G.deck.length} cards):`;
  const offers = shuffle([...DRAFT_POOL]).slice(0, 3);
  const box = $("#draft-cards"); box.innerHTML = "";
  for (const id of offers) {
    const el = cardEl(id);
    el.addEventListener("click", () => {
      G.deck.push(id); toast(`🃏 ${CARDS[id].name} added to your deck!`); sfx.heal();
      startDuel();
    });
    box.appendChild(el);
  }
  show("draft"); render();
}
function gameOver(won) {
  G.over = true;
  if (won) G.score += Math.round(500 * MODES[G.mode].scoreMul);
  const best = Math.max(G.score, +(localStorage.getItem("emberfall-best") || 0));
  try { localStorage.setItem("emberfall-best", best); } catch (e) { /* private mode */ }
  $("#end-emoji").textContent = won ? "🏆" : "💀";
  $("#end-title").textContent = won ? "Champion of Emberfall!" : "The Ash Court claims you…";
  $("#end-sub").textContent = won
    ? "The Ember Dragon falls and dawn breaks over the court. Your deck was a work of art."
    : `You fell in duel ${G.stage + 1} against ${G.enemy.name}. Shuffle up and climb again — every run drafts a different deck.`;
  $("#end-stats").innerHTML = [
    ["★ " + G.score, "SCORE"], [G.kills + " / 8", "DUELS WON"],
    [G.cardsPlayed, "CARDS PLAYED"], [G.combos, "COMBOS"],
    [G.deck.length, "DECK SIZE"], ["★ " + best, "BEST SCORE"],
  ].map(([v, l]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join("");
  show("end"); render();
  if (won) { sfx.win(); burst(innerWidth / 2, innerHeight * 0.35, ["#f5c451", "#ff7a3c", "#4ade80", "#c084fc"], 110); }
  else sfx.lose();
}

/* ---------- wiring ---------- */
let selectedMode = "normal";
document.querySelectorAll(".mode").forEach((b) => b.addEventListener("click", () => {
  selectedMode = b.dataset.mode;
  document.querySelectorAll(".mode").forEach((x) => x.classList.toggle("selected", x === b));
  beep(660, 0.08, "triangle", 0.05);
}));
function newRun() { G = freshGame(selectedMode); startDuel(); }
$("#start-btn").addEventListener("click", newRun);
$("#again-btn").addEventListener("click", newRun);
$("#menu-btn").addEventListener("click", () => { show("menu"); refreshBest(); });
$("#end-turn").addEventListener("click", endTurn);
$("#skip-draft").addEventListener("click", () => { G.score += 15; startDuel(); });
$("#help-btn").addEventListener("click", () => $("#help-modal").classList.remove("hidden"));
$("#help-close").addEventListener("click", () => $("#help-modal").classList.add("hidden"));
$("#help-modal").addEventListener("click", (ev) => { if (ev.target.id === "help-modal") ev.target.classList.add("hidden"); });
$("#mute-btn").addEventListener("click", toggleMute);
$("#draw-pile").addEventListener("click", () => { if (G) toast(`🂠 ${G.drawPile.length} in draw pile · deck of ${G.deck.length}`); });
$("#discard-pile").addEventListener("click", () => { if (G) toast(`🗑 ${G.discard.length} discarded · ${G.exhaust.length} exhausted`); });
function toggleMute() { muted = !muted; $("#mute-btn").textContent = muted ? "✕" : "♪"; toast(muted ? "🔇 Sound off" : "♪ Sound on"); }
addEventListener("keydown", (ev) => {
  if (ev.key === "m" || ev.key === "M") return toggleMute();
  if (!G || $("#screen-battle").classList.contains("hidden")) return;
  if (ev.key === "e" || ev.key === "E" || ev.key === "Enter") return endTurn();
  const n = parseInt(ev.key, 10);
  if (n >= 1 && n <= G.hand.length) playCard(n - 1, $("#hand").children[n - 1]);
});
function refreshBest() {
  const best = +(localStorage.getItem("emberfall-best") || 0);
  $("#best-score").textContent = best ? `★ Best score ${best}` : "★ No runs yet — set a record!";
}
refreshBest();

/* ---------- deterministic screenshot scenes (?shot=start|play|end&seed=1) ---------- */
if (SHOT === "play" || SHOT === "draft" || SHOT === "end") {
  G = freshGame("normal");
  G.stage = SHOT === "end" ? 7 : 3;
  G.deck.push("meteor", "insight", "drain", "ironwill");
  G.score = SHOT === "end" ? 1840 : 640;
  G.kills = SHOT === "end" ? 8 : 3;
  G.cardsPlayed = SHOT === "end" ? 96 : 41;
  G.combos = SHOT === "end" ? 9 : 4;
  if (SHOT === "end") {
    spawnEnemy(); G.enemy.hp = 0; G.player.hp = 38;
    gameOver(true);
  } else if (SHOT === "draft") {
    spawnEnemy(); G.player.hp = 51;
    show("draft");
    $("#draft-title").textContent = "🏆 Stone Golem defeated!";
    $("#draft-sub").textContent = "+286 score · healed 8 HP · next: 🧛‍♀️ Vampire Countess. Draft one card into your deck (13 cards):";
    const box = $("#draft-cards"); box.innerHTML = "";
    for (const id of ["meteor", "drain", "phoenix"]) box.appendChild(cardEl(id));
    render();
  } else {
    spawnEnemy();
    G.enemy.hp = 39; G.enemy.poison = 3; G.enemy.vuln = 2; G.enemy.block = 6;
    G.enemy.intent = { type: "attack", value: 12 };
    G.player.hp = 54; G.player.block = 6; G.player.str = 2;
    G.hand = ["meteor", "flurry", "aegis", "venom", "insight"];
    G.drawPile = ["strike", "guard", "bolt", "guard", "strike", "surge", "strike"];
    G.discard = ["guard", "strike"];
    G.energy = 3; G.turn = 4; G.playedThisTurn = 2;
    show("battle");
    $("#log").innerHTML = "";
    log("🔥 Ember Bolt hits Vampire Countess for 13.");
    log("☠️ Venom Kiss: Vampire Countess gains 4 Poison.");
    log("🛡️ You gain 6 Block.");
    $("#turn-banner").textContent = "Your turn · 4";
    render();
    $("#turn-banner").textContent = "Your turn · 4";
  }
} else {
  show("menu");
}
