/* ortak/liste.js — Kategorili ortak liste (ekle, işaretle, kalp at, sil). ortak/veri.js gerekir.
   Liste.mount(el, {
     path: 'ev',                                    // veritabanındaki yer
     cats: [{ k:'salon', e:'🛋️', t:'Salon', ideas:['…'] }, …],
     placeholder: 'Ne olsun?',
     doneNote: true,                                // işaretlerken "Nasıldı?" diye sor
     doneWord: 'Alındı',                            // işaretli kısmın başlığı
     onData: items => {}                            // sayfa kendi özetini göstermek isterse
   }) */
(function () {
  const CSS = `
  .ls-status{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;font-size:13px;color:#e9c9d9;margin:0 0 12px}
  .ls-status button{border:0;background:none;color:#ffc2d6;font-weight:800;font-size:13px;padding:0;text-decoration:underline}
  .ls-tabs{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;margin:0 -2px;scrollbar-width:none}
  .ls-tabs::-webkit-scrollbar{display:none}
  .ls-tab{flex:none;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);border-radius:999px;padding:8px 13px;font-weight:800;font-size:14px;white-space:nowrap}
  .ls-tab small{font-weight:700;opacity:.75;margin-left:4px}
  .ls-tab.on{background:#fff8ef;color:#3d1f30;border-color:#fff8ef}
  .ls-add{display:flex;gap:8px;margin:4px 0 10px}
  .ls-add input{flex:1;min-width:0;font:inherit;font-size:16px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;padding:12px 14px;outline:none}
  .ls-add input::placeholder{color:#d8b8ca}
  .ls-add input:focus{border-color:#ff8fb3;background:rgba(255,255,255,.14)}
  .ls-add button{flex:none;border:0;border-radius:14px;padding:0 18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff4d6d,#ff8fb3)}
  .ls-ideas{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
  .ls-ideas span{font-size:12.5px;color:#d9b9cc;align-self:center;margin-right:2px}
  .ls-idea{border:1px dashed rgba(255,255,255,.35);background:none;border-radius:999px;padding:5px 11px;font-size:13px;color:#f6dce8}
  .ls-idea:hover{background:rgba(255,255,255,.08)}
  .ls-items{display:grid;gap:9px}
  .ls-empty{color:#d9b9cc;font-size:14px;text-align:center;padding:16px;border:1px dashed rgba(255,255,255,.2);border-radius:14px}
  .ls-it{display:flex;align-items:flex-start;gap:10px;background:#fff8ef;color:#3d1f30;border-radius:14px;padding:11px 10px 11px 12px;box-shadow:0 8px 18px rgba(0,0,0,.25)}
  .ls-it.new{animation:ls-in .25s}
  @keyframes ls-in{from{transform:translateY(6px);opacity:0}}
  .ls-chk{flex:none;width:28px;height:28px;border-radius:50%;border:2.5px solid #d9a2b6;background:#fff;color:transparent;font-weight:900;font-size:15px;display:grid;place-items:center;margin-top:1px}
  .ls-it.done .ls-chk{background:#2fb67c;border-color:#2fb67c;color:#fff}
  .ls-tx{flex:1;min-width:0}
  .ls-t{font-size:16px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
  .ls-it.done .ls-t{text-decoration:line-through;text-decoration-color:rgba(61,31,48,.35);color:#6d5260}
  .ls-m{font-size:12px;color:#8b6a7a;font-weight:700;margin-top:2px}
  .ls-n{font-family:Caveat,cursive;font-size:21px;line-height:1.1;color:#b8324a;margin-top:3px;overflow-wrap:anywhere}
  .ls-like{flex:none;border:0;background:#ffe6ee;border-radius:999px;padding:4px 9px;font-size:15px;line-height:1.2;color:#d6335a;display:flex;align-items:center;gap:4px}
  .ls-like small{font-size:11px;font-weight:800;color:#a24868}
  .ls-like.on{background:#ff4d6d;color:#fff}.ls-like.on small{color:#fff}
  .ls-del{flex:none;border:0;background:none;color:#b79aa8;font-size:15px;padding:4px 2px}
  .ls-done{margin-top:16px}
  .ls-done summary{cursor:pointer;font-weight:800;color:#f0cfe0;padding:6px 0;list-style:none}
  .ls-done summary::-webkit-details-marker{display:none}
  .ls-done summary::before{content:"▸ ";display:inline-block;transition:transform .2s}
  .ls-done[open] summary::before{transform:rotate(90deg)}
  .ls-done .ls-items{margin-top:8px}
  .ls-veil{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:20px;background:rgba(18,8,26,.86);backdrop-filter:blur(4px);animation:ls-fade .2s}
  @keyframes ls-fade{from{opacity:0}}
  .ls-dlg{width:min(360px,100%);text-align:center}
  .ls-dlg h3{font-family:Caveat,cursive;font-size:38px;line-height:1.05;margin:0 0 6px}
  .ls-dlg p{color:#f0cfe0;margin:0 0 14px;font-size:15px}
  .ls-dlg textarea{width:100%;font:inherit;font-size:16px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;padding:12px;min-height:80px;resize:none;outline:none;margin-bottom:12px}
  .ls-btn{display:block;width:100%;border:0;border-radius:999px;padding:13px;font-weight:800;font-size:16px;color:#fff;background:linear-gradient(135deg,#ff4d6d,#ff8fb3);margin-top:8px}
  .ls-btn.sec{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3)}
  .ls-pop{position:fixed;z-index:70;pointer-events:none;font-size:22px;animation:ls-pop 1.3s ease-out forwards}
  @keyframes ls-pop{to{transform:translate(var(--dx),-150px) scale(.6);opacity:0}}`;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = ts => new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const N = w => Veri.NAME[w] || '?';

  function pop(x, y, chars) {
    for (let i = 0; i < 8; i++) {
      const h = document.createElement('div'); h.className = 'ls-pop'; h.textContent = chars[i % chars.length];
      h.style.left = x - 10 + 'px'; h.style.top = y - 10 + 'px';
      h.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px'); h.style.animationDelay = i * 50 + 'ms';
      document.body.appendChild(h); setTimeout(() => h.remove(), 1600);
    }
  }

  function mount(root, o) {
    if (!document.getElementById('ls-css')) { const s = document.createElement('style'); s.id = 'ls-css'; s.textContent = CSS; document.head.appendChild(s); }
    let data = null, ready = false, cur = o.cats[0].k, me = Veri.ben();
    const seen = new Set(); let first = true;
    root.innerHTML = `
      <div class="ls-status"><span class="ls-st"></span><span class="ls-me"></span></div>
      <div class="ls-tabs" role="tablist"></div>
      <form class="ls-add" autocomplete="off"><input maxlength="120" enterkeyhint="done"><button type="submit">Ekle</button></form>
      <div class="ls-ideas"></div>
      <div class="ls-items ls-open"></div>
      <details class="ls-done"><summary></summary><div class="ls-items ls-closed"></div></details>`;
    const q = s => root.querySelector(s);
    const withMe = fn => me ? fn() : Veri.benSor(w => { me = w; showMe(); fn(); });
    const showMe = () => {
      q('.ls-me').innerHTML = me ? `Sen: ${N(me)} · <button type="button">değiştir</button>` : '';
      const b = q('.ls-me button'); if (b) b.onclick = () => Veri.benSor(w => { me = w; showMe(); render(); });
    };
    showMe();

    const ST = {
      'yerel': '📱 Şimdilik sadece bu telefonda kayıtlı',
      'bağlanıyor': '⏳ Bağlanıyor…',
      'bağlı': '🟢 Ortak liste, ikiniz de görüyorsunuz',
      'bağlantı yok': '🔴 Bağlantı yok, internet gelince düzelir',
      'kaydedilemedi': '⚠️ Son değişiklik kaydedilemedi, tekrar dene',
      'izin yok': '⚠️ Veritabanı erişime izin vermedi',
    };
    Veri.onStatus(s => { q('.ls-st').textContent = ST[s] || s; });

    const items = () => Object.entries(data || {}).map(([id, v]) => ({ id, ...v })).filter(x => x && typeof x.t === 'string');

    function itemHTML(x) {
      const likes = Object.keys(x.like || {}).filter(k => x.like[k]);
      const mine = me && likes.includes(me);
      const meta = x.done ? `✓ ${fmt(x.done)}${x.doneBy ? ' · ' + N(x.doneBy) + ' işaretledi' : ''}` : `${N(x.by)} ekledi · ${fmt(x.ts || Date.now())}`;
      const isNew = !first && !seen.has(x.id); seen.add(x.id);
      return `<div class="ls-it ${x.done ? 'done' : ''} ${isNew ? 'new' : ''}" data-id="${esc(x.id)}">
        <button class="ls-chk" type="button" aria-label="${x.done ? 'Geri al' : 'İşaretle'}">✓</button>
        <div class="ls-tx"><div class="ls-t">${esc(x.t)}</div><div class="ls-m">${esc(meta)}</div>${x.note ? `<div class="ls-n">“${esc(x.note)}”</div>` : ''}</div>
        <button class="ls-like ${mine ? 'on' : ''}" type="button" aria-label="Kalp at">${likes.length ? '❤' : '♡'}${likes.length ? `<small>${likes.map(N).join(' & ')}</small>` : ''}</button>
        <button class="ls-del" type="button" aria-label="Sil">✕</button></div>`;
    }

    function render() {
      const all = items();
      o.onData && o.onData(all);
      const cat = o.cats.find(c => c.k === cur);
      q('.ls-tabs').innerHTML = o.cats.map(c => {
        const xs = all.filter(x => x.c === c.k), d = xs.filter(x => x.done).length;
        return `<button class="ls-tab ${c.k === cur ? 'on' : ''}" type="button" data-k="${c.k}">${c.e} ${esc(c.t)}${xs.length ? `<small>${d}/${xs.length}</small>` : ''}</button>`;
      }).join('');
      q('.ls-tabs').querySelectorAll('.ls-tab').forEach(b => b.onclick = () => { cur = b.dataset.k; render(); });
      q('.ls-add input').placeholder = cat.ph || o.placeholder || 'Ekle…';

      const mineCat = all.filter(x => x.c === cur);
      const have = new Set(mineCat.map(x => x.t.trim().toLocaleLowerCase('tr')));
      const ideas = (cat.ideas || []).filter(t => !have.has(t.toLocaleLowerCase('tr'))).slice(0, 6);
      q('.ls-ideas').innerHTML = ideas.length ? '<span>Fikir:</span>' + ideas.map(t => `<button class="ls-idea" type="button">+ ${esc(t)}</button>`).join('') : '';
      q('.ls-ideas').querySelectorAll('.ls-idea').forEach((b, i) => b.onclick = () => add(ideas[i]));

      const open = mineCat.filter(x => !x.done).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const done = mineCat.filter(x => x.done).sort((a, b) => b.done - a.done);
      q('.ls-open').innerHTML = !ready ? '<div class="ls-empty">Yükleniyor…</div>'
        : open.length ? open.map(itemHTML).join('')
        : `<div class="ls-empty">${done.length ? 'Bu kısımda hepsi tamam 🎉' : 'Henüz bir şey yok. İlkini sen ekle 💕'}</div>`;
      q('.ls-done').hidden = !done.length;
      q('.ls-done summary').textContent = `${o.doneWord || 'Yapılanlar'} (${done.length})`;
      q('.ls-closed').innerHTML = done.map(itemHTML).join('');
      if (ready) { all.forEach(x => seen.add(x.id)); first = false; }
      root.querySelectorAll('.ls-it').forEach(el => {
        const id = el.dataset.id, x = mineCat.find(i => i.id === id);
        el.querySelector('.ls-chk').onclick = e => withMe(() => toggle(x, e));
        el.querySelector('.ls-like').onclick = e => withMe(() => {
          const on = !(x.like && x.like[me]);
          Veri.set(`${o.path}/${id}/like/${me}`, on ? true : null);
          if (on) pop(e.clientX, e.clientY, ['❤', '💕']);
        });
        el.querySelector('.ls-del').onclick = () => { if (confirm(`"${x.t}" silinsin mi?`)) Veri.remove(`${o.path}/${id}`); };
      });
    }

    function add(t) {
      t = String(t || '').trim().slice(0, 120);
      if (!t) return;
      withMe(() => {
        Veri.set(`${o.path}/${Veri.id()}`, { t, c: cur, by: me, ts: Date.now() });
        q('.ls-add input').value = '';
      });
    }
    q('.ls-add').onsubmit = e => { e.preventDefault(); add(q('.ls-add input').value); };

    function toggle(x, e) {
      const path = `${o.path}/${x.id}`;
      if (x.done) {
        if (confirm('İşareti kaldırayım mı?')) Veri.update(path, { done: null, doneBy: null, note: null });
        return;
      }
      const finish = note => {
        Veri.update(path, { done: Date.now(), doneBy: me, ...(note ? { note } : {}) });
        pop(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, ['🎉', '❤', '✨']);
      };
      if (!o.doneNote) return finish();
      const v = document.createElement('div'); v.className = 'ls-veil';
      v.innerHTML = `<div class="ls-dlg"><h3>${esc(x.t)} ✓</h3><p>Nasıldı? Birkaç kelime yaz, anı olarak kalsın (istersen boş bırak).</p>
        <textarea maxlength="140" placeholder="ör. Bir daha gidiyoruz!"></textarea>
        <button class="ls-btn" type="button" data-a="ok">Kaydet 🎉</button><button class="ls-btn sec" type="button" data-a="x">Vazgeç</button></div>`;
      document.body.appendChild(v);
      const ta = v.querySelector('textarea'); setTimeout(() => ta.focus(), 50);
      v.querySelector('[data-a=ok]').onclick = () => { const n = ta.value.trim(); v.remove(); finish(n); };
      v.querySelector('[data-a=x]').onclick = () => v.remove();
    }

    Veri.listen(o.path, (d, r) => { data = d; ready = r; render(); });
  }

  window.Liste = { mount };
})();
