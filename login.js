/* دخول نقطة البيع — الحسابات في قاعدة البيانات، والتأمين على السيرفر. */
(function () {
  const SB = {
    url: 'https://kxqtzoqymgztpcsdujae.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug'
  };
  const AUTH_KEY = 'pos.auth';

  const css = document.createElement('style');
  css.textContent = `
  #gate{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;
    background:radial-gradient(120% 70% at 50% 0%,#FDFAF4 0%,#F7F1E6 55%,#F1EADD 100%);font-family:Cairo,sans-serif;direction:rtl}
  #gate .card{width:min(92vw,380px);background:#fff;border:1px solid rgba(15,61,51,.1);border-radius:24px;
    box-shadow:0 24px 60px rgba(15,61,51,.14);padding:26px 22px 20px;text-align:center}
  #gate .mk{width:56px;height:56px;border-radius:18px;margin:0 auto 14px;background:linear-gradient(150deg,#1B5745,#0F3D33);
    display:flex;align-items:center;justify-content:center;box-shadow:0 10px 22px rgba(15,61,51,.25)}
  #gate .mk svg{width:26px;height:26px;stroke:#F7F1E6;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  #gate h1{font-size:18px;font-weight:900;color:#0F3D33;margin:0 0 2px}
  #gate p{font-size:12px;font-weight:600;color:#6C7A74;margin:0 0 18px}
  #gate label{display:block;text-align:right;font-size:11.5px;font-weight:700;color:#6C7A74;margin:0 2px 5px}
  #gate input{width:100%;height:46px;border-radius:13px;border:1px solid rgba(15,61,51,.14);background:#FBF8F1;
    padding:0 13px;font-family:inherit;font-size:14px;font-weight:800;color:#0F3D33;outline:none;margin-bottom:12px;text-align:right}
  #gate input:focus{background:#fff;border-color:rgba(30,122,90,.5)}
  #gate button.go{width:100%;height:50px;border-radius:15px;border:0;cursor:pointer;font-family:inherit;font-size:14.5px;font-weight:900;
    color:#F7F1E6;background:linear-gradient(160deg,#1B5745,#0F3D33);box-shadow:0 14px 26px rgba(15,61,51,.24)}
  #gate button.go[disabled]{opacity:.6;cursor:not-allowed;box-shadow:none}
  #gate .err{min-height:18px;font-size:11.5px;font-weight:800;color:#8B2B2B;margin:10px 0 2px}
  #gate .hint{font-size:10.5px;font-weight:600;color:#9AA8A1;margin-top:14px;line-height:1.7}
  #gate .unlock{display:none;margin-top:10px;font-size:10.5px;font-weight:800;color:#6C7A74;background:none;border:0;cursor:pointer;text-decoration:underline}
  `;
  document.head.appendChild(css);

  const el = (t, cls, html) => { const d = document.createElement(t); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };

  function saved() { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { return null; } }
  function save(v) { localStorage.setItem(AUTH_KEY, JSON.stringify(v)); }
  function clear() { localStorage.removeItem(AUTH_KEY); }

  async function rpc(fn, body) {
    const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('net');
    return r.json();
  }

  function gate() {
    const g = el('div'); g.id = 'gate';
    g.innerHTML = `
      <div class="card">
        <div class="mk"><svg viewBox="0 0 24 24"><path d="M8 3h8M12 3v18M4.5 9h15"/><path d="M5 9h14v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9z"/></svg></div>
        <h1>نقطة البيع</h1>
        <p>الورديان · دخول الكاشير</p>
        <label for="gu">الاسم</label>
        <input id="gu" autocomplete="username" autocapitalize="none">
        <label for="gp">الباسورد</label>
        <input id="gp" type="password" inputmode="numeric" autocomplete="current-password">
        <button class="go" id="gb">دخول</button>
        <div class="err" id="ge"></div>
        <button class="unlock" id="gu2">فتح حساب مقفول (للمدير)</button>
        <div class="hint">الحساب بيتقفل مؤقتًا بعد ٥ محاولات غلط.</div>
      </div>`;
    document.body.appendChild(g);
    const u = g.querySelector('#gu'), p = g.querySelector('#gp'), b = g.querySelector('#gb'), e = g.querySelector('#ge');
    u.focus();

    async function go() {
      const name = u.value.trim(), pass = p.value;
      if (!name || !pass) { e.textContent = 'اكتب الاسم والباسورد'; return; }
      b.disabled = true; e.textContent = '';
      try {
        const r = await rpc('pos_login', { p_username: name, p_password: pass });
        if (r && r.ok) { save({ token: r.token, name: r.name, role: r.role }); close(); return; }
        if (r && r.error === 'locked') {
          const m = Math.max(1, Math.ceil((r.retry_after || 600) / 60));
          e.textContent = 'الحساب مقفول مؤقتًا. جرّب تاني بعد ' + m + ' دقيقة.';
        } else if (r && r.error === 'try_later') {
          e.textContent = 'محاولات كتير من الشبكة دي. استنى شوية وجرّب.';
        } else {
          e.textContent = 'الاسم أو الباسورد غلط';
        }
        p.value = ''; p.focus();
      } catch (err) {
        e.textContent = 'مفيش اتصال بالسيرفر. جرّب تاني.';
      }
      b.disabled = false;
    }

    b.onclick = go;
    p.onkeydown = ev => { if (ev.key === 'Enter') go(); };
    u.onkeydown = ev => { if (ev.key === 'Enter') p.focus(); };
    g.querySelector('#gu2').onclick = async () => {
      const who = prompt('اسم الحساب المقفول');
      if (!who) return;
      const s = saved();
      if (!s) { e.textContent = 'ادخل بحسابك الأول.'; return; }
      try {
        const r = await rpc('pos_unlock', { p_token: s.token, p_username: who });
        e.textContent = r && r.ok ? 'الحساب اتفتح.' : 'مقدرناش نفتح الحساب.';
      } catch (err) { e.textContent = 'مفيش اتصال بالسيرفر.'; }
    };
  }

  function close() {
    const g = document.getElementById('gate');
    if (g) g.remove();
    const s = saved();
    const av = document.querySelector('.avatar');
    if (s && av) {
      av.textContent = (s.name || '').trim().charAt(0) || 'م';
      av.title = s.name + ' — خروج';
      av.style.cursor = 'pointer';
      av.onclick = () => { if (confirm('تسجيل الخروج؟')) { clear(); location.reload(); } };
    }
  }

  (async function init() {
    const s = saved();
    if (!s || !s.token) { gate(); return; }
    try {
      const me = await rpc('pos_me', { p_token: s.token });
      if (me && me.ok) { close(); return; }
    } catch (e) { /* fall through to gate */ }
    clear(); gate();
  })();
})();
