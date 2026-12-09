/* Sakura Showdown art pass (ui-art-pass): scene backgrounds, pixel-kit sizing, icon cluster,
   colour chip, tutorial bubbles that point at what they teach, Trevor placement.
   Loaded after the game, holidays.js and extras.js; wraps their globals like extras.js does. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;

  /* ---------- 1. scene backgrounds: random 1 of 10 per round, by orientation ---------- */
  const BGS = ['01_torii_dusk', '02_koi_pond', '03_spring_meadow', '04_bamboo_fireflies', '05_castle_hill',
    '06_zen_garden', '07_summer_festival', '08_onsen_village', '09_wisteria_tunnel', '10_seaside_shrine'];
  let bgIdx = -1;
  function setBg(i) {
    bgIdx = ((i % BGS.length) + BGS.length) % BGS.length; const id = BGS[bgIdx];
    root.style.setProperty('--bgL', 'url(bg/bg_' + id + '_landscape.png)');
    root.style.setProperty('--bgP', 'url(bg/bg_' + id + '_portrait.png)');
    root.dataset.bg = id;
  }
  function pickBg() { let i; do { i = Math.floor(Math.random() * BGS.length) } while (BGS.length > 1 && i === bgIdx); setBg(i) }
  window.SKIN = { BGS, setBg, pickBg, bg: () => BGS[bgIdx] };
  pickBg();

  /* art-pixel size: the kit is drawn at the same on-screen pixel size as the background (cover-scaled 384x256 art) */
  function sizeKit() {
    const w = innerWidth, h = innerHeight, land = w >= h;
    const s = land ? Math.max(w / 384, h / 256) : Math.max(w / 256, h / 384);
    root.style.setProperty('--ap', Math.max(2, Math.min(4, Math.round(s))) + 'px');
    const tb = $('topBtns'); if (tb) root.style.setProperty('--tbw', (tb.getBoundingClientRect().width + 10) + 'px');
  }

  /* menu screens (not the title screen, which keeps its own art) show the round's scene behind one framed panel */
  document.querySelectorAll('.screen').forEach(s => { if (s.id !== 'sTitle') { s.classList.remove('artbg'); s.classList.add('artscene') } });
  const _mo = new MutationObserver(() => document.querySelectorAll('.screen.artbg:not(#sTitle)').forEach(s => { s.classList.remove('artbg'); s.classList.add('artscene') }));
  document.querySelectorAll('.screen').forEach(s => _mo.observe(s, { attributes: true, attributeFilter: ['class'] }));

  /* ---------- 2. compact MENU / MUSIC / SOUND icon cluster (pixel icons, 46px targets) ---------- */
  const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${c ? ` class="${c}"` : ''}/>`;
  const ICON = {
    menuBtn: R(2, 3, 12, 2) + R(2, 7, 12, 2) + R(2, 11, 12, 2),
    musicBtn: R(6, 2, 2, 9) + R(8, 2, 5, 2) + R(11, 4, 2, 2) + R(3, 10, 4, 4) + R(2, 11, 1, 2) +
      R(1, 1, 2, 2, 'off') + R(3, 3, 2, 2, 'off') + R(5, 5, 2, 2, 'off') + R(9, 9, 2, 2, 'off') + R(11, 11, 2, 2, 'off') + R(13, 13, 2, 2, 'off'),
    soundBtn: R(2, 6, 3, 4) + R(5, 5, 2, 6) + R(7, 3, 2, 10) + R(10, 6, 1, 4, 'on') + R(12, 4, 1, 8, 'on') +
      R(10, 5, 1, 1, 'off') + R(11, 6, 1, 1, 'off') + R(12, 7, 1, 2, 'off') + R(11, 9, 1, 1, 'off') + R(10, 10, 1, 1, 'off') + R(13, 6, 1, 1, 'off') + R(13, 9, 1, 1, 'off')
  };
  const LABEL = { menuBtn: 'Menu', musicBtn: 'Music', soundBtn: 'Sound' };
  function iconize(b) {
    const t = (b.textContent || '').trim();
    if (b.querySelector('svg') && !t) return;
    const off = /OFF/i.test(t); if (b.classList.contains('off') !== off) b.classList.toggle('off', off);
    b.setAttribute('aria-label', LABEL[b.id] + (b.id === 'menuBtn' ? '' : off ? ' off' : ' on'));
    b.title = b.getAttribute('aria-label');
    b.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${ICON[b.id]}</svg>`;
  }
  ['menuBtn', 'musicBtn', 'soundBtn'].forEach(id => { const b = $(id); if (!b) return; iconize(b);
    new MutationObserver(() => iconize(b)).observe(b, { childList: true, characterData: true, subtree: true });
    new MutationObserver(sizeKit).observe(b, { attributes: true, attributeFilter: ['style'] }) });

  /* ---------- 3. machine label + current-colour chip ---------- */
  { const ml = $('machLabel'); if (ml && /CARD MACHINE/i.test(ml.textContent)) ml.textContent = 'TAP FOR CARDS'; }
  function chip() {
    const g = $('gem'), S = typeof G !== 'undefined' && G.S; if (!g || !S || typeof CINFO === 'undefined' || !CINFO[S.color]) return;
    const ci = CINFO[S.color], key = S.color + '|' + ci.n;
    if (g.dataset.k === key && g.classList.contains('chip') && g.querySelector('span')) { g.style.background = ''; return }
    g.dataset.k = key; g.classList.add('chip'); g.style.background = '';
    g.innerHTML = ''; const i = document.createElement('i'); i.style.background = ci.c; if (ci.i) i.style.color = ci.i; i.textContent = ci.sym;
    const s = document.createElement('span'); s.textContent = String(ci.n).toUpperCase();
    g.append(i, s); g.title = 'Color now: ' + ci.n; g.setAttribute('aria-label', 'Color now: ' + ci.n);
  }

  /* ---------- 4. Trevor never covers YOUR TURN, the machine, the pile or the mystery box ---------- */
  const hit = (a, b, pad = 0) => a && b && a.width && b.width && a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  function placeTrevor() {
    const L = $('lurk'), T = $('table'); if (!L || !T || getComputedStyle(L).display === 'none') return;
    const tr = T.getBoundingClientRect(); if (!tr.width) return;
    const avoid = ['turnBanner', 'mysBtn', 'blaster', 'pile', 'gem', 'machLabel', 'pending', 'gcode'].map(id => $(id)).filter(e => e && e.offsetParent).map(e => e.getBoundingClientRect());
    L.style.left = 'auto'; L.style.right = 'auto'; L.style.visibility = ''; const ox = tr.left + T.clientLeft, oy = tr.top + T.clientTop;
    // full thread first, then a short thread (Trevor peeks in from the top of the mat), each at shrinking sizes
    for (const short of [false, true]) {
      if (L.classList.contains('shortThread') !== short) L.classList.toggle('shortThread', short);
      for (const scale of [1, .8, .62, .5]) {
        L.style.scale = scale; L.style.transformOrigin = 'top center';
        const lr = L.getBoundingClientRect(), lw = lr.width, lh = lr.height;
        const xs = []; for (let x = 4; x <= tr.width - T.clientLeft * 2 - lw - 4; x += 8) xs.push(x);
        const pref = (tr.width - lw) * .9; xs.sort((p, q) => Math.abs(p - pref) - Math.abs(q - pref)); // prefer the right side, like before
        for (const x of xs) {
          const box = { left: ox + x, right: ox + x + lw, top: oy, bottom: oy + lh, width: lw };
          if (!avoid.some(a => hit(box, a, 24))) { /* 24px: Trevor swings +-6deg on his thread */ L.style.left = x + 'px'; L.dataset.ok = '1'; return }
        }
      }
    }
    L.dataset.ok = '0'; L.style.visibility = 'hidden'; // nowhere safe: Trevor sits this one out rather than cover the turn banner
  }

  /* ---------- 5. tutorial bubbles: point at the target, never on top of it ---------- */
  const TUT_AIM = [['hand'], ['hand', 'pile'], ['opp', 'pile'], ['blaster', 'hand'], ['hand'], ['lurk', 'pile'], ['hand'], []];
  function aimCoach() {
    const c = $('coach'); if (!c || !c.classList.contains('on') || typeof G === 'undefined' || !G.tut) { if (c) clearAim(c); return }
    const ids = TUT_AIM[G.tut.step] || [], els = ids.map(id => $(id)).filter(e => e && e.offsetParent);
    document.querySelectorAll('.tutAim').forEach(e => e.classList.remove('tutAim'));
    if (els[0]) els[0].classList.add('tutAim');
    const W = innerWidth, H = innerHeight, short = H < 500 || (W < 400 && H < 700); // small phones: compact bubble
    if (!c.classList.contains('aim')) c.classList.add('aim');
    if (c.classList.contains('compact') !== short) c.classList.toggle('compact', short);
    const forbid = els.map(e => e.getBoundingClientRect());
    const soft = ['pile', 'blaster', 'turnBanner', 'mysBtn', 'gem', 'hand'].filter(id => !ids.includes(id)).map(id => $(id)).filter(e => e && e.offsetParent).map(e => e.getBoundingClientRect());
    const tb = $('topBtns'); const tbr = tb && tb.getBoundingClientRect();
    const top0 = 6;
    const tgt = forbid[0], tx = tgt ? tgt.left + tgt.width / 2 : W / 2, ty = tgt ? tgt.top + tgt.height / 2 : H / 3;
    // widest bubble first; narrower (taller) ones until one fits without covering anything it teaches
    // a wider bubble is shorter, a narrower one fits beside things; last resort: 'tiny' (no picture, smaller text)
    const widths = (short ? [Math.min(430, W * .52), W * .42, W * .7, W * .9] : [Math.min(560, W - 20), Math.min(420, W * .7), W * .56, W * .46]).map(Math.round);
    let best = null, cw = 0, ch = 0;
    if (c.classList.contains('tiny')) c.classList.remove('tiny');
    for (const [tiny, w] of [...widths.map(w => [false, w]), ...widths.map(w => [true, w])]) {
      if (tiny && !c.classList.contains('tiny')) c.classList.add('tiny');
      c.style.setProperty('--cw-coach', w + 'px');
      const cr = c.getBoundingClientRect(); cw = cr.width; ch = cr.height;
      for (let y = top0; y <= H - ch - 6; y += 6) for (let x = 6; x <= W - cw - 6; x += 6) {
        const bx = { left: x, top: y, right: x + cw, bottom: y + ch, width: cw };
        if (forbid.some(f => hit(bx, f, 10))) continue;
        if (tbr && hit(bx, tbr, 4)) continue;
        // also try not to cover the rest of the table (pile, machine, turn banner): big penalty, not forbidden
        const d = Math.hypot(x + cw / 2 - tx, y + ch / 2 - ty) + 3000 * soft.filter(f => hit(bx, f, 4)).length;
        if (!best || d < best.d) best = { x, y, d };
      }
      if (best) break;
    }
    if (!best) { best = { x: (W - cw) / 2, y: top0, d: 0 }; c.dataset.overlap = '1' } else c.dataset.overlap = '0';
    c.style.left = best.x + 'px'; c.style.top = best.y + 'px';
    let a = c.querySelector('.aimArrow'); if (!a) { a = document.createElement('i'); a.className = 'aimArrow'; c.appendChild(a) }
    a.className = 'aimArrow'; a.style.left = a.style.top = a.style.right = a.style.bottom = '';
    if (!tgt) { a.style.display = 'none'; return }
    a.style.display = '';
    const cx = best.x, cy = best.y;
    if (tgt.top >= cy + ch) { a.classList.add('down'); a.style.left = Math.max(16, Math.min(cw - 40, tx - cx - 12)) + 'px' }
    else if (tgt.bottom <= cy) { a.classList.add('up'); a.style.left = Math.max(16, Math.min(cw - 40, tx - cx - 12)) + 'px' }
    else if (tgt.left >= cx + cw) { a.classList.add('right'); a.style.top = Math.max(8, Math.min(ch - 32, ty - cy - 12)) + 'px' }
    else { a.classList.add('left'); a.style.top = Math.max(8, Math.min(ch - 32, ty - cy - 12)) + 'px' }
  }
  function clearAim(c) { // only touch the class list when needed: classList.remove always writes the attribute, which would re-trigger the observer forever
    if (c.classList.contains('aim') || c.classList.contains('compact') || c.classList.contains('tiny')) c.classList.remove('aim', 'compact', 'tiny'); c.style.left = c.style.top = ''; document.querySelectorAll('.tutAim').forEach(e => e.classList.remove('tutAim')); const a = c.querySelector('.aimArrow'); if (a) a.remove() }
  { const c = $('coach'); if (c) new MutationObserver(() => { const on = c.classList.contains('on'); if (document.body.classList.contains('tut-on') !== on) document.body.classList.toggle('tut-on', on); if (!on) clearAim(c) }).observe(c, { attributes: true, attributeFilter: ['class'] }) }

  /* ---------- wrap the game's globals ---------- */
  const _start = window.startGame; window.startGame = function (S) { pickBg(); return _start.apply(this, arguments) };
  const _render = window.render; window.render = function () { const r = _render.apply(this, arguments); try { chip(); placeTrevor(); requestAnimationFrame(aimCoach) } catch (_) {} return r };
  const _tut = window.tutShow; window.tutShow = function () { const r = _tut.apply(this, arguments); requestAnimationFrame(() => requestAnimationFrame(aimCoach)); return r };
  // the tutorial is never a rematch: no 'REMATCH! Here we go!' banner over the lesson (contrast pass found it covering the table)
  const _toast = window.toast; if (_toast) window.toast = function (t) { if (typeof G !== 'undefined' && G.tut && /^REMATCH/.test(String(t))) return; return _toast.apply(this, arguments) };
  const _mi = window.showMachIntro; if (_mi) window.showMachIntro = function (S) { if (typeof G !== 'undefined' && G.tut) return; return _mi.apply(this, arguments) };
  window.addEventListener('resize', () => { sizeKit(); requestAnimationFrame(() => { placeTrevor(); aimCoach() }) });
  sizeKit();
  window.SKIN.aimCoach = aimCoach; window.SKIN.placeTrevor = placeTrevor;
})();
