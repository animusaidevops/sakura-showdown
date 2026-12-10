/* Sakura Showdown — feature pass 2 (loaded after holidays.js; same override pattern: window.fn = wrapper).
   1. Take-turns-later games for family in other homes (state on the invites Worker, keyed by family code)
   2. Family trophy shelf (fun titles for everyone, never a "worst")
   3. Biscuit's daily treat (one free roll a day, no streaks, no guilt)
   4. Read-aloud with the device's own built-in voice (on-device only)
   5. Bedtime mode (grown-ups): daily play time + bedtime; stops AFTER the current game, never mid-game
   6. Trevor's weekend challenge: silly rule twists vs the puppy, rare Trevor stickers */
(function () {
  'use strict';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e };
  const aniOk = id => ANIMALS.some(a => a.id === id) ? id : 'fox'; // unknown avatar (newer app) -> Fox
  const aniName = id => (ANIMALS.find(a => a.id === id) || { name: 'Puppy' }).name;
  const jget = (k, d) => { try { const v = JSON.parse(lsGet(k) || 'null'); return v == null ? d : v } catch (_) { return d } };
  const onTitle = () => $('sTitle').classList.contains('on');

  /* ---------- styles + markup ---------- */
  const css = el('style'); css.textContent = `
.trow{display:flex;align-items:center;gap:8px;background:#fff;margin:6px 0;padding:8px 10px;box-shadow:0 -3px 0 0 var(--ink),0 3px 0 0 var(--ink),-3px 0 0 0 var(--ink),3px 0 0 0 var(--ink);font-size:20px;text-align:left}
.trow .spr{width:36px;height:36px;flex:none}.trow .who{flex:1;min-width:0}.trow .who b{display:block;font-size:20px}.trow .who small{font-size:17px;opacity:.8}
.trow .btn{font-size:10px;padding:8px 9px;margin:0;flex:none}
.tbadge{display:table;margin-bottom:2px;background:var(--peach,#FFAA85);font-family:var(--font-pixel);font-size:9px;padding:3px 6px;margin-top:3px}
.chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
#sleepOv,#treatOv{background:rgba(59,47,74,.6);z-index:92}
#sleepOv .spr,#treatOv .spr.big{width:120px;height:120px}
#sleepPup{animation:yawn 2.4s ease-in-out infinite}
@keyframes yawn{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg) scale(1.04)}}
.calm #sleepPup{animation:none}
#zzz{font-family:var(--font-pixel);font-size:18px;color:var(--plum);height:22px}
#titleExtra .btn{font-size:12px}
@media (max-width:500px){#titleExtra .btn{font-size:10px;padding:8px 8px}}
.tvlock{opacity:.25;filter:grayscale(1)}`;
  document.head.appendChild(css);

  function screen(id, html) { const d = el('div', 'screen bgme'); d.id = id; d.style.justifyContent = 'flex-start'; d.innerHTML = html; document.body.appendChild(d); d.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { sfx.tap(); toMenu() }); return d }
  screen('sTurns', `<h2>Take turns later</h2>
  <div class="note" style="max-width:640px;font-size:20px">Play with family in other homes! Take your turn whenever you like. The next player gets a ping. Up to 5 games at once, and each game lasts 7 days.</div>
  <div id="turnMsg" class="note" style="font-size:20px"></div>
  <div id="turnList" style="width:100%;max-width:640px"></div>
  <div class="row"><button class="btn y" id="turnNew">NEW GAME</button><button class="btn p" id="turnTrophy">TROPHY SHELF</button><button class="btn" data-done>DONE</button></div>`);
  screen('sTurnPick', `<h2>Who is playing?</h2>
  <div class="note" style="font-size:20px">Pick 1 to 3 family members. You go first!</div>
  <div class="chips" id="turnPick" style="max-width:640px"></div>
  <div id="turnPickMsg" class="note" style="font-size:20px"></div>
  <div class="row"><button class="btn g" id="turnGo">START</button><button class="btn w" id="turnBack">BACK</button></div>`);
  screen('sTrophy', `<h2>Family trophy shelf</h2>
  <div class="note" style="font-size:20px">Everyone in the family gets a title!</div>
  <div id="trophyList" style="width:100%;max-width:640px"></div>
  <div class="row"><button class="btn y" data-done>DONE</button></div>`);
  const ov = (id, html) => { const d = el('div', 'ov'); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d };
  ov('sleepOv', `<div class="pxbox" style="padding:22px;text-align:center;max-width:520px"><img id="sleepPup" class="spr" alt=""><div id="zzz">z z Z</div><h2 id="sleepTitle" style="margin:6px 0"></h2><div id="sleepText" class="note" style="font-size:22px"></div><div class="row"><button class="btn y" id="sleepOk">GOOD NIGHT!</button></div></div>`);
  ov('treatOv', `<div class="pxbox" style="padding:22px;text-align:center;max-width:520px"><img id="treatPup" class="spr" style="width:72px;height:72px" alt=""><h2 id="treatTitle" style="margin:6px 0"></h2><img id="treatImg" class="spr big" alt=""><div id="treatText" class="note" style="font-size:22px"></div><div class="row"><button class="btn y" id="treatOk">YAY!</button></div></div>`);

  // title: one extra row of buttons
  const tRow = el('div', 'row'); tRow.id = 'titleExtra'; tRow.style.marginTop = '2px';
  tRow.innerHTML = `<button class="btn g" id="turnsBtn" style="display:none">TAKE TURNS &#x1F4EC;<br><span id="turnsSub" style="font-size:10px">family, any time</span></button><button class="btn p" id="trophyBtn" style="display:none">TROPHIES &#x1F3C6;</button><button class="btn y" id="treatBtn" style="display:none;animation:pulse 1s steps(2) infinite">&#x1F9B4; TREAT!</button><button class="btn p" id="weekendBtn" style="display:none">TREVOR'S WEEKEND<br><span style="font-size:10px">CHALLENGE!</span></button>`;
  { const t = $('sTitle'), rows = t.querySelectorAll(':scope > .row'); t.insertBefore(tRow, rows[rows.length - 1]) }

  /* =====================================================================
     4. READ-ALOUD: pre-recorded puppy voice for every fixed line (voice/*.mp3, bundled, works offline);
        the device's own voice only for dynamic text (names etc.). Nothing leaves the device.
     ===================================================================== */
  const SP = window.speechSynthesis, hasTTS = !!(SP && typeof SpeechSynthesisUtterance !== 'undefined');
  const canSpeak = hasTTS || typeof Audio !== 'undefined';
  let voices = [];
  const loadVoices = () => { try { voices = SP.getVoices().filter(v => v.localService !== false && /^en/i.test(v.lang)) } catch (_) { voices = [] } };
  if (hasTTS) { loadVoices(); try { SP.addEventListener('voiceschanged', loadVoices) } catch (_) {} }
  // best on-device voice: Premium > Enhanced > known friendly voices > any English
  const voiceScore = v => (/premium/i.test(v.name + ' ' + v.voiceURI) ? 40 : 0) + (/enhanced/i.test(v.name + ' ' + v.voiceURI) ? 30 : 0) +
    (/samantha|karen|moira|tessa|zira|aria|jenny|ava|allison|susan|female/i.test(v.name) ? 10 : 0) + (/en-US/i.test(v.lang) ? 2 : 0);
  const bestVoice = () => voices.slice().sort((a, b) => voiceScore(b) - voiceScore(a))[0];
  const speakOn = () => canSpeak && lsGet('cb_speak') === '1';
  const cleanT = text => fillPup(String(text || '')).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/gu, '').replace(/\s+/g, ' ').trim();
  const vkey = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');   // same as tools/voice-lines.mjs (spacing never matters)
  let VIDX = null, vLoad = null, playing = null, playSeq = 0;
  const voiceIndex = () => vLoad || (vLoad = fetch('voice/index.json').then(r => r.ok ? r.json() : {}).then(j => (VIDX = j || {})).catch(() => (VIDX = {})));
  if (lsGet('cb_speak') === '1') voiceIndex();
  const clip = t => VIDX && VIDX[vkey(t)];
  // Trevor has his own recorded voice (wise old British grandpa spider). His trick lines name players, so he speaks a
  // name-free version: "your" when the trick hit this device's player, otherwise a general one; the screen shows the names.
  const tclip = t => VIDX && VIDX['trevor' + vkey(t)];
  const TREV = {
    snatch: ['Hehehe! I snatched one of your cards! Here, take a random card instead.', 'Hehehe! I snatched a card! Here, take a random card instead.'],
    swap1: ['Switcheroo! I swapped one of your cards!', 'Switcheroo! I swapped one card between two players!'],
    reshuffle: ['Shuffle shuffle! You have to reshuffle your WHOLE hand!', 'Shuffle shuffle! Somebody has to reshuffle their WHOLE hand!'],
    gift: ['I brought you a present... it is an EXTRA CARD! Mwahaha!', 'I brought a present... it is an EXTRA CARD! Mwahaha!'],
    swapall: ['TOTAL CHAOS! I swapped your WHOLE hand!', 'TOTAL CHAOS! I swapped two WHOLE hands!'] };
  const TREV_WIN = ['Nooo! My sneaky tricks failed!', 'Mwahaha! Try again if you dare!', 'Grrr... no fair! REMATCH?!', 'Grrr... rematch?!'];
  window.trevLines = () => [].concat(...Object.values(TREV), Object.keys(CINFO).map(c => 'I spun a web on the pile! Now the color is ' + CINFO[c].n + '!'), TREV_WIN); // tools/voice-lines.mjs
  function trevLine(ev) {
    if (ev.k === 'color') return cleanT(ev.text);
    const me = myIdx(), mine = G.mode !== 'pass' && (ev.t === me || ev.o === me && (ev.k === 'swap1' || ev.k === 'swapall'));
    return TREV[ev.k] ? TREV[ev.k][mine ? 0 : 1] : '';
  }
  // Fixed spoken phrases for text that has names / numbers in it: the screen shows the full text, the voice plays one
  // recorded phrase (never the device voice mixed with clips). The Narrator reads BOON/DOOM boxes + game announcements.
  const nclip = t => VIDX && VIDX['narrator' + vkey(t)];
  const MYS_SAY = {
    poof: 'BOON! Magic Eraser! Poof! One card vanished!', poof2: 'BOON! Double Poof! Two cards vanished! Wowee!',
    unicorn: 'BOON! Unicorn Magic! A card turned into a Wild card! Sparkle sparkle!', shield: 'BOON! Bubble Shield! The next Surprise card will bounce right off!',
    potato: 'BOON! Hot Potato! A card got tossed away! Hot hot hot!', rocket: 'BOON! Rocket Shoes! An extra turn! Zoom!',
    clover: 'BOON! Lucky Clover! Next time, the card machine gives nothing!', cookie: 'BOON! Cookie Crunch! Two cards munched, just one spit out! Crunch crunch!',
    broom: 'BOON! Spider Broom! No more Trevor tricks on this player! Shoo, Trevor!',
    sock: 'DOOM! Stinky Sock! Pee-yew! One extra card!', pie: 'DOOM! Pie in the Face! Splat! Two extra cards!', banana: 'DOOM! Banana Peel! Slip! The next turn is missed!',
    crab: 'DOOM! Pinchy Crab! Pinch pinch! One extra card, and a missed turn!', bee: 'DOOM! Buzzy Bees! Bzzz! Everyone else takes one extra card!',
    tornado: 'DOOM! Twisty Tornado! Whoosh! A brand new hand, plus one extra card!', ghost: 'DOOM! Spooky Ghost! Boo! Three extra cards!',
    web: 'DOOM! Sticky Web! Next time, the card machine goes one extra time!', storm: 'DOOM! Thunder Cloud! Rumble rumble! Next turn, use the card machine!',
    butter: 'DOOM! Butterfingers! Oops! A card got dropped and swapped!', empty: 'EMPTY BOX! The box was empty! Better luck next time!' };
  const rainbowSay = c => 'BOON! Rainbow Wish! The color is now ' + CINFO[c].n + '!';
  const mysSay = ev => ev.k === 'rainbow' ? (G.S && CINFO[G.S.color] ? rainbowSay(G.S.color) : '') : MYS_SAY[ev.k] || '';
  const EMPTIES = () => Object.values(MACHINES).map(m => m.empty);
  const N = 'n', P = 'p', QUIET = ''; // who says it
  const SAYMAP = [
    [/^FLIP! Turn order switched!$/, N, 'FLIP! Turn order switched!'], [/ is skipped!$/, N, 'Skipped!'],
    [/^ROCKET SHOES! .+ goes again!/, N, 'Rocket Shoes! Another turn! Zoom!'], [/^THUNDER CLOUD! .+ must use the /, N, 'Thunder Cloud! Time to use the card machine!'],
    [/BUBBLE SHIELD bounced the surprise away/, N, 'Bubble Shield! The surprise bounced away! Boing!'], [/ slipped and missed a turn!/, N, 'Slipped on a banana! Missed a turn! Oopsie!'],
    [/^DAILY SURPRISE!/, N, 'DAILY SURPRISE! Everyone gets a free BOON box today!'], [/^LUCKY CLOVER! The .+ gave NOTHING!$/, N, 'Lucky Clover! The card machine gave nothing!'],
    [/^STICKY WEB! The .+ goes one extra time!$/, N, 'Sticky Web! The card machine goes one extra time!'],
    [/ forgot to shout LAST CARD!/, N, 'Oops! Forgot to shout LAST CARD! Two extra cards!'], [/ shouted LAST CARD!/, N, 'LAST CARD! Only one card left!'],
    [/^You \+ Robo-Buddy vs TREVOR!$/, N, 'You plus Robo-Buddy versus Trevor!'],
    [/^You got (\d+) cards?!$/, N, m => +m[1] >= 1 && +m[1] <= 8 ? 'You got ' + m[1] + ' card' + (m[1] === '1' ? '' : 's') + '!' : ''],
    [/ got \d+ cards?!$/, QUIET, ''],
    [/^Woof! I'm /, P, 'Woof! I love my new name!'], [/ is getting sleepy\.\.\. this is the LAST game!$/, P, "I'm getting sleepy... this is the LAST game!"],
    [/^You joined .+ family!$/, P, 'You joined the family!'], [/^Waiting for /, P, 'Waiting for the next player!'],
    [/ took a turn\. YOUR TURN!$/, P, 'YOUR TURN!'], [/^Win \d+ games to unlock!$/, P, 'Win more games to unlock this!'],
    [/^YOU WIN, /, P, 'You win! You did it!'], [/^(?!TEAM |TREVOR ).+ WINS!$/, P, "Good game! Let's play again!"] ];
  function fixedFor(t) {
    if (EMPTIES().includes(t)) return { who: N, text: t };
    for (const [re, who, ph] of SAYMAP) { const m = re.exec(t); if (m) return { who, text: typeof ph === 'function' ? ph(m) : ph } }
    return null }
  // every fixed phrase, for tools/voice-lines.mjs
  window.voiceExtra = () => {
    const n = [].concat(Object.values(MYS_SAY), Object.keys(CINFO).map(rainbowSay), EMPTIES(),
      SAYMAP.filter(r => r[1] === N && typeof r[2] === 'string').map(r => r[2]), [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'You got ' + i + ' card' + (i > 1 ? 's' : '') + '!'));
    const p = [].concat(SAYMAP.filter(r => r[1] === P).map(r => r[2]), ['This game is over!', 'Approved!', 'Not added.', "You're in the family!", 'A sticker for you!', 'New message!',
      'I found a treat for you!', 'A new sticker!', 'A new hat!', ...SLEEP, ...Object.values(LVSAY)]);
    return { narrator: n, biscuit: p } };
  const SLEEP = ["*Yaaawn* It's bedtime! Sweet dreams! Let's play again in the morning.", "*Yaaawn* That's all the playing for today. You did great! Let's play again tomorrow."];
  const LVSAY = { easy: 'EASY: No dooms! Mystery boxes only help.', normal: 'NORMAL: Boons and dooms!', silly: 'SILLY: A mystery box EVERY turn!' };
  // One shared <audio> element, unlocked on the first tap (iOS only lets an element play without a tap once it has
  // played from one), so every later clip can start on its own. iOS: audio session "playback" (silent switch doesn't mute).
  let VA = null; const va = () => VA || (VA = typeof Audio !== 'undefined' ? new Audio() : null);
  function unlockAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (_) {}
    try { const c = window.ac && window.ac(); if (c) { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0) } } catch (_) {}
    try { const a = va(); if (a && !playing) { a.muted = true; a.src = 'voice/v062.mp3'; const pr = a.play(); const back = () => { if (!playing) { a.pause() } a.muted = false };
      if (pr && pr.then) pr.then(back, back); else back() } } catch (_) {}
  }
  { const UE = ['pointerdown', 'touchend', 'keydown'], first = () => { UE.forEach(x => window.removeEventListener(x, first, true)); unlockAudio() }; UE.forEach(e => window.addEventListener(e, first, true)) }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (_) {}
  function playClips(files, onDone) { // onDone: called once the last clip has finished (not when interrupted)
    const seq = ++playSeq; let i = 0; const a = va(); if (!a) return false;
    const next = () => { if (seq !== playSeq || i >= files.length) { if (seq === playSeq) { playing = null; if (onDone) onDone() } return }
      let done = false; const fin = () => { if (!done && seq === playSeq) { done = true; next() } }; // each clip advances once (ended / error / refused)
      a.onended = fin; a.onerror = fin; a.muted = false; a.src = 'voice/' + files[i++]; playing = a; const pr = a.play(); if (pr && pr.catch) pr.catch(fin) };
    next(); return true;
  }
  function ttsSay(t) {
    if (!hasTTS) return false;
    try {
      if (!voices.length) loadVoices();
      const v = bestVoice();
      if (!v && voices.length === 0 && SP.getVoices().length) return false; // only online voices here: stay quiet (on-device only)
      const u = new SpeechSynthesisUtterance(t.slice(0, 280)); if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-US';
      u.rate = .95; u.pitch = 1.15; SP.speak(u); return true;
    } catch (_) { return false }
  }
  // say(text): one pre-recorded clip, or a clip per sentence, else the device voice
  function say(text, force) {
    if (!(force ? canSpeak : speakOn())) return false;
    const t = cleanT(text); if (!t) return false;
    if (!VIDX) { voiceIndex().then(() => sayNow(t)); return true }
    return sayNow(t);
  }
  function sayNow(t) {
    const pn = pup(), one = clip(t) || (pn && t.includes(pn) && clip(t.split(pn).join('your puppy friend'))); if (one) return playClips([one]); // typed puppy names: the name-free recording
    const parts = (t.match(/[^.!?]+[.!?]*/g) || []).map(x => x.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every(clip)) return playClips(parts.map(clip));
    return ttsSay(t);
  }
  // sayParts([...]): play the pieces as clips when every piece has one, else read the whole sentence with the device voice
  function sayParts(parts, force) {
    if (!(force ? canSpeak : speakOn())) return false;
    const ps = parts.filter(Boolean).map(cleanT);
    const go = () => ps.every(clip) ? playClips(ps.map(clip)) : ttsSay(ps.join(' '));
    if (!VIDX) { voiceIndex().then(go); return true }
    return go();
  }
  function sayN(text) { // the Narrator: its own clip, else the device voice reads the same fixed phrase
    if (!speakOn() || !text) return false;
    const go = () => { const c = nclip(text); return c ? playClips([c]) : ttsSay(text) };
    if (!VIDX) { voiceIndex().then(go); return true } return go() }
  function sayFixed(text, force) { // full on-screen text in, the right recorded phrase out
    const t = cleanT(text); if (!t) return false;
    const f = fixedFor(t); if (!f) return say(t, force);
    if (!f.text || f.who === QUIET) return false;
    return f.who === N ? sayN(f.text) : say(f.text, force) }
  const hush = () => { playSeq++; try { if (playing) { playing.pause(); playing = null } } catch (_) {} try { hasTTS && SP.cancel() } catch (_) {} };
  window.sayAloud = say; window.sayParts = sayParts;
  // hooks: card plays, your turn + top card, toasts, Trevor, mystery boxes, chat + stickers, tutorial, wins
  const _act = window.act; window.act = function (a) {
    if (speakOn() && a && a.t === 'play' && G.S) { const c = G.S.players[myIdx()].hand.find(x => x.id === a.id); if (c) { hush(); sayParts([cardName(c), c.c === 'wild' && a.color ? CINFO[a.color].n : '']) } }
    return _act(a) };
  const _toast = window.toast; window.toast = function (t) { _toast(t); sayFixed(t) };
  const _trev = window.showTrevor; window.showTrevor = function (ev) { _trev(ev); if (!speakOn() || !ev) return; hush();
    // his bubble stays up until his clip has finished (at least the usual 3.2 s; 6 s at most if the clip never reports back)
    const shown = Date.now(), closeAfter = () => { clearTimeout(trevT); trevT = setTimeout(closeTrevor, Math.max(0, 3200 - (Date.now() - shown)) + 250) };
    const go = () => { const c = tclip(trevLine(ev)); if (!c) return sayNow(cleanT('Trevor says: ' + ev.text));
      clearTimeout(trevT); trevT = setTimeout(closeTrevor, 6000); return playClips([c], closeAfter) };
    if (!VIDX) { voiceIndex().then(go); return } go() };
  const _mys = window.showMys; window.showMys = function (ev) { _mys(ev); if (ev) sayN(mysSay(ev)) };
  const _stk = window.showStk; window.showStk = function (p, i, mine) { _stk(p, i, mine); const s = CSTK[i | 0], O = G.S && G.S.players[p | 0]; if (s && O && !mine) { if (speakOn() && clip(s[1])) sayParts([s[1]]); else say('A sticker for you!') } };
  const _rc = window.recvChat; window.recvChat = function (text, p, ty) { const r = _rc(text, p, ty); const O = G.S && G.S.players[p | 0]; if (O && (p | 0) !== myIdx()) { if (!ty && QUICK.includes(text)) { if (speakOn() && clip(text)) sayParts([text]); else say('New message!') } else if (ty && r) say('New message!') } return r }; // ty: typed family chat (already filtered)
  const _tut = window.tutShow; window.tutShow = function () { _tut(); if (G.tut) { hush(); say($('coachText').textContent) } };
  // "your turn" + the top card, once per turn
  let spokeTurn = null;
  function sayTurn() { const S = G.S; if (!S || !speakOn() || S.winner !== null) return; const me = myIdx(); if (S.turn !== me || G.mode === 'pass' && G.viewer !== S.turn) return;
    const k = S.gid + ':' + S.turns; if (spokeTurn === k) return; spokeTurn = k; const t = topCard(S);
    setTimeout(() => sayParts(['Your turn!', 'The top card is', cardName(t), t.c === 'wild' ? 'color ' + CINFO[S.color].n : '']), 900) }
  // settings toggle + rules button
  { const calmRow = $('setCalm').closest('.setrow'), r = el('div', 'setrow'); r.innerHTML = '<span id="setSpeakLbl">Read aloud</span><button class="btn" id="setSpeak"></button>'; calmRow.after(r);
    $('setSpeak').onclick = () => { if (!canSpeak) return; lsSet('cb_speak', speakOn() ? '0' : '1'); renderSettings(); sfx.tap(); if (speakOn()) voiceIndex(), say("Hi! I'm " + pup() + "! I will read the cards to you.") };
    const how = $('sHow'), b = el('button', 'btn g', 'READ TO ME \u{1F50A}'); b.id = 'howSay'; b.style.margin = '6px';
    b.onclick = () => { sfx.tap(); hush(); const box = how.querySelector('.pxbox'); say(box ? box.innerText.replace(/\*/g, '') : '', true) };
    if (canSpeak) how.insertBefore(b, how.querySelector('.pxbox')) }
  const _rs = window.renderSettings; window.renderSettings = function () { _rs(); const b = $('setSpeak'); if (!b) return;
    if (!canSpeak) { b.textContent = 'N/A'; b.classList.add('w'); b.disabled = true; $('setSpeakLbl').textContent = 'Read aloud (no voice on this device)'; return }
    const v = speakOn(); b.textContent = v ? 'ON' : 'OFF'; b.classList.toggle('g', v); b.classList.toggle('w', !v); $('setSpeakLbl').textContent = 'Read aloud (' + pup() + ' reads cards)' };

  /* =====================================================================
     5. BEDTIME MODE (grown-ups corner). Never cuts a game: it only stops NEW games.
     ===================================================================== */
  const clock = () => (typeof window.CB_CLOCK === 'function' ? window.CB_CLOCK() : Date.now()); // tests can move time
  function bedCfg() { const c = jget('cb_bed', {}) || {}; const hm = v => typeof v === 'string' && /^\d\d:\d\d$/.test(v) ? v : '';
    return { limit: Math.max(0, Math.min(600, c.limit | 0)), bed: hm(c.bed), wake: hm(c.wake) || '07:00', quiet: c.quiet !== false } }
  const bedOn = c => c.limit > 0 || !!c.bed;
  const minsOf = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m };
  const inWin = (a, b, m) => a === b ? false : a < b ? (m >= a && m < b) : (m >= a || m < b);
  const dayKey = () => { const d = new Date(clock()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() };
  function played() { const p = jget('cb_play', {}) || {}; return p.day === dayKey() ? Math.max(0, p.sec | 0) : 0 }
  function bedReason() {
    const c = bedCfg(); if (!bedOn(c)) return null;
    const d = new Date(clock()), m = d.getHours() * 60 + d.getMinutes();
    if (c.bed && inWin(minsOf(c.bed), minsOf(c.wake), m)) return 'bed';
    const q = jget('cb_fam_quiet', null);
    if (c.quiet && fam() && q && /^\d\d:\d\d$/.test(q.start || '') && /^\d\d:\d\d$/.test(q.end || '') && inWin(minsOf(q.start), minsOf(q.end), m)) return 'bed';
    if (c.limit > 0 && played() >= c.limit * 60) return 'time';
    return null }
  const midGame = () => !!(G.S && G.S.winner === null && G.mode);
  let lastTick = clock(), warned = null;
  function bedTick() { // counts real play time (app visible + a game in progress)
    const t = clock(), dt = Math.min(15, Math.max(0, (t - lastTick) / 1000)); lastTick = t;
    if (!midGame() || document.hidden || (G.mode === 'async' && G.S.turn !== G.me)) return;
    const p = { day: dayKey(), sec: played() + dt }; lsSet('cb_play', JSON.stringify(p));
    const r = bedReason(); if (r && warned !== G.S.gid) { warned = G.S.gid; toast(pup() + ' is getting sleepy... this is the LAST game!') } }
  setInterval(bedTick, 5000);
  window.bedTick = bedTick; window.bedReason = bedReason;
  function showSleep() {
    const r = bedReason() || 'time';
    $('sleepPup').src = sprite('pup'); $('sleepTitle').textContent = pup() + ' is sleepy!';
    $('sleepText').textContent = r === 'bed' ? "*Yaaawn* It's bedtime! Sweet dreams! Let's play again in the morning." : "*Yaaawn* That's all the playing for today. You did great! Let's play again tomorrow.";
    $('sleepOv').classList.add('on'); say($('sleepText').textContent) }
  $('sleepOk').onclick = () => { sfx.tap(); $('sleepOv').classList.remove('on') };
  window.showSleep = showSleep;
  const gate = () => { if (bedReason() && !midGame()) { showSleep(); return false } return true };
  // new games start from these buttons: stop them politely while resting (capture phase, before their own handlers)
  const PLAYS = '[data-go],#bossBtn,#famRow button,#friendRow button,#inviteBanner,#weekendBtn,#setTut,#howTut,#rematchBtn,.tplay,#turnGo';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(PLAYS); if (b && bedReason() && !(b.id === 'rematchBtn' ? false : midGame())) { e.stopImmediatePropagation(); e.preventDefault(); if (b.id === 'rematchBtn') $('winOv').classList.remove('on'); showSleep() } }, true);
  const _oi = window.openInvite; window.openInvite = function (room) { if (!gate()) return; return _oi(room) };
  const _jg = window.joinGame; window.joinGame = function (code, auto, quick, resume) { if (!resume && !midGame() && bedReason()) { toMenu(); showSleep(); return } return _jg(code, auto, quick, resume) };
  // after the last game: no rematch; going back to the menu shows the sleepy puppy
  let sleepNext = false;
  const _tm = window.toMenu; window.toMenu = function () { const wasAsync = G.mode === 'async'; G.async = null; _tm(); if (wasAsync) { G.mode = null; openTurns() } if (sleepNext && bedReason()) { sleepNext = false; showSleep() } };
  // grown-ups UI
  { const box = $('sGrown').querySelector('.pxbox'), d = el('div'); d.id = 'bedBox';
    d.innerHTML = `<div class="gsec">BEDTIME MODE</div>
    <div style="font-size:20px">When time is up, ${'<span class="pupN"></span>'} yawns and stops <b>after</b> the game being played. Never in the middle of a game.</div>
    <div class="setrow"><span>Play time per day</span><select id="bedLimit" style="font-size:20px"><option value="0">No limit</option><option>15</option><option>30</option><option>45</option><option>60</option><option>90</option><option>120</option></select></div>
    <div class="setrow"><span>Bedtime</span><span><input type="time" id="bedTime" style="font-size:20px"> to <input type="time" id="bedWake" style="font-size:20px"></span></div>
    <div class="setrow"><span>Also rest in family quiet hours</span><button class="btn" id="bedQuiet"></button></div>
    <div id="bedMsg" style="font-size:20px"></div>
    <div class="row" style="justify-content:flex-start"><button class="btn y" id="bedSave" style="font-size:10px">SAVE</button><button class="btn w" id="bedOff" style="font-size:10px">TURN OFF</button><button class="btn w" id="bedReset" style="font-size:10px">RESET TODAY'S TIME</button></div>`;
    box.appendChild(d) }
  let bedQ = true;
  function renderBed() { const c = bedCfg(); $('bedLimit').value = String([0, 15, 30, 45, 60, 90, 120].includes(c.limit) ? c.limit : 0); $('bedTime').value = c.bed; $('bedWake').value = c.wake; bedQ = c.quiet;
    $('bedQuiet').textContent = bedQ ? 'ON' : 'OFF'; $('bedQuiet').classList.toggle('g', bedQ); $('bedQuiet').classList.toggle('w', !bedQ);
    document.querySelectorAll('.pupN').forEach(s => s.textContent = pup());
    const m = Math.round(played() / 60), r = bedReason();
    $('bedMsg').textContent = !bedOn(c) ? 'Bedtime mode is off.' : 'Played today: ' + m + ' min' + (c.limit ? ' of ' + c.limit : '') + (c.bed ? '. Bedtime ' + c.bed + ' to ' + c.wake : '') + (r ? '. Resting now.' : '.') }
  const _rg = window.renderGrown; window.renderGrown = function () { _rg(); renderBed() };
  $('bedQuiet').onclick = () => { bedQ = !bedQ; $('bedQuiet').textContent = bedQ ? 'ON' : 'OFF'; $('bedQuiet').classList.toggle('g', bedQ); $('bedQuiet').classList.toggle('w', !bedQ); sfx.tap() };
  $('bedSave').onclick = () => { sfx.tap(); lsSet('cb_bed', JSON.stringify({ limit: +$('bedLimit').value | 0, bed: $('bedTime').value || '', wake: $('bedWake').value || '07:00', quiet: bedQ })); renderBed(); toast('Bedtime mode saved!') };
  $('bedOff').onclick = () => { sfx.tap(); lsSet('cb_bed', JSON.stringify({ limit: 0, bed: '', wake: '07:00', quiet: true })); renderBed() };
  $('bedReset').onclick = () => { sfx.tap(); lsSet('cb_play', JSON.stringify({ day: dayKey(), sec: 0 })); renderBed(); toast('Play time reset for today') };
  // keep a copy of the family quiet hours for bedtime
  const _fl = window.famLoad; window.famLoad = async function () { const j = await _fl(); if (j) lsSet('cb_fam_quiet', JSON.stringify(j.quiet || null)); return j };

  /* =====================================================================
     6. TREVOR'S WEEKEND CHALLENGE + rare Trevor stickers
     ===================================================================== */
  const TC = { pu: '#B57EDC', pu2: '#8E5BC0', ink: '#4B3B5C', wh: '#FFFDF6', ye: '#FFD95A', go: '#F2C14E', bl: '#7EC8F2', pk: '#F7A8D8', mi: '#A8E6C9', re: '#F0606E' };
  function trevorBody(d, body, z) { // a round, friendly spider
    [[-1, 18], [-1, 22], [1, 18], [1, 22]].forEach(([s, y], i) => { d.line(16 + s * 6, y, 16 + s * 13, y - 4 + i % 2 * 7, 1.3, TC.ink, z) });
    d.ell(16, 20, 8, 7, body, z + 1); d.ell(13, 18, 2.3, 2.6, TC.wh, z + 2); d.ell(19, 18, 2.3, 2.6, TC.wh, z + 3);
    d.px(13, 19, TC.ink); d.px(19, 19, TC.ink); d.px(15, 23, TC.re); d.px(16, 24, TC.re); d.px(17, 23, TC.re) }
  const TVST = [
    ['st_tv_party', 'Party Trevor', d => { d.ell(16, 16, 15, 15, TC.ye, 1); trevorBody(d, TC.pu, 2); d.poly([[12, 13], [20, 13], [16, 3]], TC.pk, 8); d.px(16, 3, TC.wh); [[5, 8, TC.bl], [26, 9, TC.re], [6, 26, TC.mi], [27, 25, TC.pk]].forEach(([x, y, c]) => d.px(x, y, c)) }],
    ['st_tv_surf', 'Surfer Trevor', d => { d.ell(16, 16, 15, 15, TC.bl, 1); d.ell(16, 27, 12, 2.5, TC.ye, 2); trevorBody(d, TC.pu, 3); d.poly([[2, 26], [8, 22], [12, 26]], TC.wh, 9) }],
    ['st_tv_gold', 'Golden Trevor', d => { d.ell(16, 16, 15, 15, TC.pk, 1); trevorBody(d, TC.go, 2); [[6, 6], [26, 7], [25, 27]].forEach(([x, y]) => { d.px(x, y, TC.wh); d.px(x + 1, y, TC.ye); d.px(x - 1, y, TC.ye); d.px(x, y + 1, TC.ye); d.px(x, y - 1, TC.ye) }) }],
    ['st_tv_king', 'King Trevor', d => { d.ell(16, 16, 15, 15, TC.mi, 1); trevorBody(d, TC.pu2, 2); d.poly([[10, 13], [10, 7], [13, 10], [16, 5], [19, 10], [22, 7], [22, 13]], TC.ye, 8); d.px(16, 9, TC.re) }]];
  TVST.forEach(([id, , f]) => { ARTS[id] = paint(f) });
  const TWISTS = {
    double: ['DOUBLE DRAWS', 'Every card the card machine gives is DOUBLED!'],
    backwards: ['BACKWARDS DAY', 'Turn order goes BACKWARDS, and Mochi the kitty joins in!'],
    tiny: ['TINY HANDS', 'Everyone starts with just 4 cards!'],
    party: ['TREVOR PARTY', 'Trevor plays his tricks TWICE as often!'],
    wild: ['WILD WEEKEND', 'Lots of extra WILD cards in the deck!'] };
  const TKEYS = Object.keys(TWISTS);
  const isWeekend = () => { const d = nowDate().getDay(); return d === 0 || d === 6 };
  const twistToday = () => { const d = nowDate(); return TKEYS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % TKEYS.length] };
  window.twistToday = twistToday; window.isWeekend = isWeekend;
  const _roll = window.roll; window.roll = function () { const r = _roll(); return G.S && G.S.twist === 'double' ? r * 2 : r };
  const _end = window.endTurn; window.endTurn = function (S, next) { _end(S, next);
    if (S.twist === 'party' && S.winner === null && S.lastEv !== S.turns && S.turns - S.lastEv >= 2 && Math.random() < .45) trevor(S) };
  function weekendGame(p, k) {
    const list = [p, { name: pup(), animal: 'pup', bot: true, cpu: 'normal' }];
    if (k === 'backwards') list.push({ name: 'Mochi', animal: p.animal === 'kitty' ? 'bunny' : 'kitty', bot: true, cpu: 'easy' });
    const S = prepGame(newGame(list)); S.twist = k;
    if (k === 'tiny') S.players.forEach(P => { while (P.hand.length > 4) S.deck.unshift(P.hand.pop()) });
    if (k === 'wild') { let n = 0; for (const c of S.deck) if (c.k === 'num' && n < 12 && Math.random() < .5) { c.c = 'wild'; c.k = 'wild'; c.v = 'W'; n++ } }
    if (k === 'backwards') { S.dir = -1; S.turn = 0 }
    return S }
  window.weekendGame = weekendGame;
  $('weekendBtn').onclick = () => { sfx.tap(); const k = twistToday(), [nm, tx] = TWISTS[k];
    ask("TREVOR'S WEEKEND CHALLENGE: " + nm + '! ' + tx + ' Beat ' + pup() + ' to win a RARE Trevor sticker!', "LET'S GO!", () => {
      G.mode = 'bot'; setup('Challenge! Who are you?', null, p => { G.mode = 'bot'; G.me = 0; startGame(weekendGame(p, k)); setTimeout(() => toast(nm + '! ' + tx), 700); after() }) }, null, 'NOT NOW') };
  function grantTrevor() { const S = myStickers(), fresh = TVST.filter(t => !S[t[0]]), t = fresh.length ? fresh[0] : pick(TVST), isNew = !S[t[0]];
    S[t[0]] = (S[t[0]] | 0) + 1; lsSet('cb_stickers', JSON.stringify(S)); return { img: ARTS[t[0]], text: (isNew ? 'RARE STICKER: ' : 'RARE STICKER (again!): ') + t[1] + '!' } }

  /* =====================================================================
     3. BISCUIT'S DAILY TREAT: one free roll a day. Miss a day? Nothing is lost.
     ===================================================================== */
  const treatReady = () => lsGet('cb_treat') !== today();
  function rollTreat(rnd) {
    rnd = rnd || Math.random;
    const S = myStickers(), it = window.HOLIDAY_ITEMS || [], own = jget('cb_items', {}) || {}, ssn = window.CURRENT_SEASON;
    const hats = it.filter(i => i.type === 'hat' && !own[i.id]), hatPool = ssn ? hats.filter(i => i.h === ssn.id) : [];
    if (rnd() < .3 && hats.length) { const h = (hatPool.length ? hatPool : hats)[Math.floor(rnd() * (hatPool.length || hats.length))]; own[h.id] = 1; lsSet('cb_items', JSON.stringify(own)); return { img: ARTS[h.img], text: 'NEW HAT: ' + h.name + '! Try it on in MY STUFF.' } }
    const st = STICKERS.filter(x => ARTS[x[0]]).map(x => ({ id: x[0], name: fillPup(x[1]) })).concat(it.filter(i => i.type === 'sticker' && (!ssn || i.h === ssn.id)).map(i => ({ id: i.id, name: i.name })));
    const fresh = st.filter(x => !S[x.id]), x = (fresh.length ? fresh : st)[Math.floor(rnd() * (fresh.length || st.length))], isNew = !S[x.id];
    S[x.id] = (S[x.id] | 0) + 1; lsSet('cb_stickers', JSON.stringify(S));
    return { img: ARTS[x.id], text: (isNew ? 'NEW STICKER: ' : 'STICKER: ') + x.name + '!' } }
  window.rollTreat = rollTreat;
  $('treatBtn').onclick = () => { if (!treatReady()) return; sfx.tap(); lsSet('cb_treat', today()); const r = rollTreat();
    $('treatPup').src = sprite('pup'); $('treatTitle').textContent = pup() + ' found a treat for you!'; $('treatImg').src = r.img; $('treatText').textContent = r.text;
    $('treatOv').classList.add('on'); sfx.win && sfx.win(); sayParts(['I found a treat for you!', /^NEW HAT/.test(r.text) ? 'A new hat!' : /^(NEW|RARE) STICKER/.test(r.text) ? 'A new sticker!' : 'A sticker for you!']); renderTitleExtra() };
  $('treatOk').onclick = () => { sfx.tap(); $('treatOv').classList.remove('on') };

  /* =====================================================================
     1. TAKE-TURNS-LATER games
     ===================================================================== */
  const T = { list: [], at: 0, active: 0, max: 5 };
  const pend = () => jget('cb_turn_pending', null);
  async function flushPending() { const p = pend(); if (!p || !fam()) return; try { await api('POST', '/api/turns/move', p); lsSet('cb_turn_pending', '') } catch (e) { if (e.status && e.status !== 0) lsSet('cb_turn_pending', '') } }
  async function turnsLoad() { if (!fam()) return null; await flushPending(); const j = await api('GET', '/api/turns'); T.list = j.games || []; T.active = j.active | 0; T.max = j.max || 5; T.at = Date.now(); renderTitleExtra(); return j }
  window.turnsLoad = turnsLoad;
  function seenDone() { return jget('cb_turn_seen', {}) || {} }
  function namesOf(g) { const o = g.seats.filter((_, i) => i !== g.me).map(s => safeName(s.name, 'Family')); return o.length < 2 ? o.join('') : o.slice(0, -1).join(', ') + ' & ' + o[o.length - 1] }
  function renderTurns() {
    const box = $('turnList'); box.innerHTML = '';
    if (!T.list.length) { box.appendChild(el('div', 'note', 'No games yet. Tap NEW GAME!')); return }
    const tnow = Date.now() / 1000;
    T.list.forEach(g => {
      const r = el('div', 'trow'), pics = el('div'); pics.style.cssText = 'display:flex;flex:none';
      g.seats.forEach(s => { const im = el('img', 'spr'); im.src = sprite(aniOk(s.animal)); im.alt = ''; im.style.cssText = 'width:30px;height:30px;margin-right:-6px'; pics.appendChild(im) });
      const who = el('div', 'who'), b = el('b', null, 'With ' + namesOf(g)), sm = el('small');
      const cur = g.seats[g.turn] ? safeName(g.seats[g.turn].name, 'Family') : 'Family', days = Math.max(1, Math.ceil((g.expires - tnow) / 86400));
      sm.textContent = g.status === 'active' ? (g.myTurn ? 'YOUR TURN! ' : 'Waiting for ' + cur + '. ') + days + (days === 1 ? ' day left' : ' days left')
        : g.status === 'done' ? (g.winner === g.me ? 'You won! \u{1F3C6}' : safeName(g.seats[g.winner].name, 'Family') + ' won! Good game!')
          : g.status === 'expired' ? 'Time ran out (7 days). Start a new one!' : g.status === 'abandoned' ? 'Someone left the family, so this game stopped.' : 'This game was stopped.';
      who.append(b, sm); r.append(pics, who);
      if (g.status === 'active' && g.myTurn) { const p = el('button', 'btn y tplay', 'PLAY'); p.onclick = () => { sfx.tap(); openGame(g.id) }; r.appendChild(p) }
      else if (g.status === 'active' || g.status === 'done') { const p = el('button', 'btn w', 'LOOK'); p.onclick = () => { sfx.tap(); openGame(g.id) }; r.appendChild(p) }
      if (g.status === 'active') { const x = el('button', 'btn w', 'STOP'); x.onclick = () => ask('Stop this game for everyone?', 'STOP IT', async () => { try { await api('POST', '/api/turns/end', { id: g.id }) } catch (_) {} openTurns() }, null, 'NO'); r.appendChild(x) }
      box.appendChild(r) }) }
  async function openTurns() {
    show('sTurns'); $('turnMsg').textContent = fam() ? 'Loading...' : '';
    if (!fam()) { $('turnMsg').textContent = 'Take-turns games need a family. Ask a grown-up: hold GROWN-UPS, then FAMILY INVITES.'; $('turnList').innerHTML = ''; return }
    try { await turnsLoad(); $('turnMsg').textContent = ''; renderTurns() } catch (e) { $('turnMsg').textContent = e.status === 401 ? 'This device left the family.' : 'Could not reach the server. Check the Wi-Fi.' } }
  window.openTurns = openTurns;
  // keep the list fresh while it is on screen, so PLAY shows up when it becomes your turn (UAT: the list went stale)
  const turnsShown = () => $('sTurns').classList.contains('on') && !document.hidden && fam();
  const refreshTurns = () => { if (turnsShown()) turnsLoad().then(() => { if (turnsShown()) renderTurns() }).catch(() => {}) };
  setInterval(refreshTurns, 15000); document.addEventListener('visibilitychange', refreshTurns);
  $('turnsBtn').onclick = () => { sfx.tap(); openTurns() };
  $('turnTrophy').onclick = () => { sfx.tap(); openTrophies() };
  let picked = [];
  $('turnNew').onclick = async () => { sfx.tap();
    if (T.active >= T.max) { $('turnMsg').textContent = 'Your family has ' + T.max + ' games going. Finish or stop one first!'; return }
    await famLoad(); const mem = famMembers(); if (!mem.length) { $('turnMsg').textContent = 'Add another family device first (GROWN-UPS, then FAMILY INVITES).'; return }
    picked = []; const box = $('turnPick'); box.innerHTML = ''; $('turnPickMsg').textContent = '';
    mem.forEach(m => { const d = el('div', 'pick'), im = el('img', 'spr'); im.src = sprite(aniOk(m.animal)); im.alt = ''; d.append(im, el('span', null, safeName(m.name, 'Family')));
      d.onclick = () => { sfx.tap(); const i = picked.indexOf(m.id); if (i >= 0) picked.splice(i, 1); else if (picked.length < 3) picked.push(m.id); else { $('turnPickMsg').textContent = 'Up to 3 family members.'; return } d.classList.toggle('sel', picked.includes(m.id)) };
      box.appendChild(d) });
    show('sTurnPick') };
  $('turnBack').onclick = () => { sfx.tap(); openTurns() };
  async function createGame(ids) { // the device's own player is seat 0 and goes first
    const f = fam(), mem = famMembers(), me = { name: f.name, animal: f.animal, hat: myHat(), back: myBackSync() };
    const list = [me].concat(ids.map(id => { const m = mem.find(x => x.id === id); return { name: m ? m.name : 'Family', animal: m ? m.animal : 'bunny' } }));
    const S = prepGame(newGame(list)); S.turn = 0; S.dailyLeft = []; S.mystery = null;
    const r = await api('POST', '/api/turns/new', { seats: [f.id].concat(ids), state: S });
    playGame({ id: r.id, version: r.version, me: 0, status: 'active', seats: list, lastBy: null }, S, true); return r }
  $('turnGo').onclick = async () => { if (!picked.length) { $('turnPickMsg').textContent = 'Pick at least 1 family member!'; sfx.bad(); return } sfx.tap();
    $('turnPickMsg').textContent = 'Starting...';
    try { await createGame(picked.slice()) }
    catch (e) { $('turnPickMsg').textContent = e.error === 'too_many' ? 'Your family already has 5 games going!' : 'Could not start the game (' + (e.error || 'offline') + ').' } };
  async function openGame(id) {
    try { const g = await api('GET', '/api/turns/game?id=' + encodeURIComponent(id)); playGame(g, g.state, false); return g }
    catch (e) { $('turnMsg').textContent = 'Could not open that game. Check the Wi-Fi.'; return null } }
  function playGame(g, S, fresh) {
    const seen = seenDone(), showEnd = S.winner !== null && !seen[g.id];
    G.mode = 'async'; G.me = g.me; G.async = { id: g.id, version: g.version, status: g.status, dirty: false, sending: false, kind: null, seats: g.seats };
    const q = o => o ? o.seq : 0;
    G.shown = fresh ? { gid: null, play: 0, fx: 0, ev: 0, mys: 0, nt: 0, win: false } : { gid: S.gid, play: q(S.lastPlay), fx: q(S.fx), ev: q(S.event), mys: q(S.mys), nt: q(S.notice), sh: q(S.shoutFx), win: S.winner !== null && !showEnd }; // a game still in progress has not shown its win screen yet (UAT: the winner never saw it)
    startGame(S); $('rematchBtn').style.display = 'none';
    if (fresh) return;
    const nm = g.lastBy ? safeName(g.lastBy, 'Family') : null, cur = S.players[S.turn];
    setTimeout(() => toast(S.winner !== null ? 'This game is over!' : S.turn === g.me ? (nm && nm !== cur.name && g.lastBy !== S.players[g.me].name ? nm + ' took a turn. YOUR TURN!' : 'YOUR TURN!') : 'Waiting for ' + cur.name + '. You will get a ping!'), 500) }
  const _doAct = window.doAct; window.doAct = function (p, a) {
    if (G.mode !== 'async') return _doAct(p, a);
    const A = G.async, S = G.S; if (!A || !S || a.t === 'rematch' || A.status !== 'active' || A.sending) return;
    const before = S.seq; _doAct(p, a);
    if (S.seq !== before) { A.dirty = true; if (a.t === 'play' || !A.kind) A.kind = a.t === 'play' ? 'play' : 'blast' }
    turnBoundary() };
  function turnBoundary() { const A = G.async, S = G.S; if (!A || !A.dirty || A.sending || (S.turn === G.me && S.winner === null)) return;
    if (S.shout && S.shout.p === G.me && !S.shout.done) { apply(S, G.me, { t: 'shout' }); render() } // no "forgot LAST CARD" penalty when playing by mail
    sendTurn() }
  async function sendTurn() {
    const A = G.async, S = G.S; if (!A) return; A.sending = true;
    const body = { id: A.id, version: A.version, state: S, kind: A.kind || 'blast' };
    lsSet('cb_turn_pending', JSON.stringify(body)); netBar('Sending your turn...');
    try { const r = await api('POST', '/api/turns/move', body); lsSet('cb_turn_pending', ''); A.version = r.version; A.dirty = false; A.kind = null; A.status = r.status; A.sending = false;
      const nx = S.players[S.turn] ? S.players[S.turn].name : 'the next player';
      netBar(''); if (r.status === 'done') flashNote('Game over! Everyone gets a ping.'); else flashNote(r.pinged === 'sent' ? nx + ' got a ping! \u{1F514}' : r.pinged === 'held' ? 'Quiet hours: ' + nx + ' will see it in the game later.' : 'Sent! ' + nx + ' will see it in the game.');
      if (r.status !== 'done') setTimeout(() => { if (G.mode === 'async' && G.async === A && G.S.turn !== G.me) toast('Turn sent! Tap MENU to go back to your games.') }, 1800) }
    catch (e) { A.sending = false; netBar('');
      if (e.status === 409 || e.status === 404 || e.status === 400 || e.status === 413) { lsSet('cb_turn_pending', ''); A.status = 'over'; ask(e.error === 'over' ? 'This game has ended.' : e.error === 'stale' || e.error === 'not_your_turn' ? 'This game changed on another device. Let\'s look again!' : 'That turn could not be saved.', 'OK', () => { toMenu() }) }
      else ask('Could not send your turn. Check the Wi-Fi!', 'TRY AGAIN', sendTurn, () => {}, 'LATER') } }
  window.sendTurn = sendTurn; window.turnBoundary = turnBoundary; window.turnsCreate = createGame; window.turnsOpenGame = openGame;
  // back button in a take-turns game goes to the game list without the "leave?" question (the game is saved)
  { const mb = $('menuBtn'), orig = mb.onclick; mb.onclick = e => { if (G.mode === 'async' && !(G.async && G.async.sending)) { if (G.async && G.async.dirty && G.S.turn === G.me && G.S.winner === null) { ask('Finish your turn first? If you leave now, your turn starts over next time.', 'LEAVE', toMenu, null, 'STAY'); return } toMenu(); return } return orig.call(mb, e) } }
  // open from a notification tap
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { const d = ev.data || {}; if (d.t === 'turn') { if (!midGame()) { if (G.S) toMenu(); openTurns() } else toast('A family turn is waiting for you!') } });
  window.addEventListener('hashchange', () => { if (location.hash === '#turns' && !midGame()) openTurns() });
  if (location.hash === '#turns') setTimeout(() => { if (!midGame()) openTurns() }, 600);

  /* =====================================================================
     2. FAMILY TROPHY SHELF
     ===================================================================== */
  async function openTrophies() {
    show('sTrophy'); const box = $('trophyList'); box.textContent = 'Loading...';
    if (!fam()) { box.textContent = 'The trophy shelf needs a family. Ask a grown-up: hold GROWN-UPS, then FAMILY INVITES.'; return }
    let j; try { j = await api('GET', '/api/trophies') } catch (e) { box.textContent = 'Could not reach the server. Check the Wi-Fi.'; return }
    box.innerHTML = '';
    j.members.forEach(m => { const r = el('div', 'trow'), im = el('img', 'spr'); im.src = sprite(aniOk(m.animal)); im.alt = ''; im.style.cssText = 'width:44px;height:44px';
      const who = el('div', 'who'), b = el('b', null, safeName(m.name, 'Family') + (m.id === j.me ? ' (you)' : '')), badge = el('div', 'tbadge', '\u{1F3C6} ' + m.title), sm = el('small');
      const bits = []; if (m.wins) bits.push(m.wins + (m.wins === 1 ? ' win' : ' wins')); if (m.best_streak >= 2) bits.push('best streak ' + m.best_streak); if (m.trevor_wins) bits.push(m.trevor_wins + ' Trevor ' + (m.trevor_wins === 1 ? 'win' : 'wins'));
      bits.push('loves the ' + aniName(aniOk(m.fav)));
      sm.textContent = bits.join(' \u00B7 '); who.append(b, badge, sm); r.append(im, who); box.appendChild(r) }) }
  window.openTrophies = openTrophies;
  $('trophyBtn').onclick = () => { sfx.tap(); openTrophies() };
  function reportGame(S, me) { // one result per finished game on this device (take-turns games are counted by the server)
    if (!fam() || !['bot', 'boss', 'online'].includes(G.mode) || G.tut || G.reported === S.gid) return; G.reported = S.gid;
    const P = S.players[me]; if (!P) return; const boss = S.boss != null, won = boss ? S.winner !== S.boss : S.winner === me;
    api('POST', '/api/trophy', { won, kind: S.twist ? 'weekend' : G.mode, trevor: boss || !!S.twist, animal: P.animal, stickers: Object.keys(myStickers()).length }).catch(() => {}) }

  /* ---------- end of game: rewards, trophy report, rare stickers, bedtime ---------- */
  const _win = window.showWin; window.showWin = function (S, me) {
    _win(S, me);
    if (S.twist && S.winner === me && G.mode === 'bot') { const r = grantTrevor(); $('winStickImg').src = r.img; $('winStickTxt').textContent = r.text; $('winSticker').style.display = '' }
    reportGame(S, me);
    if (G.mode === 'async' && G.async) { const s = seenDone(); s[G.async.id] = 1; const k = Object.keys(s); if (k.length > 40) delete s[k[0]]; lsSet('cb_turn_seen', JSON.stringify(s)) }
    const rest = !!bedReason(); $('rematchBtn').style.display = rest || G.mode === 'async' ? 'none' : '';
    if (rest) { sleepNext = true; $('winSub').textContent = pup() + ': "*Yaaawn* Great game! Time to rest now."' }
    const tq = (/^Trevor: "(.*)"$/.exec($('winSub').textContent) || [])[1], wt = cleanT($('winText').textContent);
    const goWin = () => { const tc = tq && tclip(tq); return tc && clip(wt) ? playClips([clip(wt), tc]) : sayFixed(wt) }; // never mixes clips with the device voice
    if (!speakOn()) return; if (!VIDX) voiceIndex().then(goWin); else goWin() };
  const _render = window.render; window.render = function () {
    const S = G.S, prev = render.lastGid, prevDone = render.lastDone;
    if (S && G.mode === 'online' && !G.isHost && prev && S.gid !== prev && prevDone && bedReason()) { render.lastGid = null; toMenu(); showSleep(); return } // host started a rematch after our last game
    _render(); if (G.S) { render.lastGid = G.S.gid; render.lastDone = G.S.winner !== null; sayTurn() } };

  /* ---------- title + My Stuff + settings ---------- */
  function renderTitleExtra() {
    const f = !!fam(), mine = T.list.filter(g => g.status === 'active' && g.myTurn).length;
    $('turnsBtn').style.display = f ? '' : 'none'; $('trophyBtn').style.display = f ? '' : 'none';
    $('turnsSub').textContent = mine ? mine + ' YOUR TURN!' : 'family, any time';
    $('turnsBtn').style.animation = mine ? 'pulse 1s steps(2) infinite' : '';
    $('treatBtn').style.display = treatReady() ? '' : 'none';
    $('weekendBtn').style.display = isWeekend() ? '' : 'none' }
  window.renderTitleExtra = renderTitleExtra;
  const _rt = window.refreshTitle; window.refreshTitle = function () { _rt(); renderTitleExtra(); if (fam() && Date.now() - T.at > 20000) turnsLoad().catch(() => {}) };
  // My Stuff: rare Trevor stickers
  { const stuff = $('sStuff'), done = stuff.querySelector('[data-back]'), d = el('div'); d.style.cssText = 'width:100%;max-width:760px';
    d.innerHTML = '<div class="gsec">TREVOR\'S RARE STICKERS (win the weekend challenge!)</div><div class="row" id="tvRow"></div>'; stuff.insertBefore(d, done) }
  const _rsf = window.renderStuff; window.renderStuff = function () { _rsf(); const row = $('tvRow'); row.innerHTML = ''; const S = myStickers();
    TVST.forEach(([id, name]) => { const d = el('div', 'pick'), im = el('img', 'spr' + (S[id] ? '' : ' tvlock')); im.src = ARTS[id]; im.alt = ''; d.append(im, el('span', null, S[id] ? name + (S[id] > 1 ? ' x' + S[id] : '') : '???')); row.appendChild(d) }) };
  window.TREVOR_STICKERS = TVST.map(t => t[0]);
  renderTitleExtra(); renderSettings();
})();
