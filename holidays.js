/* Sakura Showdown: holiday cosmetics (Halloween, Thanksgiving, Christmas, Easter, 4th of July).
   Everything is drawn procedurally with the game's own 32x32 / 40x40 pixel engine (paint), so there is no art spend.
   Seasons follow the device's local date and work offline. Windows + drop weights live in seasons.json. */
(function () {
'use strict';

/* ---------- seasons data (seasons.json overrides these defaults when it loads) ---------- */
const SEASONS = {
  windows: {
    halloween: { name: 'Halloween', emoji: '🎃', start: '10-01', end: '10-31' },
    thanksgiving: { name: 'Thanksgiving', emoji: '🍂', start: '11-01', end: 'thanksgiving' },
    christmas: { name: 'Christmas', emoji: '❄️', start: '12-01', end: '12-31' },
    easter: { name: 'Easter', emoji: '🐣', start: 'easter-14', end: 'easter' },
    july4: { name: '4th of July', emoji: '🎆', start: '06-28', end: '07-07' }
  },
  drops: { baseSticker: 1, holidayItem: { hat: .25, sticker: .3, machine: .15, back: .2, mat: .2 }, inSeasonMultiplier: 5, offSeasonMultiplier: .2, pityGames: 5 }
};
const HOLS = ['halloween', 'thanksgiving', 'christmas', 'easter', 'july4'];
try {
  fetch('seasons.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return;
    if (j.windows) for (const k of HOLS) if (j.windows[k]) Object.assign(SEASONS.windows[k], j.windows[k]);
    if (j.drops) { Object.assign(SEASONS.drops, j.drops); if (j.drops.holidayItem) SEASONS.drops.holidayItem = Object.assign({}, SEASONS.drops.holidayItem, j.drops.holidayItem) }
    refreshSeason();
  }).catch(() => {});
} catch (_) {}

/* ---------- dates ---------- */
function easterSunday(Y) { // Anonymous Gregorian algorithm (Western Easter)
  const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Y, month - 1, day);
}
function thanksgiving(Y) { const d = new Date(Y, 10, 1); const firstThu = 1 + ((4 - d.getDay() + 7) % 7); return new Date(Y, 10, firstThu + 21) }
function dayOf(token, Y) {
  if (token === 'thanksgiving') return thanksgiving(Y);
  if (token === 'easter') return easterSunday(Y);
  const em = /^easter-(\d+)$/.exec(token); if (em) { const e = easterSunday(Y); return new Date(Y, e.getMonth(), e.getDate() - +em[1]) }
  const [mm, dd] = String(token).split('-').map(Number); return new Date(Y, mm - 1, dd);
}
function seasonAt(date) {
  const Y = date.getFullYear(), t = new Date(Y, date.getMonth(), date.getDate()).getTime();
  for (const id of HOLS) {
    const w = SEASONS.windows[id]; if (!w) continue;
    const a = dayOf(w.start, Y).getTime(), b = dayOf(w.end, Y).getTime();
    if (t >= a && t <= b) return { id, name: w.name, emoji: w.emoji, key: id + '-' + Y };
  }
  return null;
}
function seasonNow() { return seasonAt(nowDate()) }

/* ---------- procedural pixel art ---------- */
const C = { o: '#FFA060', o2: '#FF8A3D', pu: '#B57EDC', pu2: '#8E5BC0', li: '#E4C6F5', gr: '#7EDDB0', gr2: '#3FAE7A', br: '#C08A5A', br2: '#8A5A3A', cr: '#FFF4DC', wh: '#FFFDF6',
  re: '#F0606E', re2: '#D9415A', ye: '#FFD95A', bl: '#7EC8F2', nv: '#5A6FC0', pk: '#F7A8D8', pk2: '#F07FB0', mi: '#A8E6C9', gy: '#C9BFD6', ink: '#4B3B5C' };
const face = (d, x, y) => { d.px(x, y, C.ink); d.px(x + 4, y, C.ink); d.px(x + 1, y + 2, C.re); d.px(x + 2, y + 2, C.re); d.px(x + 3, y + 2, C.re) };
const disc = (d, col) => d.ell(16, 16, 15, 15, col, 1);
const HAT = {
  hw_witch: d => { d.ell(16, 27, 14, 3, C.pu2, 1); d.poly([[9, 26], [23, 26], [19, 3], [14, 7]], C.pu, 2); d.rect(9, 21, 15, 3, C.o, 3); d.px(16, 13, C.ye); d.px(17, 12, C.ye) },
  hw_pumpkin: d => { d.ell(16, 23, 12, 8, C.o, 1); d.ell(11, 23, 5, 8, C.o2, 2); d.ell(21, 23, 5, 8, C.o2, 3); d.ell(16, 23, 4, 8, C.o, 4); d.rect(15, 11, 3, 5, C.gr2, 5); d.ell(20, 13, 4, 2, C.gr, 6) },
  hw_batband: d => { d.ell(16, 27, 12, 3, C.pu2, 1); d.poly([[3, 25], [9, 14], [11, 19], [14, 25]], C.li, 2); d.poly([[29, 25], [23, 14], [21, 19], [18, 25]], C.li, 3); d.px(16, 24, C.ye) },
  tg_pilgrim: d => { d.ell(16, 28, 14, 3, '#7A6888', 1); d.rect(9, 9, 15, 18, '#8C7A9C', 2); d.rect(9, 20, 15, 4, C.cr, 3); d.rect(14, 19, 5, 6, C.ye, 4); d.px(16, 21, '#8C7A9C'); d.px(16, 22, '#8C7A9C') },
  tg_acorn: d => { d.ell(16, 23, 12, 7, C.br, 1); for (let x = 7; x < 26; x += 3) for (let y = 19; y < 27; y += 3) d.px(x + (y % 2), y, C.br2); d.rect(15, 12, 3, 6, C.br2, 2) },
  tg_leafcrown: d => { d.ell(16, 27, 12, 3, C.br, 1); d.ell(8, 20, 4, 6, C.o, 2); d.ell(16, 16, 4, 8, C.re, 3); d.ell(24, 20, 4, 6, C.ye, 4); d.ell(12, 21, 3, 5, C.o2, 5); d.ell(20, 21, 3, 5, '#F2B36B', 6) },
  xm_santa: d => { d.poly([[6, 26], [26, 26], [22, 10], [27, 6]], C.re, 1); d.ell(16, 26, 13, 3, C.wh, 2); d.ell(27, 6, 3.5, 3.5, C.wh, 3) },
  xm_antlers: d => { d.ell(16, 28, 12, 2, C.br2, 1); d.line(10, 27, 7, 11, 1.8, C.br, 2); d.line(8, 17, 3, 13, 1.4, C.br, 3); d.line(22, 27, 25, 11, 1.8, C.br, 4); d.line(24, 17, 29, 13, 1.4, C.br, 5); d.ell(16, 26, 2.5, 2.5, C.re, 6) },
  xm_beanie: d => { d.ell(16, 26, 11, 11, C.bl, 1); d.rect(4, 23, 24, 5, C.wh, 2); d.ell(16, 13, 4, 4, C.wh, 3); d.px(12, 19, C.wh); d.px(20, 19, C.wh); d.px(16, 18, C.wh) },
  es_bunnyears: d => { d.ell(16, 29, 10, 2, C.pk2, 1); d.ell(11, 16, 3.5, 12, C.wh, 2); d.ell(21, 16, 3.5, 12, C.wh, 3); d.ell(11, 17, 1.5, 8, C.pk, 4); d.ell(21, 17, 1.5, 8, C.pk, 5) },
  es_eggshell: d => { d.ell(16, 27, 12, 12, C.cr, 1); d.poly([[4, 27], [8, 23], [12, 27], [16, 23], [20, 27], [24, 23], [28, 27]], C.wh, 2); d.px(12, 19, C.pk); d.px(20, 18, C.bl); d.px(16, 21, C.mi) },
  es_chick: d => { d.ell(16, 22, 9, 8, C.ye, 1); d.poly([[14, 22], [19, 22], [16, 25]], C.o, 2); d.px(13, 19, C.ink); d.px(19, 19, C.ink); d.px(16, 13, C.ye); d.px(17, 12, C.ye) },
  j4_tophat: d => { d.ell(16, 28, 14, 3, C.nv, 1); d.rect(9, 7, 15, 20, C.wh, 2); for (let y = 8; y < 20; y += 4) d.rect(9, y, 15, 2, C.re, 3); d.rect(9, 20, 15, 4, C.nv, 4); d.px(13, 22, C.wh); d.px(19, 22, C.wh) },
  j4_firecrown: d => { d.rect(6, 22, 20, 5, C.ye, 1); d.poly([[6, 22], [9, 12], [12, 22]], C.re, 2); d.poly([[13, 22], [16, 8], [19, 22]], C.bl, 3); d.poly([[20, 22], [23, 12], [26, 22]], C.re, 4); d.px(9, 9, C.ye); d.px(16, 5, C.ye); d.px(23, 9, C.ye) },
  j4_bow: d => { d.poly([[16, 20], [4, 12], [4, 28]], C.re, 1); d.poly([[16, 20], [28, 12], [28, 28]], C.nv, 2); d.ell(16, 20, 3, 3, C.wh, 3); d.px(24, 18, C.wh); d.px(23, 22, C.wh) }
};
const STK = {
  hw_ghost: d => { disc(d, C.li); d.ell(16, 13, 8, 8, C.wh, 2); d.rect(8, 13, 17, 10, C.wh, 2); d.ell(10, 23, 2.5, 2, C.wh, 2); d.ell(16, 23, 2.5, 2, C.wh, 2); d.ell(22, 23, 2.5, 2, C.wh, 2); d.px(13, 13, C.ink); d.px(19, 13, C.ink); d.px(12, 16, C.pk); d.px(20, 16, C.pk) },
  hw_jack: d => { disc(d, C.pu); d.ell(16, 18, 11, 9, C.o, 2); d.ell(16, 18, 4, 9, C.o2, 3); d.rect(15, 7, 3, 4, C.gr2, 4); d.px(12, 16, C.ink); d.px(20, 16, C.ink); d.line(12, 21, 20, 21, .7, C.ink, 5); d.px(11, 20, C.ink); d.px(21, 20, C.ink) },
  hw_candycorn: d => { disc(d, C.li); d.poly([[10, 25], [22, 25], [16, 6]], C.wh, 2); d.poly([[10, 25], [22, 25], [19, 17], [13, 17]], C.o, 3); d.rect(10, 22, 13, 3, C.ye, 4) },
  hw_bat: d => { disc(d, C.o); d.poly([[3, 18], [10, 10], [12, 18]], C.pu, 2); d.poly([[29, 18], [22, 10], [20, 18]], C.pu, 3); d.ell(16, 17, 6, 6, C.pu2, 4); d.px(14, 16, C.wh); d.px(18, 16, C.wh); d.px(13, 11, C.pu2); d.px(19, 11, C.pu2) },
  tg_turkey: d => { disc(d, C.cr); [C.re, C.o, C.ye, C.o2, C.re].forEach((c, i) => d.ell(6 + i * 5, 12, 3, 7, c, 2 + i)); d.ell(16, 19, 7, 7, C.br, 8); d.ell(16, 12, 3.5, 3.5, C.br, 9); d.px(16, 14, C.o); d.px(17, 15, C.re); d.px(15, 11, C.ink) },
  tg_pie: d => { disc(d, C.mi); d.poly([[6, 24], [26, 24], [16, 8]], C.br, 2); d.poly([[8, 22], [24, 22], [16, 11]], C.o, 3); d.ell(16, 12, 3, 2, C.wh, 4) },
  tg_leaf: d => { disc(d, C.cr); d.poly([[16, 5], [19, 12], [26, 10], [22, 17], [27, 21], [19, 21], [16, 27], [13, 21], [5, 21], [10, 17], [6, 10], [13, 12]], C.o, 2); d.line(16, 10, 16, 29, .8, C.br2, 3) },
  tg_corn: d => { disc(d, C.bl); d.ell(16, 15, 5, 10, C.ye, 2); for (let y = 8; y < 24; y += 3) { d.px(14, y, '#F2B33D'); d.px(17, y + 1, '#F2B33D') } d.poly([[16, 28], [9, 18], [13, 26]], C.gr2, 3); d.poly([[16, 28], [23, 18], [19, 26]], C.gr, 4) },
  xm_snowman: d => { disc(d, C.bl); d.ell(16, 21, 7, 7, C.wh, 2); d.ell(16, 11, 5, 5, C.wh, 3); d.px(14, 10, C.ink); d.px(18, 10, C.ink); d.px(16, 12, C.o); d.rect(11, 15, 10, 2, C.re, 4); d.rect(13, 3, 7, 4, '#8C7A9C', 5) },
  xm_gift: d => { disc(d, C.mi); d.rect(8, 12, 17, 14, C.re, 2); d.rect(15, 12, 3, 14, C.ye, 3); d.rect(8, 17, 17, 3, C.ye, 3); d.ell(13, 10, 3, 2, C.ye, 4); d.ell(20, 10, 3, 2, C.ye, 4) },
  xm_cane: d => { disc(d, C.mi); const pts = [[20, 27], [20, 11], [19, 8], [16, 6], [13, 7], [12, 10]]; for (let i = 0; i < pts.length - 1; i++) d.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2, i % 2 ? C.wh : C.re, 2 + i) },
  xm_ginger: d => { disc(d, C.mi); d.ell(16, 9, 5, 5, C.br, 2); d.ell(16, 19, 6, 7, C.br, 3); d.ell(9, 16, 3, 2, C.br, 4); d.ell(23, 16, 3, 2, C.br, 5); d.ell(12, 26, 2.5, 3, C.br, 6); d.ell(20, 26, 2.5, 3, C.br, 7); d.px(14, 8, C.wh); d.px(18, 8, C.wh); d.px(16, 17, C.re); d.px(16, 20, C.re) },
  es_egg: d => { disc(d, C.ye); d.ell(16, 17, 8, 11, C.pk, 2); d.poly([[8, 16], [11, 13], [14, 16], [17, 13], [20, 16], [23, 13], [24, 16], [24, 18], [8, 18]], C.mi, 3); d.px(13, 22, C.bl); d.px(19, 23, C.bl) },
  es_chick: d => { disc(d, C.mi); d.ell(16, 14, 6, 6, C.ye, 2); d.ell(16, 22, 9, 6, C.wh, 3); d.poly([[7, 20], [10, 17], [13, 20], [16, 17], [19, 20], [22, 17], [25, 20]], C.wh, 3); d.px(14, 13, C.ink); d.px(18, 13, C.ink); d.px(16, 15, C.o) },
  es_bunny: d => { disc(d, C.pk); d.ell(12, 9, 2.5, 7, C.wh, 2); d.ell(20, 9, 2.5, 7, C.wh, 3); d.ell(16, 19, 8, 7, C.wh, 4); d.px(13, 18, C.ink); d.px(19, 18, C.ink); d.px(16, 20, C.pk2) },
  es_tulip: d => { disc(d, C.bl); d.line(16, 16, 16, 28, 1.2, C.gr2, 2); d.ell(12, 22, 3, 2, C.gr, 3); d.poly([[10, 8], [13, 12], [16, 7], [19, 12], [22, 8], [22, 15], [16, 18], [10, 15]], C.pk, 4) },
  j4_firework: d => { disc(d, C.nv); [[16, 4], [26, 8], [28, 17], [24, 26], [16, 28], [8, 26], [4, 17], [6, 8]].forEach(([x, y], i) => d.line(16, 16, x, y, .8, i % 3 === 0 ? C.re : i % 3 === 1 ? C.wh : C.ye, 2 + i)); d.ell(16, 16, 2, 2, C.ye, 10) },
  j4_star: d => { disc(d, C.bl); d.poly([[16, 4], [19, 12], [27, 12], [21, 17], [23, 26], [16, 21], [9, 26], [11, 17], [5, 12], [13, 12]], C.re, 2); d.ell(16, 15, 2, 2, C.wh, 3) },
  j4_melon: d => { disc(d, C.ye); d.poly([[5, 12], [27, 12], [16, 27]], C.gr2, 2); d.poly([[7, 13], [25, 13], [16, 24]], C.re, 3); d.px(12, 15, C.ink); d.px(16, 18, C.ink); d.px(20, 15, C.ink) },
  j4_balloon: d => { disc(d, C.wh); d.ell(16, 12, 7, 8, C.nv, 2); d.px(14, 9, C.wh); d.px(16, 11, C.wh); d.line(16, 20, 18, 29, .6, C.ink, 3) }
};
const MACH = { // 40x40 masters, like the base machines
  hw_cannon: d => { d.ell(17, 25, 12, 10, C.o, 1); d.ell(12, 25, 5, 10, C.o2, 2); d.ell(22, 25, 5, 10, C.o2, 3); d.poly([[24, 19], [34, 7], [38, 11], [28, 23]], C.pu, 4); d.rect(15, 13, 3, 4, C.gr2, 5); d.ell(9, 36, 3.5, 3.5, C.br, 6); d.ell(26, 36, 3.5, 3.5, C.br, 7); face(d, 15, 24) },
  tg_popper: d => { [C.re, C.o, C.ye, C.o2, C.re, C.o].forEach((c, i) => d.ell(6 + i * 5.6, 16, 3.5, 11, c, 1 + i)); d.ell(20, 26, 10, 10, C.br, 8); d.ell(20, 15, 4.5, 4.5, C.br, 9); d.px(19, 14, C.ink); d.px(22, 14, C.ink); d.px(20, 17, C.o); d.px(21, 18, C.re); d.rect(12, 34, 17, 4, C.ye, 10) },
  xm_gumball: d => { d.ell(20, 14, 12, 12, '#DDF2FF', 1); [[15, 12, C.re], [23, 10, C.gr], [19, 18, C.ye], [25, 17, C.wh], [13, 18, C.bl]].forEach(([x, y, c], i) => d.ell(x, y, 2.5, 2.5, c, 2 + i)); d.rect(9, 25, 22, 13, C.wh, 8); for (let x = 9; x < 31; x += 5) d.rect(x, 25, 2, 13, C.re, 9); d.rect(17, 31, 6, 5, C.ink, 10) },
  es_basket: d => { [[13, 17, C.pk], [20, 14, C.bl], [27, 17, C.ye], [17, 19, C.mi]].forEach(([x, y, c], i) => d.ell(x, y, 4, 5.5, c, 1 + i)); d.ell(20, 26, 15, 11, C.br, 6); for (let x = 7; x < 34; x += 4) d.line(x, 22, x, 35, .6, C.br2, 7); d.line(6, 21, 34, 21, 1, C.br2, 8); d.line(7, 20, 12, 6, 1.2, C.br2, 9); d.line(12, 6, 28, 6, 1.2, C.br2, 9); d.line(28, 6, 33, 20, 1.2, C.br2, 9) },
  j4_launcher: d => { d.rect(6, 30, 28, 8, C.gy, 1); d.line(12, 30, 9, 10, 2.5, C.re, 2); d.line(20, 30, 20, 7, 2.5, C.wh, 3); d.line(28, 30, 31, 10, 2.5, C.nv, 4); d.px(9, 7, C.ye); d.px(20, 4, C.ye); d.px(31, 7, C.ye); face(d, 18, 32) }
};
// card backs (25x36) + table mats (16x16 tile), simple pixel patterns
function pixCanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x); return c.toDataURL() }
const MOTIF = {
  pumpkin: ['.g.', 'ooo', 'ooo'], bat: ['p.p', 'ppp', '.p.'], leaf: ['.o.', 'ooo', '.b.'], acorn: ['bbb', 'yyy', '.y.'], flake: ['w.w', '.w.', 'w.w'], cane: ['rw.', '..r', '..w'],
  egg: ['.k.', 'kmk', '.k.'], flower: ['.y.', 'yoy', '.y.'], star: ['.w.', 'www', 'w.w'], dot: ['w']
};
const MC = { g: C.gr2, o: C.o, p: C.pu2, b: C.br2, y: C.ye, w: C.wh, r: C.re, k: C.pk, m: C.mi };
function stamp(x, m, ox, oy, colOverride) { m.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = colOverride || MC[ch]; x.fillRect(ox + i, oy + j, 1, 1) })) }
function backArt(base, edge, motif, alt) {
  return pixCanvas(25, 36, x => {
    x.fillStyle = C.ink; x.fillRect(0, 0, 25, 36); x.fillStyle = edge; x.fillRect(1, 1, 23, 34); x.fillStyle = base; x.fillRect(3, 3, 19, 30);
    let r = 0; for (let y = 4; y < 31; y += 5, r++) for (let i = 0; i < 4; i++) { const xx = 4 + i * 5 + (r % 2 ? 2 : 0); if (xx < 20) stamp(x, MOTIF[(r + i) % 2 && alt ? alt : motif], xx, y) }
  });
}
function stripeBack(a, b, corner) { return pixCanvas(25, 36, x => { x.fillStyle = C.ink; x.fillRect(0, 0, 25, 36); x.fillStyle = C.wh; x.fillRect(1, 1, 23, 34); for (let y = 3; y < 33; y++) for (let i = 3; i < 22; i++) { x.fillStyle = ((i + y) >> 1) % 2 ? a : b; x.fillRect(i, y, 1, 1) } if (corner) { x.fillStyle = corner; x.fillRect(3, 3, 9, 8); stamp(x, MOTIF.star, 4, 4); stamp(x, MOTIF.star, 8, 6) } }) }
function matArt(base, motif, spread) { return pixCanvas(16, 16, x => { x.fillStyle = base; x.fillRect(0, 0, 16, 16); stamp(x, MOTIF[motif], 2, 2); if (spread) stamp(x, MOTIF[spread], 10, 10) }) }

/* ---------- the catalogue: 5 holidays x (3 hats, 4 stickers, 1 machine, 2 card backs, 1 table mat) ---------- */
const HOLI = {
  halloween: { hats: [['hw_witch', 'Witch Hat'], ['hw_pumpkin', 'Pumpkin Cap'], ['hw_batband', 'Bat Headband']],
    stickers: [['st_hw_ghost', 'Friendly Ghost', 'Boo!'], ['st_hw_jack', 'Happy Pumpkin', 'Pumpkin pals!'], ['st_hw_candycorn', 'Candy Corn', 'Sweet!'], ['st_hw_bat', 'Little Bat', 'Flap flap!']],
    machine: ['hw_cannon', 'Pumpkin Cannon', 'THE PUMPKIN CANNON', 'Light the pumpkin!', 'Pfft... just a puff of pumpkin spice!', 'volcano'],
    backs: [['back_hw_patch', 'Pumpkin Patch', () => backArt('#E9D2F7', C.pu, 'pumpkin')], ['back_hw_bats', 'Bat Night', () => backArt('#C9A6E8', C.pu2, 'bat', 'dot')]],
    mat: ['mat_hw', 'Moonlit Patch', () => matArt('#EBDDF6', 'bat', 'pumpkin')], fx: 'spooky' },
  thanksgiving: { hats: [['tg_pilgrim', 'Pilgrim Hat'], ['tg_acorn', 'Acorn Cap'], ['tg_leafcrown', 'Leaf Crown']],
    stickers: [['st_tg_turkey', 'Turkey Friend', 'Gobble gobble!'], ['st_tg_pie', 'Pumpkin Pie', 'Yum!'], ['st_tg_leaf', 'Autumn Leaf', 'Crunch!'], ['st_tg_corn', 'Corn Cob', 'Thank you!']],
    machine: ['tg_popper', 'Turkey Popper', 'THE TURKEY POPPER', 'Gobble gobble!', 'The turkey just fluffed its feathers... no cards!', 'popper'],
    backs: [['back_tg_leaves', 'Falling Leaves', () => backArt('#FFF1DC', C.o, 'leaf')], ['back_tg_acorns', 'Acorn Patch', () => backArt('#F3DCC2', C.br, 'acorn', 'leaf')]],
    mat: ['mat_tg', 'Harvest Table', () => matArt('#FBEAD5', 'leaf', 'acorn')], fx: 'leaves' },
  christmas: { hats: [['xm_santa', 'Santa Hat'], ['xm_antlers', 'Reindeer Antlers'], ['xm_beanie', 'Snowflake Beanie']],
    stickers: [['st_xm_snowman', 'Snowman', 'Brrr!'], ['st_xm_gift', 'Gift Box', 'For you!'], ['st_xm_cane', 'Candy Cane', 'So sweet!'], ['st_xm_ginger', 'Gingerbread Pal', 'Cookie time!']],
    machine: ['xm_gumball', 'Candy-Cane Gumball', 'THE CANDY-CANE GUMBALL', 'Crank the candy cane!', 'Jingle... the gumball was empty!', 'gumball'],
    backs: [['back_xm_flakes', 'Snowflakes', () => backArt('#CFE9FB', C.bl, 'flake')], ['back_xm_canes', 'Candy Stripes', () => stripeBack(C.re, C.wh)]],
    mat: ['mat_xm', 'Snowy Table', () => matArt('#E4F2FC', 'flake', 'dot')], fx: 'snow' },
  easter: { hats: [['es_bunnyears', 'Bunny Ears'], ['es_eggshell', 'Eggshell Hat'], ['es_chick', 'Chick Hat']],
    stickers: [['st_es_egg', 'Painted Egg', 'Egg-cellent!'], ['st_es_chick', 'Baby Chick', 'Peep peep!'], ['st_es_bunny', 'Spring Bunny', 'Hop hop!'], ['st_es_tulip', 'Tulip', 'Hello spring!']],
    machine: ['es_basket', 'Egg-Launcher Basket', 'THE EGG-LAUNCHER BASKET', 'Toss the eggs!', 'Wobble... the basket was empty!', 'hat'],
    backs: [['back_es_eggs', 'Egg Hunt', () => backArt('#D7F4E6', C.mi, 'egg')], ['back_es_flowers', 'Spring Flowers', () => backArt('#FBE0EE', C.pk, 'flower', 'egg')]],
    mat: ['mat_es', 'Spring Meadow', () => matArt('#E6F8EE', 'flower', 'egg')], fx: 'eggs' },
  july4: { hats: [['j4_tophat', 'Star-Spangled Top Hat'], ['j4_firecrown', 'Firework Crown'], ['j4_bow', 'Stars & Stripes Bow']],
    stickers: [['st_j4_firework', 'Firework', 'Boom!'], ['st_j4_star', 'Party Star', 'Sparkle!'], ['st_j4_melon', 'Watermelon', 'Juicy!'], ['st_j4_balloon', 'Party Balloon', 'Hooray!']],
    machine: ['j4_launcher', 'Firework Launcher', 'THE FIREWORK LAUNCHER', 'Light the sparkler!', 'Fizzle... no cards this time!', 'volcano'],
    backs: [['back_j4_stars', 'Starry Night', () => backArt('#8FA2E6', C.nv, 'star')], ['back_j4_picnic', 'Picnic Stripes', () => stripeBack(C.re, C.wh, C.nv)]],
    mat: ['mat_j4', 'Picnic Blanket', () => matArt('#EAF0FF', 'star', 'dot')], fx: 'confetti' }
};

/* register art + items with the game */
const ITEMS = []; // {id, h, type, name, cap?}
for (const h of HOLS) {
  const H = HOLI[h];
  H.hats.forEach(([id, name]) => { ARTS['hat_' + id] = paint(HAT[id]); HATS.push([id, name, -1]); ITEMS.push({ id, h, type: 'hat', name, img: 'hat_' + id }) });
  H.stickers.forEach(([id, name, cap]) => { ARTS[id] = paint(STK[id.slice(3)]); CSTK.push([id, cap]); ITEMS.push({ id, h, type: 'sticker', name, cap, img: id }) });
  const [mid, mname, the, verb, empty, base] = H.machine;
  ARTS['machine_' + mid] = paint(MACH[mid], 40); MACHINES[mid] = { name: mname, the, verb, empty, base, holiday: h };
  ITEMS.push({ id: mid, h, type: 'machine', name: mname, img: 'machine_' + mid });
  H.backs.forEach(([id, name, art]) => { ARTS[id] = art(); BACKS.push([id, name]); ITEMS.push({ id, h, type: 'back', name, img: id }) });
  const [matId, matName, matArtFn] = H.mat; ARTS[matId] = matArtFn(); ITEMS.push({ id: matId, h, type: 'mat', name: matName, img: matId });
}
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
window.HOLIDAY_ITEMS = ITEMS;

/* ---------- ownership (stickers keep using the sticker book store; everything else in cb_items) ---------- */
function owned() { let o = null; try { o = JSON.parse(lsGet('cb_items') || 'null') } catch (_) {} return o && typeof o === 'object' && !Array.isArray(o) ? o : {} }
function has(id) { const it = ITEM[id]; if (!it) return false; return it.type === 'sticker' ? !!myStickers()[id] : !!owned()[id] }
function grant(it) {
  if (it.type === 'sticker' || it.base) { const S = myStickers(), isNew = !S[it.id]; S[it.id] = (S[it.id] | 0) + 1; lsSet('cb_stickers', JSON.stringify(S)); return isNew }
  const o = owned(), isNew = !o[it.id]; o[it.id] = (o[it.id] | 0) + 1; lsSet('cb_items', JSON.stringify(o)); return isNew;
}

/* ---------- drops: pure picker (simulated in tests) + game reward ---------- */
function dropPool(seasonId, D) {
  D = D || SEASONS.drops; const pool = [];
  STICKERS.forEach(([id, name]) => { if (ARTS[id]) pool.push({ it: { id, name, type: 'sticker', base: true, img: id }, w: D.baseSticker }) });
  ITEMS.forEach(it => pool.push({ it, w: (D.holidayItem[it.type] || 0) * (seasonId === it.h ? D.inSeasonMultiplier : D.offSeasonMultiplier) }));
  return pool;
}
function weighted(pool, rnd) { const tot = pool.reduce((a, p) => a + p.w, 0); let r = rnd() * tot; for (const p of pool) { r -= p.w; if (r < 0) return p.it } return pool[pool.length - 1].it }
function pickDrop(season, pity, rnd, D) {
  D = D || SEASONS.drops; rnd = rnd || Math.random;
  const sid = season ? season.id : null;
  if (!season) return { item: weighted(dropPool(null, D), rnd), pity: pity || null };
  const p = pity && pity.key === season.key ? { ...pity } : { key: season.key, games: 0, got: false };
  p.games++;
  let pool = dropPool(sid, D);
  const forced = !p.got && p.games >= D.pityGames;
  if (forced) pool = pool.filter(x => x.it.h === sid);
  const item = weighted(pool, rnd);
  if (item.h === sid) p.got = true;
  return { item, pity: p, forced };
}
function loadPity() { try { return JSON.parse(lsGet('cb_pity') || 'null') } catch (_) { return null } }
window.pickDrop = pickDrop; window.dropPool = dropPool; window.seasonAt = seasonAt; window.SEASONS = SEASONS; window.easterSunday = easterSunday; window.thanksgivingDay = thanksgiving;

const KIND = { hat: 'HAT', sticker: 'STICKER', machine: 'CARD MACHINE', back: 'CARD BACK', mat: 'TABLE MAT' };
window.rewardForGame = function (won) {
  let hatUnlock = null;
  if (won) { const w = myWins() + 1; lsSet('cb_mywins', String(w)); hatUnlock = HATS.find(h => h[2] === w && ARTS['hat_' + h[0]]) }
  const r = pickDrop(seasonNow(), loadPity());
  if (r.pity) lsSet('cb_pity', JSON.stringify(r.pity));
  const it = r.item, isNew = grant(it), label = it.base ? fillPup(it.name) : it.name;
  return { img: ARTS[it.img], text: (isNew ? 'NEW ' : '') + (KIND[it.type] || 'ITEM') + ': ' + label + '!' + (hatUnlock ? ' + NEW HAT: ' + hatUnlock[1] + '!' : '') };
};

/* ---------- equip: holiday hats/backs need to be owned; mats are local ---------- */
const baseMyHat = window.myHat, baseMyBack = window.myBack;
window.myHat = function () { const h = lsGet('cb_hat'), H = hatOk(h); if (H && H[2] === -1) return has(h) ? h : null; return baseMyHat() };
window.myBack = function () { const b = lsGet('cb_back'); if (ITEM[b]) return has(b) && ARTS[b] ? b : 'classic'; return baseMyBack() };
function myMat() { const m = lsGet('cb_mat'); return m && ITEM[m] && has(m) ? m : null }
function applyMat() { const t = document.getElementById('table'); if (!t) return; const m = myMat();
  if (m) { t.style.backgroundImage = 'linear-gradient(rgba(250,209,230,.55) 0 50%,rgba(255,244,194,.55) 50% 100%),url(' + ARTS[m] + ')'; t.style.backgroundSize = 'auto,64px 64px'; t.style.imageRendering = 'pixelated' }
  else { t.style.backgroundImage = ''; t.style.backgroundSize = ''; t.style.imageRendering = '' } }

/* ---------- card machines: owned holiday machines join the rotation (more often in their season) ---------- */
const basePick = window.pickMachine;
window.pickMachine = function (prev) {
  if (G.forceMachine && MACHINES[G.forceMachine]) return G.forceMachine;
  const s = seasonNow(), mine = ITEMS.filter(i => i.type === 'machine' && has(i.id) && i.id !== prev);
  const inSeason = s && mine.find(i => i.h === s.id);
  if (inSeason && Math.random() < .4) { lsSet('cb_machine', inSeason.id); return inSeason.id }
  if (mine.length && Math.random() < .15 * mine.length) { const m = pick(mine); lsSet('cb_machine', m.id); return m.id }
  return basePick(prev);
};
Object.assign(MSND, {
  hw_cannon(n) { glide(500, 180, .35, 'triangle', .07); if (n) glide(90, 300, .3, 'square', .05, .35); for (let i = 0; i < n; i++) beep(330 + i * 70, .09, 'triangle', .05, .6 + i * .15) },
  tg_popper(n) { for (let i = 0; i < 3; i++) glide(420, 300, .06, 'square', .05, i * .08); for (let i = 0; i < Math.max(1, n); i++) glide(1300, 500, .06, 'square', n ? .05 : .025, .3 + i * .22) },
  xm_gumball(n) { [1318, 1568, 1318, 1760].forEach((f, i) => beep(f, .08, 'triangle', .045, i * .07)); for (let i = 0; i < n; i++) beep(660 + i * 110, .08, 'triangle', .05, .45 + i * .22) },
  es_basket(n) { glide(200, 640, .25, 'sine', .07); for (let i = 0; i < n; i++) { glide(900, 1400, .08, 'sine', .04, .3 + i * .2) } },
  j4_launcher(n) { glide(400, 1800, .45, 'sine', .05); if (n) { glide(160, 50, .25, 'sawtooth', .07, .45); for (let i = 0; i < n; i++) beep(880 + i * 220, .08, 'square', .04, .6 + i * .12) } }
});
const FXCOL = { hw_cannon: ['#FFA060', '#B57EDC', '#FFD95A'], tg_popper: ['#F0606E', '#FFA060', '#FFD95A'], xm_gumball: ['#FFFDF6', '#F0606E', '#7EDDB0'], es_basket: ['#F7A8D8', '#7EC8F2', '#FFD95A'], j4_launcher: ['#F0606E', '#FFFDF6', '#5A6FC0'] };
const baseFx = window.machineFx;
window.machineFx = function (S, fx, me) {
  const k = S.machine, M = MACHINES[k];
  if (!M || !M.holiday) return baseFx(S, fx, me);
  try { MSND[k](fx.n | 0) } catch (_) {}
  const silent = { ...S, machine: M.base }; const orig = MSND[M.base]; MSND[M.base] = () => {}; // reuse the base motion, keep our own sound
  try { baseFx(silent, fx, me) } finally { MSND[M.base] = orig }
  if (calm() || !(fx.n | 0)) return;
  const img = $('blasterImg'), r = img.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .25, cols = FXCOL[k];
  setTimeout(() => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, dd = 50 + Math.random() * 60; mpart(x, y, cols[i % 3], 8, [{ transform: 'translate(0,0) scale(1.2)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * dd + 'px,' + Math.sin(a) * dd + 'px) scale(.4)', opacity: 0 }], 800, 0) } }, k === 'j4_launcher' || k === 'hw_cannon' ? 450 : 150);
};

/* ---------- chat: owned holiday stickers appear next to the regular ones ---------- */
function buildStickRow() {
  const row = $('stickRow'); row.innerHTML = '';
  CSTK.forEach(([k, cap], i) => { if (!ARTS[k]) return; if (ITEM[k] && !has(k)) return;
    const b = document.createElement('button'); b.type = 'button'; b.title = cap; b.setAttribute('aria-label', cap); const im = document.createElement('img'); im.className = 'spr'; im.src = ARTS[k]; b.appendChild(im); b.onclick = () => sendStk(i); row.appendChild(b) });
  row.style.display = row.children.length ? '' : 'none';
}
const basePrep = window.prepChat; window.prepChat = function () { basePrep(); buildStickRow() };
buildStickRow();

/* ---------- My Stuff: holiday collection, holiday hats/backs, table mats ---------- */
const stuff = $('sStuff'), done = stuff.querySelector('[data-back]');
const sec = document.createElement('div'); sec.style.cssText = 'width:100%;max-width:760px';
sec.innerHTML = '<div class="gsec">TABLE MATS</div><div class="row" id="matRow"></div><div class="gsec">HOLIDAY COLLECTION <span id="holiCount"></span></div><div id="holiGrid"></div>';
stuff.insertBefore(sec, done);
const baseRenderStuff = window.renderStuff;
window.renderStuff = function () {
  baseRenderStuff();
  const hr = $('hatRow'), cur = lsGet('cb_hat') || '';
  ITEMS.filter(i => i.type === 'hat' && has(i.id)).forEach(it => { const d = document.createElement('div'); d.className = 'pick' + (cur === it.id ? ' sel' : ''); const im = document.createElement('img'); im.className = 'spr'; im.src = ARTS[it.img]; const sp = document.createElement('span'); sp.textContent = it.name; d.append(im, sp); d.onclick = () => { sfx.tap(); lsSet('cb_hat', it.id); renderStuff() }; hr.appendChild(d) });
  const br = $('backRow'), cb = myBack();
  br.innerHTML = '';
  BACKS.forEach(([id, name]) => { if (id !== 'classic' && !ARTS[id]) return; if (ITEM[id] && !has(id)) return; const d = document.createElement('div'); d.className = 'pick' + (cb === id ? ' sel' : '');
    const c = cardEl(null, { back: true, style: id }); c.style.setProperty('--cw', '50px'); c.style.margin = '6px auto'; const sp = document.createElement('span'); sp.textContent = name; d.append(c, sp);
    d.onclick = () => { sfx.tap(); lsSet('cb_back', id); renderStuff() }; br.appendChild(d) });
  const mr = $('matRow'), cm = myMat() || ''; mr.innerHTML = '';
  [{ id: '', name: 'Plain' }].concat(ITEMS.filter(i => i.type === 'mat' && has(i.id))).forEach(it => { const d = document.createElement('div'); d.className = 'pick' + (cm === it.id ? ' sel' : '');
    const sw = document.createElement('div'); sw.style.cssText = 'width:56px;height:40px;margin:0 auto;box-shadow:var(--panel-shadow);image-rendering:pixelated;background:' + (it.id ? 'url(' + ARTS[it.id] + ') 0 0/32px 32px' : 'linear-gradient(var(--op2) 0 50%,var(--me2) 50%)');
    const sp = document.createElement('span'); sp.textContent = it.name; d.append(sw, sp); d.onclick = () => { sfx.tap(); lsSet('cb_mat', it.id); applyMat(); renderStuff() }; mr.appendChild(d) });
  const g = $('holiGrid'); g.innerHTML = ''; let n = 0;
  for (const h of HOLS) {
    const w = SEASONS.windows[h], list = ITEMS.filter(i => i.h === h), got = list.filter(i => has(i.id)).length; n += got;
    const head = document.createElement('div'); head.className = 'gsec'; head.style.margin = '10px 0 4px'; head.textContent = w.emoji + ' ' + w.name.toUpperCase() + ' (' + got + '/' + list.length + ')';
    const grid = document.createElement('div'); grid.className = 'sgrid'; grid.style.gridTemplateColumns = 'repeat(6,minmax(0,1fr))';
    list.forEach(it => { const d = document.createElement('div'); if (!has(it.id)) d.className = 'no'; const im = document.createElement('img'); im.className = 'spr'; im.src = ARTS[it.img];
      if (it.type === 'back') { im.style.aspectRatio = '25/36'; im.style.width = '70%'; im.style.margin = '0 auto' }
      const sm = document.createElement('small'); sm.textContent = has(it.id) ? it.name : '???'; d.append(im, sm); grid.appendChild(d) });
    g.append(head, grid);
  }
  $('holiCount').textContent = '(' + n + '/' + ITEMS.length + ')';
};

/* ---------- seasonal touch: banner + a light overlay mixed with the petals ---------- */
const banner = document.createElement('div'); banner.id = 'seasonBanner'; banner.className = 'panel';
banner.style.cssText = 'display:none;margin:6px auto 0;padding:6px 12px;font-size:22px;text-align:center';
const title = $('gameTitle'); title.parentNode.insertBefore(banner, title.nextSibling);
const cv = document.createElement('canvas'); cv.id = 'seasonFx'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:25';
document.body.insertBefore(cv, document.getElementById('petals'));
const SHAPES = {
  spooky: [['.oo.', 'oooo', 'oooo', '.oo.'], ['p..p', 'pppp', '.pp.']],
  leaves: [['.o.', 'ooo', '.b.'], ['.r.', 'rrr', '.b.'], ['.y.', 'yyy', '.b.']],
  snow: [['w'], ['ww', 'ww'], ['.w.', 'www', '.w.']],
  eggs: [['.k.', 'kkk', 'kkk', '.k.'], ['.m.', 'mmm', 'mmm', '.m.'], ['.y.', 'yyy', 'yyy', '.y.']],
  confetti: [['rr'], ['ww'], ['nn'], ['r'], ['n']]
};
const SC = { o: C.o, p: C.pu, b: C.br2, r: C.re, y: C.ye, w: '#FFFFFF', k: C.pk, m: C.mi, n: C.nv };
let fxKind = null, parts = [], running = false, lastBurst = 0;
const ctx = cv.getContext('2d');
function sprites(kind) { return SHAPES[kind].map(sh => { const c = document.createElement('canvas'); c.width = sh[0].length * 3; c.height = sh.length * 3; const g = c.getContext('2d');
  sh.forEach((row, y) => [...row].forEach((ch, i) => { if (ch === '.') return; g.fillStyle = SC[ch]; g.fillRect(i * 3, y * 3, 3, 3) })); return c }) }
let imgs = [];
function visibleScene() { return $('sTitle').classList.contains('on') || $('app').style.display === 'flex' }
function resize() { cv.width = innerWidth; cv.height = innerHeight; ctx.imageSmoothingEnabled = false }
function spawn(p, top) { p.x = Math.random() * cv.width; p.y = top ? -20 : Math.random() * cv.height; p.v = .4 + Math.random() * .7; p.ph = Math.random() * 6.28; p.i = Math.floor(Math.random() * imgs.length); return p }
function loop(t) {
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (!fxKind || document.hidden || calm() || RM_SYS) { running = false; return }
  if (visibleScene()) {
    ctx.globalAlpha = .8;
    for (const p of parts) { p.y += p.v; p.x += Math.sin(t / 900 + p.ph) * .6; if (p.y > cv.height + 10) spawn(p, true); const im = imgs[p.i]; ctx.drawImage(im, Math.round(p.x), Math.round(p.y)) }
    if (fxKind === 'confetti' && t - lastBurst > 5000) { lastBurst = t; const x = 40 + Math.random() * (cv.width - 80), y = 60 + Math.random() * cv.height * .3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mpart(x, y, [C.re, '#FFFFFF', C.nv][i % 3], 5, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * 40 + 'px,' + Math.sin(a) * 40 + 'px)', opacity: 0 }], 900, 0) } }
  }
  requestAnimationFrame(loop);
}
function startFx() { if (!running && fxKind && !document.hidden && !calm() && !RM_SYS) { running = true; requestAnimationFrame(loop) } }
document.addEventListener('visibilitychange', startFx);
addEventListener('resize', resize);
function refreshSeason() {
  const s = seasonNow(); window.CURRENT_SEASON = s;
  if (s) { banner.textContent = s.emoji + ' ' + s.name + ' items are dropping!'; banner.style.display = '' } else banner.style.display = 'none';
  const kind = s ? HOLI[s.id].fx : null;
  if (kind !== fxKind) { fxKind = kind; parts = []; if (kind) { imgs = sprites(kind); resize(); const N = innerWidth > 700 ? 9 : 6; for (let i = 0; i < N; i++) parts.push(spawn({}, false)) } }
  startFx();
}
window.refreshSeason = refreshSeason;
const baseTitle = window.refreshTitle; window.refreshTitle = function () { baseTitle(); refreshSeason() };
const baseApply = window.applySettings; window.applySettings = function () { baseApply(); startFx() };
const baseStart = window.startGame; window.startGame = function (S) { baseStart(S); applyMat(); startFx() };
refreshSeason(); applyMat();


})();
