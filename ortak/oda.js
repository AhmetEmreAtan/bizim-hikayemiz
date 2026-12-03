/* Ahmet & Sinem — iki kişilik online oda (PeerJS / WebRTC)
   Oda kuran (host) oyunu yönetir ve durumu gönderir; katılan (guest) eylem gönderir.
   Kullanım:
     Oda.host({ prefix, onCode(code), onStatus(text), onConnect(), onData(msg), onLost() })
     Oda.join({ ...aynı... }, 'KOD')
     Oda.send(msg)  Oda.leave(true)  Oda.mode ('local'|'host'|'guest')  Oda.connected */
(function () {
  const CODE_CHARS = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
  let peer = null, conn = null, mode = 'local', connected = false, opts = null;

  function loadPeer() {
    return new Promise((res, rej) => {
      if (window.Peer) return res();
      const urls = ['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
      let i = 0;
      const next = () => {
        if (i >= urls.length) return rej();
        const s = document.createElement('script'); s.src = urls[i++]; s.onload = () => res(); s.onerror = next;
        document.head.appendChild(s);
      };
      next();
    });
  }
  function leave(silent) {
    const p = peer, c = conn;
    peer = null; conn = null; connected = false; mode = 'local';
    try { c && c.close(); } catch (e) {}
    try { p && p.destroy(); } catch (e) {}
    if (!silent && opts && opts.onLost) opts.onLost();
  }
  function wire(c) {
    conn = c;
    c.on('data', d => { if (opts && opts.onData) opts.onData(d); });
    c.on('close', () => { if (conn === c && mode !== 'local') leave(false); });
    c.on('error', () => { if (conn === c && mode !== 'local') leave(false); });
  }
  async function host(o) {
    opts = o; leave(true); mode = 'host'; o.onStatus && o.onStatus('Hazırlanıyor…');
    try { await loadPeer(); } catch (e) { mode = 'local'; o.onStatus && o.onStatus('İnternete bağlanılamadı'); return; }
    const open = n => {
      if (mode !== 'host') return;
      const code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
      const p = new Peer(o.prefix + code.toLowerCase(), { debug: 0 }); peer = p;
      p.on('open', () => { if (peer === p) o.onCode && o.onCode(code); });
      p.on('error', e => {
        if (peer !== p) return;
        if (e.type === 'unavailable-id' && n < 5) { try { p.destroy(); } catch (x) {} open(n + 1); }
        else if (connected) leave(false);
        else o.onStatus && o.onStatus('Hata: ' + (e.type || e.message));
      });
      p.on('connection', c => {
        if (conn) { c.on('open', () => c.close()); return; }
        wire(c);
        c.on('open', () => { connected = true; o.onConnect && o.onConnect(); });
      });
    };
    open(0);
  }
  async function join(o, code) {
    if (mode === 'guest') return; // çift tıklama
    opts = o; leave(true); mode = 'guest'; o.onStatus && o.onStatus('Bağlanıyor…');
    try { await loadPeer(); } catch (e) { mode = 'local'; o.onStatus && o.onStatus('İnternete bağlanılamadı'); return; }
    if (mode !== 'guest') return;
    const p = new Peer({ debug: 0 }); peer = p;
    p.on('open', () => {
      const c = p.connect(o.prefix + code.toLowerCase(), { reliable: true, serialization: 'json' });
      wire(c);
      c.on('open', () => { connected = true; o.onConnect && o.onConnect(); });
    });
    p.on('error', e => {
      if (peer !== p) return;
      const was = connected;
      if (was) return leave(false);
      leave(true);
      o.onStatus && o.onStatus(e.type === 'peer-unavailable' ? 'Oda bulunamadı, kodu kontrol et' : 'Hata: ' + (e.type || e.message));
    });
  }
  function send(m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }

  window.Oda = {
    host, join, send, leave,
    get mode() { return mode; },
    get connected() { return connected; },
  };
})();
