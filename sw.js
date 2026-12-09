/* Game service worker: only handles family notifications (invites + take-turns pings). No caching, no tracking. */
// Filled in from GAME_TITLE (index.html) by Deploy-SakuraShowdown.ps1, so a rename is one line.
const NOTIFY_NAME = "Sakura Showdown";
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {} } catch (_) { d = {} }
  const room = /^[A-Z]{4,6}$/.test(d.room || '') ? d.room : null, turn = d.t === 'turn';
  const approve = d.t === 'approve' && /^[A-Za-z0-9]{8,40}$/.test(d.member || '');
  const from = !turn && !approve && typeof d.from === 'string' ? d.from.slice(0, 12) : '';
  const game = NOTIFY_NAME.charAt(0) === '{' ? 'the game' : NOTIFY_NAME;
  const title = from ? from + ' wants to play ' + game + '!' : ((typeof d.title === 'string' && d.title.slice(0, 80)) || 'Someone wants to play ' + game + '!');
  const body = (typeof d.body === 'string' && d.body.slice(0, 120)) || 'Tap to join the game!';
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: turn ? 'cb-turn' : approve ? 'cb-approve' : 'cb-invite', renotify: true,
    data: approve ? { t: 'approve', member: d.member, name: String(d.name || '').slice(0, 12), animal: String(d.animal || '').slice(0, 20) } : { room, turn }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {}, room = d.room, turn = !!d.turn, approve = d.t === 'approve' && /^[A-Za-z0-9]{8,40}$/.test(d.member || '') ? d : null;
  const url = new URL(approve ? './#approve-' + approve.member : turn ? './#turns' : room ? './#invite-' + room : './', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if (c.url.startsWith(self.registration.scope)) {
        c.postMessage(approve ? { t: 'approve', member: approve.member, name: approve.name, animal: approve.animal } : turn ? { t: 'turn' } : { t: 'invite', room });
        try { await c.focus() } catch (_) {}
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
