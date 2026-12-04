/* ortak/kilit.js — Siteye girişte şifre sorar. Her sayfanın <head> kısmında, diğer scriptlerden önce yüklenir.
   Bir cihazda bir kez doğru girilince o cihaz hatırlanır; şifre değişirse herkesten yeniden istenir.
   HASH = PBKDF2-SHA256(şifre (küçük harf, baştaki/sondaki boşluksuz), SALT, 150000 tur) → hex.
   Not: Bu, linki bilenleri kapıda durdurur; kodun kendisi herkese açık bir depoda durduğu için gerçek bir şifreleme değildir. */
(function () {
  const HASH = '5d4ba609f47e7606dcf85030b9368fa5354cdf7b8491f4a5ed4ccdb24294a285';
  const SALT = 'bizim-hikayemiz';
  const HINT = '';
  const KEY = 'kilit';

  let ok = false;
  try { ok = localStorage.getItem(KEY) === HASH; } catch (e) {}
  if (!HASH || ok) return;

  const html = document.documentElement;
  html.classList.add('kilitli');
  const st = document.createElement('style');
  st.textContent = `
  html.kilitli body>*:not(#kilit){display:none!important}
  html.kilitli body{overflow:hidden!important}
  #kilit{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;text-align:center;color:#fff6ee;
    font-family:Nunito,"Segoe UI",system-ui,sans-serif;
    background:radial-gradient(800px 480px at 50% 0%, rgba(255,143,179,.32), transparent 62%),linear-gradient(160deg,#1c1030 0%,#3a1d4f 55%,#5c2a5c 100%)}
  #kilit .k-box{width:min(340px,100%)}
  #kilit .k-ic{font-size:54px;line-height:1;margin-bottom:10px;display:inline-block;animation:k-beat 2.2s ease-in-out infinite}
  @keyframes k-beat{0%,60%,100%{transform:scale(1)}30%{transform:scale(1.12)}}
  #kilit h1{font-family:"Dancing Script",Caveat,cursive;font-weight:700;font-size:46px;line-height:1;margin:0 0 6px}
  #kilit p{margin:0 0 20px;color:#f0cfe0;font-size:15px}
  #kilit form{display:grid;gap:10px}
  #kilit input{font:inherit;font-size:18px;text-align:center;border-radius:16px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;padding:14px;outline:none;width:100%}
  #kilit input:focus{border-color:#ff8fb3;background:rgba(255,255,255,.14)}
  #kilit button{font:inherit;font-weight:800;font-size:17px;border:0;border-radius:999px;padding:14px;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff4d6d,#ff8fb3);box-shadow:0 10px 26px rgba(255,77,109,.3)}
  #kilit button:disabled{opacity:.6}
  #kilit .k-err{min-height:22px;margin-top:10px;font-weight:700;color:#ffb3c6;font-size:14px}
  #kilit .k-hint{margin-top:6px;font-size:13px;color:#d9b9cc}
  #kilit .shake{animation:k-shake .4s}
  @keyframes k-shake{20%{transform:translateX(-10px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}`;
  (document.head || html).appendChild(st);
  const fnt = document.createElement('link'); // başlık yazı tipi (sayfada yüklü olmayabilir)
  fnt.rel = 'stylesheet'; fnt.href = 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Nunito:wght@400;800&display=swap';
  (document.head || html).appendChild(fnt);

  async function hash(pw) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: 150000 }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function show() {
    const v = document.createElement('div');
    v.id = 'kilit';
    v.innerHTML = `<div class="k-box">
      <div class="k-ic">🔐</div>
      <h1>Ahmet &amp; Sinem</h1>
      <p>Bu kapı sadece Sinemcik'e açılır 💕</p>
      <form autocomplete="off"><input type="password" placeholder="Şifre" aria-label="Şifre" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="submit">Gir</button></form>
      <div class="k-err" role="alert"></div>
      ${HINT ? `<div class="k-hint">İpucu: ${HINT}</div>` : ''}</div>`;
    // Arkadaki sayfa (ör. oyun) yazılan tuşları yakalamasın
    ['keydown', 'keyup', 'keypress'].forEach(t => v.addEventListener(t, e => e.stopPropagation()));
    document.body.appendChild(v);
    const f = v.querySelector('form'), inp = v.querySelector('input'), btn = v.querySelector('button'), err = v.querySelector('.k-err');
    setTimeout(() => inp.focus(), 50);
    f.onsubmit = async e => {
      e.preventDefault();
      const pw = inp.value.trim().toLocaleLowerCase('tr');
      if (!pw) return;
      btn.disabled = true;
      let h = '';
      try { h = await hash(pw); } catch (x) { err.textContent = 'Bu tarayıcı şifreyi kontrol edemedi 😕'; btn.disabled = false; return; }
      if (h === HASH) {
        try { localStorage.setItem(KEY, HASH); } catch (x) {}
        btn.textContent = 'Hoş geldin ❤';
        setTimeout(() => location.reload(), 350); // sayfa temiz başlasın
      } else {
        btn.disabled = false;
        err.textContent = 'Olmadı… bir daha dene 🙈';
        f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
        inp.select();
      }
    };
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
