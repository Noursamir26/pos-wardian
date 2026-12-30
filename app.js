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

  const DOSE_BANDS = {"chlorpheniramine": {"bands": [{"min_age": 12, "max_age": 24, "mg": 1, "per_day": 2}, {"min_age": 24, "max_age": 72, "mg": 1, "per_day": 4}, {"min_age": 72, "max_age": 144, "mg": 2, "per_day": 4}, {"min_age": 144, "max_age": null, "mg": 4, "per_day": 4}], "note": "١–٢ سنة: ١ مجم مرتين · ٢–٦ سنين: ١ مجم كل ٤–٦ ساعات (٦ مجم/يوم) · ٦–١٢ سنة: ٢ مجم كل ٤–٦ ساعات (١٢ مجم/يوم) · ١٢ سنة وأكثر: ٤ مجم كل ٤–٦ ساعات (٢٤ مجم/يوم).", "source": "openFDA drug label — chlorpheniramine (children directions)", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=02fbe8b3-49e2-8712-e063-6294a90add50", "unit": "mg"}, "loratadine": {"bands": [{"min_age": 24, "max_age": 72, "mg": 5, "per_day": 1}, {"min_age": 72, "max_age": null, "mg": 10, "per_day": 1}], "note": "٢–٥ سنين: ٥ مجم مرة يوميًا · ٦ سنين وأكثر: ١٠ مجم مرة يوميًا.", "source": "openFDA drug label — DYE-FREE CHILDRENS LORATADINE", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=01d6de60-58b0-453f-a0be-95146ce29ea3", "unit": "mg"}, "fexofenadine": {"bands": [{"min_age": 72, "max_age": 144, "mg": 30, "per_day": 2}, {"min_age": 144, "max_age": null, "mg": 60, "per_day": 2}], "note": "٦–١١ سنة: ٣٠ مجم كل ١٢ ساعة · ١٢ سنة وأكثر: ٦٠ مجم كل ١٢ ساعة (١٨٠ مجم/يوم كحد أقصى للكبار).", "source": "openFDA drug label — Childrens Allegra Allergy", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=06115cea-5a44-409d-85ed-bb71743491c1", "unit": "mg"}, "desloratadine": {"bands": [{"min_age": 12, "max_age": 72, "mg": 1.25, "per_day": 1}, {"min_age": 72, "max_age": 144, "mg": 2.5, "per_day": 1}, {"min_age": 144, "max_age": null, "mg": 5, "per_day": 1}], "note": "١٢ شهر–٥ سنين: ١٫٢٥ مجم · ٦–١١ سنة: ٢٫٥ مجم · ١٢ سنة وأكثر: ٥ مجم، مرة يوميًا.", "source": "openFDA drug label — Desloratadine Oral Solution", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=41d5e0d4-6188-847b-e063-6294a90a2e2f", "unit": "mg"}, "diphenhydramine": {"bands": [{"min_age": 72, "max_age": 144, "mg": 25, "per_day": 4}, {"min_age": 144, "max_age": null, "mg": 50, "per_day": 4}], "note": "٦–١١ سنة: ٢٥ مجم كل ٤–٦ ساعات · ١٢ سنة وأكثر: ٥٠ مجم كل ٤–٦ ساعات، بحد أقصى ٦ جرعات/يوم. ممنوع أقل من ٦ سنين.", "source": "openFDA drug label — DIPHENHYDRAMINE HYDROCHLORIDE", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0203d919-dc1f-cca0-e063-6394a90aa1aa", "unit": "mg"}, "folic acid": {"bands": [{"min_age": 0, "max_age": 48, "mg": 0.3, "per_day": 1}, {"min_age": 48, "max_age": null, "mg": 0.4, "per_day": 1}], "note": "الأطفال أقل من ٤ سنين: ٠٫٣ مجم/يوم · ٤ سنين وأكثر: ٠٫٤ مجم/يوم · الحمل والرضاعة: ٠٫٨ مجم/يوم.", "source": "openFDA drug label — Folic Acid", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=03b0aee4-804a-de63-e063-6394a90a6635", "unit": "mg"}, "salbutamol": {"bands": [{"min_age": 72, "max_age": 144, "mg": 2, "per_day": 3}, {"min_age": 144, "max_age": null, "mg": 4, "per_day": 3}], "note": "فمويًا: ٦–١٢ سنة ٢ مجم ٣–٤ مرات/يوم · أكثر من ١٢ سنة ٢–٤ مجم ٣–٤ مرات/يوم. البخاخة: بخة إلى بختين عند الحاجة.", "source": "openFDA drug label — Albuterol (oral tablets)", "url": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=230d66fc-f62c-42a6-adb3-0a0f879c8ad4", "unit": "mg"}, "ambroxol": {"bands": [{"min_age": 0, "max_age": 24, "mg": 7.5, "per_day": 2}, {"min_age": 24, "max_age": 72, "mg": 7.5, "per_day": 3}, {"min_age": 72, "max_age": 144, "mg": 15, "per_day": 3}, {"min_age": 144, "max_age": null, "mg": 30, "per_day": 3}], "note": "أقل من سنتين: ٧٫٥ مجم مرتين · ٢–٥ سنين: ٧٫٥ مجم ٣ مرات · ٦–١٢ سنة: ١٥ مجم ٢–٣ مرات · ١٢ سنة وأكثر: ٣٠ مجم ٣ مرات ثم ٣٠ مجم مرتين.", "source": "German Fachinformation — Ambroxol-ratiopharm Hustensaft 15 mg/5 ml", "url": "https://www.ratiopharm.de/assets/products/de/label/Ambroxol-ratiopharm%20Hustensaft%20-%208.pdf?pzn=563105", "unit": "mg"}, "bromhexine": {"bands": [{"min_age": 60, "max_age": 120, "mg": 4, "per_day": 3}, {"min_age": 120, "max_age": null, "mg": 8, "per_day": 3}], "note": "٥–١٠ سنين: ٤–٨ مجم ٣ مرات · أكثر من ١٠ سنين: ٤–١٦ مجم ٣ مرات. ممنوع أقل من سنتين وغير مناسب أقل من ٥ سنين.", "source": "Dutch SmPC (CBG-MEB) — Bisolvon 8 mg tablets (bromhexine)", "url": "https://db.cbg-meb.nl/smpc/h09246_smpc.pdf", "unit": "mg"}, "guaifenesin": {"bands": [{"min_age": 72, "max_age": 144, "mg": 200, "per_day": 4}], "note": "٦–١٢ سنة: ١٠ مل شراب ٤ مرات يوميًا (٢٠٠ مجم للجرعة، ٤٠٠ مجم/يوم كحد أقصى). ممنوع أقل من ٦ سنين.", "source": "UK SmPC (emc) — Benylin Children's Chesty Coughs (guaifenesin 100 mg/5 ml)", "url": "https://www.medicines.org.uk/emc/product/1479/smpc", "unit": "mg"}, "nystatin": {"bands": [{"min_age": 0, "max_age": null, "mg": 100000, "per_day": 4}], "note": "الرضع والأطفال: ١ مل (١٠٠٠٠٠ وحدة) ٤ مرات يوميًا في الفم. الوقاية للمواليد: ١ مل مرة يوميًا.", "source": "UK SmPC (emc) — Nystan Oral Suspension (nystatin 100,000 units/ml)", "url": "https://www.medicines.org.uk/emc/product/408/smpc", "unit": "units"}, "miconazole": {"bands": [{"min_age": 4, "max_age": 24, "mg": 1.25, "per_day": 4}, {"min_age": 24, "max_age": null, "mg": 2.5, "per_day": 4}], "note": "جل فموي: ٤–٢٤ شهر ١٫٢٥ مل ٤ مرات يوميًا بعد الأكل · سنتين وأكثر ٢٫٥ مل ٤ مرات يوميًا.", "source": "UK SmPC (emc) — Daktarin Oral Gel (miconazole)", "url": "https://www.medicines.org.uk/emc/product/14746/smpc", "unit": "ml"}, "cholecalciferol": {"bands": [{"min_age": 0, "max_age": null, "mg": 800, "per_day": 1}], "note": "٨٠٠ وحدة مرة يوميًا، وبحد أقصى ٤٠٠٠ وحدة/يوم. الوقاية للأطفال ٤٠٠ وحدة/يوم من عمر يوم.", "source": "UK SmPC (emc) — Fultium-D3 800IU capsules", "url": "https://www.medicines.org.uk/emc/product/2813/smpc", "unit": "iu"}, "omeprazole": {"bands": [{"min_age": 12, "max_age": 24, "mg": 10, "per_day": 1}, {"min_age": 24, "max_age": null, "mg": 20, "per_day": 1}], "note": "من سنة و١٠ كجم: ١٠ مجم مرة يوميًا (وتزاد إلى ٢٠). من سنتين وأكثر من ٢٠ كجم: ٢٠ مجم مرة يوميًا (وتزاد إلى ٤٠).", "source": "UK SmPC (emc) — Omeprazole 10mg Capsules", "url": "https://www.medicines.org.uk/emc/product/4896/smpc", "unit": "mg"}};
  const DOSE_ALIAS = {"acetylcysteine+vitamin c+quercetin+zinc+vitamin d3": ["zinc"], "acetylsalicylic acid+caffeine+codeine+paracetamol(acetaminophen)+phenobarbitone": ["paracetamol"], "acetylsalicylic acid+caffeine+paracetamol(acetaminophen)": ["paracetamol"], "acyclovir": ["acyclovir"], "alcohol 70%+zinc sulfate+salicylic acid+vitamin e+chamomile extract+glycerin": ["zinc"], "allopurinol": ["allopurinol"], "allopurinol+benzbromarone": ["allopurinol"], "alogliptin+metformin": ["metformin"], "alogliptin+pioglitazone": ["pioglitazone"], "aluminium acetate+lidocaine+prednisolone+ruscus extract+zinc oxide": ["prednisolone"], "aluminium hydroxide+famotidine+magnesium hydroxide": ["famotidine"], "aluminium hydroxide+magnesium hydroxide+simethicone": ["simethicone"], "alverine citrate+simethicone": ["simethicone"], "ambroxol+doxycycline": ["doxycycline"], "amiloride+atenolol+hydrochlorothiazide": ["hydrochlorothiazide"], "amiloride+hydrochlorothiazide": ["hydrochlorothiazide"], "amlodipine": ["amlodipine"], "amlodipine + perindopril": ["amlodipine"], "amlodipine 10mg+valsartan 160mg+hydrochlorothiazide": ["hydrochlorothiazide"], "amlodipine+atorvastatin": ["amlodipine", "atorvastatin"], "amlodipine+benazepril": ["amlodipine"], "amlodipine+hydrochlorothiazide+valsartan": ["amlodipine", "hydrochlorothiazide", "valsartan"], "amlodipine+indapamide+perindopril": ["amlodipine"], "amlodipine+olmesartan": ["amlodipine", "olmesartan"], "amlodipine+olmesartan+hydrochlorothiazide": ["amlodipine", "hydrochlorothiazide", "olmesartan"], "amlodipine+perindopril": ["amlodipine"], "amlodipine+valsartan": ["amlodipine", "valsartan"], "amlodipine+valsartan+hydrochlorothiazide": ["amlodipine", "hydrochlorothiazide", "valsartan"], "amoxicillin": ["amoxicillin"], "amoxicillin+clavulanic acid": ["amoxicillin", "clavulanic acid"], "amoxicillin+clavulinic acid": ["amoxicillin+clavulanic acid"], "amoxicillin+dicloxacillin": ["amoxicillin"], "amoxicillin+flucloxacillin": ["amoxicillin"], "ampicillin": ["ampicillin"], "ampicillin+cloxacillin": ["ampicillin"], "ampicillin+dicloxacillin": ["ampicillin"], "ampicillin+flucloxacillin": ["ampicillin"], "ampicillin+sulbactam": ["ampicillin"], "atorvastatin": ["atorvastatin"], "atorvastatin+ezetimibe": ["atorvastatin", "ezetimibe"], "azithromycin": ["azithromycin"], "azithromycin+dexamethasone": ["azithromycin", "dexamethasone"], "bempedoic acid+ezetimibe": ["ezetimibe"], "benazepril+hydrochlorothiazide": ["hydrochlorothiazide"], "benzoyl peroxide+erythromycin": ["erythromycin"], "beta glucan+zinc": ["zinc"], "betamethasone+clioquinol+gentamicin+tolnaftate": ["gentamicin"], "betamethasone+clotrimazole+gentamicin": ["gentamicin"], "betamethasone+gentamicin": ["gentamicin"], "biotin+choline+folic acid+inositol+iron+paba+vitamin(b1+b2+b3+b5+b6+b12+c)": ["iron"], "biotin+copper+folic acid+selenium+vitamin a+vitamin b1+vitamin b12+vitamin b6+vitamin c+vitamin d+vitamin e+zinc": ["zinc"], "biotin+mixed bioflvonoids+selenium+molybdenum+vitamin(a+c+e)+zinc": ["zinc"], "biotin+selenium+iron+copper+zinc+pantothenic acid+vit. b complex": ["iron", "zinc"], "biotin+vitamin d+vitamin e+zinc+selenium": ["zinc"], "bismuth subcitrate potassium+metronidazole+tetracycline": ["metronidazole"], "bisoprolol fumarate": ["bisoprolol"], "bisoprolol fumarate+amlodipine": ["amlodipine", "bisoprolol"], "bisoprolol fumarate+hydrochlorothiazide": ["bisoprolol", "hydrochlorothiazide"], "bisoprolol+perindopril": ["bisoprolol"], "brompheniramine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "ca+mg+vit d3+zinc": ["zinc"], "caffeine+chlorpheniramine+ibuprofen+phenylpropanolamine": ["ibuprofen"], "caffeine+chlorpheniramine+paracetamol(acetaminophen)+phenylpropanolamine": ["paracetamol"], "caffeine+chlorpheniramine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "caffeine+chlorpheniramine+paracetamol(acetaminophen)+vitamin c": ["paracetamol"], "caffeine+domperidone+ergotamine tartarate+paracetamol(acetaminophen)": ["domperidone", "paracetamol"], "caffeine+doxylamine succinate+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "caffeine+drotaverine+paracetamol(acetaminophen)": ["paracetamol"], "caffeine+ergotamine+metoclopramide+paracetamol(acetaminophen)": ["metoclopramide", "paracetamol"], "caffeine+paracetamol(acetaminophen)": ["paracetamol"], "caffeine+paracetamol(acetaminophen)+phenylephrine hydrochloride": ["paracetamol"], "caffeine+paracetamol(acetaminophen)+phenylephrine+ascorbic acid": ["paracetamol"], "caffeine+paracetamol(acetaminophen)+phenylephrine+terpine hydrate+vitamin c": ["paracetamol"], "caffeine+paracetamol(acetaminophen)+propyphenazone": ["paracetamol"], "calcium carbonate+famotidine+magnesium hydroxide": ["famotidine"], "calcium carbonate+magnesium carbonate+simethicone": ["simethicone"], "calcium carbonate+magnesium carbonate+vitamin d3+zinc": ["zinc"], "calcium carbonate+magnesium+vitamin d3+zinc": ["zinc"], "calcium carbonate+simethicone": ["simethicone"], "calcium carbonate+vitamin c+vitamin d3+iron+folic acid+zinc": ["iron", "zinc"], "calcium dobesilate+dexamethasone+lidocaine": ["dexamethasone"], "calcium pantothenate+folic acid+magnesium +manganese +nicotinamide+vitamin(a+b1+b2+b6+c+d3+e)+zinc": ["zinc"], "calcium pantothenate+nicotinamide+vitamin b1+vitamin b2+vitamin b6+iron": ["iron"], "calcium+magnesium+glucosamine+chondroitin+ginger+vitamin (d3+c)+zinc+copper+manganese+selenium": ["zinc"], "calcium+magnesium+vitamin d3+zinc": ["zinc"], "calcium+magnesium+vitamin d3+zinc+copper": ["zinc"], "calcium+magnesium+vitamin d3+zinc+copper+manganese+selenium+boron": ["zinc"], "calcium+magnesium+vitamin d3+zinc+selenium+manganese+copper+boron": ["zinc"], "calcium+magnesium+vitamind3+zinc+manganese+copper": ["zinc"], "calcium+magnesium+vitamins(b6+b12+c+d3+k)+omega 3+zinc": ["zinc"], "calcium+magnesium+zinc": ["zinc"], "calcium+magnesium+zinc+boron+vitamin d3+manganese+copper+selenium": ["zinc"], "calcium+magnesium+zinc+vitamin d3": ["zinc"], "calcium+magnesum+vitamin d3+zinc": ["zinc"], "calcium+vit d+magnesium+zinc": ["zinc"], "calcium+vit d3+mg+zinc+k2": ["zinc"], "calcium+vitamin d3+magnesium+zinc": ["zinc"], "calcium+vitamin d3+magnesium+zinc+boron+manganese+copper+selenium": ["zinc"], "calcium+vitamin k2+vitamin d3+zinc+selenium+boron+copper+manganese+magnesium": ["zinc"], "camphor+ketoprofen+menthol": ["ketoprofen"], "candesartan cilexetil+hydrochlorothiazide": ["hydrochlorothiazide"], "captopril+hydrochlorothiazide": ["hydrochlorothiazide"], "carawy+copper+fennel+ferrous+yeast+zinc": ["zinc"], "carbamazepine": ["carbamazepine"], "carbinoxamine+dextromethorphan+pseudoephedrine": ["dextromethorphan", "pseudoephedrine"], "carbinoxamine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "carbinoxamine+pseudoephedrine": ["pseudoephedrine"], "carbonyl iron+folic acid+zinc sulphate": ["zinc"], "carisoprodol+paracetamol(acetaminophen)": ["paracetamol"], "carvedilol+hydrochlorothiazide": ["hydrochlorothiazide"], "cefaclor": ["cefaclor"], "cefadroxil": ["cefadroxil"], "cefadroxil monohydrate": ["cefadroxil"], "cefalexin": ["cefalexin"], "cefazolin": ["cefazolin"], "cefdinir": ["cefdinir"], "cefepime": ["cefepime"], "cefixime": ["cefixime"], "cefotaxime": ["cefotaxime"], "cefpodoxime": ["cefpodoxime"], "cefprozil": ["cefprozil"], "ceftriaxone": ["ceftriaxone"], "cefuroxime": ["cefuroxime"], "cephradine": ["cephradine"], "cetirizine": ["cetirizine"], "cetirizine+paracetamol(acetaminophen)+pseudoephedrine": ["cetirizine", "paracetamol", "pseudoephedrine"], "cetirizine+pseudoephedrine": ["cetirizine", "pseudoephedrine"], "chicory inulin+lactobacillus+zinc": ["zinc"], "chloramphenicol+dexamethasone": ["dexamethasone"], "chloramphenicol+dexamethasone+tetryzoline": ["dexamethasone"], "chloramphenicol+prednisolone": ["prednisolone"], "chlorhexidine+dexamethasone+nandrolone": ["dexamethasone"], "chlorpheniramine+dexamethasone": ["dexamethasone"], "chlorpheniramine+dextromethorphan": ["dextromethorphan"], "chlorpheniramine+dextromethorphan+ephedrine+guaifenesin": ["dextromethorphan"], "chlorpheniramine+dextromethorphan+guaifenesin+phenylephrine": ["dextromethorphan"], "chlorpheniramine+dextromethorphan+guaifenesin+pseudoephedrine": ["dextromethorphan", "pseudoephedrine"], "chlorpheniramine+dextromethorphan+paracetamol(acetaminophen)+phenylephrine": ["dextromethorphan", "paracetamol"], "chlorpheniramine+dextromethorphan+paracetamol(acetaminophen)+pseudoephedrine": ["dextromethorphan", "paracetamol", "pseudoephedrine"], "chlorpheniramine+dextromethorphan+phenylephrine": ["dextromethorphan"], "chlorpheniramine+ibuprofen+pseudoephedrine": ["ibuprofen", "pseudoephedrine"], "chlorpheniramine+naphazoline+zinc sulphate": ["zinc"], "chlorpheniramine+paracetamol(acetaminophen)+phenylephrine": ["paracetamol"], "chlorpheniramine+paracetamol(acetaminophen)+phenylpropanolamine": ["paracetamol"], "chlorpheniramine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "chlorpheniramine+paracetamol+caffeine+vitamin c": ["paracetamol"], "chlorpheniramine+propyphenazone+pseudoephedrine": ["pseudoephedrine"], "chlorpheniramine+pseudoephedrine": ["pseudoephedrine"], "chlorzoxazone+diclofenac potassium": ["diclofenac potassium"], "chlorzoxazone+ibuprofen": ["ibuprofen"], "chlorzoxazone+ketoprofen": ["ketoprofen"], "chlorzoxazone+paracetamol(acetaminophen)": ["paracetamol"], "cinchocaine+dexamethasone+framycetin+gramicidin": ["dexamethasone"], "cinnarizine+domperidone": ["domperidone"], "ciprofloxacin": ["ciprofloxacin"], "ciprofloxacin+dexamethasone": ["ciprofloxacin", "dexamethasone"], "ciprofloxacin+hydrocortisone": ["ciprofloxacin"], "ciprofloxacin+metronidazole": ["ciprofloxacin", "metronidazole"], "ciprofloxacin+tinidazole": ["ciprofloxacin"], "citicoline+omega 3+ginko biloba+l carnitine+vit.d+selenium+zinc+vit.e": ["zinc"], "clacium+vitamin c+vitamin d+mg+zinc": ["zinc"], "clarithromycin": ["clarithromycin"], "clarithromycin+omeprazole+tinidazole": ["clarithromycin", "omeprazole"], "clopidogrel": ["clopidogrel"], "clopidogrel+acetylsalicylic acid": ["clopidogrel"], "cod liver oil+vitamin e+selenium+zinc+lecithin": ["zinc"], "collagen peptides type ii+glucosamine sulfate+chondroitin+vit c+vit e+vit d+vit b12+folic acid+zinc+manganese+selenium+copper+ginger": ["zinc"], "copper sulphate+folic acid+iron+manganese sulphate+vitamin b12+vitamin c": ["iron"], "copper+selenium+zinc+vitamin e+vitamin c+l-cysteine+l-methionine+l-arginine": ["zinc"], "cyanocobalamine+iron+zinc": ["iron", "zinc"], "d-aspartic acid+coenzyme q10+zinc": ["zinc"], "dantrolene+paracetamol(acetaminophen)": ["paracetamol"], "dapagliflozin+metformin": ["metformin"], "desloratadine+pseudoephedrine": ["pseudoephedrine"], "dexamethasone": ["dexamethasone"], "dexamethasone sodium phosphate": ["dexamethasone"], "dexamethasone+clotrimazole": ["dexamethasone"], "dexamethasone+gentamicin": ["dexamethasone", "gentamicin"], "dexamethasone+hydroxyethyl salicylate+salicylamide": ["dexamethasone"], "dexamethasone+moxifloxacin": ["dexamethasone", "moxifloxacin"], "dexamethasone+neomycin sulphate+polymyxin b sulphate": ["dexamethasone"], "dexamethasone+netilmicin": ["dexamethasone"], "dexamethasone+ofloxacin": ["dexamethasone"], "dexamethasone+panthenol": ["dexamethasone"], "dexamethasone+tobramycin": ["dexamethasone"], "dextromethorphan": ["dextromethorphan"], "dextromethorphan hydrobromide+doxylamine succinate+paracetamol(acetaminophen)": ["paracetamol"], "dextromethorphan+diphenhydramine+ephedrine+guaifenesin": ["dextromethorphan"], "dextromethorphan+diphenhydramine+paracetamol(acetaminophen)+pseudoephedrine": ["dextromethorphan", "paracetamol", "pseudoephedrine"], "dextromethorphan+guaifenesin": ["dextromethorphan"], "dextromethorphan+guaifenesin+paracetamol(acetaminophen)+pseudoephedrine": ["dextromethorphan", "paracetamol", "pseudoephedrine"], "dextromethorphan+pseudoephedrine": ["dextromethorphan", "pseudoephedrine"], "diastase+papain+simethicone": ["simethicone"], "diclofenac potassium": ["diclofenac potassium"], "diclofenac potassium+methocarbamol": ["diclofenac potassium"], "diclofenac sodium": ["diclofenac sodium"], "diclofenac sodium+diflunisal": ["diclofenac sodium"], "diclofenac sodium+vitamin b1+vitamin b6+vitamin b12": ["diclofenac sodium"], "dicyclomine+papain+sanzyme 3500+simethicone+sodium dehydrocholate": ["simethicone"], "diflunisal+naproxen": ["naproxen"], "dihydroxyaluminum sodium carbonate+simethicone": ["simethicone"], "diiodohydroxyquinoline+metronidazole": ["metronidazole"], "dill seed oil+simethicone": ["simethicone"], "diloxanide furoate+mebeverine+metronidazole": ["metronidazole"], "diloxanide furoate+metronidazole": ["metronidazole"], "dimethicon+metoclopramide": ["metoclopramide"], "dimethicone+metoclopramide+vitamin b6": ["metoclopramide"], "diphenhydramine+dextromethorphan+ephedrine+guaifenesin": ["dextromethorphan"], "diphenhydramine+menthol+zinc acetate": ["zinc"], "diphenhydramine+naphazoline+zinc sulphate": ["zinc"], "diphenhydramine+paracetamol(acetaminophen)": ["paracetamol"], "diphenhydramine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "diphenhydramine+zinc acetate": ["zinc"], "domperidone": ["domperidone"], "doxycycline": ["doxycycline"], "echinacea dry extract+vitamin c+zinc": ["zinc"], "echinacea purpurea+vitamin c+zinc": ["zinc"], "empagliflozin": ["empagliflozin"], "empagliflozin+linagliptin": ["empagliflozin"], "empagliflozin+linagliptin+metformin": ["empagliflozin", "metformin"], "empagliflozin+metformin": ["empagliflozin", "metformin"], "enalapril+hydrochlorothiazide": ["hydrochlorothiazide"], "epicor+vitamin c+vitamin d+zinc": ["zinc"], "erythromycin": ["erythromycin"], "erythromycin+isotretinoin": ["erythromycin"], "erythromycin+tretinoin": ["erythromycin"], "erythromycin+trimethoprim": ["erythromycin", "trimethoprim"], "erythromycin+zinc acetate": ["erythromycin", "zinc"], "escitalopram": ["escitalopram"], "esomeprazole": ["esomeprazole"], "ezetimibe": ["ezetimibe"], "ezetimibe+rosuvastatin": ["ezetimibe", "rosuvastatin"], "ezetimibe+simvastatin": ["ezetimibe", "simvastatin"], "famotidine": ["famotidine"], "ferrous fumarate+zinc+copper+pyridoxine+folic acid+vitamin b12": ["zinc"], "ferrous sulfate+vitamin c+zinc sulfate": ["zinc"], "fexofenadine+pseudoephedrine": ["pseudoephedrine"], "fish oil dha+beta carotene+lutein+vitamin (b1 - b2 - b3 - b5- b6 - b12)+folic acid+biotin+vitamin c+vitamin d3+vitamin e+calcium+iodine+iron+selenium+zinc": ["iron", "zinc"], "fluconazole": ["fluconazole"], "folic acid+iron+calcium": ["iron"], "folic acid+iron+manganese+vitamin b12+vitamin c+zinc": ["iron", "zinc"], "folic acid+iron+vitamin c+vitamin b12+histidin": ["iron"], "folic acid+iron+zinc+copper+vitamin b12+vitamin b6": ["iron", "zinc"], "fortifled with iron +folic acid +copper +zinc": ["zinc"], "fosinopril+hydrochlorothiazide": ["hydrochlorothiazide"], "furosemide": ["furosemide"], "furosemide+potasium chloride": ["furosemide"], "furosemide+spironolactone": ["furosemide", "spironolactone"], "gaba+ashwagnda+camomile extract+st.john wort+mint leaves+brocly extract+vit.d+folic acid+vit.e+vit.d+selenium+zinc+biotin+magnesium": ["zinc"], "gabapentin": ["gabapentin"], "gelsemium extract+grindelia extract+niaouli essence+paracetamol(acetaminophen)": ["paracetamol"], "gentamicin": ["gentamicin"], "gentamicin+miconazole+mometasone": ["gentamicin"], "gentamicin+prednisolone": ["gentamicin", "prednisolone"], "gentamicin+zinc sulphate": ["gentamicin", "zinc"], "ginseng + royal jelly + bee pollen + omega-3 + l-arginine + wheat grem oil + vitamin b1 + vitamin b2 + vitamin b6 + vitamin b12 + vitamin c + vitamin d + manganese + zinc + copper": ["zinc"], "ginseng+wheat germ oil+evening primrose oil+yeast concentrate+vitamin c+zinc sulphate": ["zinc"], "glibenclamide(glyburide)+metformin": ["metformin"], "glimepiride": ["glimepiride"], "glimepiride+metformin": ["glimepiride", "metformin"], "glimepiride+pioglitazone": ["glimepiride", "pioglitazone"], "glipizide+metformin": ["metformin"], "glucosamine sulphate+curcumin+vitamin c+vitamin d3+vitamin e+silica+boron+selenium+molybdneum+zinc++": ["zinc"], "glucose (dextrose)+potassium citrate+sodium chloride+sodium citrate+zinc acetate": ["zinc"], "glutathione+selenium+silymarin+vitamin(a+b1+b2+b6+b12+c+e)+zinc": ["zinc"], "green tea+grape seeds+zinc": ["zinc"], "guaifenesin+oxomemazine+paracetamol(acetaminophen)": ["paracetamol"], "guaifenesin+oxomemazine+paracetamol(acetaminophen)+sodium benzoate": ["paracetamol"], "guaifenesin+paracetamol(acetaminophen)+phenylepherine": ["paracetamol"], "guaifenesin+paracetamol(acetaminophen)+vitamin c": ["paracetamol"], "guaifenesin+pseudoephedrine": ["pseudoephedrine"], "guaifenesin+pseudoephedrine+triprolidine": ["pseudoephedrine"], "halibut liver oil+folic acid+vitamin e+iron+melissa+zinc yeast+dried yeast+vitamin c": ["iron"], "high purified omega 3+coenzyme q10+selenium+zinc": ["zinc"], "hydrochlorothiazide": ["hydrochlorothiazide"], "hydrochlorothiazide+irbesartan": ["hydrochlorothiazide"], "hydrochlorothiazide+lisinopril": ["hydrochlorothiazide"], "hydrochlorothiazide+losartan": ["hydrochlorothiazide", "losartan"], "hydrochlorothiazide+moexipril": ["hydrochlorothiazide"], "hydrochlorothiazide+olmesartan": ["hydrochlorothiazide", "olmesartan"], "hydrochlorothiazide+ramipril": ["hydrochlorothiazide"], "hydrochlorothiazide+spironolactone": ["hydrochlorothiazide", "spironolactone"], "hydrochlorothiazide+telmisartan": ["hydrochlorothiazide"], "hydrochlorothiazide+valsartan": ["hydrochlorothiazide", "valsartan"], "hyoscine+dicyclomine+paracetamol": ["paracetamol"], "hyoscine+ketoprofen": ["ketoprofen"], "hyoscine+paracetamol(acetaminophen)": ["paracetamol"], "hyoscine-n-butyl bromide": ["hyoscine butylbromide"], "ibuprofen": ["ibuprofen"], "ibuprofen+methocarbamol": ["ibuprofen"], "ibuprofen+paracetamol": ["ibuprofen", "paracetamol"], "ibuprofen+paracetamol(acetaminophen)": ["ibuprofen", "paracetamol"], "ibuprofen+paracetamol+caffeine": ["ibuprofen", "paracetamol"], "ibuprofen+pseudoephedrine": ["ibuprofen", "pseudoephedrine"], "indapamide+amlodipine": ["amlodipine"], "iron": ["iron"], "iron 11mg/1ml+vit d 400iu/1ml+vit a 1167iu/1ml+vit b complex+vit c+zinc+6 essential vitamins and minerals": ["zinc"], "iron(ferrous fumarate)+vitamins (b12+folic acid+b6)": ["iron"], "iron+copper+magnesium+calcium+vitamin b12+vitamin e+vitamin b6": ["iron"], "iron+folic acid+vit c+vit b12": ["iron"], "iron+folic acid+vitamin b complex": ["iron"], "iron+folic acid+vitamin c+b6+b12": ["iron"], "iron+folic+vitamins+copper+manganese+betaine": ["iron"], "iron+lactoferrin": ["iron"], "iron+lactoferrin+folic acid+vit b12+vit 6+vit c+copper": ["iron"], "iron+nicotinamide+panthenol+vitamin b1+vitamin b2+vitamin b6+vitamin b12": ["iron"], "iron+vit.(c+b6+b12)+folic acid": ["iron"], "iron+vitamin b6+vitamin b12+folic acid+zinc+copper": ["iron", "zinc"], "iron+vitamin c": ["iron"], "iron+vitamin c+vitamin b6+folic acid+vitamin b12": ["iron"], "iron+vitamin c+vitamin b6+folic acid+vitamin b12+vit d3": ["iron"], "iron+vitamin c+vitamin b6+folic acid+vitamin b12+vitamin d": ["iron"], "iron+zinc vitamin d3+copper+vitamin a+b-complex+vitamin b1+vitamin b2+vitamin b3+vitamin b5+vitamin b6+vitamin b7+vitamin b9+vitamin b12+vitamin e+magnesium+manganese+chromium+selenium+vitamin c.": ["iron"], "iron+zinc+copper+folic acid+vitamin b complex": ["iron", "zinc"], "iron+zinc+copper+molybdenum+vitamin b1+vitamin b2+vitamin b6+vitamin b12+folic acid+biotin+vitamin c": ["iron", "zinc"], "iron+zinc+copper+molybdenum+vitamins(b1+b2+b3+b5+b6+b7+b8+b9+b12)+beta-carotene+vitamin c+vitamin e": ["iron", "zinc"], "iron+zinc+copper+vitamin(b6+b12)+folic acid": ["iron", "zinc"], "iron+zinc+lysine+minerals+vitamin b complex": ["iron", "zinc"], "iron+zinc+molybdneum+copper+vitamins(a-b1--b12-c-e)": ["iron", "zinc"], "iron+zinc+vitamin c+vitamin b+liposomal iron witn folic acid+vitamin c b3 6 12": ["iron", "zinc"], "iron+zinc+vitamin d3+copper+vitamin a+b-complex+vitamin b1+vitamin b2+vitamin b3+vitamin b5+vitamin b6+vitamin b7+vitamin b9+vitamin b12+vitamin e+magnesium+manganese+chromium+selenium+vitamin c.": ["iron", "zinc"], "ivay + n acetyl cystain + zinc": ["zinc"], "kaolin+pectin+sulfamethoxazole+trimethoprim": ["sulfamethoxazole", "trimethoprim"], "ketoprofen": ["ketoprofen"], "l-arginine+acetyl l-carnitine+upedicarinone (coenzyme q10)+lycopene+zinc": ["zinc"], "l-arginine+korean ginseng+damiana+maca+zinc": ["zinc"], "l-arginine+zinc+omega": ["zinc"], "l-carnitine l-tartrate+zinc": ["zinc"], "l-carnitine+l-arginine+vitamin b6+vitamin b12+vitamin d3+vitamin e+vitamin c+selenium+zinc+folic acid+co q10 enzyme": ["zinc"], "l-glutamine+l-taurine+thiamine+pyridoxine+zinc": ["zinc"], "l-lysine+b complex+iron+zink+omega 3": ["iron"], "lactoferrin + colostrum + vit.c + vit.e + zinc + selenium + milk protein": ["zinc"], "lactoferrin 100mg+iron+folic acid+vitamin d+zinc+b complex+vitamin c": ["iron", "zinc"], "lactoferrin+colostrum+vitamin e+vitamin c+zinc": ["zinc"], "lactoferrin+iron+vitamin b complex+folic acid+vitamin c+cocoa powder+chocolate flavor": ["iron"], "lactoferrin+vitamin c+vitamin d3+zinc+echinacea purpurea": ["zinc"], "lactoferrin+zinc+vit c": ["zinc"], "lactoferrin+zinc+vitamin c+vitamin d+vitamin b complex+folic acid+iron": ["iron", "zinc"], "levetiracetam": ["levetiracetam"], "levofloxacin": ["levofloxacin"], "linagliptin+metformin": ["metformin"], "linezolid": ["linezolid"], "loperamide+simethicone": ["simethicone"], "loratadine+paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "loratadine+pseudoephedrine": ["pseudoephedrine"], "losartan potassium": ["losartan"], "lutein+zeaxanthin+omega 3+beta-carotene+selenium+copper+vitamin c+vitamin e+zinc+riboflavin": ["zinc"], "lutein+zeaxanthin+vitamin c+vitamin e+zinc+copper": ["zinc"], "maca root exract+dong quai extract+damiana extract+muira puama extract+l-arginine+zinc": ["zinc"], "magnesium oxide+calcium carbonate+zinc sulphate": ["zinc"], "marine collagen+biotin+zinc+iron+grape seed extract+v b6+v c+l-methionine+v e+pantothenic acid+v b3+v b1+coenzyme q10+v b2+manganese+copper+folic acid+v b12 +": ["iron", "zinc"], "meloxicam": ["meloxicam"], "meropenem": ["meropenem"], "metformin": ["metformin"], "metformin hydrochloride": ["metformin"], "metformin hydrochloride+vildagliptin": ["metformin"], "metformin+empagliflozin+linagliptin": ["empagliflozin", "metformin"], "metformin+pioglitazone": ["metformin", "pioglitazone"], "metformin+sitagliptin": ["metformin", "sitagliptin"], "methionine+paracetamol(acetaminophen)": ["paracetamol"], "methocarbamol+paracetamol(acetaminophen)": ["paracetamol"], "methyl sulphonyl methane+zinc": ["zinc"], "metoclopramide": ["metoclopramide"], "metoclopramide+paracetamol(acetaminophen)": ["metoclopramide", "paracetamol"], "metoclopramide+vitamin b6": ["metoclopramide"], "metronidazole": ["metronidazole"], "metronidazole+nystatin": ["metronidazole"], "metronidazole+spiramycin": ["metronidazole"], "milk thistle-astragalus root extract+zinc+selenium+vitamin c+lecithin powder": ["zinc"], "montelukast": ["montelukast"], "moxifloxacin": ["moxifloxacin"], "multivitamins+iron": ["iron"], "multivitamins+iron+manganese+copper+chromium+selenium+zinc+iodine+magnesium+potassium+chlorid+phosphporous+calcium": ["iron", "zinc"], "naproxen": ["naproxen"], "nateglinide+metformin": ["metformin"], "nebivolol hydrochloride+hydrochlorothiazide": ["hydrochlorothiazide"], "nebivolol+amlodipine": ["amlodipine"], "neomycin+polymyxin+prednisolone": ["prednisolone"], "niacin+vitamin b6+b12+b2+lycin+zinc+biotin": ["zinc"], "nitrofurantoin": ["nitrofurantoin"], "nystatin+neomycin+prednisolone+ternidazole": ["prednisolone"], "olmesartan": ["olmesartan"], "olmesartan+amlodipine": ["amlodipine", "olmesartan"], "olmesartan+hydrochlorothiazide": ["hydrochlorothiazide", "olmesartan"], "olmesratan+hydrochlorothiazide": ["hydrochlorothiazide"], "omega 3+thioctic acid+proanthocyanidins+bioflavonoids+selenium+zinc+molybdenum+vitamin e+vitamin c+beta-carotene": ["zinc"], "omega-3+vit(a+c+d3+e)+folic acid+iodine+zinc+pantothenic acid+niacin": ["zinc"], "omeprazole": ["omeprazole"], "omeprazole+sodium bicarbonate": ["omeprazole"], "ondansetron": ["ondansetron"], "orphenadrin+paracetamol(acetaminophen)": ["paracetamol"], "oseltamivir": ["oseltamivir"], "pamabrom+paracetamol(acetaminophen)": ["paracetamol"], "pamabrom+paracetamol(acetaminophen)+pyrilamine": ["paracetamol"], "panthenol+dimethicone+chamomile oil+zinc sulfate+cocoa butter+tea tree oil+thyme oil+almond oil+oliv": ["zinc"], "pantoprazole": ["pantoprazole"], "paracetamol(acetaminophen)": ["paracetamol"], "paracetamol(acetaminophen)+diphenhydramine": ["paracetamol"], "paracetamol(acetaminophen)+phenobarbitone": ["paracetamol"], "paracetamol(acetaminophen)+phenylepherine": ["paracetamol"], "paracetamol(acetaminophen)+phenylephrine+promethazine+salicylamide": ["paracetamol"], "paracetamol(acetaminophen)+pholcodine+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "paracetamol(acetaminophen)+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "paracetamol(acetaminophen)+pseudoephedrine +dextromethorphan+chlorpheniramine": ["dextromethorphan", "paracetamol", "pseudoephedrine"], "paracetamol(acetaminophen)+pseudoephedrine+sodium ascorbate+vitamin c": ["paracetamol", "pseudoephedrine"], "paracetamol(acetaminophen)+pseudoephedrine+triprolidine": ["paracetamol", "pseudoephedrine"], "paracetamol(acetaminophen)+vitamin c": ["paracetamol"], "paracetamol+propylphenazone+caffien": ["paracetamol"], "paracetamol+pseudoephedrine": ["paracetamol", "pseudoephedrine"], "peppermint oil+simethicone": ["simethicone"], "phenazopyridine hydrochloride+sulphamethoxazole+trimethoprim": ["trimethoprim"], "phenazopyridine+trimethoprim": ["trimethoprim"], "phenylephrine+zinc sulphate": ["zinc"], "pioglitazone": ["pioglitazone"], "prednisolone": ["prednisolone"], "prednisolone+phenylepherine": ["prednisolone"], "prednisolone+sulfacetamide": ["prednisolone"], "prednisolone+tetracycline": ["prednisolone"], "pregabalin": ["pregabalin"], "protein+calcium+iron+vitamin c+vitamin d3": ["iron"], "pseudoephedrine": ["pseudoephedrine"], "pseudoephedrine+ibuprofen": ["ibuprofen", "pseudoephedrine"], "pseudoephedrine+triprolidine": ["pseudoephedrine"], "pumpkin seed oil+saw palmetto oil+zinc": ["zinc"], "pumpkin seed oil+saw palmetto oil+zinc+nigella sativa": ["zinc"], "quetiapine": ["quetiapine"], "rosuvastatin": ["rosuvastatin"], "rosuvastatin+ezetimibe": ["ezetimibe", "rosuvastatin"], "sacubitril+valsartan": ["valsartan"], "saw palmetto oil+tomato extract+d-calcium glucarate+vitamin c+zinc sulfate": ["zinc"], "selenium+biotin+vitamin a-c-e+zinc": ["zinc"], "selenium+zinc+biotin+folic acid+beta carotene+vitamin c+vitamin e": ["zinc"], "silymarin+acetylcistein+vitamin (a+e+c)+zinc": ["zinc"], "silymarin+glutathion+zinc+vitamin c": ["zinc"], "silymarin+vitamin a+vitamin e+selenium+zinc": ["zinc"], "silymarin+vitamin c+vitamin a+vitamin e+zinc+selenium": ["zinc"], "simethicone": ["simethicone"], "simethicone+sodium chloride+sodium lauryl sulphate+sodium phosphate": ["simethicone"], "simvastatin": ["simvastatin"], "sitagliptin": ["sitagliptin"], "sodium+potassium+chloride+collagen+protein+zinc+vitamin c": ["zinc"], "sodium+potassium+choloride+zinc": ["zinc"], "spironolactone": ["spironolactone"], "sulbutiamine+zinc sulphate": ["zinc"], "sulphamethoxazole+trimethoprim": ["trimethoprim"], "tadalafil": ["tadalafil"], "telmisartan+amlodipine": ["amlodipine"], "telmisartan+amlodipine+hydrochlorothiazide": ["amlodipine", "hydrochlorothiazide"], "tetrahydrozoline+zinc sulphate": ["zinc"], "thioctic acid(alpha lipoic acid)+zinc+chromium+vitamin b12": ["zinc"], "tribulus terrestris+ginseng+maca+zinc": ["zinc"], "tribulus+ginseng+maca root extraxt+ginkgo+zinc": ["zinc"], "trigonella + probiotics + iron + zinc + vitamin c + vitamin d + vitamin e": ["iron", "zinc"], "valsartan": ["valsartan"], "vancomycin": ["vancomycin"], "verisol type 1 collagen (fish)+vitamin c+sodium hylournate+coenzyme q10+nicotinamid (niacin)+zinc sulphate+d alpha tocpherole acetate (vitamin e)+riboflavin+biotin": ["zinc"], "vildagliptin+metformin": ["metformin"], "vitamin a+lutein+copper+zinc": ["zinc"], "vitamin a+vitamin b+iron+calcium+folate+vitamin d3+vitamin c+iodine+zinc": ["iron", "zinc"], "vitamin a+vitamin b+vitamin c+vitamin d+vitamin e+biotin+zinc+collagen+hyaluronic acid+lutein+alpha lipoic acid": ["zinc"], "vitamin a+vitamin c+selenium+zinc": ["zinc"], "vitamin a+vitamin c+vitamin d3+vitamin e+vitamin b3+vitamin b6+vitamin b12+folic acid+zinc+fish oil": ["zinc"], "vitamin a+vitamin c+zinc+vitamin d+folic acid+vitamin e": ["zinc"], "vitamin a+vitamin e+vitamin c+selenium+zinc+copper": ["zinc"], "vitamin b6+selenium+zinc+vitamin d3+saw palmetto extract+lycopene+stinging nettle root extract+ginger root extract+quercetin dihydrate": ["zinc"], "vitamin c 500 mg+zinc": ["zinc"], "vitamin c+nicotinamide+vitamin b12+beta-carotene+vitamin e+ginko biloba+zinc": ["zinc"], "vitamin c+vitamin a+vitamin b (1+2+6+12)+vitamin d3+vitamin e+magnesium+ginseng extract+royal jelly+niacin+zinc+folate+iodine+biotin+pantothenic acid+manganese": ["zinc"], "vitamin c+vitamin d+vitamin e+vitamin b+zinc+se+mg": ["zinc"], "vitamin c+vitamin d+zinc": ["zinc"], "vitamin c+vitamin e+selenium+zinc+glutathione+vitamin b1+vitamin b2+vitamin b6+vitamin b12+silymarin": ["zinc"], "vitamin c+vitamin e+selenium+zinc+vitamin b12+silymarin+dandelion+folic acid": ["zinc"], "vitamin c+vitamin e+vitamin a+zinc+magnesium+selenium": ["zinc"], "vitamin c+vitamin e+zinc+copper+lutein+zeaxanthin": ["zinc"], "vitamin c+vitamin e+zinc+copper+lutein+zexanthin": ["zinc"], "vitamin c+zinc": ["zinc"], "vitamin c+zinc+vitamin d3+magnesium+echineacea+elderberry": ["zinc"], "vitamin d3": ["cholecalciferol"], "vitamin(a+e+b12+c)+calcium+phosphorus+iodine+magnesium+zinc+folic acid": ["zinc"], "vitamins(a+b1+b2+b3+b5+b6+b7+b12+c+d3+e)+folic acid+chromium+copper+iodine+iron+magnesium+manganese+molybdenum+selenium+zinc+calcium": ["iron", "zinc"], "vitamins(a+c+d+e+k+b1+b2+b6+b12)+biotin+calcium+iodine+magnesium+zinc+selenium+copper+chromium+potassium+molybdenum": ["zinc"], "vitamins(a+c+d3+e+b1+b2+b3+b6+b12)+folic acid+calcium+iron+iodine+zinc": ["iron", "zinc"], "vitamins(a+c+d3+e+b1+b2+b6+b12)+biotin+pantothenic acid+calcium+phosphorus+magnesium+zinc+manganese+paba+coline": ["zinc"], "vitamins(a+c+d3+e+k+b6+b12)+thiamine+riboflavin+niacin+folic acid+biotin+pantothenic acid+calcium+iron+phosphorus+iodine+magnesium+zinc+selenium+..": ["iron", "zinc"], "vitamins(a+d3+b1+b2+b5+b6+b9+b12+c+e)+iron+zinv+copper+selenium": ["iron"], "vitamins(a+d3+e+c+b1+b2+b6+b12)+folic acid+niacin+iodine+selenium+iron+copper+zinc": ["iron", "zinc"], "vitamins(c+d3+e+b1+b2+b3+b6+b7+b9+b12)+iron+zinc+selenium+copper+magnesium+manganese+chromium+iodine+marine collagen+coenzyme-q10+grape seed ext.": ["iron", "zinc"], "vitamins(d3+e+c+b1+b2+b3+b6+b12)+folic acid+biotin+pantothenic acid+magnesium+iron+zinc+copper+manganese+selenium+chromium": ["iron", "zinc"], "vitamins(e+c+b1+b6+b12)+folic acid+nicotinamide+pantothenic acid+copper+zinc": ["zinc"], "vitamins+iron": ["iron"], "whey protein+calcium+copper+magnesium+zinc+vitamin b1+vitamin b2+vitamin b5+vitamin b7+vitamin b9+vitamin b12+vitamin a+vitamin c+vitamin e": ["zinc"], "zinc": ["zinc"], "zinc sulfate+thyme extract+tea tree oil+salicylic acid+panthenol+glycerin+foaming base": ["zinc"], "zinc sulphate": ["zinc"], "zinc+biotin+vitamin b+folic acid+vitamin c": ["zinc"], "zinc+chlorhexidine+myrrh oil+thyme oil+eucalyptus oil+clove oil+peppermint oil+green tea+aloe vera+glycerine": ["zinc"], "zinc+copper": ["zinc"], "zinc+copper+vitamin a+vitamin e+vitamin c": ["zinc"], "zinc+copper+vitamin c+vitamin b6+citrus bioflavonoids": ["zinc"], "zinc+echinacea+beta carotene+vitamin c": ["zinc"], "zinc+vitamin c+vitamin d3+vitamin e+vitamin a": ["zinc"]};
  const ITEM_FORMS = [{"form": "ophthalmic", "re": "E\\s*[/\\\\]\\s*E|EYE|OPHTH|\\bOCC\\b|E\\.D\\b"}, {"form": "rectal", "re": "\\d+\\s*SUPPS?\\b|\\bSUPPS?\\b|SUPPOSIT|OVULE|PESSAR|ENEMA|RECTAL|VAGINAL"}, {"form": "injectable", "re": "\\d+\\s*VL\\b|\\bVL\\b|\\d+\\s*AMPS?\\b|\\bAMPS?\\b|\\d+\\s*VIAL|\\bVIAL|INFUSION|\\bINF\\b|\\bI\\.?V\\b|\\bI\\.?M\\b"}, {"form": "inhaled", "re": "INHAL|DISKUS|AEROSOL|NEBUL|ROTACAP|TURBUHAL|RESPULE|EVOHALER|\\bHFA\\b"}, {"form": "topical", "re": "CREAM|\\bCRM\\b|OINT|\\bUNG\\b|EMULGEL|\\bGEL\\b|LOTION|\\bLOT\\b|FOAM|LINIMENT|PLASTER|PATCH|SPRAY|SHAMPOO|SOAP|CLEANSER|MASK\\b|DOUCHE|MOUTH WASH|GARGLE|PAINT|SERUM|SUNSCREEN|SUNBLOCK|DEODORANT"}, {"form": "oral", "re": "\\d+\\s*TABS?\\b|\\bTABS?\\b|\\d+\\s*T\\b|\\d+\\s*CAPS?\\b|\\bCAPS?\\b|\\d+\\s*CP\\b|\\bSYP\\b|\\bSUSP|\\d+\\s*SACH|\\bSACH|\\d+\\s*GRAN|\\bGRAN|\\bEFF\\b|\\bCHEW|\\d+\\s*DROPS?|\\bDROPS\\b|\\bDRP|\\bSOL\\b|SOLUTION|\\bPOWD|\\bELIX|\\bSYRUP|\\d+\\s*CC\\b|\\d+\\s*CARD\\b|\\bCARD\\b"}];
  function itemForm(name) {
    const t = String(name || '').toUpperCase();
    for (const c of ITEM_FORMS) { try { if (new RegExp(c.re).test(t)) return c.form; } catch (e) {} }
    return 'oral';
  }
  function formAllowed(rule, name) {
    const f = itemForm(name);
    const allowed = rule.forms_allowed;
    if (allowed && allowed.length) return allowed.indexOf(f) >= 0 ? null : f;
    const route = String(rule.route || '').toLowerCase();
    const oralish = route === '' || route === 'oral';
    if (oralish && f !== 'oral') return f;
    return null;
  }
  function computeDose(rule, weight, ageMonths, strength) {
    if (!rule) return null;
    if (rule.min_age && ageMonths != null && ageMonths < rule.min_age) {
      return { error: 'الجرعة دي مش مخصصة للسن ده (' + rule.min_age + ' شهر فأكثر)' };
    }
    if (rule.max_age && ageMonths != null && ageMonths > rule.max_age) {
      return { error: 'الجرعة دي للسن لحد ' + rule.max_age + ' شهر، والسن ده أكبر' };
    }
    if (rule.basis === 'dose_form' && rule.dose_form) {
      const df = rule.dose_form;
      return { mg: null, amount: +df.count || 1, unitLabel: (df.form || 'قرص'), times: +df.per_day || 1, unitText: (df.form || 'قرص'), rule: rule };
    }
    let mg = null, perDay = false, bandTimes = null, unitText = null;
    if (rule.basis === 'bands' && rule.bands) {
      if (ageMonths == null) return { need: 'age' };
      const b = rule.bands.find(x => ageMonths >= (+x.min_age) && (x.max_age == null || ageMonths < (+x.max_age)));
      if (!b) return { error: 'السن ده مش داخل أي فئة مسجلة للدواء ده' };
      mg = +b.mg; bandTimes = +b.per_day || 1;
      unitText = rule.unit === 'ml' ? 'مل' : rule.unit === 'iu' ? 'وحدة دولية' : rule.unit === 'units' ? 'وحدة' : 'مجم';
    } else if (rule.basis === 'fixed') {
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
    if (bandTimes) perDose = mg;
    return { mg: Math.round(perDose * 100) / 100, perDay: perDay ? Math.round(mg * 100) / 100 : null, unitText: unitText,
             amount: amount == null ? null : Math.round(amount * 100) / 100, unitLabel: unitLabel,
             times: bandTimes || (rule.per_day ? +rule.per_day : 1), rule: rule };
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
    const findRule = (nm) => {
      const s0 = String(nm || '').toLowerCase().trim();
      if (!s0) return null;
      const bare = s0.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
      const inner = (s0.match(/\(([^)]*)\)/g) || []).map(x => x.replace(/[()]/g, ''));
      const cands = [s0];
      if (bare && bare !== s0) cands.push(bare);
      inner.forEach(x => { if (bare) cands.push((bare + ' ' + x).trim()); });
      const push = (arr) => { for (let i = arr.length - 1; i >= 1; i--) cands.push(arr.slice(0, i).join(' ')); };
      push(s0.split(/\s+/)); push(bare.split(/\s+/));
      const al = DOSE_ALIAS[s0];
      if (al) al.forEach(x => cands.push(x));
      for (const c of cands) { const r = rules.find(x => x.ingredient === c); if (r) return r; }
      return null;
    };
    const bandRule = (nm) => { const k = String(nm || '').toLowerCase().trim(); return DOSE_BANDS[k] ? Object.assign({ ingredient: nm, basis: 'bands' }, DOSE_BANDS[k]) : null; };
    const rule = findRule(info.ingredient) || bandRule(info.ingredient);
    const parts = (!rule && info.ingredient) ? String(info.ingredient).split('+').map(x => x.trim()).filter(Boolean)
      .map(c => ({ c: c, rule: findRule(c) || bandRule(c) })).filter(p => p.rule) : [];
    const strength = parseStrength(name);
    const badForm = rule ? formAllowed(rule, name) : null;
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
        if (d.need) return '<div>' + pre + (d.need === 'age' ? 'الجرعة دي بالفئة العمرية — اكتب السن بالشهور' : 'الجرعة دي محسوبة على الوزن — اكتب الوزن') + '</div>';
        if (d.error) return '<div style="color:#A62B2B">' + pre + APP.esc(d.error) + '</div>';
        let t = pre + '<b>' + d.mg + ' ' + (d.unitText || 'مجم') + '</b>';
        if (d.amount != null) t += ' ≈ <b>' + d.amount + ' ' + d.unitLabel + '</b>';
        if (d.amount != null) {
          const isMl = (d.unitLabel || '').indexOf('مل') >= 0;
          if (isMl && d.amount > 20) return '<div style="color:#A62B2B">' + pre + 'التركيز في اسم الصنف مش مقروء صح — الناتج ' + d.amount + ' مل وده مستحيل. راجع التركيز على العلبة.</div>';
          if (!isMl && d.amount > 4) return '<div style="color:#A62B2B">' + pre + 'الناتج ' + d.amount + ' قرص/كبسولة وده مستحيل — التركيز مكتوب في الاسم غلط (ممكن ١ مجم يعني ١ جم). راجع العلبة.</div>';
        }
        t += ' — ' + d.times + ' مرة يوميًا';
        if (d.perDay) t += ' (إجمالي اليوم ' + d.perDay + ' مجم)';
        return t + '<div class="side-note" style="margin-top:4px">' + APP.esc(rr.note || '') + (rr.source ? ' · المصدر: ' + APP.esc(rr.source) : '') + '</div>';
      };
      if (rule && badForm) { out.innerHTML = '<span style="color:#A62B2B">الصنف ده شكله ' + APP.esc(badForm) + ' والقاعدة المسجلة للطريق ' + APP.esc(String(rule.route || 'oral')) + ' — مش هينفع يتحسب هنا. راجع النشرة.</span>'; return; }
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
