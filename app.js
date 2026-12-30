    const parts = (!rule && info.ingredient) ? String(info.ingredient).split('+').map(x => x.trim()).filter(Boolean)
      .map(c => ({ c: c, rule: rules.find(r => r.ingredient === c) })).filter(p => p.rule) : [];/* ELNASR MEDICAL — shell + pages (purchases, suppliers, customers, accounts, returns, reports) */
const APP = (function () {
  const SB = {
    url: 'https://kxqtzoqymgztpcsdujae.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug'
  };
  const auth = () => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } };
  const rpc = async (fn, body) => {
    const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    if (!r.ok) throw new Error('net');
    return r.json();
  };
  const money = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const $ = s => document.querySelector(s);
  const el = (id) => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtDate = s => { if (!s) return ''; const d = new Date(s); return d.toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); };
  const toast = (m) => { if (window.toast) window.toast(m); };

  const TITLES = { sell: 'البيع', daily: 'المبيعات اليومية', purchases: 'المشتريات', suppliers: 'الموردين', customers: 'العملاء', accounts: 'الحسابات', returns: 'المرتجعات', reports: 'التقارير', settings: 'الإعدادات', drug: 'دليل الأدوية' };
  let current = 'sell';

  function go(page) {
    current = page;
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === page));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + page));
    el('pageTitle').textContent = TITLES[page] || '';
    const host = el('page-' + page);
    if (host && PAGES[page] && !host.dataset.built) { host.dataset.built = '1'; PAGES[page].build(host); }
    else if (host && PAGES[page] && PAGES[page].refresh) PAGES[page].refresh();
  }

  const PAGES = {};

  function storageOk() {
    try { localStorage.setItem('pos.probe', '1'); localStorage.removeItem('pos.probe'); return true; }
    catch (e) { return false; }
  }

  function storageBanner() {
    if (storageOk()) return;
    const b = document.createElement('div');
    b.id = 'storageWarn';
    b.textContent = 'تحذير: المتصفح ده مانع التخزين المحلي، فالجلسة مش هتفتكر الدخول. البيانات نفسها محفوظة على السيرفر ومش متأثرة.';
    b.style.cssText = 'position:fixed;top:0;right:0;left:0;z-index:400;background:#A62B2B;color:#fff;font-family:Cairo,sans-serif;font-size:12px;font-weight:800;padding:8px 14px;text-align:center';
    document.body.appendChild(b);
    document.body.style.paddingTop = '34px';
  }

  function table(head, rows) {
    return '<div class="tbl-wrap"><table class="tb pg-table"><thead><tr>' +
      head.map((h, i) => '<th class="' + (i ? 'n' : '') + '">' + h + '</th>').join('') +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="' + head.length + '"><div class="empty">مفيش بيانات لسه</div></td></tr>') + '</tbody></table></div>';
  }

  function boot() {
    const a = auth();
    if (a) {
      el('whoName').textContent = a.name || '—';
      el('whoRole').textContent = a.role === 'admin' ? 'مدير' : 'مستخدم';
      const av = document.querySelector('.avatar'); if (av) av.textContent = (a.name || '').trim().charAt(0) || 'م';
    }
    const clock = () => {
      const d = new Date();
      const s = d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' +
        d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      const c = el('clock'); if (c) c.textContent = s;
    };
    clock(); setInterval(clock, 30000);

    document.querySelectorAll('#nav button').forEach(b => b.onclick = () => go(b.dataset.page));
    const lb = el('logoutBtn');
    if (lb) lb.onclick = () => { if (confirm('تسجيل الخروج؟')) { localStorage.removeItem('pos.auth'); location.reload(); } };
    const ub = el('usersBtn');
    if (ub) ub.onclick = () => { if (window.posOpenUsers) window.posOpenUsers(); };
    storageBanner();
    go('sell');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { SB, auth, rpc, money, esc, fmtDate, toast, table, go, PAGES, storageOk, $: el, get current() { return current; } };
})();

/* ---------- tiny modal ---------- */
(function () {
  const css = document.createElement('style');
  css.textContent = `
  .am{position:fixed;inset:0;z-index:300;background:rgba(18,35,58,.42);display:flex;align-items:center;justify-content:center;padding:16px}
  .am .bx{width:min(94vw,440px);background:#fff;border-radius:14px;padding:16px;font-family:Cairo,sans-serif;direction:rtl;box-shadow:0 26px 60px rgba(18,35,58,.28)}
  .am h3{margin:0 0 10px;font-size:14px;font-weight:900;color:#12305A}
  .am input{width:100%;height:38px;border:1px solid #E2E7EF;border-radius:9px;padding:0 10px;font-family:inherit;font-size:13px;font-weight:800;margin-bottom:8px;text-align:right;outline:none}
  .am .r{display:flex;gap:8px;justify-content:flex-start;margin-top:6px}
  .am .b{border:0;border-radius:9px;background:#12305A;color:#fff;font-size:12px;font-weight:800;padding:9px 14px;cursor:pointer;font-family:inherit}
  .am .b.g{background:#EEF2F8;color:#12305A}
  .am .e{font-size:11.5px;font-weight:800;color:#A62B2B;min-height:15px}
  `;
  document.head.appendChild(css);
})();

window.appAsk = function (opts) {
  return new Promise(function (resolve) {
    const m = document.createElement('div');
    m.className = 'am';
    m.innerHTML = '<div class="bx"><h3>' + (opts.title || '') + '</h3>' +
      (opts.fields || []).map(f => '<input id="af_' + f.id + '" placeholder="' + f.ph + '" ' +
        (f.type === 'number' ? 'inputmode="decimal"' : '') + ' value="' + (f.value == null ? '' : f.value) + '">').join('') +
      '<div class="e" id="afe"></div><div class="r"><button class="b" id="afok">' + (opts.ok || 'تم') + '</button>' +
      '<button class="b g" id="afno">إلغاء</button></div></div>';
    document.body.appendChild(m);
    const close = v => { m.remove(); resolve(v); };
    m.querySelector('#afno').onclick = () => close(null);
    m.querySelector('#afok').onclick = () => {
      const out = {};
      (opts.fields || []).forEach(f => out[f.id] = m.querySelector('#af_' + f.id).value.trim());
      if (opts.validate) { const e = opts.validate(out); if (e) { m.querySelector('#afe').textContent = e; return; } }
      close(out);
    };
    const first = m.querySelector('input'); if (first) first.focus();
  });
};

/* ---------- daily sales ---------- */
(function () {
  async function load(host) {
    try {
      const r = await APP.rpc('pos_day_sales', { p_token: APP.auth().token });
      host.querySelector('#dl_total').textContent = APP.money(r.shift_total) + ' ج';
      host.querySelector('#dl_cash').textContent = APP.money(r.shift_cash) + ' ج';
      host.querySelector('#dl_credit').textContent = APP.money(r.shift_credit) + ' ج';
      host.querySelector('#dl_deliv').textContent = APP.money(r.shift_delivery) + ' ج';
      host.querySelector('#dl_count').textContent = r.count;
      const rows = (r.invoices || []).map(v => `<tr>
        <td>#${v.no}<div class="muted">${APP.fmtDate(v.at)} · ${APP.esc(v.by || '')}</div></td>
        <td><span class="chip ${v.payment === 'cash' ? 'ok' : v.payment === 'credit' ? 'gold' : ''}">${v.payment === 'cash' ? 'نقدي' : v.payment === 'credit' ? 'آجل' : 'توصيل'}</span></td>
        <td>${APP.esc(v.customer || '—')}</td>
        <td class="n">${v.discount ? APP.money(v.discount) : '—'}</td>
        <td class="n">${APP.money(v.total)}</td>
        <td class="muted">${(v.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#dl_tbl').innerHTML = APP.table(['الفاتورة', 'الدفع', 'العميل', 'خصم', 'الإجمالي', 'الأصناف'], rows);
    } catch (e) { host.querySelector('#dl_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function loadShifts(host) {
    const box = host.querySelector('#dl_shifts');
    if (!box) return;
    try {
      const r = await APP.rpc('pos_list_shifts', { p_token: APP.auth().token });
      const rows = (r.shifts || []).map(x => `<tr>
        <td>${x.day}<div class="muted">${APP.fmtDate(x.closed_at)} · ${APP.esc(x.by || '')}</div></td>
        <td class="n">${APP.money(x.sales)}</td>
        <td class="n">${APP.money(x.counted)}</td>
        <td class="n" style="color:${(+x.diff || 0) === 0 ? '#1E7A5A' : '#A62B2B'}">${APP.money(x.diff)}</td></tr>`).join('');
      box.innerHTML = APP.table(['اليوم', 'مبيعات الوردية', 'العدّ', 'الفرق'], rows);
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.daily = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>المبيعات اليومية — الوردية</h2><div class="spacer"></div>
          <button class="btn ghost" id="dl_refresh">تحديث</button>
          <button class="btn gold" id="dl_close">تقفيل الوردية</button></div>
        <div class="kpi">
          <div class="k g"><span>إجمالي الوردية</span><b id="dl_total">—</b></div>
          <div class="k"><span>نقدي</span><b id="dl_cash">—</b></div>
          <div class="k"><span>آجل</span><b id="dl_credit">—</b></div>
          <div class="k y"><span>توصيل محصّل</span><b id="dl_deliv">—</b></div>
        </div>
        <div class="ph"><h2>فواتير النهاردة</h2><div class="spacer"></div><span class="chip">عدد الفواتير <b id="dl_count">—</b></span></div>
        <div id="dl_tbl"></div>
        <div class="ph" style="margin-top:14px"><h2>تقفيلات الورديات</h2></div>
        <div id="dl_shifts"></div>`;
      host.querySelector('#dl_refresh').onclick = () => load(host);
      host.querySelector('#dl_close').onclick = async () => {
        const v = await window.appAsk({ title: 'تقفيل الوردية — اكتب النقدية اللي عدّيتها في الدرج', fields: [{ id: 'counted', ph: 'المبلغ الموجود', type: 'number' }], ok: 'تقفيل', validate: o => (o.counted !== '' ? '' : 'اكتب المبلغ') });
        if (!v) return;
        try {
          const r = await APP.rpc('pos_close_shift', { p_token: APP.auth().token, p_counted: +v.counted });
          if (r.ok) {
            if (window.toast) window.toast('اتقفلت الوردية — فرق ' + APP.money(r.diff) + ' ج');
            load(host); loadShifts(host);
          }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      };
      load(host); loadShifts(host);
    },
    refresh() { const h = APP.$('page-daily'); if (h && h.dataset.built) { load(h); loadShifts(h); } }
  };
})();

/* ---------- purchases ---------- */
(function () {
  let lines = [], suppliers = [];

  const lineNet = (l) => (+l.qty || 0) * (+l.cost || 0) * (1 - (+l.disc || 0) / 100) * (1 + (+l.tax || 0) / 100);
  function total() {
    const sub = lines.reduce((s, l) => s + lineNet(l), 0);
    const disc = +($('pk_disc') ? $('pk_disc').value : 0) || 0;
    return { sub, disc, net: Math.max(0, sub - disc) };
  }

  function drawLines(host) {
    const t = total();
    const inp = (i, f, v, w) => `<input data-i="${i}" data-f="${f}" value="${v == null ? '' : v}" inputmode="decimal" style="width:${w}px;height:30px;border:1px solid #E2E7EF;border-radius:7px;text-align:center;font-weight:800">`;
    const body = lines.length ? lines.map((l, i) => `<tr>
      <td>${APP.esc(l.name)}<div class="muted">${APP.esc(l.code)}</div></td>
      <td class="n">${inp(i, 'qty', l.qty, 64)}</td>
      <td class="n">${inp(i, 'cost', l.cost, 74)}</td>
      <td class="n">${inp(i, 'disc', l.disc || 0, 54)}</td>
      <td class="n">${inp(i, 'tax', l.tax || 0, 54)}</td>
      <td class="n"><input type="date" data-i="${i}" data-f="expiry" value="${l.expiry || ''}" style="height:30px;border:1px solid #E2E7EF;border-radius:7px;font-weight:800;font-size:11px"></td>
      <td class="n">${APP.money(lineNet(l))}</td>
      <td class="n"><button class="btn sm ghost" data-del="${i}">حذف</button></td></tr>`).join('')
      : '<tr><td colspan="8"><div class="empty">ابحث عن صنف وضيفه للفاتورة</div></td></tr>';
    host.querySelector('#pk_lines').innerHTML = `<div class="tbl-wrap" style="max-height:340px"><table class="tb pg-table">
      <thead><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الشراء</th><th class="n">خصم %</th><th class="n">ضريبة %</th><th class="n">الصلاحية</th><th class="n">الإجمالي</th><th class="n"></th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
    host.querySelectorAll('#pk_lines input').forEach(inp => {
      inp.onchange = () => {
        const i = +inp.dataset.i, f = inp.dataset.f;
        if (f === 'expiry') lines[i].expiry = inp.value;
        else lines[i][f] = +inp.value || 0;
        drawLines(host);
      };
    });
    host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { lines.splice(+b.dataset.del, 1); drawLines(host); });
    host.querySelector('#pk_sub').textContent = APP.money(t.sub);
    host.querySelector('#pk_net').textContent = APP.money(t.net);
  }

  async function loadPurchases(host) {
    try {
      const r = await APP.rpc('pos_list_purchases', { p_token: APP.auth().token, p_limit: 40 });
      const rows = (r.purchases || []).map(p => `<tr>
        <td>#${p.ref}<div class="muted">${APP.fmtDate(p.at)} · ${APP.esc(p.by || '')}</div></td>
        <td>${APP.esc(p.supplier || '—')}</td>
        <td class="n">${APP.money(p.total)}</td>
        <td class="n">${APP.money(p.paid)}</td>
        <td class="n">${p.total - p.paid > 0 ? '<span class="chip bad">' + APP.money(p.total - p.paid) + '</span>' : '<span class="chip ok">مسددة</span>'}</td>
        <td class="muted">${(p.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#pk_recent').innerHTML = APP.table(['الفاتورة', 'المورد', 'الإجمالي', 'المدفوع', 'الباقي', 'الأصناف'], rows);
    } catch (e) {
      host.querySelector('#pk_recent').innerHTML = '<div class="empty">مفيش اتصال</div>';
    }
  }

  APP.PAGES.purchases = {
    build(host) {
      host.innerHTML = `
        <div class="ph"><h2>فاتورة مشتريات</h2><div class="spacer"></div>
          <span class="chip">التاريخ ${new Date().toLocaleDateString('ar-EG')}</span>
          <span class="chip">رقم الفاتورة: تلقائي</span>
          <span class="msg" id="pk_msg"></span></div>
        <div class="grid2">
          <div class="card2">
            <div class="f">
              <label>المورد</label>
              <input id="pk_sup" list="pk_sups" placeholder="اسم المورد" style="flex:1;min-width:150px">
              <datalist id="pk_sups"></datalist>
            </div>
            <div class="f">
              <input id="pk_q" placeholder="ابحث عن صنف بالاسم…" style="flex:1">
            </div>
            <div id="pk_res" style="max-height:170px;overflow:auto;border:1px solid #E2E7EF;border-radius:10px;margin-bottom:10px"></div>
            <div id="pk_lines"></div>
            <div class="f" style="margin-top:10px;justify-content:flex-end">
              <label>خصم</label><input id="pk_disc" value="0" inputmode="decimal" style="width:90px">
              <label>مدفوع</label><input id="pk_paid" value="0" inputmode="decimal" style="width:100px">
              <span class="chip">الإجمالي <b id="pk_sub">0.00</b></span>
              <span class="chip gold">الصافي <b id="pk_net">0.00</b></span>
              <button class="btn" id="pk_save">حفظ الفاتورة</button>
            </div>
          </div>
          <div>
            <div class="ph"><h2>آخر المشتريات</h2></div>
            <div id="pk_recent"></div>
          </div>
        </div>`;

      const search = host.querySelector('#pk_q'), res = host.querySelector('#pk_res');
      const items = (typeof S !== 'undefined' && S.items) ? S.items : [];
      const drawRes = () => {
        const q = (search.value || '').trim();
        if (!q) { res.innerHTML = '<div class="empty">اكتب اسم الصنف</div>'; return; }
        const nq = typeof norm === 'function' ? norm(q) : q.toLowerCase();
        const hits = items.filter(it => (it._n || '').includes(nq) || (it.c || '').includes(q)).slice(0, 8);
        if (!hits.length) { res.innerHTML = '<div class="empty">مفيش نتيجة</div>'; return; }
        res.innerHTML = hits.map(it => `<div class="rrow" data-c="${APP.esc(it.c)}" data-n="${APP.esc(it.n)}" data-p="${it.p}">
          <div class="rname">${APP.esc(it.n)}<small>${APP.esc(it.c)}</small></div>
          <div class="rprice">${APP.money(it.p)}</div></div>`).join('');
        res.querySelectorAll('.rrow').forEach(r => r.onclick = () => {
          const st = (typeof S !== 'undefined' && S.stock ? S.stock.find(x => x.code === r.dataset.c) : null) || {};
          lines.push({ code: r.dataset.c, name: r.dataset.n, qty: 1, cost: +r.dataset.p || 0,
                       disc: 0, tax: 0, expiry: st.expiry || '', units: st.units || 1 });
          search.value = ''; drawRes(); drawLines(host);
        });
      };
      search.oninput = drawRes;
      drawRes();

      host.querySelector('#pk_disc').oninput = () => drawLines(host);
      host.querySelector('#pk_save').onclick = async () => {
        const msg = host.querySelector('#pk_msg');
        if (!lines.length) { msg.className = 'msg'; msg.textContent = 'الفاتورة فاضية'; return; }
        const body = {
          p_token: APP.auth().token,
          p_supplier: host.querySelector('#pk_sup').value.trim(),
          p_discount: +host.querySelector('#pk_disc').value || 0,
          p_paid: +host.querySelector('#pk_paid').value || 0,
          p_items: lines.map(l => ({ code: l.code, name: l.name, qty: +l.qty,
            cost: Math.round((+l.cost || 0) * (1 - (+l.disc || 0) / 100) * (1 + (+l.tax || 0) / 100) * 100) / 100,
            expiry: l.expiry || null, units: l.units || 1 }))
        };
        try {
          const r = await APP.rpc('pos_save_purchase', body);
          if (r.ok) {
            msg.className = 'msg ok'; msg.textContent = 'اتحفظت فاتورة شراء #' + r.ref;
            lines = []; host.querySelector('#pk_disc').value = '0'; host.querySelector('#pk_paid').value = '0';
            drawLines(host); loadPurchases(host); loadSuppliers();
            if (window.toast) window.toast('مشتريات #' + r.ref + ' — ' + APP.money(r.total) + ' ج');
          } else { msg.className = 'msg'; msg.textContent = 'مقدرناش نحفظ'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };

      drawLines(host); loadPurchases(host); loadSuppliers();

      async function loadSuppliers() {
        try {
          const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
          suppliers = r.suppliers || [];
          host.querySelector('#pk_sups').innerHTML = suppliers.map(s => '<option value="' + APP.esc(s.name) + '">').join('');
        } catch (e) {}
      }
    },
    refresh() { }
  };
})();

/* ---------- suppliers ---------- */
(function () {
  async function load(host) {
    const box = host.querySelector('#sp_tbl');
    try {
      const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
      const rows = (r.suppliers || []).map(s => `<tr>
        <td>${APP.esc(s.name)}<div class="muted">${APP.esc(s.phone || '')}</div></td>
        <td class="n">${APP.money(s.bought)}</td>
        <td class="n">${APP.money(s.paid)}</td>
        <td class="n">${s.balance > 0 ? '<span class="chip bad">' + APP.money(s.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
        <td class="n"><button class="btn sm ghost" data-pay="${APP.esc(s.name)}">دفعة</button></td></tr>`).join('');
      box.innerHTML = APP.table(['المورد', 'المشتريات', 'المدفوع', 'الباقي عليه', ''], rows);
      box.querySelectorAll('[data-pay]').forEach(b => b.onclick = async () => {
        const name = b.dataset.pay;
        const v = await window.appAsk({ title: 'دفعة للمورد — ' + name, fields: [{ id: 'amt', ph: 'المبلغ', type: 'number' }, { id: 'note', ph: 'ملاحظة (اختياري)' }], ok: 'تسجيل', validate: o => (+o.amt > 0 ? '' : 'اكتب مبلغ صح') });
        if (!v) return;
        try {
          const rr = await APP.rpc('pos_pay_supplier', { p_token: APP.auth().token, p_name: name, p_amount: +v.amt, p_note: v.note });
          if (rr.ok) { if (window.toast) window.toast('اتسجلت دفعة ' + APP.money(v.amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      });
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.suppliers = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>الموردين</h2><div class="spacer"></div>
          <span class="msg" id="sp_msg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="sp_name" placeholder="اسم المورد" style="min-width:180px">
            <input id="sp_phone" placeholder="تليفون (اختياري)" style="min-width:150px">
            <button class="btn" id="sp_add">إضافة مورد</button>
          </div>
        </div>
        <div id="sp_tbl"></div>`;
      host.querySelector('#sp_add').onclick = async () => {
        const name = host.querySelector('#sp_name').value.trim(), phone = host.querySelector('#sp_phone').value.trim();
        const msg = host.querySelector('#sp_msg');
        if (!name) { msg.className = 'msg'; msg.textContent = 'اكتب اسم المورد'; return; }
        try {
          const r = await APP.rpc('pos_add_supplier', { p_token: APP.auth().token, p_name: name, p_phone: phone });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتضاف'; host.querySelector('#sp_name').value = ''; host.querySelector('#sp_phone').value = ''; load(host); }
          else { msg.className = 'msg'; msg.textContent = r.error === 'exists' ? 'المورد موجود' : 'مقدرناش نضيف'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- customers ---------- */
(function () {
  let rows = [], active = null;

  function drawList(host, term) {
    const box = host.querySelector('#cu_tbl');
    const show = term ? rows.filter(r => (r.name || '').includes(term)) : rows;
    if (!show.length) { box.innerHTML = '<div class="empty">مفيش عملاء لسه</div>'; return; }
    box.innerHTML = APP.table(['العميل', 'خد', 'دفع', 'الباقي', ''], show.map(r => `<tr>
      <td>${APP.esc(r.name)}<div class="muted">${APP.esc(r.phone || '')}</div></td>
      <td class="n">${APP.money(r.took)}</td>
      <td class="n">${APP.money(r.paid)}</td>
      <td class="n">${r.balance > 0 ? '<span class="chip bad">' + APP.money(r.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
      <td class="n"><button class="btn sm ghost" data-open="${APP.esc(r.name)}">كشف</button></td></tr>`).join(''));
    box.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openStatement(host, b.dataset.open));
  }

  async function load(host) {
    try {
      const r = await APP.rpc('pos_list_customers', { p_token: APP.auth().token });
      rows = r.customers || [];
      drawList(host, host.querySelector('#cu_q').value.trim());
    } catch (e) { host.querySelector('#cu_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function openStatement(host, name) {
    active = name;
    const box = host.querySelector('#cu_st');
    box.style.display = 'block';
    box.innerHTML = '<div class="card2"><div class="empty">…</div></div>';
    try {
      const r = await APP.rpc('pos_customer_statement', { p_token: APP.auth().token, p_name: name });
      if (!r.ok) { box.innerHTML = '<div class="card2"><div class="empty">مش قادر أجيب الحساب</div></div>'; return; }
      const moves = (r.moves || []).map(m => `<tr>
        <td>${m.kind === 'sale' ? 'فاتورة آجل #' + m.ref : 'دفعة' + (m.note ? ' — ' + APP.esc(m.note) : '')}
          <div class="muted">${APP.fmtDate(m.at)} · ${APP.esc(m.by || '')}</div></td>
        <td class="n" style="color:${m.kind === 'sale' ? '#A62B2B' : '#1E7A5A'}">${m.kind === 'sale' ? '+' : '−'}${APP.money(m.amount)}</td></tr>`).join('')
        || '<tr><td colspan="2"><div class="empty">مفيش حركات</div></td></tr>';
      box.innerHTML = `<div class="card2">
        <div class="ph"><h2>كشف حساب — ${APP.esc(r.name)}</h2><div class="spacer"></div>
          <span class="chip bad">المطلوب ${APP.money(r.balance)} ج</span>
          <button class="btn sm ghost" id="cu_close">إغلاق</button></div>
        <div class="f"><input id="cu_amt" placeholder="مبلغ الدفعة" inputmode="decimal" style="width:130px">
          <input id="cu_note" placeholder="ملاحظة (اختياري)" style="flex:1;min-width:140px">
          <button class="btn" id="cu_pay">استلام دفعة</button><span class="msg" id="cu_msg"></span></div>
        <div class="tbl-wrap" style="max-height:280px"><table class="tb pg-table"><thead><tr><th>الحركة</th><th class="n">المبلغ</th></tr></thead><tbody>${moves}</tbody></table></div>
      </div>`;
      box.querySelector('#cu_close').onclick = () => { box.style.display = 'none'; box.innerHTML = ''; active = null; };
      box.querySelector('#cu_pay').onclick = async () => {
        const amt = +box.querySelector('#cu_amt').value;
        const msg = box.querySelector('#cu_msg');
        if (!amt || amt <= 0) { msg.className = 'msg'; msg.textContent = 'اكتب مبلغ صح'; return; }
        try {
          const rr = await APP.rpc('pos_take_payment', { p_token: APP.auth().token, p_name: name, p_amount: amt, p_note: box.querySelector('#cu_note').value.trim() });
          if (rr.ok) { if (window.toast) window.toast('دفعة ' + APP.money(amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); openStatement(host, name); }
          else { msg.className = 'msg'; msg.textContent = rr.error === 'over' ? 'أكبر من الباقي (' + APP.money(rr.balance) + ')' : 'مقدرناش نسجل'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
    } catch (e) { box.innerHTML = '<div class="card2"><div class="empty">مفيش اتصال</div></div>'; }
  }

  APP.PAGES.customers = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>العملاء والأرصدة</h2><div class="spacer"></div><span class="msg" id="cu_addmsg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="cu_new" placeholder="اسم العميل" style="min-width:170px">
            <input id="cu_ph" placeholder="تليفون (اختياري)" style="min-width:140px">
            <button class="btn" id="cu_add">إضافة عميل</button>
            <div class="spacer" style="flex:1"></div>
            <input id="cu_q" placeholder="بحث بالاسم…" style="width:180px">
          </div>
        </div>
        <div id="cu_st" style="display:none;margin-bottom:12px"></div>
        <div id="cu_tbl"></div>`;
      host.querySelector('#cu_q').oninput = () => drawList(host, host.querySelector('#cu_q').value.trim());
      host.querySelector('#cu_add').onclick = async () => {
        const name = host.querySelector('#cu_new').value.trim(), phone = host.querySelector('#cu_ph').value.trim();
        const msg = host.querySelector('#cu_addmsg');
        if (!name) { msg.className = 'msg'; msg.textContent = 'اكتب اسم العميل'; return; }
        try {
          const r = await APP.rpc('pos_add_customer', { p_token: APP.auth().token, p_name: name, p_phone: phone });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتضاف'; host.querySelector('#cu_new').value = ''; host.querySelector('#cu_ph').value = ''; load(host); }
          else { msg.className = 'msg'; msg.textContent = r.error === 'exists' ? 'العميل موجود' : 'مقدرناش نضيف'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- accounts ---------- */
(function () {
  const KIND = { sale_cash: 'بيع نقدي', customer_pay: 'تحصيل من عميل', supplier_pay: 'دفعة لمورد', purchase_cash: 'شراء نقدي', expense: 'مصروف', return_cash: 'مرتجع' };

  async function load(host) {
    try {
      const r = await APP.rpc('pos_cash_summary', { p_token: APP.auth().token });
      host.querySelector('#ac_today').textContent = APP.money(r.today) + ' ج';
      host.querySelector('#ac_all').textContent = APP.money(r.all_time) + ' ج';
      host.querySelector('#ac_cust').textContent = APP.money(r.customer_debt) + ' ج';
      host.querySelector('#ac_sup').textContent = APP.money(r.supplier_debt) + ' ج';
      const ex = host.querySelector('#ac_ext'); if (ex) ex.textContent = APP.money(r.external || 0) + ' ج';
      const rows = (r.moves || []).map(m => `<tr>
        <td>${KIND[m.kind] || m.kind}<div class="muted">${APP.esc(m.note || '')}${m.ref ? ' · ' + APP.esc(m.ref) : ''}</div></td>
        <td class="muted">${APP.fmtDate(m.at)} · ${APP.esc(m.by || '')}</td>
        <td class="n" style="color:${m.amount < 0 ? '#A62B2B' : '#1E7A5A'}">${APP.money(m.amount)}</td></tr>`).join('');
      host.querySelector('#ac_tbl').innerHTML = APP.table(['الحركة', 'التاريخ', 'المبلغ'], rows);
      loadSuppliers(host);
    } catch (e) { host.querySelector('#ac_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function loadSuppliers(host) {
    const box = host.querySelector('#ac_sup_tbl');
    if (!box) return;
    try {
      const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
      const rows = (r.suppliers || []).map(x => `<tr>
        <td>${APP.esc(x.name)}</td>
        <td class="n">${APP.money(x.bought)}</td>
        <td class="n">${APP.money(x.paid)}</td>
        <td class="n">${x.balance > 0 ? '<span class="chip bad">' + APP.money(x.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
        <td class="n"><button class="btn sm ghost" data-pay="${APP.esc(x.name)}" data-bal="${x.balance}">تقفيل</button></td></tr>`).join('');
      box.innerHTML = APP.table(['المورد', 'المشتريات', 'المدفوع', 'الباقي', ''], rows);
      box.querySelectorAll('[data-pay]').forEach(b => b.onclick = async () => {
        const v = await window.appAsk({
          title: 'تقفيل حساب — ' + b.dataset.pay + ' (الباقي ' + APP.money(b.dataset.bal) + ' ج)',
          fields: [{ id: 'amt', ph: 'المبلغ', type: 'number', value: b.dataset.bal },
                   { id: 'drawer', ph: 'main = الخزينة الرئيسية / ext = خارجية', value: 'main' },
                   { id: 'note', ph: 'ملاحظة (اختياري)' }],
          ok: 'دفع',
          validate: o => (+o.amt > 0 ? '' : 'اكتب مبلغ صح')
        });
        if (!v) return;
        try {
          const rr = await APP.rpc('pos_pay_supplier', { p_token: APP.auth().token, p_name: b.dataset.pay, p_amount: +v.amt, p_note: v.note, p_drawer: v.drawer === 'ext' ? 'ext' : 'main' });
          if (rr.ok) { if (window.toast) window.toast('اتدفع ' + APP.money(v.amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      });
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.accounts = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>الحسابات والخزينة</h2></div>
        <div class="kpi">
          <div class="k g"><span>حركة الخزينة النهاردة</span><b id="ac_today">—</b></div>
          <div class="k"><span>رصيد الخزينة الكلي</span><b id="ac_all">—</b></div>
          <div class="k r"><span>مديونية العملاء</span><b id="ac_cust">—</b></div>
          <div class="k y"><span>مستحقات الموردين</span><b id="ac_sup">—</b></div>
        </div>
        <div class="kpi">
          <div class="k"><span>خزينة خارجية (صافي)</span><b id="ac_ext">—</b></div>
        </div>
        <div class="ph"><h2>تقفيل الموردين</h2><div class="spacer"></div><span class="side-note">ادفع من الخزينة الرئيسية أو الخارجية</span></div>
        <div id="ac_sup_tbl" style="margin-bottom:14px"></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="ac_amt" placeholder="مبلغ المصروف" inputmode="decimal" style="width:140px">
            <input id="ac_note" placeholder="البيان (إيجار، كهربا، بوفيه…)" style="flex:1;min-width:200px">
            <button class="btn bad" id="ac_exp">تسجيل مصروف</button>
            <span class="msg" id="ac_msg"></span>
          </div>
        </div>
        <div class="ph"><h2>حركة الخزينة</h2></div>
        <div id="ac_tbl"></div>`;
      host.querySelector('#ac_exp').onclick = async () => {
        const amt = +host.querySelector('#ac_amt').value, note = host.querySelector('#ac_note').value.trim();
        const msg = host.querySelector('#ac_msg');
        if (!amt || amt <= 0) { msg.className = 'msg'; msg.textContent = 'اكتب مبلغ صح'; return; }
        try {
          const r = await APP.rpc('pos_add_expense', { p_token: APP.auth().token, p_amount: amt, p_note: note });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتسجل'; host.querySelector('#ac_amt').value = ''; host.querySelector('#ac_note').value = ''; load(host); }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- returns ---------- */
(function () {
  let inv = null, host0 = null;

  async function findInvoice(host) {
    const no = +host.querySelector('#rt_no').value;
    const msg = host.querySelector('#rt_msg');
    if (!no) { msg.className = 'msg'; msg.textContent = 'اكتب رقم الفاتورة'; return; }
    try {
      const r = await APP.rpc('pos_invoice_for_return', { p_token: APP.auth().token, p_invoice: no });
      if (!r.ok) { msg.className = 'msg'; msg.textContent = 'مفيش فاتورة بالرقم ده'; host.querySelector('#rt_body').innerHTML = ''; return; }
      msg.className = 'msg ok'; msg.textContent = 'فاتورة #' + r.invoice_no + ' — ' + APP.money(r.total) + ' ج · ' + (r.payment === 'credit' ? 'آجل' : r.payment === 'cash' ? 'نقدي' : 'توصيل');
      inv = r;
      const rows = (r.items || []).map((it, i) => `<tr>
        <td>${APP.esc(it.name)}<div class="muted">${APP.esc(it.code || '')}</div></td>
        <td class="n">${it.qty}</td>
        <td class="n">${APP.money(it.price)}</td>
        <td class="n"><input data-i="${i}" value="0" inputmode="decimal" style="width:76px;height:30px;border:1px solid #E2E7EF;border-radius:7px;text-align:center;font-weight:800"></td></tr>`).join('');
      host.querySelector('#rt_body').innerHTML = `
        <div class="tbl-wrap" style="max-height:300px"><table class="tb pg-table">
          <thead><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">المرتجع</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
        <div class="f" style="margin-top:10px">
          <label>رد فلوس كاش</label><input type="checkbox" id="rt_cash" checked style="width:18px;height:18px">
          <div class="spacer" style="flex:1"></div>
          <span class="chip gold">قيمة المرتجع <b id="rt_val">0.00</b></span>
          <button class="btn" id="rt_save">حفظ المرتجع</button>
        </div>`;
      const calc = () => {
        let v = 0;
        host.querySelectorAll('#rt_body input[data-i]').forEach(inp => {
          const it = r.items[+inp.dataset.i];
          v += (+inp.value || 0) * it.price;
        });
        host.querySelector('#rt_val').textContent = APP.money(v);
      };
      host.querySelectorAll('#rt_body input[data-i]').forEach(i => i.oninput = calc);
      host.querySelector('#rt_save').onclick = async () => {
        const items = [];
        host.querySelectorAll('#rt_body input[data-i]').forEach(inp => {
          const it = r.items[+inp.dataset.i];
          const q = +inp.value || 0;
          if (q > 0) items.push({ code: it.code, name: it.name, qty: q, price: it.price });
        });
        if (!items.length) { msg.className = 'msg'; msg.textContent = 'حدد الكميات المرتجعة'; return; }
        try {
          const rr = await APP.rpc('pos_save_return', {
            p_token: APP.auth().token, p_kind: 'sale', p_invoice: r.invoice_no,
            p_party: r.customer || '', p_items: items, p_refund: host.querySelector('#rt_cash').checked
          });
          if (rr.ok) {
            msg.className = 'msg ok'; msg.textContent = 'اتحفظ مرتجع #' + rr.ref + ' — ' + APP.money(rr.total) + ' ج';
            host.querySelector('#rt_body').innerHTML = ''; loadList(host);
            if (window.toast) window.toast('مرتجع #' + rr.ref + ' — ' + APP.money(rr.total) + ' ج');
          }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
    } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
  }

  async function loadList(host) {
    try {
      const r = await APP.rpc('pos_list_returns', { p_token: APP.auth().token, p_limit: 40 });
      const rows = (r.returns || []).map(x => `<tr>
        <td>#${x.ref}<div class="muted">${APP.fmtDate(x.at)} · ${APP.esc(x.by || '')}</div></td>
        <td>${x.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'} ${x.invoice ? '· فاتورة #' + x.invoice : ''}</td>
        <td>${APP.esc(x.party || '—')}</td>
        <td class="n">${APP.money(x.total)}</td>
        <td class="muted">${(x.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#rt_list').innerHTML = APP.table(['المرتجع', 'النوع', 'الطرف', 'القيمة', 'الأصناف'], rows);
    } catch (e) { host.querySelector('#rt_list').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.returns = {
    build(host) {
      host0 = host;
      host.innerHTML = `<div class="ph"><h2>المرتجعات</h2><div class="spacer"></div><span class="msg" id="rt_msg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <label>رقم فاتورة البيع</label>
            <input id="rt_no" inputmode="numeric" placeholder="مثال 12" style="width:120px">
            <button class="btn" id="rt_find">هات الفاتورة</button>
          </div>
        </div>
        <div id="rt_body" style="margin-bottom:12px"></div>
        <div class="ph"><h2>آخر المرتجعات</h2></div>
        <div id="rt_list"></div>`;
      host.querySelector('#rt_find').onclick = () => findInvoice(host);
      loadList(host);
    },
    refresh() { }
  };
})();

/* ---------- drug reference ---------- */
(function () {
  let lastInfo = null;

  function infoPanel(host, info) {
    const box = host.querySelector('#dg_info');
    box.style.display = 'block';
    if (!info || !info.found) {
      box.innerHTML = '<div class="card2"><div class="empty">مفيش بيانات دواء للصنف ده لسه</div></div>';
      return;
    }
    const doses = (info.dosing || []).map(d => `<div class="side-note" style="margin:4px 0">• ${APP.esc(d.text || '')}${d.route ? ' (' + APP.esc(d.route) + ')' : ''}${d.source ? ' — ' + APP.esc(d.source) : ''}</div>`).join('') || '<div class="side-note">مفيش جرعة مسجلة للمادة دي لسه</div>';
    const alts = (info.alternatives || []).map(a => `<span class="chip" style="margin:2px 4px 2px 0">${APP.esc(a.name || a.name_en || '')}</span>`).join('') || '<span class="side-note">مفيش بدائل مسجلة</span>';
    box.innerHTML = `<div class="card2">
      <div class="ph"><h2>${APP.esc(info.ingredient)}</h2><div class="spacer"></div>
        ${info.class_ar ? '<span class="chip gold">' + APP.esc(info.class_ar) + '</span>' : ''}
        <button class="btn sm ghost" id="dg_close">إغلاق</button></div>
      <div class="grid2">
        <div>
          <div class="side-note" style="font-weight:900;color:#A62B2B;margin-bottom:4px">ممنوع في</div>
          <div class="side-note">${APP.esc(info.contraindications || 'مفيش بيانات')}</div>
          <div class="side-note" style="font-weight:900;color:#B4802A;margin:10px 0 4px">تداخلات</div>
          <div class="side-note">${APP.esc(info.interactions || 'مفيش بيانات')}</div>
        </div>
        <div>
          <div class="side-note" style="font-weight:900;color:#12305A;margin-bottom:4px">الجرعة</div>
          ${doses}
          <div class="side-note" style="font-weight:900;color:#12305A;margin:10px 0 4px">بدائل بنفس المادة الفعالة</div>
          <div>${alts}</div>
          ${info.source_url ? '<div class="side-note" style="margin-top:10px;font-size:10px">المصدر: ' + APP.esc(info.source_name || '') + ' — ' + APP.esc(info.source_url) + '</div>' : ''}
        </div>
      </div>
    </div>`;
    box.querySelector('#dg_close').onclick = () => { box.style.display = 'none'; box.innerHTML = ''; };
  }

  async function showItem(host, code) {
    try {
      const r = await APP.rpc('pos_item_info', { p_token: APP.auth().token, p_code: String(code) });
      infoPanel(host, r && r.found ? r : null);
    } catch (e) { infoPanel(host, null); }
  }


  function parseStrength(name) {
    const t = String(name || '').toUpperCase().replace(/\s+/g, '');
    let m = t.match(/(\d+(?:\.\d+)?)MG\/(\d+(?:\.\d+)?)ML/);
    if (m) return { mg: +m[1], per: +m[2], unit: 'ml' };
    m = t.match(/(\d+(?:\.\d+)?)MG/);
    if (m) return { mg: +m[1], per: 1, unit: 'unit' };
    m = t.match(/(\d+(?:\.\d+)?)IU/);
    if (m) return { mg: +m[1], per: 1, unit: 'iu' };
    return null;
  }

  function computeDose(rule, weight, ageMonths, strength) {
    if (!rule) return null;
    if (rule.min_age && ageMonths != null && ageMonths < rule.min_age) {
      return { error: 'الجرعة دي مش مخصصة للسن ده (' + rule.min_age + ' شهر فأكثر)' };
    }
    let mg = null, perDay = false;
    if (rule.basis === 'fixed') {
      mg = +rule.fixed || null;
      if (rule.ingredient === 'cetirizine' || rule.ingredient === 'montelukast') {
        if (ageMonths != null) {
          if (rule.ingredient === 'cetirizine') mg = ageMonths < 72 ? 2.5 : (ageMonths < 144 ? 5 : 10);
          else mg = ageMonths < 72 ? 4 : (ageMonths < 168 ? 5 : 10);
        }
      }
      if (rule.ingredient === 'zinc' && ageMonths != null) mg = ageMonths < 24 ? 10 : 20;
      if (rule.ingredient === 'hyoscine butylbromide' && ageMonths != null) mg = ageMonths < 144 ? 10 : 20;
    } else if (rule.basis === 'per_day') {
      if (!weight) return { need: 'weight' };
      mg = weight * (+rule.max || +rule.min);
      perDay = true;
      if (rule.max_dose && mg > rule.max_dose) mg = +rule.max_dose;
    } else {
      if (!weight) return { need: 'weight' };
      mg = weight * (+rule.max || +rule.min);
      if (rule.max_dose && mg > rule.max_dose) mg = +rule.max_dose;
    }
    if (!mg) return null;
    let perDose = perDay && rule.per_day ? mg / (+rule.per_day || 1) : mg;
    let amount = null, unitLabel = '';
    if (strength) {
      if (strength.unit === 'ml') { amount = perDose / strength.mg * strength.per; unitLabel = 'مل'; }
      else if (strength.unit === 'iu') { amount = perDose; unitLabel = 'وحدة دولية'; }
      else { amount = perDose / strength.mg; unitLabel = 'قرص/كبسولة'; }
    }
    return { mg: Math.round(perDose * 100) / 100, perDay: perDay ? Math.round(mg * 100) / 100 : null,
             amount: amount == null ? null : Math.round(amount * 100) / 100, unitLabel: unitLabel,
             times: rule.per_day ? +rule.per_day : 1, rule: rule };
  }

  async function dosePanel(host, code, name) {
    let rules = window.__doseRules;
    if (!rules) {
      try { const r = await APP.rpc('pos_dose_rules', { p_token: APP.auth().token }); rules = r.rules || []; window.__doseRules = rules; }
      catch (e) { rules = []; }
    }
    let info = null;
    try { const r = await APP.rpc('pos_item_info', { p_token: APP.auth().token, p_code: String(code) }); info = r && r.found ? r : null; }
    catch (e) {}
    const box = host.querySelector('#dg_dose');
    box.style.display = 'block';
    if (!info) { box.innerHTML = '<div class="card2"><div class="empty">الصنف ده مالوش مادة فعالة مسجلة، فمفيش حساب جرعة</div></div>'; return; }
    const rule = rules.find(r => r.ingredient === info.ingredient);
    const strength = parseStrength(name);
    box.innerHTML = `<div class="card2">
      <div class="ph"><h2>حساب الجرعة — ${APP.esc(name || '')}</h2><div class="spacer"></div>
        <button class="btn sm ghost" id="dgc">إغلاق</button></div>
      <div class="side-note">المادة الفعالة: <b>${APP.esc(info.ingredient)}</b>${strength ? ' · التركيز: ' + strength.mg + ' مجم لكل ' + strength.per + (strength.unit === 'ml' ? ' مل' : '') : ' · التركيز مش مقروء من الاسم'}</div>
      <div class="f" style="margin-top:10px">
        <label>الوزن (كجم)</label><input id="dg_w" inputmode="decimal" style="width:90px">
        <label>السن (شهور)</label><input id="dg_a" inputmode="numeric" style="width:100px">
        <button class="btn" id="dg_calc">احسب</button>
      </div>
      <div id="dg_out" class="side-note" style="font-size:13px"></div>
    </div>`;
    box.querySelector('#dgc').onclick = () => { box.style.display = 'none'; };
    const run = () => {
      const w = +box.querySelector('#dg_w').value || null;
      const a = box.querySelector('#dg_a').value === '' ? null : +box.querySelector('#dg_a').value;
      const out = box.querySelector('#dg_out');
      const draw = (rr, label) => {
        const d = computeDose(rr, w, a, strength);
        const pre = label ? '<b>' + APP.esc(label) + ': </b>' : '<b>الجرعة: </b>';
        if (!d) return '<div>' + pre + 'اكتب الوزن الأول</div>';
        if (d.need) return '<div>' + pre + 'الجرعة دي محسوبة على الوزن — اكتب الوزن</div>';
        if (d.error) return '<div style="color:#A62B2B">' + pre + APP.esc(d.error) + '</div>';
        let t = pre + '<b>' + d.mg + ' مجم</b>';
        if (d.amount != null) t += ' ≈ <b>' + d.amount + ' ' + d.unitLabel + '</b>';
        t += ' — ' + d.times + ' مرة يوميًا';
        if (d.perDay) t += ' (إجمالي اليوم ' + d.perDay + ' مجم)';
        return t + '<div class="side-note" style="margin-top:4px">' + APP.esc(rr.note || '') + (rr.source ? ' · المصدر: ' + APP.esc(rr.source) : '') + '</div>';
      };
      if (!rule && !parts.length) { out.innerHTML = '<span style="color:#A62B2B">مفيش قاعدة جرعة مسجلة للمادة دي لسه — البيانات موجودة عند المصدر بس لسه مش متحوّلة لقاعدة حساب.</span>'; return; }
      if (rule) { out.innerHTML = draw(rule, null); return; }
      const comps = String(info.ingredient).split('+').map(x => x.trim()).filter(Boolean);
      const missing = comps.filter(c => !rules.find(r => r.ingredient === c));
      out.innerHTML = '<div class="side-note" style="margin-bottom:4px">الصنف ده مركّب — الجرعة محسوبة لكل مادة على حدة:</div>'
        + parts.map(p => draw(p.rule, p.c)).join('')
        + (missing.length ? '<div class="side-note" style="margin-top:4px;color:#A62B2B">مفيش قاعدة لسه لـ: ' + APP.esc(missing.join(', ')) + '</div>' : '');
    };
    box.querySelector('#dg_calc').onclick = run;
    box.querySelector('#dg_w').focus();
  }

  APP.PAGES.drug = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>دليل الأدوية — المادة الفعالة والتحذيرات والجرعات</h2></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="dg_q" placeholder="اكتب اسم الصنف أو المادة الفعالة…" style="flex:1;min-width:220px">
            <button class="btn" id="dg_go">بحث</button>
          </div>
          <div class="side-note" id="dg_hint" style="margin-top:6px">لو الاسم مادة فعالة اكتبها بالإنجليزي (paracetamol) وهات التحذيرات والجرعة.</div>
        </div>
        <div id="dg_dose" style="display:none;margin-bottom:12px"></div>
        <div id="dg_info" style="display:none;margin-bottom:12px"></div>
        <div id="dg_list"></div>`;

      const q = host.querySelector('#dg_q'), list = host.querySelector('#dg_list');
      const search = async () => {
        const term = (q.value || '').trim();
        if (!term) { list.innerHTML = '<div class="empty">اكتب اسم الصنف</div>'; return; }
        const items = (typeof S !== 'undefined' && S.items) ? S.items : [];
        const nq = typeof norm === 'function' ? norm(term) : term.toLowerCase();
        const hits = items.filter(it => (it._n || '').includes(nq) || String(it.c) === term).slice(0, 25);
        if (!hits.length) {
          try {
            const r = await APP.rpc('pos_ingredient_lookup', { p_token: APP.auth().token, p_ing: term });
            if (r && r.ok) {
              infoPanel(host, { found: true, ingredient: r.ingredient, contraindications: r.contraindications,
                interactions: r.interactions, dosing: r.dosing, alternatives: r.alternatives,
                source_name: r.source_name, source_url: r.source_url });
              list.innerHTML = '';
              return;
            }
          } catch (e) {}
          list.innerHTML = '<div class="empty">مفيش نتيجة</div>';
          return;
        }
        let info = {};
        try {
          const r = await APP.rpc('pos_items_info', { p_token: APP.auth().token, p_codes: hits.map(h => String(h.c)) });
          (r.items || []).forEach(x => info[x.code] = x);
        } catch (e) {}
        list.innerHTML = APP.table(['الصنف', 'المادة الفعالة', 'تحذيرات', 'جرعة', ''],
          hits.map(h => {
            const i = info[String(h.c)];
            return `<tr>
              <td>${APP.esc(h.n)}<div class="muted">#${APP.esc(h.c)} · ${APP.money(h.p)} ج</div></td>
              <td>${i ? APP.esc(i.ingredient || '—') : '<span class="muted">—</span>'}</td>
              <td class="n">${i && i.has_warn ? '<span class="chip bad">آه</span>' : '<span class="muted">—</span>'}</td>
              <td class="n">${i && i.has_dose ? '<span class="chip ok">آه</span>' : '<span class="muted">—</span>'}</td>
              <td class="n"><button class="btn sm ghost" data-i="${APP.esc(h.c)}">تفاصيل</button>
                <button class="btn sm gold" data-dose="${APP.esc(h.c)}" data-name="${APP.esc(h.n)}">جرعة</button></td></tr>`;
          }).join(''));
        list.querySelectorAll('[data-i]').forEach(b => b.onclick = () => showItem(host, b.dataset.i));
        list.querySelectorAll('[data-dose]').forEach(b => b.onclick = () => dosePanel(host, b.dataset.dose, b.dataset.name));
      };
      host.querySelector('#dg_go').onclick = search;
      q.onkeydown = e => { if (e.key === 'Enter') search(); };
      q.focus();
    },
    refresh() { }
  };

  window.posShowItemInfo = function (code) {
    const host = APP.$('page-drug');
    if (host) {
      const b = [...document.querySelectorAll('#nav button')].find(x => x.dataset.page === 'drug');
      if (b) b.click();
      setTimeout(() => showItem(host, code), 300);
    }
  };
})();

/* ---------- settings ---------- */
(function () {
  APP.PAGES.settings = {
    build(host) {
      host.innerHTML = `
        <div class="ph"><h2>الإعدادات والنسخ الاحتياطي</h2></div>
        <div class="grid2">
          <div class="card2">
            <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">تصدير كل البيانات</h2>
            <div class="side-note" style="margin-bottom:10px">ملف JSON واحد فيه الفواتير والمشتريات والمخزون والعملاء والموردين والخزينة والمرتجعات والتقفيلات.</div>
            <button class="btn" id="st_exp">تنزيل نسخة كاملة</button>
            <span class="msg" id="st_expmsg"></span>
          </div>
          <div class="card2">
            <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">استيراد نسخة</h2>
            <div class="side-note" style="margin-bottom:10px">بيستبدل كل البيانات الحالية بالملف اللي تختاره. خد نسخة الأول.</div>
            <input type="file" id="st_file" accept="application/json" style="font-size:12px">
            <div style="margin-top:8px"><button class="btn bad" id="st_imp">استيراد واستبدال</button></div>
            <div class="msg" id="st_impmsg"></div>
          </div>
        </div>
        <div class="card2" style="margin-top:12px">
          <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">فين البيانات</h2>
          <div class="side-note">كل الفواتير والمشتريات والمخزون والعملاء والموردين والخزينة والمرتجعات والتقفيلات محفوظة في قاعدة بيانات Supabase على السيرفر، مش في المتصفح. المتصفح بيحفظ بس جلسة الدخول. أي جهاز تاني بيدخل بنفس الحساب بيشوف نفس الأرقام.</div>
          <div class="side-note" id="st_store" style="margin-top:8px"></div>
        </div>`;

      host.querySelector('#st_store').textContent = APP.storageOk()
        ? 'التخزين المحلي شغال على المتصفح ده (الجلسة بس).'
        : 'تحذير: التخزين المحلي مش شغال على المتصفح ده — الجلسة مش هتتفتكر.';

      host.querySelector('#st_exp').onclick = async () => {
        const msg = host.querySelector('#st_expmsg');
        msg.className = 'msg'; msg.textContent = 'بيجمع…';
        try {
          const r = await APP.rpc('pos_export_all', { p_token: APP.auth().token });
          if (!r || !r.ok) { msg.textContent = 'مقدرناش نصدّر'; return; }
          const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'elnasr-medical-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          msg.className = 'msg ok';
          msg.textContent = 'اتنزلت — ' + (r.sales || []).length + ' فاتورة، ' + (r.purchases || []).length + ' مشتريات، ' + (r.stock || []).length + ' صنف';
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };

      host.querySelector('#st_imp').onclick = async () => {
        const msg = host.querySelector('#st_impmsg');
        const f = host.querySelector('#st_file').files[0];
        if (!f) { msg.className = 'msg'; msg.textContent = 'اختار ملف الأول'; return; }
        if (!confirm('ده هيستبدل كل البيانات الحالية بالملف. تكمل؟')) return;
        msg.className = 'msg'; msg.textContent = 'بيستورد…';
        try {
          const text = await f.text();
          const data = JSON.parse(text);
          const r = await APP.rpc('pos_import_all', { p_token: APP.auth().token, p_data: data });
          if (r && r.ok) {
            msg.className = 'msg ok';
            msg.textContent = 'اتستورد — ' + r.sales + ' فاتورة، ' + r.purchases + ' مشتريات، ' + r.stock + ' صنف، ' + r.customers + ' عميل';
            if (window.toast) window.toast('تم استيراد النسخة');
          } else { msg.className = 'msg'; msg.textContent = r && r.error === 'admin' ? 'لازم حساب مدير' : 'الملف مش مقبول'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'الملف مش صالح'; }
      };
    },
    refresh() { }
  };
})();

/* ---------- reports ---------- */
(function () {
  async function load(host) {
    try {
      const r = await APP.rpc('pos_day_report', { p_token: APP.auth().token });
      host.querySelector('#rp_sales').textContent = APP.money(r.sales_total) + ' ج';
      host.querySelector('#rp_count').textContent = r.sales_count;
      host.querySelector('#rp_cash').textContent = APP.money(r.cash) + ' ج';
      host.querySelector('#rp_credit').textContent = APP.money(r.credit) + ' ج';
      host.querySelector('#rp_deliv').textContent = APP.money(r.delivery) + ' ج';
      host.querySelector('#rp_out').textContent = r.delivery_out;
      host.querySelector('#rp_ret').textContent = APP.money(r.returns_total) + ' ج';
      host.querySelector('#rp_pur').textContent = APP.money(r.purchases_total) + ' ج';
      host.querySelector('#rp_exp').textContent = APP.money(r.expenses) + ' ج';
      host.querySelector('#rp_in').textContent = APP.money(r.cash_in) + ' ج';
      host.querySelector('#rp_outm').textContent = APP.money(r.cash_out) + ' ج';
      host.querySelector('#rp_stock').textContent = r.stock_items;
      const rows = (r.top || []).map(t => `<tr><td>${APP.esc(t.name)}</td><td class="n">${t.qty}</td><td class="n">${APP.money(t.total)}</td></tr>`).join('');
      host.querySelector('#rp_top').innerHTML = APP.table(['الصنف', 'الكمية', 'القيمة'], rows);
      const sh = await APP.rpc('pos_list_shortages', { p_token: APP.auth().token });
      const srows = (sh.items || []).map(x => `<tr><td>${APP.esc(x.name)}<div class="muted">${APP.esc(x.code)}</div></td>
        <td class="n"><span class="chip ${x.qty <= 0 ? 'bad' : 'gold'}">${x.qty}</span></td>
        <td class="n">${x.expiry || '—'}</td></tr>`).join('');
      host.querySelector('#rp_short').innerHTML = APP.table(['الصنف', 'الرصيد', 'الصلاحية'], srows);
    } catch (e) { host.querySelector('#rp_top').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.reports = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>تقرير اليوم</h2></div>
        <div class="kpi">
          <div class="k g"><span>مبيعات النهاردة</span><b id="rp_sales">—</b></div>
          <div class="k"><span>عدد الفواتير</span><b id="rp_count">—</b></div>
          <div class="k"><span>نقدي</span><b id="rp_cash">—</b></div>
          <div class="k"><span>آجل</span><b id="rp_credit">—</b></div>
        </div>
        <div class="kpi">
          <div class="k y"><span>توصيل</span><b id="rp_deliv">—</b></div>
          <div class="k y"><span>توصيلات خارج</span><b id="rp_out">—</b></div>
          <div class="k r"><span>مرتجعات</span><b id="rp_ret">—</b></div>
          <div class="k r"><span>مشتريات</span><b id="rp_pur">—</b></div>
        </div>
        <div class="kpi">
          <div class="k r"><span>مصروفات</span><b id="rp_exp">—</b></div>
          <div class="k g"><span>داخل الخزينة</span><b id="rp_in">—</b></div>
          <div class="k r"><span>خارج الخزينة</span><b id="rp_outm">—</b></div>
          <div class="k"><span>أصناف في المخزن</span><b id="rp_stock">—</b></div>
        </div>
        <div class="ph"><h2>أعلى الأصناف مبيعًا النهاردة</h2></div>
        <div id="rp_top"></div>
        <div class="ph" style="margin-top:14px"><h2>متابعة النواقص</h2><div class="spacer"></div><span class="side-note">أصناف رصيدها 5 أو أقل</span></div>
        <div id="rp_short"></div>`;
      load(host);
    },
    refresh() { }
  };
})();
/* ELNASR MEDICAL — shell + pages (purchases, suppliers, customers, accounts, returns, reports) */
const APP = (function () {
  const SB = {
    url: 'https://kxqtzoqymgztpcsdujae.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug'
  };
  const auth = () => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } };
  const rpc = async (fn, body) => {
    const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    if (!r.ok) throw new Error('net');
    return r.json();
  };
  const money = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const $ = s => document.querySelector(s);
  const el = (id) => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtDate = s => { if (!s) return ''; const d = new Date(s); return d.toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); };
  const toast = (m) => { if (window.toast) window.toast(m); };

  const TITLES = { sell: 'البيع', daily: 'المبيعات اليومية', purchases: 'المشتريات', suppliers: 'الموردين', customers: 'العملاء', accounts: 'الحسابات', returns: 'المرتجعات', reports: 'التقارير', settings: 'الإعدادات', drug: 'دليل الأدوية' };
  let current = 'sell';

  function go(page) {
    current = page;
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === page));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + page));
    el('pageTitle').textContent = TITLES[page] || '';
    const host = el('page-' + page);
    if (host && PAGES[page] && !host.dataset.built) { host.dataset.built = '1'; PAGES[page].build(host); }
    else if (host && PAGES[page] && PAGES[page].refresh) PAGES[page].refresh();
  }

  const PAGES = {};

  function storageOk() {
    try { localStorage.setItem('pos.probe', '1'); localStorage.removeItem('pos.probe'); return true; }
    catch (e) { return false; }
  }

  function storageBanner() {
    if (storageOk()) return;
    const b = document.createElement('div');
    b.id = 'storageWarn';
    b.textContent = 'تحذير: المتصفح ده مانع التخزين المحلي، فالجلسة مش هتفتكر الدخول. البيانات نفسها محفوظة على السيرفر ومش متأثرة.';
    b.style.cssText = 'position:fixed;top:0;right:0;left:0;z-index:400;background:#A62B2B;color:#fff;font-family:Cairo,sans-serif;font-size:12px;font-weight:800;padding:8px 14px;text-align:center';
    document.body.appendChild(b);
    document.body.style.paddingTop = '34px';
  }

  function table(head, rows) {
    return '<div class="tbl-wrap"><table class="tb pg-table"><thead><tr>' +
      head.map((h, i) => '<th class="' + (i ? 'n' : '') + '">' + h + '</th>').join('') +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="' + head.length + '"><div class="empty">مفيش بيانات لسه</div></td></tr>') + '</tbody></table></div>';
  }

  function boot() {
    const a = auth();
    if (a) {
      el('whoName').textContent = a.name || '—';
      el('whoRole').textContent = a.role === 'admin' ? 'مدير' : 'مستخدم';
      const av = document.querySelector('.avatar'); if (av) av.textContent = (a.name || '').trim().charAt(0) || 'م';
    }
    const clock = () => {
      const d = new Date();
      const s = d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' +
        d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      const c = el('clock'); if (c) c.textContent = s;
    };
    clock(); setInterval(clock, 30000);

    document.querySelectorAll('#nav button').forEach(b => b.onclick = () => go(b.dataset.page));
    const lb = el('logoutBtn');
    if (lb) lb.onclick = () => { if (confirm('تسجيل الخروج؟')) { localStorage.removeItem('pos.auth'); location.reload(); } };
    const ub = el('usersBtn');
    if (ub) ub.onclick = () => { if (window.posOpenUsers) window.posOpenUsers(); };
    storageBanner();
    go('sell');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { SB, auth, rpc, money, esc, fmtDate, toast, table, go, PAGES, storageOk, $: el, get current() { return current; } };
})();

/* ---------- tiny modal ---------- */
(function () {
  const css = document.createElement('style');
  css.textContent = `
  .am{position:fixed;inset:0;z-index:300;background:rgba(18,35,58,.42);display:flex;align-items:center;justify-content:center;padding:16px}
  .am .bx{width:min(94vw,440px);background:#fff;border-radius:14px;padding:16px;font-family:Cairo,sans-serif;direction:rtl;box-shadow:0 26px 60px rgba(18,35,58,.28)}
  .am h3{margin:0 0 10px;font-size:14px;font-weight:900;color:#12305A}
  .am input{width:100%;height:38px;border:1px solid #E2E7EF;border-radius:9px;padding:0 10px;font-family:inherit;font-size:13px;font-weight:800;margin-bottom:8px;text-align:right;outline:none}
  .am .r{display:flex;gap:8px;justify-content:flex-start;margin-top:6px}
  .am .b{border:0;border-radius:9px;background:#12305A;color:#fff;font-size:12px;font-weight:800;padding:9px 14px;cursor:pointer;font-family:inherit}
  .am .b.g{background:#EEF2F8;color:#12305A}
  .am .e{font-size:11.5px;font-weight:800;color:#A62B2B;min-height:15px}
  `;
  document.head.appendChild(css);
})();

window.appAsk = function (opts) {
  return new Promise(function (resolve) {
    const m = document.createElement('div');
    m.className = 'am';
    m.innerHTML = '<div class="bx"><h3>' + (opts.title || '') + '</h3>' +
      (opts.fields || []).map(f => '<input id="af_' + f.id + '" placeholder="' + f.ph + '" ' +
        (f.type === 'number' ? 'inputmode="decimal"' : '') + ' value="' + (f.value == null ? '' : f.value) + '">').join('') +
      '<div class="e" id="afe"></div><div class="r"><button class="b" id="afok">' + (opts.ok || 'تم') + '</button>' +
      '<button class="b g" id="afno">إلغاء</button></div></div>';
    document.body.appendChild(m);
    const close = v => { m.remove(); resolve(v); };
    m.querySelector('#afno').onclick = () => close(null);
    m.querySelector('#afok').onclick = () => {
      const out = {};
      (opts.fields || []).forEach(f => out[f.id] = m.querySelector('#af_' + f.id).value.trim());
      if (opts.validate) { const e = opts.validate(out); if (e) { m.querySelector('#afe').textContent = e; return; } }
      close(out);
    };
    const first = m.querySelector('input'); if (first) first.focus();
  });
};

/* ---------- daily sales ---------- */
(function () {
  async function load(host) {
    try {
      const r = await APP.rpc('pos_day_sales', { p_token: APP.auth().token });
      host.querySelector('#dl_total').textContent = APP.money(r.shift_total) + ' ج';
      host.querySelector('#dl_cash').textContent = APP.money(r.shift_cash) + ' ج';
      host.querySelector('#dl_credit').textContent = APP.money(r.shift_credit) + ' ج';
      host.querySelector('#dl_deliv').textContent = APP.money(r.shift_delivery) + ' ج';
      host.querySelector('#dl_count').textContent = r.count;
      const rows = (r.invoices || []).map(v => `<tr>
        <td>#${v.no}<div class="muted">${APP.fmtDate(v.at)} · ${APP.esc(v.by || '')}</div></td>
        <td><span class="chip ${v.payment === 'cash' ? 'ok' : v.payment === 'credit' ? 'gold' : ''}">${v.payment === 'cash' ? 'نقدي' : v.payment === 'credit' ? 'آجل' : 'توصيل'}</span></td>
        <td>${APP.esc(v.customer || '—')}</td>
        <td class="n">${v.discount ? APP.money(v.discount) : '—'}</td>
        <td class="n">${APP.money(v.total)}</td>
        <td class="muted">${(v.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#dl_tbl').innerHTML = APP.table(['الفاتورة', 'الدفع', 'العميل', 'خصم', 'الإجمالي', 'الأصناف'], rows);
    } catch (e) { host.querySelector('#dl_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function loadShifts(host) {
    const box = host.querySelector('#dl_shifts');
    if (!box) return;
    try {
      const r = await APP.rpc('pos_list_shifts', { p_token: APP.auth().token });
      const rows = (r.shifts || []).map(x => `<tr>
        <td>${x.day}<div class="muted">${APP.fmtDate(x.closed_at)} · ${APP.esc(x.by || '')}</div></td>
        <td class="n">${APP.money(x.sales)}</td>
        <td class="n">${APP.money(x.counted)}</td>
        <td class="n" style="color:${(+x.diff || 0) === 0 ? '#1E7A5A' : '#A62B2B'}">${APP.money(x.diff)}</td></tr>`).join('');
      box.innerHTML = APP.table(['اليوم', 'مبيعات الوردية', 'العدّ', 'الفرق'], rows);
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.daily = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>المبيعات اليومية — الوردية</h2><div class="spacer"></div>
          <button class="btn ghost" id="dl_refresh">تحديث</button>
          <button class="btn gold" id="dl_close">تقفيل الوردية</button></div>
        <div class="kpi">
          <div class="k g"><span>إجمالي الوردية</span><b id="dl_total">—</b></div>
          <div class="k"><span>نقدي</span><b id="dl_cash">—</b></div>
          <div class="k"><span>آجل</span><b id="dl_credit">—</b></div>
          <div class="k y"><span>توصيل محصّل</span><b id="dl_deliv">—</b></div>
        </div>
        <div class="ph"><h2>فواتير النهاردة</h2><div class="spacer"></div><span class="chip">عدد الفواتير <b id="dl_count">—</b></span></div>
        <div id="dl_tbl"></div>
        <div class="ph" style="margin-top:14px"><h2>تقفيلات الورديات</h2></div>
        <div id="dl_shifts"></div>`;
      host.querySelector('#dl_refresh').onclick = () => load(host);
      host.querySelector('#dl_close').onclick = async () => {
        const v = await window.appAsk({ title: 'تقفيل الوردية — اكتب النقدية اللي عدّيتها في الدرج', fields: [{ id: 'counted', ph: 'المبلغ الموجود', type: 'number' }], ok: 'تقفيل', validate: o => (o.counted !== '' ? '' : 'اكتب المبلغ') });
        if (!v) return;
        try {
          const r = await APP.rpc('pos_close_shift', { p_token: APP.auth().token, p_counted: +v.counted });
          if (r.ok) {
            if (window.toast) window.toast('اتقفلت الوردية — فرق ' + APP.money(r.diff) + ' ج');
            load(host); loadShifts(host);
          }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      };
      load(host); loadShifts(host);
    },
    refresh() { const h = APP.$('page-daily'); if (h && h.dataset.built) { load(h); loadShifts(h); } }
  };
})();

/* ---------- purchases ---------- */
(function () {
  let lines = [], suppliers = [];

  const lineNet = (l) => (+l.qty || 0) * (+l.cost || 0) * (1 - (+l.disc || 0) / 100) * (1 + (+l.tax || 0) / 100);
  function total() {
    const sub = lines.reduce((s, l) => s + lineNet(l), 0);
    const disc = +($('pk_disc') ? $('pk_disc').value : 0) || 0;
    return { sub, disc, net: Math.max(0, sub - disc) };
  }

  function drawLines(host) {
    const t = total();
    const inp = (i, f, v, w) => `<input data-i="${i}" data-f="${f}" value="${v == null ? '' : v}" inputmode="decimal" style="width:${w}px;height:30px;border:1px solid #E2E7EF;border-radius:7px;text-align:center;font-weight:800">`;
    const body = lines.length ? lines.map((l, i) => `<tr>
      <td>${APP.esc(l.name)}<div class="muted">${APP.esc(l.code)}</div></td>
      <td class="n">${inp(i, 'qty', l.qty, 64)}</td>
      <td class="n">${inp(i, 'cost', l.cost, 74)}</td>
      <td class="n">${inp(i, 'disc', l.disc || 0, 54)}</td>
      <td class="n">${inp(i, 'tax', l.tax || 0, 54)}</td>
      <td class="n"><input type="date" data-i="${i}" data-f="expiry" value="${l.expiry || ''}" style="height:30px;border:1px solid #E2E7EF;border-radius:7px;font-weight:800;font-size:11px"></td>
      <td class="n">${APP.money(lineNet(l))}</td>
      <td class="n"><button class="btn sm ghost" data-del="${i}">حذف</button></td></tr>`).join('')
      : '<tr><td colspan="8"><div class="empty">ابحث عن صنف وضيفه للفاتورة</div></td></tr>';
    host.querySelector('#pk_lines').innerHTML = `<div class="tbl-wrap" style="max-height:340px"><table class="tb pg-table">
      <thead><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الشراء</th><th class="n">خصم %</th><th class="n">ضريبة %</th><th class="n">الصلاحية</th><th class="n">الإجمالي</th><th class="n"></th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
    host.querySelectorAll('#pk_lines input').forEach(inp => {
      inp.onchange = () => {
        const i = +inp.dataset.i, f = inp.dataset.f;
        if (f === 'expiry') lines[i].expiry = inp.value;
        else lines[i][f] = +inp.value || 0;
        drawLines(host);
      };
    });
    host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { lines.splice(+b.dataset.del, 1); drawLines(host); });
    host.querySelector('#pk_sub').textContent = APP.money(t.sub);
    host.querySelector('#pk_net').textContent = APP.money(t.net);
  }

  async function loadPurchases(host) {
    try {
      const r = await APP.rpc('pos_list_purchases', { p_token: APP.auth().token, p_limit: 40 });
      const rows = (r.purchases || []).map(p => `<tr>
        <td>#${p.ref}<div class="muted">${APP.fmtDate(p.at)} · ${APP.esc(p.by || '')}</div></td>
        <td>${APP.esc(p.supplier || '—')}</td>
        <td class="n">${APP.money(p.total)}</td>
        <td class="n">${APP.money(p.paid)}</td>
        <td class="n">${p.total - p.paid > 0 ? '<span class="chip bad">' + APP.money(p.total - p.paid) + '</span>' : '<span class="chip ok">مسددة</span>'}</td>
        <td class="muted">${(p.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#pk_recent').innerHTML = APP.table(['الفاتورة', 'المورد', 'الإجمالي', 'المدفوع', 'الباقي', 'الأصناف'], rows);
    } catch (e) {
      host.querySelector('#pk_recent').innerHTML = '<div class="empty">مفيش اتصال</div>';
    }
  }

  APP.PAGES.purchases = {
    build(host) {
      host.innerHTML = `
        <div class="ph"><h2>فاتورة مشتريات</h2><div class="spacer"></div>
          <span class="chip">التاريخ ${new Date().toLocaleDateString('ar-EG')}</span>
          <span class="chip">رقم الفاتورة: تلقائي</span>
          <span class="msg" id="pk_msg"></span></div>
        <div class="grid2">
          <div class="card2">
            <div class="f">
              <label>المورد</label>
              <input id="pk_sup" list="pk_sups" placeholder="اسم المورد" style="flex:1;min-width:150px">
              <datalist id="pk_sups"></datalist>
            </div>
            <div class="f">
              <input id="pk_q" placeholder="ابحث عن صنف بالاسم…" style="flex:1">
            </div>
            <div id="pk_res" style="max-height:170px;overflow:auto;border:1px solid #E2E7EF;border-radius:10px;margin-bottom:10px"></div>
            <div id="pk_lines"></div>
            <div class="f" style="margin-top:10px;justify-content:flex-end">
              <label>خصم</label><input id="pk_disc" value="0" inputmode="decimal" style="width:90px">
              <label>مدفوع</label><input id="pk_paid" value="0" inputmode="decimal" style="width:100px">
              <span class="chip">الإجمالي <b id="pk_sub">0.00</b></span>
              <span class="chip gold">الصافي <b id="pk_net">0.00</b></span>
              <button class="btn" id="pk_save">حفظ الفاتورة</button>
            </div>
          </div>
          <div>
            <div class="ph"><h2>آخر المشتريات</h2></div>
            <div id="pk_recent"></div>
          </div>
        </div>`;

      const search = host.querySelector('#pk_q'), res = host.querySelector('#pk_res');
      const items = (typeof S !== 'undefined' && S.items) ? S.items : [];
      const drawRes = () => {
        const q = (search.value || '').trim();
        if (!q) { res.innerHTML = '<div class="empty">اكتب اسم الصنف</div>'; return; }
        const nq = typeof norm === 'function' ? norm(q) : q.toLowerCase();
        const hits = items.filter(it => (it._n || '').includes(nq) || (it.c || '').includes(q)).slice(0, 8);
        if (!hits.length) { res.innerHTML = '<div class="empty">مفيش نتيجة</div>'; return; }
        res.innerHTML = hits.map(it => `<div class="rrow" data-c="${APP.esc(it.c)}" data-n="${APP.esc(it.n)}" data-p="${it.p}">
          <div class="rname">${APP.esc(it.n)}<small>${APP.esc(it.c)}</small></div>
          <div class="rprice">${APP.money(it.p)}</div></div>`).join('');
        res.querySelectorAll('.rrow').forEach(r => r.onclick = () => {
          const st = (typeof S !== 'undefined' && S.stock ? S.stock.find(x => x.code === r.dataset.c) : null) || {};
          lines.push({ code: r.dataset.c, name: r.dataset.n, qty: 1, cost: +r.dataset.p || 0,
                       disc: 0, tax: 0, expiry: st.expiry || '', units: st.units || 1 });
          search.value = ''; drawRes(); drawLines(host);
        });
      };
      search.oninput = drawRes;
      drawRes();

      host.querySelector('#pk_disc').oninput = () => drawLines(host);
      host.querySelector('#pk_save').onclick = async () => {
        const msg = host.querySelector('#pk_msg');
        if (!lines.length) { msg.className = 'msg'; msg.textContent = 'الفاتورة فاضية'; return; }
        const body = {
          p_token: APP.auth().token,
          p_supplier: host.querySelector('#pk_sup').value.trim(),
          p_discount: +host.querySelector('#pk_disc').value || 0,
          p_paid: +host.querySelector('#pk_paid').value || 0,
          p_items: lines.map(l => ({ code: l.code, name: l.name, qty: +l.qty,
            cost: Math.round((+l.cost || 0) * (1 - (+l.disc || 0) / 100) * (1 + (+l.tax || 0) / 100) * 100) / 100,
            expiry: l.expiry || null, units: l.units || 1 }))
        };
        try {
          const r = await APP.rpc('pos_save_purchase', body);
          if (r.ok) {
            msg.className = 'msg ok'; msg.textContent = 'اتحفظت فاتورة شراء #' + r.ref;
            lines = []; host.querySelector('#pk_disc').value = '0'; host.querySelector('#pk_paid').value = '0';
            drawLines(host); loadPurchases(host); loadSuppliers();
            if (window.toast) window.toast('مشتريات #' + r.ref + ' — ' + APP.money(r.total) + ' ج');
          } else { msg.className = 'msg'; msg.textContent = 'مقدرناش نحفظ'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };

      drawLines(host); loadPurchases(host); loadSuppliers();

      async function loadSuppliers() {
        try {
          const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
          suppliers = r.suppliers || [];
          host.querySelector('#pk_sups').innerHTML = suppliers.map(s => '<option value="' + APP.esc(s.name) + '">').join('');
        } catch (e) {}
      }
    },
    refresh() { }
  };
})();

/* ---------- suppliers ---------- */
(function () {
  async function load(host) {
    const box = host.querySelector('#sp_tbl');
    try {
      const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
      const rows = (r.suppliers || []).map(s => `<tr>
        <td>${APP.esc(s.name)}<div class="muted">${APP.esc(s.phone || '')}</div></td>
        <td class="n">${APP.money(s.bought)}</td>
        <td class="n">${APP.money(s.paid)}</td>
        <td class="n">${s.balance > 0 ? '<span class="chip bad">' + APP.money(s.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
        <td class="n"><button class="btn sm ghost" data-pay="${APP.esc(s.name)}">دفعة</button></td></tr>`).join('');
      box.innerHTML = APP.table(['المورد', 'المشتريات', 'المدفوع', 'الباقي عليه', ''], rows);
      box.querySelectorAll('[data-pay]').forEach(b => b.onclick = async () => {
        const name = b.dataset.pay;
        const v = await window.appAsk({ title: 'دفعة للمورد — ' + name, fields: [{ id: 'amt', ph: 'المبلغ', type: 'number' }, { id: 'note', ph: 'ملاحظة (اختياري)' }], ok: 'تسجيل', validate: o => (+o.amt > 0 ? '' : 'اكتب مبلغ صح') });
        if (!v) return;
        try {
          const rr = await APP.rpc('pos_pay_supplier', { p_token: APP.auth().token, p_name: name, p_amount: +v.amt, p_note: v.note });
          if (rr.ok) { if (window.toast) window.toast('اتسجلت دفعة ' + APP.money(v.amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      });
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.suppliers = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>الموردين</h2><div class="spacer"></div>
          <span class="msg" id="sp_msg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="sp_name" placeholder="اسم المورد" style="min-width:180px">
            <input id="sp_phone" placeholder="تليفون (اختياري)" style="min-width:150px">
            <button class="btn" id="sp_add">إضافة مورد</button>
          </div>
        </div>
        <div id="sp_tbl"></div>`;
      host.querySelector('#sp_add').onclick = async () => {
        const name = host.querySelector('#sp_name').value.trim(), phone = host.querySelector('#sp_phone').value.trim();
        const msg = host.querySelector('#sp_msg');
        if (!name) { msg.className = 'msg'; msg.textContent = 'اكتب اسم المورد'; return; }
        try {
          const r = await APP.rpc('pos_add_supplier', { p_token: APP.auth().token, p_name: name, p_phone: phone });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتضاف'; host.querySelector('#sp_name').value = ''; host.querySelector('#sp_phone').value = ''; load(host); }
          else { msg.className = 'msg'; msg.textContent = r.error === 'exists' ? 'المورد موجود' : 'مقدرناش نضيف'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- customers ---------- */
(function () {
  let rows = [], active = null;

  function drawList(host, term) {
    const box = host.querySelector('#cu_tbl');
    const show = term ? rows.filter(r => (r.name || '').includes(term)) : rows;
    if (!show.length) { box.innerHTML = '<div class="empty">مفيش عملاء لسه</div>'; return; }
    box.innerHTML = APP.table(['العميل', 'خد', 'دفع', 'الباقي', ''], show.map(r => `<tr>
      <td>${APP.esc(r.name)}<div class="muted">${APP.esc(r.phone || '')}</div></td>
      <td class="n">${APP.money(r.took)}</td>
      <td class="n">${APP.money(r.paid)}</td>
      <td class="n">${r.balance > 0 ? '<span class="chip bad">' + APP.money(r.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
      <td class="n"><button class="btn sm ghost" data-open="${APP.esc(r.name)}">كشف</button></td></tr>`).join(''));
    box.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openStatement(host, b.dataset.open));
  }

  async function load(host) {
    try {
      const r = await APP.rpc('pos_list_customers', { p_token: APP.auth().token });
      rows = r.customers || [];
      drawList(host, host.querySelector('#cu_q').value.trim());
    } catch (e) { host.querySelector('#cu_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function openStatement(host, name) {
    active = name;
    const box = host.querySelector('#cu_st');
    box.style.display = 'block';
    box.innerHTML = '<div class="card2"><div class="empty">…</div></div>';
    try {
      const r = await APP.rpc('pos_customer_statement', { p_token: APP.auth().token, p_name: name });
      if (!r.ok) { box.innerHTML = '<div class="card2"><div class="empty">مش قادر أجيب الحساب</div></div>'; return; }
      const moves = (r.moves || []).map(m => `<tr>
        <td>${m.kind === 'sale' ? 'فاتورة آجل #' + m.ref : 'دفعة' + (m.note ? ' — ' + APP.esc(m.note) : '')}
          <div class="muted">${APP.fmtDate(m.at)} · ${APP.esc(m.by || '')}</div></td>
        <td class="n" style="color:${m.kind === 'sale' ? '#A62B2B' : '#1E7A5A'}">${m.kind === 'sale' ? '+' : '−'}${APP.money(m.amount)}</td></tr>`).join('')
        || '<tr><td colspan="2"><div class="empty">مفيش حركات</div></td></tr>';
      box.innerHTML = `<div class="card2">
        <div class="ph"><h2>كشف حساب — ${APP.esc(r.name)}</h2><div class="spacer"></div>
          <span class="chip bad">المطلوب ${APP.money(r.balance)} ج</span>
          <button class="btn sm ghost" id="cu_close">إغلاق</button></div>
        <div class="f"><input id="cu_amt" placeholder="مبلغ الدفعة" inputmode="decimal" style="width:130px">
          <input id="cu_note" placeholder="ملاحظة (اختياري)" style="flex:1;min-width:140px">
          <button class="btn" id="cu_pay">استلام دفعة</button><span class="msg" id="cu_msg"></span></div>
        <div class="tbl-wrap" style="max-height:280px"><table class="tb pg-table"><thead><tr><th>الحركة</th><th class="n">المبلغ</th></tr></thead><tbody>${moves}</tbody></table></div>
      </div>`;
      box.querySelector('#cu_close').onclick = () => { box.style.display = 'none'; box.innerHTML = ''; active = null; };
      box.querySelector('#cu_pay').onclick = async () => {
        const amt = +box.querySelector('#cu_amt').value;
        const msg = box.querySelector('#cu_msg');
        if (!amt || amt <= 0) { msg.className = 'msg'; msg.textContent = 'اكتب مبلغ صح'; return; }
        try {
          const rr = await APP.rpc('pos_take_payment', { p_token: APP.auth().token, p_name: name, p_amount: amt, p_note: box.querySelector('#cu_note').value.trim() });
          if (rr.ok) { if (window.toast) window.toast('دفعة ' + APP.money(amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); openStatement(host, name); }
          else { msg.className = 'msg'; msg.textContent = rr.error === 'over' ? 'أكبر من الباقي (' + APP.money(rr.balance) + ')' : 'مقدرناش نسجل'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
    } catch (e) { box.innerHTML = '<div class="card2"><div class="empty">مفيش اتصال</div></div>'; }
  }

  APP.PAGES.customers = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>العملاء والأرصدة</h2><div class="spacer"></div><span class="msg" id="cu_addmsg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="cu_new" placeholder="اسم العميل" style="min-width:170px">
            <input id="cu_ph" placeholder="تليفون (اختياري)" style="min-width:140px">
            <button class="btn" id="cu_add">إضافة عميل</button>
            <div class="spacer" style="flex:1"></div>
            <input id="cu_q" placeholder="بحث بالاسم…" style="width:180px">
          </div>
        </div>
        <div id="cu_st" style="display:none;margin-bottom:12px"></div>
        <div id="cu_tbl"></div>`;
      host.querySelector('#cu_q').oninput = () => drawList(host, host.querySelector('#cu_q').value.trim());
      host.querySelector('#cu_add').onclick = async () => {
        const name = host.querySelector('#cu_new').value.trim(), phone = host.querySelector('#cu_ph').value.trim();
        const msg = host.querySelector('#cu_addmsg');
        if (!name) { msg.className = 'msg'; msg.textContent = 'اكتب اسم العميل'; return; }
        try {
          const r = await APP.rpc('pos_add_customer', { p_token: APP.auth().token, p_name: name, p_phone: phone });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتضاف'; host.querySelector('#cu_new').value = ''; host.querySelector('#cu_ph').value = ''; load(host); }
          else { msg.className = 'msg'; msg.textContent = r.error === 'exists' ? 'العميل موجود' : 'مقدرناش نضيف'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- accounts ---------- */
(function () {
  const KIND = { sale_cash: 'بيع نقدي', customer_pay: 'تحصيل من عميل', supplier_pay: 'دفعة لمورد', purchase_cash: 'شراء نقدي', expense: 'مصروف', return_cash: 'مرتجع' };

  async function load(host) {
    try {
      const r = await APP.rpc('pos_cash_summary', { p_token: APP.auth().token });
      host.querySelector('#ac_today').textContent = APP.money(r.today) + ' ج';
      host.querySelector('#ac_all').textContent = APP.money(r.all_time) + ' ج';
      host.querySelector('#ac_cust').textContent = APP.money(r.customer_debt) + ' ج';
      host.querySelector('#ac_sup').textContent = APP.money(r.supplier_debt) + ' ج';
      const ex = host.querySelector('#ac_ext'); if (ex) ex.textContent = APP.money(r.external || 0) + ' ج';
      const rows = (r.moves || []).map(m => `<tr>
        <td>${KIND[m.kind] || m.kind}<div class="muted">${APP.esc(m.note || '')}${m.ref ? ' · ' + APP.esc(m.ref) : ''}</div></td>
        <td class="muted">${APP.fmtDate(m.at)} · ${APP.esc(m.by || '')}</td>
        <td class="n" style="color:${m.amount < 0 ? '#A62B2B' : '#1E7A5A'}">${APP.money(m.amount)}</td></tr>`).join('');
      host.querySelector('#ac_tbl').innerHTML = APP.table(['الحركة', 'التاريخ', 'المبلغ'], rows);
      loadSuppliers(host);
    } catch (e) { host.querySelector('#ac_tbl').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  async function loadSuppliers(host) {
    const box = host.querySelector('#ac_sup_tbl');
    if (!box) return;
    try {
      const r = await APP.rpc('pos_list_suppliers', { p_token: APP.auth().token });
      const rows = (r.suppliers || []).map(x => `<tr>
        <td>${APP.esc(x.name)}</td>
        <td class="n">${APP.money(x.bought)}</td>
        <td class="n">${APP.money(x.paid)}</td>
        <td class="n">${x.balance > 0 ? '<span class="chip bad">' + APP.money(x.balance) + '</span>' : '<span class="chip ok">0.00</span>'}</td>
        <td class="n"><button class="btn sm ghost" data-pay="${APP.esc(x.name)}" data-bal="${x.balance}">تقفيل</button></td></tr>`).join('');
      box.innerHTML = APP.table(['المورد', 'المشتريات', 'المدفوع', 'الباقي', ''], rows);
      box.querySelectorAll('[data-pay]').forEach(b => b.onclick = async () => {
        const v = await window.appAsk({
          title: 'تقفيل حساب — ' + b.dataset.pay + ' (الباقي ' + APP.money(b.dataset.bal) + ' ج)',
          fields: [{ id: 'amt', ph: 'المبلغ', type: 'number', value: b.dataset.bal },
                   { id: 'drawer', ph: 'main = الخزينة الرئيسية / ext = خارجية', value: 'main' },
                   { id: 'note', ph: 'ملاحظة (اختياري)' }],
          ok: 'دفع',
          validate: o => (+o.amt > 0 ? '' : 'اكتب مبلغ صح')
        });
        if (!v) return;
        try {
          const rr = await APP.rpc('pos_pay_supplier', { p_token: APP.auth().token, p_name: b.dataset.pay, p_amount: +v.amt, p_note: v.note, p_drawer: v.drawer === 'ext' ? 'ext' : 'main' });
          if (rr.ok) { if (window.toast) window.toast('اتدفع ' + APP.money(v.amt) + ' ج · الباقي ' + APP.money(rr.balance)); load(host); }
        } catch (e) { if (window.toast) window.toast('مفيش اتصال'); }
      });
    } catch (e) { box.innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.accounts = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>الحسابات والخزينة</h2></div>
        <div class="kpi">
          <div class="k g"><span>حركة الخزينة النهاردة</span><b id="ac_today">—</b></div>
          <div class="k"><span>رصيد الخزينة الكلي</span><b id="ac_all">—</b></div>
          <div class="k r"><span>مديونية العملاء</span><b id="ac_cust">—</b></div>
          <div class="k y"><span>مستحقات الموردين</span><b id="ac_sup">—</b></div>
        </div>
        <div class="kpi">
          <div class="k"><span>خزينة خارجية (صافي)</span><b id="ac_ext">—</b></div>
        </div>
        <div class="ph"><h2>تقفيل الموردين</h2><div class="spacer"></div><span class="side-note">ادفع من الخزينة الرئيسية أو الخارجية</span></div>
        <div id="ac_sup_tbl" style="margin-bottom:14px"></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="ac_amt" placeholder="مبلغ المصروف" inputmode="decimal" style="width:140px">
            <input id="ac_note" placeholder="البيان (إيجار، كهربا، بوفيه…)" style="flex:1;min-width:200px">
            <button class="btn bad" id="ac_exp">تسجيل مصروف</button>
            <span class="msg" id="ac_msg"></span>
          </div>
        </div>
        <div class="ph"><h2>حركة الخزينة</h2></div>
        <div id="ac_tbl"></div>`;
      host.querySelector('#ac_exp').onclick = async () => {
        const amt = +host.querySelector('#ac_amt').value, note = host.querySelector('#ac_note').value.trim();
        const msg = host.querySelector('#ac_msg');
        if (!amt || amt <= 0) { msg.className = 'msg'; msg.textContent = 'اكتب مبلغ صح'; return; }
        try {
          const r = await APP.rpc('pos_add_expense', { p_token: APP.auth().token, p_amount: amt, p_note: note });
          if (r.ok) { msg.className = 'msg ok'; msg.textContent = 'اتسجل'; host.querySelector('#ac_amt').value = ''; host.querySelector('#ac_note').value = ''; load(host); }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
      load(host);
    },
    refresh() { }
  };
})();

/* ---------- returns ---------- */
(function () {
  let inv = null, host0 = null;

  async function findInvoice(host) {
    const no = +host.querySelector('#rt_no').value;
    const msg = host.querySelector('#rt_msg');
    if (!no) { msg.className = 'msg'; msg.textContent = 'اكتب رقم الفاتورة'; return; }
    try {
      const r = await APP.rpc('pos_invoice_for_return', { p_token: APP.auth().token, p_invoice: no });
      if (!r.ok) { msg.className = 'msg'; msg.textContent = 'مفيش فاتورة بالرقم ده'; host.querySelector('#rt_body').innerHTML = ''; return; }
      msg.className = 'msg ok'; msg.textContent = 'فاتورة #' + r.invoice_no + ' — ' + APP.money(r.total) + ' ج · ' + (r.payment === 'credit' ? 'آجل' : r.payment === 'cash' ? 'نقدي' : 'توصيل');
      inv = r;
      const rows = (r.items || []).map((it, i) => `<tr>
        <td>${APP.esc(it.name)}<div class="muted">${APP.esc(it.code || '')}</div></td>
        <td class="n">${it.qty}</td>
        <td class="n">${APP.money(it.price)}</td>
        <td class="n"><input data-i="${i}" value="0" inputmode="decimal" style="width:76px;height:30px;border:1px solid #E2E7EF;border-radius:7px;text-align:center;font-weight:800"></td></tr>`).join('');
      host.querySelector('#rt_body').innerHTML = `
        <div class="tbl-wrap" style="max-height:300px"><table class="tb pg-table">
          <thead><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">المرتجع</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
        <div class="f" style="margin-top:10px">
          <label>رد فلوس كاش</label><input type="checkbox" id="rt_cash" checked style="width:18px;height:18px">
          <div class="spacer" style="flex:1"></div>
          <span class="chip gold">قيمة المرتجع <b id="rt_val">0.00</b></span>
          <button class="btn" id="rt_save">حفظ المرتجع</button>
        </div>`;
      const calc = () => {
        let v = 0;
        host.querySelectorAll('#rt_body input[data-i]').forEach(inp => {
          const it = r.items[+inp.dataset.i];
          v += (+inp.value || 0) * it.price;
        });
        host.querySelector('#rt_val').textContent = APP.money(v);
      };
      host.querySelectorAll('#rt_body input[data-i]').forEach(i => i.oninput = calc);
      host.querySelector('#rt_save').onclick = async () => {
        const items = [];
        host.querySelectorAll('#rt_body input[data-i]').forEach(inp => {
          const it = r.items[+inp.dataset.i];
          const q = +inp.value || 0;
          if (q > 0) items.push({ code: it.code, name: it.name, qty: q, price: it.price });
        });
        if (!items.length) { msg.className = 'msg'; msg.textContent = 'حدد الكميات المرتجعة'; return; }
        try {
          const rr = await APP.rpc('pos_save_return', {
            p_token: APP.auth().token, p_kind: 'sale', p_invoice: r.invoice_no,
            p_party: r.customer || '', p_items: items, p_refund: host.querySelector('#rt_cash').checked
          });
          if (rr.ok) {
            msg.className = 'msg ok'; msg.textContent = 'اتحفظ مرتجع #' + rr.ref + ' — ' + APP.money(rr.total) + ' ج';
            host.querySelector('#rt_body').innerHTML = ''; loadList(host);
            if (window.toast) window.toast('مرتجع #' + rr.ref + ' — ' + APP.money(rr.total) + ' ج');
          }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };
    } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
  }

  async function loadList(host) {
    try {
      const r = await APP.rpc('pos_list_returns', { p_token: APP.auth().token, p_limit: 40 });
      const rows = (r.returns || []).map(x => `<tr>
        <td>#${x.ref}<div class="muted">${APP.fmtDate(x.at)} · ${APP.esc(x.by || '')}</div></td>
        <td>${x.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'} ${x.invoice ? '· فاتورة #' + x.invoice : ''}</td>
        <td>${APP.esc(x.party || '—')}</td>
        <td class="n">${APP.money(x.total)}</td>
        <td class="muted">${(x.items || []).map(i => APP.esc(i.name) + ' ×' + i.qty).join(' · ')}</td></tr>`).join('');
      host.querySelector('#rt_list').innerHTML = APP.table(['المرتجع', 'النوع', 'الطرف', 'القيمة', 'الأصناف'], rows);
    } catch (e) { host.querySelector('#rt_list').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.returns = {
    build(host) {
      host0 = host;
      host.innerHTML = `<div class="ph"><h2>المرتجعات</h2><div class="spacer"></div><span class="msg" id="rt_msg"></span></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <label>رقم فاتورة البيع</label>
            <input id="rt_no" inputmode="numeric" placeholder="مثال 12" style="width:120px">
            <button class="btn" id="rt_find">هات الفاتورة</button>
          </div>
        </div>
        <div id="rt_body" style="margin-bottom:12px"></div>
        <div class="ph"><h2>آخر المرتجعات</h2></div>
        <div id="rt_list"></div>`;
      host.querySelector('#rt_find').onclick = () => findInvoice(host);
      loadList(host);
    },
    refresh() { }
  };
})();

/* ---------- drug reference ---------- */
(function () {
  let lastInfo = null;

  function infoPanel(host, info) {
    const box = host.querySelector('#dg_info');
    box.style.display = 'block';
    if (!info || !info.found) {
      box.innerHTML = '<div class="card2"><div class="empty">مفيش بيانات دواء للصنف ده لسه</div></div>';
      return;
    }
    const doses = (info.dosing || []).map(d => `<div class="side-note" style="margin:4px 0">• ${APP.esc(d.text || '')}${d.route ? ' (' + APP.esc(d.route) + ')' : ''}${d.source ? ' — ' + APP.esc(d.source) : ''}</div>`).join('') || '<div class="side-note">مفيش جرعة مسجلة للمادة دي لسه</div>';
    const alts = (info.alternatives || []).map(a => `<span class="chip" style="margin:2px 4px 2px 0">${APP.esc(a.name || a.name_en || '')}</span>`).join('') || '<span class="side-note">مفيش بدائل مسجلة</span>';
    box.innerHTML = `<div class="card2">
      <div class="ph"><h2>${APP.esc(info.ingredient)}</h2><div class="spacer"></div>
        ${info.class_ar ? '<span class="chip gold">' + APP.esc(info.class_ar) + '</span>' : ''}
        <button class="btn sm ghost" id="dg_close">إغلاق</button></div>
      <div class="grid2">
        <div>
          <div class="side-note" style="font-weight:900;color:#A62B2B;margin-bottom:4px">ممنوع في</div>
          <div class="side-note">${APP.esc(info.contraindications || 'مفيش بيانات')}</div>
          <div class="side-note" style="font-weight:900;color:#B4802A;margin:10px 0 4px">تداخلات</div>
          <div class="side-note">${APP.esc(info.interactions || 'مفيش بيانات')}</div>
        </div>
        <div>
          <div class="side-note" style="font-weight:900;color:#12305A;margin-bottom:4px">الجرعة</div>
          ${doses}
          <div class="side-note" style="font-weight:900;color:#12305A;margin:10px 0 4px">بدائل بنفس المادة الفعالة</div>
          <div>${alts}</div>
          ${info.source_url ? '<div class="side-note" style="margin-top:10px;font-size:10px">المصدر: ' + APP.esc(info.source_name || '') + ' — ' + APP.esc(info.source_url) + '</div>' : ''}
        </div>
      </div>
    </div>`;
    box.querySelector('#dg_close').onclick = () => { box.style.display = 'none'; box.innerHTML = ''; };
  }

  async function showItem(host, code) {
    try {
      const r = await APP.rpc('pos_item_info', { p_token: APP.auth().token, p_code: String(code) });
      infoPanel(host, r && r.found ? r : null);
    } catch (e) { infoPanel(host, null); }
  }


  function parseStrength(name) {
    const t = String(name || '').toUpperCase().replace(/\s+/g, '');
    let m = t.match(/(\d+(?:\.\d+)?)MG\/(\d+(?:\.\d+)?)ML/);
    if (m) return { mg: +m[1], per: +m[2], unit: 'ml' };
    m = t.match(/(\d+(?:\.\d+)?)MG/);
    if (m) return { mg: +m[1], per: 1, unit: 'unit' };
    m = t.match(/(\d+(?:\.\d+)?)IU/);
    if (m) return { mg: +m[1], per: 1, unit: 'iu' };
    return null;
  }

  function computeDose(rule, weight, ageMonths, strength) {
    if (!rule) return null;
    if (rule.min_age && ageMonths != null && ageMonths < rule.min_age) {
      return { error: 'الجرعة دي مش مخصصة للسن ده (' + rule.min_age + ' شهر فأكثر)' };
    }
    let mg = null, perDay = false;
    if (rule.basis === 'fixed') {
      mg = +rule.fixed || null;
      if (rule.ingredient === 'cetirizine' || rule.ingredient === 'montelukast') {
        if (ageMonths != null) {
          if (rule.ingredient === 'cetirizine') mg = ageMonths < 72 ? 2.5 : (ageMonths < 144 ? 5 : 10);
          else mg = ageMonths < 72 ? 4 : (ageMonths < 168 ? 5 : 10);
        }
      }
      if (rule.ingredient === 'zinc' && ageMonths != null) mg = ageMonths < 24 ? 10 : 20;
      if (rule.ingredient === 'hyoscine butylbromide' && ageMonths != null) mg = ageMonths < 144 ? 10 : 20;
    } else if (rule.basis === 'per_day') {
      if (!weight) return { need: 'weight' };
      mg = weight * (+rule.max || +rule.min);
      perDay = true;
      if (rule.max_dose && mg > rule.max_dose) mg = +rule.max_dose;
    } else {
      if (!weight) return { need: 'weight' };
      mg = weight * (+rule.max || +rule.min);
      if (rule.max_dose && mg > rule.max_dose) mg = +rule.max_dose;
    }
    if (!mg) return null;
    let perDose = perDay && rule.per_day ? mg / (+rule.per_day || 1) : mg;
    let amount = null, unitLabel = '';
    if (strength) {
      if (strength.unit === 'ml') { amount = perDose / strength.mg * strength.per; unitLabel = 'مل'; }
      else if (strength.unit === 'iu') { amount = perDose; unitLabel = 'وحدة دولية'; }
      else { amount = perDose / strength.mg; unitLabel = 'قرص/كبسولة'; }
    }
    return { mg: Math.round(perDose * 100) / 100, perDay: perDay ? Math.round(mg * 100) / 100 : null,
             amount: amount == null ? null : Math.round(amount * 100) / 100, unitLabel: unitLabel,
             times: rule.per_day ? +rule.per_day : 1, rule: rule };
  }

  async function dosePanel(host, code, name) {
    let rules = window.__doseRules;
    if (!rules) {
      try { const r = await APP.rpc('pos_dose_rules', { p_token: APP.auth().token }); rules = r.rules || []; window.__doseRules = rules; }
      catch (e) { rules = []; }
    }
    let info = null;
    try { const r = await APP.rpc('pos_item_info', { p_token: APP.auth().token, p_code: String(code) }); info = r && r.found ? r : null; }
    catch (e) {}
    const box = host.querySelector('#dg_dose');
    box.style.display = 'block';
    if (!info) { box.innerHTML = '<div class="card2"><div class="empty">الصنف ده مالوش مادة فعالة مسجلة، فمفيش حساب جرعة</div></div>'; return; }
    const rule = rules.find(r => r.ingredient === info.ingredient);
    const strength = parseStrength(name);
    box.innerHTML = `<div class="card2">
      <div class="ph"><h2>حساب الجرعة — ${APP.esc(name || '')}</h2><div class="spacer"></div>
        <button class="btn sm ghost" id="dgc">إغلاق</button></div>
      <div class="side-note">المادة الفعالة: <b>${APP.esc(info.ingredient)}</b>${strength ? ' · التركيز: ' + strength.mg + ' مجم لكل ' + strength.per + (strength.unit === 'ml' ? ' مل' : '') : ' · التركيز مش مقروء من الاسم'}</div>
      <div class="f" style="margin-top:10px">
        <label>الوزن (كجم)</label><input id="dg_w" inputmode="decimal" style="width:90px">
        <label>السن (شهور)</label><input id="dg_a" inputmode="numeric" style="width:100px">
        <button class="btn" id="dg_calc">احسب</button>
      </div>
      <div id="dg_out" class="side-note" style="font-size:13px"></div>
    </div>`;
    box.querySelector('#dgc').onclick = () => { box.style.display = 'none'; };
    const run = () => {
      const w = +box.querySelector('#dg_w').value || null;
      const a = box.querySelector('#dg_a').value === '' ? null : +box.querySelector('#dg_a').value;
      const out = box.querySelector('#dg_out');
      if (!rule) { out.innerHTML = '<span style="color:#A62B2B">مفيش قاعدة جرعة مسجلة للمادة دي لسه — البيانات موجودة عند المصدر بس لسه مش متحوّلة لقاعدة حساب.</span>'; return; }
      const d = computeDose(rule, w, a, strength);
      if (!d) { out.textContent = 'اكتب الوزن الأول'; return; }
      if (d.need) { out.textContent = 'الجرعة دي محسوبة على الوزن — اكتب الوزن'; return; }
      if (d.error) { out.innerHTML = '<span style="color:#A62B2B">' + APP.esc(d.error) + '</span>'; return; }
      let txt = '<b>الجرعة: ' + d.mg + ' مجم</b>';
      if (d.amount != null) txt += ' ≈ <b>' + d.amount + ' ' + d.unitLabel + '</b>';
      txt += ' — ' + d.times + ' مرة يوميًا';
      if (d.perDay) txt += ' (إجمالي اليوم ' + d.perDay + ' مجم)';
      out.innerHTML = txt + '<div class="side-note" style="margin-top:6px">' + APP.esc(rule.note || '') + (rule.source ? ' · المصدر: ' + APP.esc(rule.source) : '') + '</div>';
    };
    box.querySelector('#dg_calc').onclick = run;
    box.querySelector('#dg_w').focus();
  }

  APP.PAGES.drug = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>دليل الأدوية — المادة الفعالة والتحذيرات والجرعات</h2></div>
        <div class="card2" style="margin-bottom:12px">
          <div class="f" style="margin:0">
            <input id="dg_q" placeholder="اكتب اسم الصنف أو المادة الفعالة…" style="flex:1;min-width:220px">
            <button class="btn" id="dg_go">بحث</button>
          </div>
          <div class="side-note" id="dg_hint" style="margin-top:6px">لو الاسم مادة فعالة اكتبها بالإنجليزي (paracetamol) وهات التحذيرات والجرعة.</div>
        </div>
        <div id="dg_dose" style="display:none;margin-bottom:12px"></div>
        <div id="dg_info" style="display:none;margin-bottom:12px"></div>
        <div id="dg_list"></div>`;

      const q = host.querySelector('#dg_q'), list = host.querySelector('#dg_list');
      const search = async () => {
        const term = (q.value || '').trim();
        if (!term) { list.innerHTML = '<div class="empty">اكتب اسم الصنف</div>'; return; }
        const items = (typeof S !== 'undefined' && S.items) ? S.items : [];
        const nq = typeof norm === 'function' ? norm(term) : term.toLowerCase();
        const hits = items.filter(it => (it._n || '').includes(nq) || String(it.c) === term).slice(0, 25);
        if (!hits.length) {
          try {
            const r = await APP.rpc('pos_ingredient_lookup', { p_token: APP.auth().token, p_ing: term });
            if (r && r.ok) {
              infoPanel(host, { found: true, ingredient: r.ingredient, contraindications: r.contraindications,
                interactions: r.interactions, dosing: r.dosing, alternatives: r.alternatives,
                source_name: r.source_name, source_url: r.source_url });
              list.innerHTML = '';
              return;
            }
          } catch (e) {}
          list.innerHTML = '<div class="empty">مفيش نتيجة</div>';
          return;
        }
        let info = {};
        try {
          const r = await APP.rpc('pos_items_info', { p_token: APP.auth().token, p_codes: hits.map(h => String(h.c)) });
          (r.items || []).forEach(x => info[x.code] = x);
        } catch (e) {}
        list.innerHTML = APP.table(['الصنف', 'المادة الفعالة', 'تحذيرات', 'جرعة', ''],
          hits.map(h => {
            const i = info[String(h.c)];
            return `<tr>
              <td>${APP.esc(h.n)}<div class="muted">#${APP.esc(h.c)} · ${APP.money(h.p)} ج</div></td>
              <td>${i ? APP.esc(i.ingredient || '—') : '<span class="muted">—</span>'}</td>
              <td class="n">${i && i.has_warn ? '<span class="chip bad">آه</span>' : '<span class="muted">—</span>'}</td>
              <td class="n">${i && i.has_dose ? '<span class="chip ok">آه</span>' : '<span class="muted">—</span>'}</td>
              <td class="n"><button class="btn sm ghost" data-i="${APP.esc(h.c)}">تفاصيل</button>
                <button class="btn sm gold" data-dose="${APP.esc(h.c)}" data-name="${APP.esc(h.n)}">جرعة</button></td></tr>`;
          }).join(''));
        list.querySelectorAll('[data-i]').forEach(b => b.onclick = () => showItem(host, b.dataset.i));
        list.querySelectorAll('[data-dose]').forEach(b => b.onclick = () => dosePanel(host, b.dataset.dose, b.dataset.name));
      };
      host.querySelector('#dg_go').onclick = search;
      q.onkeydown = e => { if (e.key === 'Enter') search(); };
      q.focus();
    },
    refresh() { }
  };

  window.posShowItemInfo = function (code) {
    const host = APP.$('page-drug');
    if (host) {
      const b = [...document.querySelectorAll('#nav button')].find(x => x.dataset.page === 'drug');
      if (b) b.click();
      setTimeout(() => showItem(host, code), 300);
    }
  };
})();

/* ---------- settings ---------- */
(function () {
  APP.PAGES.settings = {
    build(host) {
      host.innerHTML = `
        <div class="ph"><h2>الإعدادات والنسخ الاحتياطي</h2></div>
        <div class="grid2">
          <div class="card2">
            <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">تصدير كل البيانات</h2>
            <div class="side-note" style="margin-bottom:10px">ملف JSON واحد فيه الفواتير والمشتريات والمخزون والعملاء والموردين والخزينة والمرتجعات والتقفيلات.</div>
            <button class="btn" id="st_exp">تنزيل نسخة كاملة</button>
            <span class="msg" id="st_expmsg"></span>
          </div>
          <div class="card2">
            <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">استيراد نسخة</h2>
            <div class="side-note" style="margin-bottom:10px">بيستبدل كل البيانات الحالية بالملف اللي تختاره. خد نسخة الأول.</div>
            <input type="file" id="st_file" accept="application/json" style="font-size:12px">
            <div style="margin-top:8px"><button class="btn bad" id="st_imp">استيراد واستبدال</button></div>
            <div class="msg" id="st_impmsg"></div>
          </div>
        </div>
        <div class="card2" style="margin-top:12px">
          <h2 style="font-size:13px;margin:0 0 8px;color:#12305A">فين البيانات</h2>
          <div class="side-note">كل الفواتير والمشتريات والمخزون والعملاء والموردين والخزينة والمرتجعات والتقفيلات محفوظة في قاعدة بيانات Supabase على السيرفر، مش في المتصفح. المتصفح بيحفظ بس جلسة الدخول. أي جهاز تاني بيدخل بنفس الحساب بيشوف نفس الأرقام.</div>
          <div class="side-note" id="st_store" style="margin-top:8px"></div>
        </div>`;

      host.querySelector('#st_store').textContent = APP.storageOk()
        ? 'التخزين المحلي شغال على المتصفح ده (الجلسة بس).'
        : 'تحذير: التخزين المحلي مش شغال على المتصفح ده — الجلسة مش هتتفتكر.';

      host.querySelector('#st_exp').onclick = async () => {
        const msg = host.querySelector('#st_expmsg');
        msg.className = 'msg'; msg.textContent = 'بيجمع…';
        try {
          const r = await APP.rpc('pos_export_all', { p_token: APP.auth().token });
          if (!r || !r.ok) { msg.textContent = 'مقدرناش نصدّر'; return; }
          const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'elnasr-medical-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          msg.className = 'msg ok';
          msg.textContent = 'اتنزلت — ' + (r.sales || []).length + ' فاتورة، ' + (r.purchases || []).length + ' مشتريات، ' + (r.stock || []).length + ' صنف';
        } catch (e) { msg.className = 'msg'; msg.textContent = 'مفيش اتصال'; }
      };

      host.querySelector('#st_imp').onclick = async () => {
        const msg = host.querySelector('#st_impmsg');
        const f = host.querySelector('#st_file').files[0];
        if (!f) { msg.className = 'msg'; msg.textContent = 'اختار ملف الأول'; return; }
        if (!confirm('ده هيستبدل كل البيانات الحالية بالملف. تكمل؟')) return;
        msg.className = 'msg'; msg.textContent = 'بيستورد…';
        try {
          const text = await f.text();
          const data = JSON.parse(text);
          const r = await APP.rpc('pos_import_all', { p_token: APP.auth().token, p_data: data });
          if (r && r.ok) {
            msg.className = 'msg ok';
            msg.textContent = 'اتستورد — ' + r.sales + ' فاتورة، ' + r.purchases + ' مشتريات، ' + r.stock + ' صنف، ' + r.customers + ' عميل';
            if (window.toast) window.toast('تم استيراد النسخة');
          } else { msg.className = 'msg'; msg.textContent = r && r.error === 'admin' ? 'لازم حساب مدير' : 'الملف مش مقبول'; }
        } catch (e) { msg.className = 'msg'; msg.textContent = 'الملف مش صالح'; }
      };
    },
    refresh() { }
  };
})();

/* ---------- reports ---------- */
(function () {
  async function load(host) {
    try {
      const r = await APP.rpc('pos_day_report', { p_token: APP.auth().token });
      host.querySelector('#rp_sales').textContent = APP.money(r.sales_total) + ' ج';
      host.querySelector('#rp_count').textContent = r.sales_count;
      host.querySelector('#rp_cash').textContent = APP.money(r.cash) + ' ج';
      host.querySelector('#rp_credit').textContent = APP.money(r.credit) + ' ج';
      host.querySelector('#rp_deliv').textContent = APP.money(r.delivery) + ' ج';
      host.querySelector('#rp_out').textContent = r.delivery_out;
      host.querySelector('#rp_ret').textContent = APP.money(r.returns_total) + ' ج';
      host.querySelector('#rp_pur').textContent = APP.money(r.purchases_total) + ' ج';
      host.querySelector('#rp_exp').textContent = APP.money(r.expenses) + ' ج';
      host.querySelector('#rp_in').textContent = APP.money(r.cash_in) + ' ج';
      host.querySelector('#rp_outm').textContent = APP.money(r.cash_out) + ' ج';
      host.querySelector('#rp_stock').textContent = r.stock_items;
      const rows = (r.top || []).map(t => `<tr><td>${APP.esc(t.name)}</td><td class="n">${t.qty}</td><td class="n">${APP.money(t.total)}</td></tr>`).join('');
      host.querySelector('#rp_top').innerHTML = APP.table(['الصنف', 'الكمية', 'القيمة'], rows);
      const sh = await APP.rpc('pos_list_shortages', { p_token: APP.auth().token });
      const srows = (sh.items || []).map(x => `<tr><td>${APP.esc(x.name)}<div class="muted">${APP.esc(x.code)}</div></td>
        <td class="n"><span class="chip ${x.qty <= 0 ? 'bad' : 'gold'}">${x.qty}</span></td>
        <td class="n">${x.expiry || '—'}</td></tr>`).join('');
      host.querySelector('#rp_short').innerHTML = APP.table(['الصنف', 'الرصيد', 'الصلاحية'], srows);
    } catch (e) { host.querySelector('#rp_top').innerHTML = '<div class="empty">مفيش اتصال</div>'; }
  }

  APP.PAGES.reports = {
    build(host) {
      host.innerHTML = `<div class="ph"><h2>تقرير اليوم</h2></div>
        <div class="kpi">
          <div class="k g"><span>مبيعات النهاردة</span><b id="rp_sales">—</b></div>
          <div class="k"><span>عدد الفواتير</span><b id="rp_count">—</b></div>
          <div class="k"><span>نقدي</span><b id="rp_cash">—</b></div>
          <div class="k"><span>آجل</span><b id="rp_credit">—</b></div>
        </div>
        <div class="kpi">
          <div class="k y"><span>توصيل</span><b id="rp_deliv">—</b></div>
          <div class="k y"><span>توصيلات خارج</span><b id="rp_out">—</b></div>
          <div class="k r"><span>مرتجعات</span><b id="rp_ret">—</b></div>
          <div class="k r"><span>مشتريات</span><b id="rp_pur">—</b></div>
        </div>
        <div class="kpi">
          <div class="k r"><span>مصروفات</span><b id="rp_exp">—</b></div>
          <div class="k g"><span>داخل الخزينة</span><b id="rp_in">—</b></div>
          <div class="k r"><span>خارج الخزينة</span><b id="rp_outm">—</b></div>
          <div class="k"><span>أصناف في المخزن</span><b id="rp_stock">—</b></div>
        </div>
        <div class="ph"><h2>أعلى الأصناف مبيعًا النهاردة</h2></div>
        <div id="rp_top"></div>
        <div class="ph" style="margin-top:14px"><h2>متابعة النواقص</h2><div class="spacer"></div><span class="side-note">أصناف رصيدها 5 أو أقل</span></div>
        <div id="rp_short"></div>`;
      load(host);
    },
    refresh() { }
  };
})();
