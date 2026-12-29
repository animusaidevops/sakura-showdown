/* One-tap family sharing (no codes to type).
   - "💌 INVITE FAMILY" on the title screen and in the online lobby:
       family already joined -> their animals are one-tap invite buttons (a push, no share sheet)
       "SOMEONE NEW"         -> a 7-day, 5-device link in the native share sheet (iOS share sheet / Web Share)
   - opening sakura.animusai.net/join/<token> (Universal Link in the app, ?join=<token> on the web):
       the device joins the family as PENDING and goes straight into the game lobby; zero typing
   - grown-up devices get "<name>'s device wants to join your family" and approve with one tap (no PIN)
   Kid-safe: never asks for Contacts; the share sheet is the only way a link leaves the device.
   The first family on a device is still made by a grown-up (math-question gate): that device approves new ones. */
(function () {
  'use strict';
  if (typeof INVITE_API === 'undefined' || !INVITE_API) return;
  const $ = id => document.getElementById(id);
  const Cap = window.Capacitor, native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const LINK_RE = /\/join\/([A-Za-z0-9]{20,40})(?:[/?#]|$)/;
  const meta = () => { try { return JSON.parse(lsGet('cb_fam_meta') || '{}') || {} } catch (_) { return {} } };
  const setMeta = m => lsSet('cb_fam_meta', JSON.stringify(m));

  /* ---------- markup ---------- */
  const css = document.createElement('style');
  css.textContent = `
.btn.invfam{font-size:17px;padding:14px 22px;min-height:56px}
#shareOv .pxbox{padding:16px 18px;text-align:center;max-width:min(640px,94vw);max-height:90vh;overflow:auto}
#shareOv h2{margin:0 0 6px}
.famGrid{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:8px 0}
.famTile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:104px;min-height:104px;padding:6px 8px;font-size:12px}
.famTile img{width:64px;height:64px;image-rendering:pixelated}
.famTile.new{font-size:13px}
.famTile .big{font-size:40px;line-height:64px;height:64px}
#shareMsg{font-size:19px;min-height:1.3em;margin:4px 0}
#shareLinkTxt{font-size:15px;word-break:break-all;user-select:all;-webkit-user-select:all;display:none}
#approveOv .pxbox,#linkMsgOv .pxbox{padding:18px 22px;text-align:center;max-width:min(560px,94vw)}
#approveOv img{width:96px;height:96px;image-rendering:pixelated}
#approveOv .btn{font-size:16px;min-height:56px;min-width:140px}
#pickOv .famTile{min-width:96px;min-height:96px}`;
  document.head.appendChild(css);
  const wrap = document.createElement('div');
  wrap.innerHTML =
    '<div id="shareOv" class="ov" style="background:rgba(59,47,74,.55);z-index:92"><div class="pxbox">' +
      '<h2>Invite family &#x1F48C;</h2><div id="shareMsg"></div><div class="famGrid" id="shareGrid"></div>' +
      '<div id="shareLinkTxt"></div><div class="row"><button class="btn w" id="shareClose" style="font-size:11px">CLOSE</button></div></div></div>' +
    '<div id="approveOv" class="ov" style="background:rgba(59,47,74,.55);z-index:95"><div class="pxbox">' +
      '<img class="spr" id="apImg" alt=""><h2 id="apTitle" style="margin:6px 0"></h2><div style="font-size:19px">Is this someone in your family?</div>' +
      '<div class="row"><button class="btn g" id="apYes">&#x2705; APPROVE</button><button class="btn w" id="apNo">&#x274C; DENY</button></div><div id="apMsg" style="font-size:18px"></div></div></div>' +
    '<div id="linkMsgOv" class="ov" style="background:rgba(59,47,74,.55);z-index:95"><div class="pxbox"><h2 id="lmTitle" style="margin-top:0"></h2>' +
      '<div id="lmText" style="font-size:20px"></div><div class="row"><button class="btn y" id="lmOk">OK</button></div></div></div>' +
    '<div id="pickOv" class="ov" style="background:rgba(59,47,74,.55);z-index:94"><div class="pxbox" style="padding:16px 18px;text-align:center;max-width:min(700px,94vw);max-height:90vh;overflow:auto">' +
      '<h2 id="pickTitle" style="margin:0 0 6px">Who is playing?</h2><div style="font-size:19px">Tap your animal!</div><div class="famGrid" id="pickGrid"></div></div></div>';
  while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  const mkBtn = (id, where, before) => {
    const b = document.createElement('button'); b.className = 'btn y invfam'; b.id = id; b.innerHTML = '&#x1F48C; INVITE FAMILY';
    b.onclick = () => { sfx.tap(); openShare() };
    if (before) where.insertBefore(b, before); else where.appendChild(b); return b;
  };
  { const r = document.querySelector('#sTitle .row:not(.parade)'); if (r) { const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '10px'; r.parentNode.insertBefore(row, r); mkBtn('invFamTitle', row) } }
  { const l = $('lobbyList'); if (l) { const row = document.createElement('div'); row.className = 'row'; l.parentNode.insertBefore(row, l); mkBtn('invFamLobby', row) } }
  $('shareClose').onclick = () => { sfx.tap(); $('shareOv').classList.remove('on') };
  $('lmOk').onclick = () => { sfx.tap(); $('linkMsgOv').classList.remove('on') };

  /* ---------- helpers ---------- */
  const inLobby = () => $('sLobby').classList.contains('on') && G.isHost;
  const sayMsg = t => { $('shareMsg').textContent = t };
  const aniName = id => ((ANIMALS.find(a => a.id === id) || {}).name || 'Friend');
  // zero typing: the animal's name is the player's name ("Banana Python" -> "Banana"), always under 12 letters
  const shortName = id => { let out = ''; for (const w of aniName(id).split(' ')) { const n = (out ? out + ' ' : '') + w; if (n.length > 12) break; out = n } return out || 'Friend' };
  const tile = (cls, imgSrc, label, onTap) => {
    const b = document.createElement('button'); b.className = 'btn ' + cls + ' famTile';
    if (imgSrc) { const im = document.createElement('img'); im.className = 'spr'; im.alt = ''; im.src = imgSrc; b.appendChild(im) }
    const s = document.createElement('span'); s.textContent = label; b.appendChild(s); b.onclick = onTap; return b;
  };
  async function shareText(text, url) {
    const P = native && Cap.Plugins || {};
    if (P.Share) { try { await P.Share.share({ title: GAME_TITLE, text, dialogTitle: 'Invite family' }); return 'shared' } catch (e) { return /cancel/i.test(String(e && (e.message || e.errorMessage) || e)) ? 'cancel' : 'fail' } }
    if (navigator.share) { try { await navigator.share({ title: GAME_TITLE, text }); return 'shared' } catch (e) { return e && e.name === 'AbortError' ? 'cancel' : 'fail' } }
    try { await navigator.clipboard.writeText(text); return 'copied' } catch (_) { return 'fail' }
  }
  function hostForInvite() { // on the title screen an invite starts a game (like PLAY WITH...); in the lobby we already have one
    if (inLobby()) return true;
    if (typeof Peer === 'undefined' || typeof RTCPeerConnection === 'undefined') { ask('Online play only works on the hosted game link.', 'OK', null); return false }
    const q = quickProf() || { name: 'Friend', animal: 'bunny' }, host = { name: q.name, animal: q.animal, hat: myHat() };
    G.mode = 'online'; G.isHost = true; G.me = 0; G.host = host; openHost(host); return true;
  }

  /* ---------- the invite sheet ---------- */
  async function openShare() {
    $('shareOv').classList.add('on'); $('shareLinkTxt').style.display = 'none'; sayMsg('');
    const grid = $('shareGrid'); grid.innerHTML = '';
    if (!fam()) {
      sayMsg('A grown-up sets up the family once. Then everyone can invite with one tap!');
      const b = tile('p new', null, 'GROWN-UPS ONLY', null); b.insertAdjacentHTML('afterbegin', '<span class="big">&#x1F46A;</span>');
      b.style.touchAction = 'none'; grid.appendChild(b);
      holdGate(b, () => { $('shareOv').classList.remove('on'); show('sFamily'); renderFamily(); setTimeout(() => $('famCreate').click(), 50) });
      return;
    }
    if (meta().pending) { sayMsg('A grown-up in your family needs to say OK first. Then you can invite everyone!'); famLoad().then(j => { if (j && !j.pending) openShare() }); return }
    const draw = () => {
      grid.innerHTML = '';
      famMembers().forEach(m => grid.appendChild(tile('p', sprite(ANIMALS.some(a => a.id === m.animal) ? m.animal : 'fox'), safeName(m.name, 'Family').toUpperCase() + (m.push ? ' \u{1F514}' : ''), () => {
        sfx.tap(); if (!hostForInvite()) return; $('shareOv').classList.remove('on');
        const n = safeName(m.name, 'your family'), note = $('inviteNote'); note.textContent = 'Sending an invite to ' + n + '...';
        api('POST', '/api/invite', { to: m.id, room: myRoom() }).then(r => { note.textContent = r.status === 'sent' ? 'Waiting for ' + n + '... \u{1F514} sent!' : r.status === 'held' ? 'Waiting for ' + n + '... It is quiet hours, so ' + n + ' will see the invite in the game.' : 'Waiting for ' + n + '... (' + n + ' has not turned on invites yet.)' })
          .catch(e => { note.textContent = e.error === 'wait' ? 'Invite already sent! Wait ' + (e.retryIn | 0) + ' seconds.' : e.error === 'pending' ? n + ' needs a grown-up to say OK first.' : 'Could not send the invite.' });
      })));
      // SOMEONE NEW sends a link out of the app: grown-up math gate first
      const nb = tile('y new', null, 'SOMEONE NEW', () => { sfx.tap(); askGrown(shareNew) }); nb.insertAdjacentHTML('afterbegin', '<span class="big">&#x2795;</span>'); grid.appendChild(nb);
    };
    draw(); sayMsg(famMembers().length ? 'Tap someone to send a buzz! \u{1F514}' : 'Tap SOMEONE NEW to send a link.');
    famLoad().then(j => { if (j && $('shareOv').classList.contains('on')) draw() });
  }
  async function shareNew() {
    if (!hostForInvite()) return;
    sayMsg('Making your link...');
    let r; try { r = await api('POST', '/api/link/create', { room: myRoom() }) }
    catch (e) { sayMsg(e.error === 'pending' ? 'A grown-up needs to say OK first.' : e.error === 'daily_limit' ? 'That is a lot of links today! Try tomorrow.' : 'Could not make a link. Check the Wi-Fi.'); return }
    const who = (quickProf() || {}).name || 'Your family';
    const text = who + ' wants to play ' + GAME_TITLE + '! \u{1F338} ' + r.url;
    const res = await shareText(text, r.url);
    if (res === 'shared') { $('shareOv').classList.remove('on'); $('inviteNote').textContent = 'Link sent! It works for 7 days, on up to 5 devices.' }
    else if (res === 'copied') { sayMsg('Link copied! Paste it in a message.'); $('shareLinkTxt').textContent = r.url; $('shareLinkTxt').style.display = '' }
    else if (res === 'cancel') sayMsg('');
    else { sayMsg('Send this link to your family:'); $('shareLinkTxt').textContent = r.url; $('shareLinkTxt').style.display = '' }
  }
  window.openShare = openShare;

  /* ---------- opening a link ---------- */
  const linkMsg = (title, text) => { $('lmTitle').textContent = title; $('lmText').textContent = text; $('linkMsgOv').classList.add('on') };
  function pickAnimal() {
    return new Promise(res => {
      const g = $('pickGrid'); g.innerHTML = '';
      ANIMALS.forEach(a => g.appendChild(tile('w', sprite(a.id), a.name, () => { sfx.tap(); $('pickOv').classList.remove('on'); res(a.id) })));
      $('pickOv').classList.add('on');
    });
  }
  let linkBusy = false;
  async function linkJoin(token) {
    if (linkBusy || !/^[A-Za-z0-9]{20,40}$/.test(token || '')) return; linkBusy = true;
    // zero typing: someone arriving from an invite keeps the default puppy name (they can rename it later in MY STUFF)
    if (!lsGet('cb_pup')) { lsSet('cb_pup', 'Biscuit'); const po = $('pupOv'); if (po) po.classList.remove('on') }
    try {
      let info; try { info = await api('GET', '/api/link?t=' + encodeURIComponent(token)) }
      catch (e) {
        if (e.error === 'link_expired') linkMsg('This invite is too old \u{1F338}', 'Invites last 7 days. Ask for a new one!');
        else if (e.error === 'link_used_up') linkMsg('This invite is all used up \u{1F338}', 'Each invite works on 5 devices. Ask for a new one!');
        else if (e.error === 'no_link' || e.error === 'bad_link') linkMsg('Hmm, that invite did not work', 'Ask for a new invite link!');
        else linkMsg('Could not open the invite', 'Check the Wi-Fi and tap the link again.');
        return;
      }
      const go = () => { if (info.room) openInvite(info.room); else { if (G.S) toMenu(); show('sTitle') } };
      if (fam()) { go(); return } // already in a family: just play the game they were invited to
      let p = quickProf();
      if (!p) { $('pickTitle').textContent = safeName(info.from, 'Your family') + ' invited you! Who is playing?'; const a = await pickAnimal(); p = { name: shortName(a), animal: a } }
      let r; try { r = await api('POST', '/api/link/join', { token, name: p.name, animal: p.animal }) }
      catch (e) {
        if (e.error === 'bad_name') { const a = p.animal; try { r = await api('POST', '/api/link/join', { token, name: shortName(a), animal: a }) } catch (e2) { e = e2 } }
        if (!r) { if (e.error === 'link_used_up' || e.error === 'link_expired') linkMsg('This invite is all used up \u{1F338}', 'Ask for a new one!'); else if (e.error === 'family_full') linkMsg('This family is full', 'A family can have 12 devices.'); else linkMsg('Could not join', 'Check the Wi-Fi and tap the link again.'); return }
      }
      famSave(r); setMeta({ pending: true });
      try { const pr = loadProf(); if (!pr) saveProf({ name: r.member.name, animal: r.member.animal }) } catch (_) {}
      go();
      setTimeout(() => toast('You joined ' + safeName(r.from || info.from, 'your') + "'s family! \u{1F338}"), 900);
      if (native) lsSet('cb_push_ask', '1'); setTimeout(offerPush, 1500); // never asks for notifications by itself: offers it to a grown-up (math question first)
    } finally { linkBusy = false }
  }
  /* after joining from a link (app only): one quiet offer on the title screen, for a grown-up. The iOS permission
     prompt can only follow the math question; NOT NOW leaves it to GROWN-UPS > FAMILY INVITES. */
  function offerPush() {
    if (!native || !fam() || lsGet('cb_push_ask') !== '1' || !$('sTitle').classList.contains('on') || document.querySelector('.ov.on')) return;
    lsSet('cb_push_ask', '0'); if (lsGet('cb_push') === '1') return;
    ask('Grown-ups: should this device get a buzz when family wants to play?', 'GROWN-UPS ONLY', () => window.enablePush(), null, 'NOT NOW');
  }
  { const baseTitle = window.refreshTitle; if (baseTitle) window.refreshTitle = function () { const r = baseTitle.apply(this, arguments); setTimeout(offerPush, 900); return r } }
  window.linkJoin = linkJoin;
  window.linkFromUrl = u => { const m = String(u || '').match(LINK_RE); if (m) { linkJoin(m[1]); return true } const q = String(u || '').match(/[?&#]join=([A-Za-z0-9]{20,40})/); if (q) { linkJoin(q[1]); return true } return false };
  // web: ?join=<token> from the sakura.animusai.net/join/<token> page ("Play now in your browser")
  if (!native) setTimeout(() => { if (window.linkFromUrl(location.href)) try { history.replaceState(null, '', location.pathname) } catch (_) {} }, 700);

  /* ---------- grown-up approval ---------- */
  let apFor = null;
  function showApprove(m) {
    if (!m || !/^[A-Za-z0-9]{8,40}$/.test(m.member || m.id || '')) return;
    apFor = m.member || m.id; $('apMsg').textContent = '';
    $('apTitle').textContent = safeName(m.name, 'Someone') + "'s device wants to join your family";
    $('apImg').src = sprite(ANIMALS.some(a => a.id === m.animal) ? m.animal : 'fox'); $('approveOv').classList.add('on');
  }
  async function decide(yes) {
    sfx.tap(); if (!apFor) return;
    try { await api('POST', '/api/family/approve', { member: apFor, approve: yes }); $('approveOv').classList.remove('on'); toast(yes ? 'Approved! \u{1F338}' : 'Not added.'); apFor = null; famT = 0; famTitleRefresh() }
    catch (e) { $('apMsg').textContent = e.error === 'grownup_only' ? 'Only the grown-up device that set up the family can approve.' : 'Could not reach the server. Try again.' }
  }
  $('apYes').onclick = () => decide(true); $('apNo').onclick = () => decide(false);
  window.showApprove = showApprove;

  // keep pending/grown-up status fresh; grown-ups see a banner for devices waiting (works even without notifications)
  const baseLoad = window.famLoad;
  window.famLoad = async function () {
    const j = await baseLoad.apply(this, arguments);
    if (j) {
      const was = meta().pending; setMeta({ pending: !!j.pending, grownup: !!j.grownup, waiting: j.grownup ? j.members.filter(m => m.pending).map(m => ({ id: m.id, name: m.name, animal: m.animal })) : [] });
      lsSet('cb_fam_members', JSON.stringify(j.members.filter(m => m.id !== j.me && !m.pending).map(m => ({ id: m.id, name: m.name, animal: m.animal, push: m.push }))));
      if (was && !j.pending) setTimeout(() => toast("You're in the family! \u{1F338}"), 300);
    }
    return j;
  };
  const baseInbox = window.checkInbox;
  window.checkInbox = async function () {
    await baseInbox.apply(this, arguments);
    const w = (meta().waiting || [])[0], b = $('inviteBanner');
    if (w && $('sTitle').classList.contains('on') && b.style.display === 'none') {
      b.textContent = '\u{1F514} ' + safeName(w.name, 'Someone').toUpperCase() + ' WANTS TO JOIN YOUR FAMILY! TAP'; b.style.display = '';
      b.onclick = () => { b.style.display = 'none'; showApprove({ member: w.id, name: w.name, animal: w.animal }) };
    }
  };
  // family buttons on the title screen show the animal (one-tap invite, no share sheet)
  const baseRow = window.renderFamRow;
  window.renderFamRow = function () {
    baseRow.apply(this, arguments);
    const ms = famMembers(); [...$('famRow').children].forEach((b, i) => { const m = ms[i]; if (!m || b.querySelector('img')) return; const im = document.createElement('img'); im.className = 'spr'; im.alt = ''; im.style.cssText = 'width:40px;height:40px;display:block;margin:0 auto 2px'; im.src = sprite(ANIMALS.some(a => a.id === m.animal) ? m.animal : 'fox'); b.prepend(im) });
  };
  if (document.readyState !== 'loading') try { renderFamRow() } catch (_) {}
  // web push: "approve" notifications arrive through the service worker
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { const d = ev.data || {}; if (d.t === 'approve') showApprove(d) });
  window.addEventListener('hashchange', () => { const m = location.hash.match(/^#approve-([A-Za-z0-9]{8,40})$/); if (m) famLoad().then(() => { const w = (meta().waiting || []).find(x => x.id === m[1]); if (w) showApprove({ member: w.id, name: w.name, animal: w.animal }) }) });
})();
