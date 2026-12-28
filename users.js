/* شاشة الحسابات — للمدير فقط: قائمة، إضافة، فتح حساب مقفول. */
(function () {
  const SB = {
    url: 'https://kxqtzoqymgztpcsdujae.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug'
  };
  const auth = () => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } };
  const rpc = async (fn, body) => {
    const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('net');
    return r.json();
  };

  const css = document.createElement('style');
  css.textContent = `
  #um{position:fixed;inset:0;z-index:210;background:rgba(15,61,51,.35);display:flex;align-items:center;justify-content:center;padding:18px}
  #um .box{width:min(96vw,520px);max-height:86vh;overflow:auto;background:#fff;border-radius:22px;padding:18px;font-family:Cairo,sans-serif;direction:rtl;
    box-shadow:0 30px 70px rgba(15,61,51,.3)}
  #um h2{font-size:15px;font-weight:900;color:#0F3D33;margin:0 0 12px;display:flex;justify-content:space-between;align-items:center}
  #um .x{border:0;background:#F1EADD;color:#6C7A74;width:30px;height:30px;border-radius:10px;font-size:15px;cursor:pointer}
  #um .u{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid rgba(15,61,51,.1);border-radius:14px;margin-bottom:8px;background:#FBF8F1}
  #um .u b{font-size:13px;font-weight:800;color:#0F3D33;display:block}
  #um .u small{font-size:10.5px;font-weight:700;color:#6C7A74}
  #um .u .st{font-size:10px;font-weight:800;padding:2px 7px;border-radius:6px;background:#E7F0EB;color:#1E7A5A}
  #um .u .st.lock{background:#FBEAEA;color:#8B2B2B}
  #um button.act{height:30px;padding:0 12px;border-radius:9px;border:0;background:#0F3D33;color:#F7F1E6;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer}
  #um .add{margin-top:14px;border-top:1px dashed rgba(15,61,51,.16);padding-top:12px}
  #um .add h3{font-size:12.5px;font-weight:900;color:#0F3D33;margin:0 0 8px}
  #um input{width:100%;height:38px;border-radius:11px;border:1px solid rgba(15,61,51,.14);background:#FBF8F1;padding:0 11px;
    font-family:inherit;font-size:12.5px;font-weight:800;color:#0F3D33;outline:none;margin-bottom:7px;text-align:right}
  #um .row{display:flex;gap:7px}
  #um .msg{min-height:16px;font-size:11px;font-weight:800;color:#8B2B2B;margin-top:4px}
  #um .ok{color:#1E7A5A}
  `;
  document.head.appendChild(css);

  function open() {
    const a = auth();
    if (!a) return;
    const m = document.createElement('div');
    m.id = 'um';
    m.innerHTML = `<div class="box">
      <h2>الحسابات <button class="x" id="umx">×</button></h2>
      <div id="umlist">…</div>
      <div class="add">
        <h3>إضافة مدير</h3>
        <div class="row"><input id="un" placeholder="الاسم (زي ما هيكتبه للدخول)"><input id="ud" placeholder="الاسم الظاهر"></div>
        <div class="row"><input id="up" placeholder="باسورد (٥ حروف أو أرقام على الأقل)" type="text"><button class="act" id="ua">إضافة</button></div>
        <div class="msg" id="ummsg"></div>
      </div>
      <div style="margin-top:12px"><button class="act" id="ulo" style="background:#8B2B2B">خروج من الحساب</button></div>
    </div>`;
    document.body.appendChild(m);
    m.querySelector('#umx').onclick = () => m.remove();
    m.querySelector('#ulo').onclick = () => { localStorage.removeItem('pos.auth'); location.reload(); };

    const list = m.querySelector('#umlist');
    const msg = m.querySelector('#ummsg');

    async function load() {
      list.textContent = '…';
      try {
        const r = await rpc('pos_list_users', { p_token: a.token });
        if (!r.ok) { list.textContent = 'مش مسموح'; return; }
        list.innerHTML = r.users.map(u => {
          const locked = u.locked_until && new Date(u.locked_until) > new Date();
          return `<div class="u">
            <div><b>${u.name}</b><small>${u.username} · ${u.role === 'admin' ? 'مدير' : 'موظف'}${u.failed ? ' · محاولات غلط ' + u.failed : ''}</small></div>
            <div style="display:flex;align-items:center;gap:7px">
              <span class="st ${locked ? 'lock' : ''}">${locked ? 'مقفول' : 'شغال'}</span>
              ${locked ? `<button class="act" data-un="${u.username}">فتح</button>` : ''}
            </div>
          </div>`;
        }).join('');
        list.querySelectorAll('[data-un]').forEach(b => b.onclick = async () => {
          const r2 = await rpc('pos_unlock', { p_token: a.token, p_username: b.dataset.un });
          msg.className = 'msg' + (r2.ok ? ' ok' : '');
          msg.textContent = r2.ok ? 'الحساب اتفتح' : 'مقدرناش نفتح الحساب';
          load();
        });
      } catch (e) { list.textContent = 'مفيش اتصال'; }
    }

    m.querySelector('#ua').onclick = async () => {
      const un = m.querySelector('#un').value.trim(), ud = m.querySelector('#ud').value.trim() || un, up = m.querySelector('#up').value;
      if (!un || !up) { msg.className = 'msg'; msg.textContent = 'اكتب الاسم والباسورد'; return; }
      try {
        const r = await rpc('pos_add_user', { p_token: a.token, p_username: un, p_name: ud, p_password: up, p_role: 'admin' });
        msg.className = 'msg' + (r.ok ? ' ok' : '');
        msg.textContent = r.ok ? 'اتضاف' : (r.error === 'short' ? 'الباسورد قصير' : 'مقدرناش نضيف');
        if (r.ok) { m.querySelector('#un').value = ''; m.querySelector('#ud').value = ''; m.querySelector('#up').value = ''; load(); }
      } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
    };

    load();
  }

  window.posOpenUsers = open;

  // delegate so a late-binding avatar (or a stale handler from login.js) cannot win
  document.addEventListener('click', (e) => {
    const t = e.target;
    const av = t && t.closest ? t.closest('.avatar') : null;
    if (!av) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  }, true);
  const av = document.querySelector('.avatar');
  if (av) { av.title = 'الحسابات'; av.style.cursor = 'pointer'; }
})();
