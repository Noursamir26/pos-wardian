/* شاشة العملاء والأرصدة: قائمة، كشف حساب، استلام دفعة، إضافة عميل. */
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
  const money = (n) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const fmtDate = (s) => {
    if (!s) return '';
    const d = new Date(s);
    return d.toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }) + ' · ' +
           d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  const css = document.createElement('style');
  css.textContent = `
  #cm{position:fixed;inset:0;z-index:210;background:rgba(15,61,51,.35);display:flex;align-items:center;justify-content:center;padding:18px}
  #cm .box{width:min(96vw,560px);max-height:88vh;overflow:auto;background:#fff;border-radius:22px;padding:16px;font-family:Cairo,sans-serif;direction:rtl;
    box-shadow:0 30px 70px rgba(15,61,51,.3)}
  #cm h2{font-size:15px;font-weight:900;color:#0F3D33;margin:0 0 10px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  #cm .x{border:0;background:#F1EADD;color:#6C7A74;width:30px;height:30px;border-radius:10px;font-size:15px;cursor:pointer}
  #cm input{width:100%;height:38px;border-radius:11px;border:1px solid rgba(15,61,51,.14);background:#FBF8F1;padding:0 11px;
    font-family:inherit;font-size:12.5px;font-weight:800;color:#0F3D33;outline:none;margin-bottom:7px;text-align:right}
  #cm .c{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid rgba(15,61,51,.1);
    border-radius:14px;margin-bottom:7px;background:#FBF8F1;cursor:pointer}
  #cm .c b{font-size:13px;font-weight:800;color:#0F3D33;display:block}
  #cm .c small{font-size:10.5px;font-weight:700;color:#6C7A74}
  #cm .c .bal{font-size:14px;font-weight:900;color:#8B2B2B;white-space:nowrap}
  #cm .c .bal.zero{color:#1E7A5A}
  #cm button.act{height:34px;padding:0 14px;border-radius:10px;border:0;background:#0F3D33;color:#F7F1E6;font-family:inherit;
    font-size:12px;font-weight:800;cursor:pointer}
  #cm button.ghost{background:#F1EADD;color:#0F3D33}
  #cm .row{display:flex;gap:7px;align-items:center}
  #cm .msg{min-height:16px;font-size:11px;font-weight:800;color:#8B2B2B;margin-top:4px}
  #cm .msg.ok{color:#1E7A5A}
  #cm .head{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#F7F1E6;border-radius:14px;padding:10px 12px;margin-bottom:10px}
  #cm .head .t{font-size:11px;font-weight:800;color:#6C7A74}
  #cm .head .v{font-size:18px;font-weight:900;color:#8B2B2B}
  #cm .mv{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px dashed rgba(15,61,51,.12);font-size:11.5px;font-weight:800;color:#0F3D33}
  #cm .mv .l{color:#6C7A74;font-size:10.5px;font-weight:700}
  #cm .mv .amt.debt{color:#8B2B2B}
  #cm .mv .amt.pay{color:#1E7A5A}
  #cm .add{margin-top:12px;border-top:1px dashed rgba(15,61,51,.16);padding-top:10px}
  #cm .add h3{font-size:12.5px;font-weight:900;color:#0F3D33;margin:0 0 8px}
  #cm .empty{font-size:12px;font-weight:800;color:#6C7A74;text-align:center;padding:18px 0}
  `;
  document.head.appendChild(css);

  let MODAL = null;

  function close() { if (MODAL) { MODAL.remove(); MODAL = null; } }

  function shell(html) {
    close();
    const m = document.createElement('div');
    m.id = 'cm';
    m.innerHTML = '<div class="box">' + html + '</div>';
    document.body.appendChild(m);
    MODAL = m;
    m.querySelector('#cmx').onclick = close;
    m.onclick = (e) => { if (e.target === m) close(); };
    return m;
  }

  async function open() {
    const a = auth();
    if (!a) return;
    const m = shell(`<h2>العملاء والأرصدة <button class="x" id="cmx">×</button></h2>
      <input id="cmq" placeholder="دوّر على عميل…" autocomplete="off">
      <div id="cmlist">…</div>
      <div class="add">
        <h3>إضافة عميل</h3>
        <div class="row"><input id="cn" placeholder="اسم العميل"><input id="cp" placeholder="تليفون (اختياري)"></div>
        <div class="row"><button class="act" id="ca">إضافة</button><span class="msg" id="cmsg"></span></div>
      </div>`);
    const list = m.querySelector('#cmlist');
    const q = m.querySelector('#cmq');
    let rows = [];

    const draw = () => {
      const term = (q.value || '').trim();
      const show = term ? rows.filter(r => (r.name || '').includes(term)) : rows;
      if (!show.length) { list.innerHTML = '<div class="empty">مفيش عملاء لسه</div>'; return; }
      list.innerHTML = show.map(r => `<div class="c" data-name="${r.name.replace(/"/g, '&quot;')}">
        <div><b>${r.name}</b><small>خد ${money(r.took)} · دفع ${money(r.paid)}${r.phone ? ' · ' + r.phone : ''}</small></div>
        <div class="bal ${Number(r.balance) > 0 ? '' : 'zero'}">${money(r.balance)} ج</div>
      </div>`).join('');
      list.querySelectorAll('.c').forEach(el => el.onclick = () => statement(el.dataset.name));
    };

    const load = async () => {
      try {
        const r = await rpc('pos_list_customers', { p_token: a.token });
        if (!r || !r.ok) { list.innerHTML = '<div class="empty">مش قادر أجيب العملاء</div>'; return; }
        rows = r.customers || [];
        draw();
      } catch (e) { list.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
    };

    q.oninput = draw;
    m.querySelector('#ca').onclick = async () => {
      const name = m.querySelector('#cn').value.trim(), phone = m.querySelector('#cp').value.trim();
      const msg = m.querySelector('#cmsg');
      if (!name) { msg.className = 'msg'; msg.textContent = 'اكتب اسم العميل'; return; }
      try {
        const r = await rpc('pos_add_customer', { p_token: a.token, p_name: name, p_phone: phone });
        if (r.ok) {
          msg.className = 'msg ok'; msg.textContent = 'اتضاف';
          m.querySelector('#cn').value = ''; m.querySelector('#cp').value = '';
          load();
        } else {
          msg.className = 'msg'; msg.textContent = r.error === 'exists' ? 'العميل موجود بالفعل' : 'مقدرناش نضيف';
        }
      } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
    };

    load();
  }

  async function statement(name) {
    const a = auth();
    if (!a) return;
    const m = shell(`<h2><span>${name}</span><button class="x" id="cmx">×</button></h2>
      <div id="cmbody">…</div>`);
    const body = m.querySelector('#cmbody');

    const load = async () => {
      try {
        const r = await rpc('pos_customer_statement', { p_token: a.token, p_name: name });
        if (!r || !r.ok) { body.innerHTML = '<div class="empty">مش قادر أجيب الحساب</div>'; return; }
        const moves = (r.moves || []).map(mv => `<div class="mv">
            <div>${mv.kind === 'sale' ? 'فاتورة آجل #' + mv.ref : 'دفعة' + (mv.note ? ' · ' + mv.note : '')}
              <div class="l">${fmtDate(mv.at)}${mv.by ? ' · ' + mv.by : ''}</div></div>
            <div class="amt ${mv.kind === 'sale' ? 'debt' : 'pay'}">${mv.kind === 'sale' ? '+' : '−'}${money(mv.amount)}</div>
          </div>`).join('') || '<div class="empty">مفيش حركات لسه</div>';
        body.innerHTML = `
          <div class="head"><div><div class="t">المطلوب من العميل</div><div class="v">${money(r.balance)} ج</div></div>
            <button class="act ghost" id="cmback">رجوع</button></div>
          <div style="max-height:34vh;overflow:auto;border:1px solid rgba(15,61,51,.1);border-radius:14px;padding:2px 8px;background:#fff">${moves}</div>
          <div class="add">
            <h3>استلام دفعة</h3>
            <div class="row"><input id="payamt" inputmode="decimal" placeholder="المبلغ"><button class="act" id="paygo">استلام</button></div>
            <input id="paynote" placeholder="ملاحظة (اختياري)">
            <div class="msg" id="pmsg"></div>
          </div>`;
        body.querySelector('#cmback').onclick = open;
        const go = body.querySelector('#paygo');
        const msg = body.querySelector('#pmsg');
        go.onclick = async () => {
          const amt = Number(String(body.querySelector('#payamt').value).replace(/[^\d.]/g, ''));
          if (!amt || amt <= 0) { msg.className = 'msg'; msg.textContent = 'اكتب مبلغ صح'; return; }
          try {
            const r2 = await rpc('pos_take_payment', {
              p_token: a.token, p_name: name, p_amount: amt, p_note: body.querySelector('#paynote').value.trim()
            });
            if (r2.ok) {
              if (window.toast) window.toast('اتسجلت دفعة ' + money(amt) + ' ج · الباقي ' + money(r2.balance) + ' ج');
              load();
            } else {
              msg.className = 'msg';
              msg.textContent = r2.error === 'over' ? 'المبلغ أكبر من الباقي (' + money(r2.balance) + ' ج)'
                : r2.error === 'bad_amount' ? 'المبلغ لازم يكون أكبر من صفر' : 'مقدرناش نسجل';
            }
          } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
        };
      } catch (e) { body.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
    };

    load();
  }

  window.posOpenCustomers = open;

  document.addEventListener('click', (e) => {
    const t = e.target;
    const b = t && t.closest ? t.closest('#custBtn') : null;
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  }, true);
})();
