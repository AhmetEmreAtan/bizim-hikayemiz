/* ortak/veri.js — İki telefonda ortak görünen listeler.
   DB_URL doluysa Firebase Realtime Database kullanılır (REST + canlı akış, SDK gerekmez);
   boşsa her şey sadece bu cihazda (localStorage) saklanır.

   Veri.listen('ev', (data, ready) => ...)   // data: { id: {...}, ... } ya da null
   Veri.set('ev/' + Veri.id(), {...})        // yaz / üzerine yaz
   Veri.update('ev/abc', { done: 123 })      // alanları güncelle
   Veri.remove('ev/abc')                     // sil
   Veri.onStatus(s => ...)                   // 'yerel' | 'bağlanıyor' | 'bağlı' | 'bağlantı yok' | 'kaydedilemedi' | 'izin yok'
   Veri.ben() / Veri.benSor(cb)              // 'A' (Ahmet) ya da 'S' (Sinem), bu cihazda hatırlanır */
(function () {
  // Firebase konsolundaki Realtime Database adresi, ör. https://bizim-ev-default-rtdb.europe-west1.firebasedatabase.app
  const DB_URL = 'https://satan-690ea-default-rtdb.europe-west1.firebasedatabase.app';
  const ROOT = 'bizim';

  let base = DB_URL.replace(/\/+$/, '');
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { // yerel testte ?db=… ile başka sunucu denenebilir
    const q = new URLSearchParams(location.search).get('db');
    if (q) base = q.replace(/\/+$/, '');
  }
  const online = !!base;
  const url = p => `${base}/${ROOT}/${p}.json`;
  const split = p => String(p).split('/').filter(Boolean);
  const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));

  // root içindeki parts yoluna val yazar (null = sil); yeni kökü döndürür
  function setAt(root, parts, val) {
    if (!parts.length) return val == null ? null : val;
    root = root && typeof root === 'object' ? root : {};
    const [k, ...rest] = parts;
    const v = setAt(root[k], rest, val);
    if (v == null) delete root[k]; else root[k] = v;
    return Object.keys(root).length ? root : null;
  }

  /* ---------- durum ---------- */
  const statusCbs = [];
  let status = online ? 'bağlanıyor' : 'yerel';
  const setStatus = s => { if (s === status) return; status = s; statusCbs.forEach(f => f(s)); };

  /* ---------- dinleyiciler ---------- */
  const LS = top => 'veri:' + top;
  const lget = top => { try { return JSON.parse(localStorage.getItem(LS(top))); } catch (e) { return null; } };
  const lput = (top, d) => { try { d == null ? localStorage.removeItem(LS(top)) : localStorage.setItem(LS(top), JSON.stringify(d)); } catch (e) {} };
  const L = {}; // top -> { data, ready, cbs }

  function emit(top) { const x = L[top]; if (x) x.cbs.forEach(f => f(clone(x.data), x.ready)); }

  function connect(top, x) {
    const es = new EventSource(url(top));
    es.addEventListener('put', e => {
      const m = JSON.parse(e.data);
      x.data = setAt(x.data, split(m.path), m.data);
      x.ready = true; setStatus('bağlı'); emit(top);
    });
    es.addEventListener('patch', e => {
      const m = JSON.parse(e.data), parts = split(m.path);
      for (const k in m.data) x.data = setAt(x.data, parts.concat(split(k)), m.data[k]);
      setStatus('bağlı'); emit(top);
    });
    es.addEventListener('cancel', () => setStatus('izin yok'));
    es.onerror = () => { if (es.readyState !== 1) setStatus('bağlantı yok'); }; // EventSource kendisi tekrar bağlanır
  }

  function listen(top, cb) {
    let x = L[top];
    if (!x) {
      x = L[top] = { data: null, ready: !online, cbs: [] };
      if (online) connect(top, x);
      else {
        x.data = lget(top);
        addEventListener('storage', e => { if (e.key === LS(top)) { x.data = lget(top); emit(top); } });
      }
    }
    x.cbs.push(cb);
    cb(clone(x.data), x.ready);
  }

  /* ---------- yazma ---------- */
  async function resync(top) {
    try { const r = await fetch(url(top)); if (r.ok && L[top]) { L[top].data = await r.json(); emit(top); } } catch (e) {}
  }

  // Önce ekranda hemen göster, sonra sunucuya yaz; başarısız olursa sunucudaki hale geri dön
  function write(path, fn, method, body) {
    const [top, ...rest] = split(path);
    const x = L[top];
    let d = fn(x ? x.data : lget(top), rest);
    if (x) x.data = d;
    if (!online) lput(top, d);
    emit(top);
    if (!online) return Promise.resolve(true);
    return fetch(url(path), { method, body: body === undefined ? undefined : JSON.stringify(body) })
      .then(r => { if (!r.ok) throw new Error(r.status); setStatus('bağlı'); return true; })
      .catch(() => { setStatus('kaydedilemedi'); resync(top); return false; });
  }

  const set = (path, val) => write(path, (d, rest) => setAt(d, rest, clone(val)), 'PUT', val);
  const remove = path => write(path, (d, rest) => setAt(d, rest, null), 'DELETE');
  const update = (path, fields) => write(path, (d, rest) => {
    for (const k in fields) d = setAt(d, rest.concat(split(k)), clone(fields[k]));
    return d;
  }, 'PATCH', fields);

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- kim kullanıyor? ---------- */
  const NAME = { A: 'Ahmet', S: 'Sinem' };
  const ben = () => { try { const v = localStorage.getItem('ben'); return v === 'A' || v === 'S' ? v : null; } catch (e) { return null; } };
  function benSor(cb) {
    const v = document.createElement('div');
    v.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:20px;background:rgba(18,8,26,.88);backdrop-filter:blur(4px);font-family:Nunito,system-ui,sans-serif;color:#fff6ee;text-align:center';
    v.innerHTML = `<div style="width:min(340px,100%)">
      <div style="font-family:Caveat,cursive;font-size:42px;line-height:1.05;margin-bottom:6px">Sen kimsin? 🙂</div>
      <div style="color:#f0cfe0;font-size:15px;margin-bottom:18px">Eklediklerinin yanında adın yazsın diye. Bu telefonda hatırlanır.</div>
      <div style="display:grid;gap:10px">
        <button data-w="S" style="font:inherit;font-weight:800;font-size:17px;border:0;border-radius:999px;padding:14px;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff4d6d,#ff8fb3)">Ben Sinem'im 🌸</button>
        <button data-w="A" style="font:inherit;font-weight:800;font-size:17px;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:14px;color:#fff;cursor:pointer;background:rgba(255,255,255,.12)">Ben Ahmet'im 🙋‍♂️</button>
      </div></div>`;
    v.querySelectorAll('button').forEach(b => b.onclick = () => {
      try { localStorage.setItem('ben', b.dataset.w); } catch (e) {}
      v.remove(); cb && cb(b.dataset.w);
    });
    document.body.appendChild(v);
  }

  window.Veri = {
    online, listen, set, update, remove, id, NAME, ben, benSor,
    get status() { return status; },
    onStatus(cb) { statusCbs.push(cb); cb(status); },
  };
})();
