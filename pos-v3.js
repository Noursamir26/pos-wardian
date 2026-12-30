/* نقطة البيع — الورديان. شاشة البيع على بيانات سوبابيز الحقيقية. */
const CFG = {
  url: 'https://hdgowbyfrepfkgalyhpt.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug',
  branch: '71a4366e-a011-4bc8-927d-b715c634c342'
};

const S = {
  items: [], customers: [], today: [], recent: [], cats: [],
  q: '', cat: 'all', results: [], cart: [],
  cust: null, mode: 'cash', disc: 0, discPct: 0, paid: null, stock: [],
  out: [], paper: 80, inv: 128
};

const $ = s => document.querySelector(s);
const money = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- Arabic/Latin aware search ---------- */
const norm = s => (s || '').toString().toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N} ]+/gu, ' ')
  .replace(/\s+/g, ' ').trim();

/* PharmaFly names carry prefixes like "*", "#" and "..قديم.." — clean for display, keep the meaning */
function cleanName(n) {
  let s = (n || '').replace(/^[\s*#\-–—•]+/, '').trim();
  let tag = null;
  if (/قديم/.test(s)) { tag = 'قديم'; s = s.replace(/\.{2,}قديم\.{2,}/g, '').trim(); }
  else if (/ملغي/.test(s)) { tag = 'ملغي'; s = s.replace(/\.{2,}ملغي\.{2,}/g, '').trim(); }
  return { name: s || n, tag };
}

/* ---------- session ---------- */
function session() {
  try { return JSON.parse(localStorage.getItem('pos.session') || 'null'); } catch (e) { return null; }
}

/* ---------- data ---------- */
async function loadData() {
  const grab = async f => (await fetch(f)).json();
  const optional = async f => { try { return await grab(f); } catch (e) { return []; } };
  // بيانات الأصناف بس هي اللي بتيجي مع الملفات. العملاء وأرقام اليوم بيتجابوا من سوبابيز بعد تسجيل الدخول.
  // الكتالوج بيتحمّل على أجزاء (GitHub بيرفض الملف الكبير)، ولو فيه ملف واحد محلي بنستخدمه
  const parts = [];
  for (let i = 1; i <= 40; i++) {
    try { parts.push(...await (await fetch('items-part' + String(i).padStart(2, '0') + '.json')).json()); }
    catch (e) { break; }
  }
  const items = parts.length ? parts : await grab('items.json');
  const [today, recent] = await Promise.all([optional('today.json'), optional('recent.json')]);
  const customers = [];
  S.items = items.map(it => {
    const c = cleanName(it.n);
    it.d = c.name; it.tag = c.tag;
    it._n = norm(c.name + ' ' + (it.i || '') + ' ' + it.c);
    return it;
  }).filter(it => it.d.replace(/[^\p{L}\p{N}]/gu, '').length >= 3);
  S.customers = customers.map(c => { c._n = norm(c.n + ' ' + (c.ph || '')); return c; });
  S.today = today; S.recent = recent;
  buildCats();
  renderResults();
  renderToday();
}

const CAT_AR = {
  'TABLETS + CAPSULES': 'أقراص وكبسولات', 'COSMETIC': 'كوزمتكس', 'OTHER MATERIALS': 'مستلزمات',
  'INJECTIONS': 'حقن', 'CREAMS': 'كريمات', 'SYRUPS + SUSPENSIONS': 'شراب ومعلقات',
  'DROPS': 'نقط', 'GELS': 'جل', 'LOTIONS': 'لوشن', 'OINTMENTS': 'مراهم',
  'SACHETS + GRANULES': 'أكياس وحبيبات', 'SUPPOSITORIES': 'لبوس', 'MILK': 'ألبان أطفال',
  'WEIGHT CONTROL': 'تخسيس', 'EXTERNAL SOLUTIONS': 'محاليل خارجية', 'SOLUTIONS': 'محاليل'
};
const catAr = g => CAT_AR[g] || (g || '').replace(/^cosmetics\s*-?\s*/i, 'كوزمتكس · ') || 'غير مصنّف';

function buildCats() {
  const counts = {};
  S.items.forEach(i => { if (i.g) counts[i.g] = (counts[i.g] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  S.cats = [{ g: 'all', label: 'الكل', n: S.items.length }].concat(top.map(([g, n]) => ({ g, label: catAr(g), n })));
  $('#cats').innerHTML = S.cats.map(c =>
    `<button class="cat${c.g === S.cat ? ' on' : ''}" data-g="${c.g}">${c.label}<i>${c.n.toLocaleString('en-US')}</i></button>`).join('');
  $('#cats').querySelectorAll('.cat').forEach(b => b.onclick = () => { S.cat = b.dataset.g; buildCats(); renderResults(); });
}

/* ---------- results ---------- */
function search(q) {
  const nq = norm(q);
  const pool = S.items.filter(i => S.cat === 'all' || i.g === S.cat);
  if (!nq) return pool.slice(0, 40);
  const words = nq.split(' ');
  const hits = [];
  for (const it of pool) {
    const idx = it._n.indexOf(words[0]);
    if (idx < 0) continue;
    let ok = true;
    for (let w = 1; w < words.length; w++) if (!it._n.includes(words[w])) { ok = false; break; }
    if (!ok) continue;
    const rank = idx === 0 ? 0 : (it._n[idx - 1] === ' ' ? 1 : 2);
    hits.push([rank, it.d.length, it]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return hits.slice(0, 40).map(h => h[2]);
}

function renderResults() {
  const box = $('#results');
  if (!S.q) {
    box.innerHTML = stockBlock();
    bindRows(box);
    return;
  }
  S.results = search(S.q);
  if (!S.results.length) {
    box.innerHTML = `<div class="empty">
      <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>
      <b>مفيش صنف بالاسم ده</b>
      <span>جرّب جزء من الاسم أو الاسم الإنجليزي.</span></div>`;
  } else {
    box.innerHTML = `<div class="rhead"><span>نتيجة البحث</span><span><b>${S.results.length}</b> ظاهر من ${S.items.length.toLocaleString('en-US')}</span></div>`
      + S.results.map(rowHtml).join('');
  }
  bindRows(box);
}

function stockBlock() {
  const rows = S.stock || [];
  const head = `<div class="rhead"><span>الأصناف اللي عندك في المخزن</span><span><b>${rows.length}</b> صنف برصيد</span></div>`;
  if (!rows.length) {
    return head + `<div class="empty">
      <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>
      <b>المخزن فاضي</b>
      <span>سجّل فاتورة مشتريات الأول، أو اكتب اسم الصنف في البحث للبيع برصيد صفر.</span></div>`;
  }
  return head + rows.map(r => `<div class="rrow" data-c="${r.code}">
      <div><div class="rname">${r.name}</div><div class="rsub"><span class="code">#${r.code}</span></div></div>
      <div class="rst num">${money(r.qty)}</div>
      <button class="rinfo" data-info="${r.code}" title="معلومات الدواء">i</button>
    </div>`).join('');
}

function bindRows(box) {
  box.querySelectorAll('.rinfo').forEach(b => b.onclick = (ev) => {
    ev.stopPropagation();
    if (window.posShowItemInfo) window.posShowItemInfo(b.dataset.info);
  });
  box.querySelectorAll('.rrow').forEach(r => r.onclick = () => {
    if (r.dataset.recent) {
      const nm = norm(decodeURIComponent(r.dataset.recent));
      const it = S.items.find(i => norm(i.d) === nm) || S.items.find(i => i._n.startsWith(nm));
      if (it) return addItem(it.c);
      toast('الصنف ده مش في قائمة الأسعار');
      return;
    }
    addItem(r.dataset.c);
  });
}

function todayBlock() {
  const t = S.today[0], y = S.today[1];
  if (!t) return '';
  return `<div class="stats-row">
    <div class="stat"><em>مبيعات النهاردة</em><b class="num">${money(t.total_sales)} <small>ج</small></b><small>${t.invoices} فاتورة</small></div>
    <div class="stat"><em>امبارح</em><b class="num">${money(y ? y.total_sales : 0)} <small>ج</small></b><small>${y ? y.invoices : 0} فاتورة</small></div>
    <div class="stat"><em>الخارج</em><b class="num" id="outStat">0</b><small>توصيل مستني التحصيل</small></div>
  </div>`;
}

function recentBlock() {
  if (!S.recent.length) return '';
  return `<div class="sechead">آخر اللي اتباع على الكاشير</div>` + S.recent.slice(0, 12).map(r => {
    const c = cleanName(r.n);
    return `<div class="rrow small" data-recent="${encodeURIComponent(c.name)}">
      <div><div class="rname">${c.name}</div><div class="rsub"><span class="tag">اتباع قريب</span><span class="num">الكمية ${r.q}</span></div></div>
      <div class="rprice num">${money(r.t || r.p * r.q)}<small>ج</small></div>
      <div class="radd"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></div>
    </div>`;
  }).join('');
}

function rowHtml(it) {
  const sub = it.i || '';
  return `<div class="rrow" data-c="${it.c}">
    <div><div class="rname">${it.d}${it.tag ? `<em class="flag ${it.tag === 'ملغي' ? 'off' : ''}">${it.tag}</em>` : ''}</div>
      <div class="rsub"><span class="tag">${catAr(it.g)}</span>${sub ? `<span>${sub}</span>` : ''}<span class="code">#${it.c}</span></div>
    </div>
    <div class="rprice num">${money(it.p)}<small>ج</small></div>
    <button class="rinfo" data-info="${it.c}" title="معلومات الدواء">i</button>
  </div>`;
}

/* ---------- cart ---------- */
function addItem(code) {
  const it = S.items.find(i => i.c === code);
  if (!it) return;
  const line = S.cart.find(l => l.c === code);
  if (line) line.qty = +(line.qty + 1).toFixed(2);
  else {
    const st = (S.stock || []).find(x => x.code === it.c) || {};
    S.cart.push({ c: it.c, n: it.d, p: it.p, qty: 1, expiry: st.expiry || '', units: st.units || 1 });
  }
  renderCart();
  if (window.innerWidth <= 900) document.body.classList.add('sheet-open');
}

const sub = () => S.cart.reduce((s, l) => s + l.p * l.qty, 0);
const discVal = () => Math.round(sub() * (S.discPct || 0)) / 100;
const net = () => Math.max(0, sub() - discVal());

function renderCart() {
  const lines = $('#lines');
  if (!S.cart.length) {
    lines.innerHTML = `<div class="cart-empty">
      <svg viewBox="0 0 24 24"><path d="M4 5h3l2.4 10h9L21 8H8"/><circle cx="10" cy="19" r="1.4"/><circle cx="18" cy="19" r="1.4"/></svg>
      <b>السلة فاضية</b><span>ابحث عن صنف واضغط عليه، أو امسح الباركود.</span></div>`;
  } else {
    lines.innerHTML = S.cart.map((l, i) => `<div class="line">
      <div class="lname">${l.n}<span class="lcode">#${l.c}</span></div>
      <div class="ltot"><b class="num">${money(l.p * l.qty)}</b><button class="del" data-i="${i}">حذف</button></div>
      <div class="lmeta">
        <div class="qty">
          <button data-i="${i}" data-d="-1">−</button>
          <input value="${l.qty}" data-i="${i}" inputmode="decimal">
          <button data-i="${i}" data-d="1">+</button>
        </div>
        <span class="num">${money(l.p)} ج للوحدة</span>
        ${l.units && +l.units > 1 ? `<span class="chip">${l.units} وحدة/شريط</span>` : ''}
        ${l.expiry ? `<span class="chip gold">صلاحية ${l.expiry}</span>` : ''}
      </div>
    </div>`).join('');
    lines.querySelectorAll('.qty button').forEach(b => b.onclick = () => {
      const i = +b.dataset.i, d = +b.dataset.d;
      S.cart[i].qty = Math.max(0.01, +(S.cart[i].qty + d).toFixed(2));
      renderCart();
    });
    lines.querySelectorAll('.qty input').forEach(inp => inp.onchange = () => {
      const i = +inp.dataset.i;
      S.cart[i].qty = Math.max(0.01, parseFloat(inp.value) || 1);
      renderCart();
    });
    lines.querySelectorAll('.del').forEach(b => b.onclick = () => { S.cart.splice(+b.dataset.i, 1); renderCart(); });
  }
  $('#sub').textContent = money(sub());
  $('#net').textContent = money(net());
  $('#sbCount').textContent = S.cart.length;
  $('#sbTotal').textContent = money(net()) + ' ج';
  const os = $('#outStat'); if (os) os.textContent = S.out.length;
  renderPaybody();
  const cta = $('#cta');
  cta.disabled = !S.cart.length || (S.mode === 'credit' && !S.cust);
  cta.className = 'cta' + (S.mode === 'credit' ? ' credit' : S.mode === 'delivery' ? ' delivery' : '');
  cta.innerHTML = (S.mode === 'cash'
    ? '<svg viewBox="0 0 24 24"><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/><path d="M6 14H4v7h2"/></svg> حفظ وطباعة الريسيت'
    : S.mode === 'credit'
      ? '<svg viewBox="0 0 24 24"><path d="M5 6h14v12H5z"/><path d="M8 10h8M8 14h5"/></svg> تسجيل على حساب العميل'
      : '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></svg> حفظ في الخارج');
}

/* ---------- payment body ---------- */
function renderPaybody() {
  const b = $('#paybody');
  if (S.mode === 'cash') {
    const paid = S.paid == null ? '' : S.paid;
    const chg = S.paid == null ? 0 : S.paid - net();
    b.innerHTML = `
      <div class="field"><span>المدفوع</span><input id="paid" inputmode="decimal" placeholder="${money(net())}" value="${paid}"><span>ج</span></div>
      <div class="quick">
        <button data-q="exact">بالمبلغ</button><button data-q="50">50</button><button data-q="100">100</button><button data-q="200">200</button>
      </div>
      <div class="change"><span>الباقي للعميل</span><b class="num" id="chg">${S.paid == null ? '—' : money(Math.max(0, chg))}</b></div>`;
    $('#paid').oninput = e => { S.paid = e.target.value === '' ? null : (+e.target.value || 0); $('#chg').textContent = money(Math.max(0, (S.paid || 0) - net())); };
    b.querySelectorAll('.quick button').forEach(x => x.onclick = () => {
      S.paid = x.dataset.q === 'exact' ? net() : Math.min(+x.dataset.q, net());
      renderPaybody();
    });
  } else if (S.mode === 'credit') {
    const bal = S.cust ? S.cust.b : 0;
    b.innerHTML = `
      <div class="note"><svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/></svg>
        الفاتورة بتتسجل على حساب العميل، وتتحصّل من شاشة الحسابات.</div>
      ${S.cust ? `<div class="change amber"><span>عليه دلوقتي</span><b class="num">${money(bal)}</b></div>
      <div class="change"><span>هيبقى عليه</span><b class="num">${money(bal + net())}</b></div>`
      : `<div class="note blue"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>
        اختار العميل من الخانة فوق الأول.</div>`}`;
  } else {
    b.innerHTML = `
      <div class="note blue"><svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></svg>
        التوصيل مش بيتحفظ مبيعات. بيتحفظ في «الخارج»، ويبقى فاتورة لما رجّال التوصيل يرجع بالفلوس.</div>
      <div class="field"><span>العنوان</span><input id="addr" placeholder="العنوان أو ملاحظة للتوصيل"></div>`;
  }
}

/* ---------- customer ---------- */
function renderCust() {
  const f = $('#custField');
  f.classList.toggle('has', !!S.cust);
  $('#custInput').value = S.cust ? S.cust.n : '';
  const note = $('#custNote');
  if (S.cust) {
    note.style.display = 'flex';
    note.className = 'cust-note' + (S.cust.b > 0 ? ' warn' : '');
    note.innerHTML = `<span>عليه <b class="num">${money(S.cust.b)}</b> ج${S.cust.cl ? ` · حد ائتمان <b class="num">${money(S.cust.cl)}</b>` : ''}</span><span>${S.cust.ph || ''}</span>`;
  } else note.style.display = 'none';
}

async function findCustomers(q) {
  const a = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
  if (!a || !a.token) return [];
  try {
    const r = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_list_customers', {
      method: 'POST',
      headers: {
        apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_token: a.token })
    });
    const j = await r.json();
    const rows = (j && j.customers) || [];
    const nq = norm(q);
    return rows
      .filter(c => !nq || norm(c.name).includes(nq))
      .slice(0, 6)
      .map(c => ({ n: c.name, ph: c.phone, b: +c.balance || 0, cl: 0, _n: norm(c.name) }));
  } catch (e) { return []; }
}

function bindCust() {
  const inp = $('#custInput'), sug = $('#sugg');
  let seq = 0;
  inp.oninput = async () => {
    const nq = norm(inp.value);
    if (!nq) { sug.style.display = 'none'; return; }
    const mine = ++seq;
    const hits = (S.customers.length ? S.customers.filter(c => c._n.includes(nq)) : await findCustomers(inp.value)).slice(0, 6);
    if (mine !== seq) return;
    if (!hits.length) { sug.style.display = 'none'; return; }
    sug.innerHTML = hits.map(c => `<div data-n="${encodeURIComponent(c.n)}">${c.n}<small>${c.b > 0 ? money(c.b) + ' ج' : ''}</small></div>`).join('');
    sug.style.display = 'block';
    sug.querySelectorAll('div').forEach(d => d.onclick = () => {
      S.cust = S.customers.find(c => c.n === decodeURIComponent(d.dataset.n));
      sug.style.display = 'none'; renderCust(); renderCart();
    });
  };
  $('#custClear').onclick = () => { S.cust = null; inp.value = ''; renderCust(); renderCart(); };
  inp.onkeydown = e => {
    if (e.key !== 'Enter') return;
    const nq = norm(inp.value);
    const hit = S.customers.find(c => c._n.includes(nq));
    if (hit) S.cust = hit;
    else if (inp.value.trim()) S.cust = { n: inp.value.trim(), b: 0, cl: 0, ph: '' };
    $('#sugg').style.display = 'none'; renderCust(); renderCart();
  };
}

/* ---------- actions ---------- */
function bindUI() {
  $('#q').oninput = e => { S.q = e.target.value; renderResults(); };
  $('#q').onkeydown = e => {
    if (e.key === 'Enter' && S.results.length) { addItem(S.results[0].c); e.target.select(); }
  };
  document.addEventListener('keydown', e => { if (e.key === 'F2') { e.preventDefault(); $('#q').focus(); } });
  $('#pay').querySelectorAll('button').forEach(btn => btn.onclick = () => {
    S.mode = btn.dataset.m; S.paid = null;
    $('#pay').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === btn));
    renderCart();
  });
  $('#disc').oninput = e => { S.discPct = Math.min(100, Math.max(0, +e.target.value || 0)); renderCart(); };
  $('#clearBtn').onclick = () => { S.cart = []; S.cust = null; S.discPct = 0; S.paid = null; $('#disc').value = '0'; renderCust(); renderCart(); };
  $('#cta').onclick = () => commit(true);
  const so = $('#saveOnly'); if (so) so.onclick = () => commit(false);
  $('#paperBtn').onclick = () => {
    S.paper = S.paper === 80 ? 58 : 80;
    $('#paperBtn').textContent = S.paper === 80 ? '٨٠ مم' : '٥٨ مم';
    toast('مقاس الورق ' + (S.paper === 80 ? '٨٠ مم' : '٥٨ مم'));
  };
  $('#sheetbar').onclick = () => document.body.classList.toggle('sheet-open');
  $('#outBtn').onclick = () => { const d = $('#delivBox'); if (d) { d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } };

  async function loadDeliveries() {
    const a = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
    if (!a || !a.token) return;
    try {
      const r = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_list_deliveries', {
        method: 'POST',
        headers: { apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug', 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_token: a.token })
      });
      const j = await r.json();
      S.out = (j && j.out) || [];
    } catch (e) { S.out = []; }
    renderDeliveries();
  }

  function renderDeliveries() {
    const box = $('#delivBox'); if (!box) return;
    const n = S.out.length;
    $('#outCount').textContent = n;
    const body = box.querySelector('#delivList');
    if (!body) return;
    if (!n) { body.innerHTML = '<div class="side-note">مفيش أوردرات مستنية التحصيل</div>'; return; }
    body.innerHTML = S.out.map(d => `<div class="dord">
      <div><b>#${d.ref} · ${d.customer || 'عميل'}</b><div class="side-note">${d.address || ''} · ${new Date(d.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</div></div>
      <div class="num">${money(d.total)} ج</div>
      <button class="dcol" data-ref="${d.ref}">تم الاستلام</button></div>`).join('');
    body.querySelectorAll('.dcol').forEach(b => b.onclick = async () => {
      const a = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
      try {
        const r = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_collect_delivery', {
          method: 'POST',
          headers: { apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug', 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_token: a.token, p_ref: +b.dataset.ref })
        });
        const j = await r.json();
        if (j && j.ok) { toast('تم الاستلام — فاتورة #' + j.invoice_no + ' بـ ' + money(j.total) + ' ج'); loadDeliveries(); loadStock(); refreshShift(); }
      } catch (e) { toast('مفيش اتصال'); }
    });
  }

  async function refreshShift() {
    const a = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
    if (!a || !a.token) return;
    try {
      const r = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_day_sales', {
        method: 'POST',
        headers: { apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug', 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_token: a.token })
      });
      const j = await r.json();
      const st = $('#shiftTotal'); if (st) st.textContent = money(j.shift_total || 0) + ' ج';
      const n = $('#shiftCount'); if (n) n.textContent = j.count || 0;
    } catch (e) {}
  }

  window.posReloadDeliveries = loadDeliveries;
  window.posRefreshShift = refreshShift;
}

async function loadStock() {
  const a = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
  if (!a || !a.token) return;
  try {
    const r = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_list_stock', {
      method: 'POST',
      headers: {
        apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_token: a.token })
    });
    const j = await r.json();
    S.stock = (j && j.items) || [];
  } catch (e) { S.stock = []; }
}

async function commit(doPrint) {
  if (!S.cart.length) return;
  if (S.mode === 'credit' && !S.cust) { toast('اختار العميل الأول'); return; }
  const auth = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
  if (!auth || !auth.token) { toast('ادخل تاني'); return; }
  const addrEl = document.querySelector('#addr');
  const body = {
    p_token: auth.token,
    p_payment: S.mode,
    p_customer: S.cust ? S.cust.n : null,
    p_address: addrEl ? addrEl.value : null,
    p_discount: discVal(),
    p_items: S.cart.map(l => ({ code: l.c, name: l.n, qty: l.qty, price: l.p, expiry: l.expiry || null, units: l.units || 1 }))
  };
  const cta = $('#cta');
  cta.disabled = true;
  let r;
  try {
    const chkRes = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_stock_check', {
      method: 'POST',
      headers: {
        apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_token: auth.token, p_items: body.p_items })
    });
    const chk = await chkRes.json();
    if (chk && chk.ok && (chk.short || []).length) {
      const list = chk.short.map(x => '• ' + x.name + ' — عندك ' + x.have + ' ومطلوب ' + x.want).join('\n');
      if (!confirm('الأصناف دي رصيدها مش كفاية:\n' + list + '\n\nتكمل البيع برصيد سالب؟')) {
        cta.disabled = false;
        return;
      }
      body.p_allow_negative = true;
    }
  } catch (e) { /* لو الفحص نفسه فشل، نكمل والبيع بيتسجل */ }
  try {
    const res = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_save_sale', {
      method: 'POST',
      headers: {
        apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    r = await res.json();
  } catch (e) {
    toast('مفيش اتصال — الفاتورة ماحفظتش');
    cta.disabled = false;
    return;
  }
  if (!r || !r.ok) {
    const msg = r && r.error === 'unauthorized' ? 'الجلسة خلصت، ادخل تاني'
      : r && r.error === 'customer' ? 'الفاتورة الآجل محتاجة عميل'
      : 'الفاتورة ماحفظتش، جرّب تاني';
    toast(msg);
    cta.disabled = false;
    return;
  }
  if (r.kind === 'delivery') {
    S.out.push({ no: r.ref, cust: S.cust ? S.cust.n : 'عميل', total: r.total, at: new Date() });
    $('#outCount').textContent = S.out.length;
    toast(`اتحفظ في الخارج — رقم ${r.ref}`);
    reset();
    return;
  }
  const total = r.total;
  if (doPrint !== false) printReceipt(total, r.invoice_no);
  toast(`تم حفظ الفاتورة #${r.invoice_no} — ${money(total)} ج`);
  S.inv = r.invoice_no + 1;
  if (window.posReloadDeliveries) window.posReloadDeliveries();
  if (window.posRefreshShift) window.posRefreshShift();
  $('#invNo').textContent = '#' + S.inv;
  reset();
}

function reset() {
  S.cart = []; S.cust = null; S.discPct = 0; S.paid = null;
  $('#disc').value = '0';
  renderCust(); renderCart();
  loadStock().then(() => { if (!S.q) renderResults(); });
  if (window.innerWidth <= 900) document.body.classList.remove('sheet-open');
}

function printReceipt(total, invoiceNo) {
  const r = $('#receipt');
  const rows = S.cart.map(l => `<tr><td>${l.n}</td><td>${l.qty}</td><td>${money(l.p * l.qty)}</td></tr>`).join('');
  r.innerHTML = `
    <div style="text-align:center;font-weight:900;font-size:14px;margin-bottom:2px">ELNASR MEDICAL</div>
    <div style="text-align:center;font-size:10px;margin-bottom:4px">الورديان</div>
    <div style="text-align:center;font-size:10px;margin-bottom:8px">فاتورة #${invoiceNo || S.inv} · ${new Date().toLocaleString('ar-EG')}</div>
    <table style="width:100%;font-size:10.5px;border-collapse:collapse">
      <thead><tr style="border-bottom:1px dashed #000"><th style="text-align:right">الصنف</th><th>كمية</th><th style="text-align:left">ج</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="border-top:1px dashed #000;margin-top:6px;padding-top:5px;font-size:11px">
      <div style="display:flex;justify-content:space-between"><span>الإجمالي</span><b>${money(sub())}</b></div>
      ${discVal() ? `<div style="display:flex;justify-content:space-between"><span>خصم ${S.discPct || 0}%</span><b>${money(discVal())}</b></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-top:3px"><b>الصافي</b><b>${money(total)}</b></div>
      <div style="display:flex;justify-content:space-between"><span>${S.mode === 'credit' ? 'آجل' : 'نقدي'}</span><span>${S.cust ? S.cust.n : ''}</span></div>
    </div>
    <div style="text-align:center;font-size:9.5px;margin-top:8px">شكرًا — سلامتك</div>`;
  window.print();
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- clock + demo ---------- */
function clock() {
  $('#clock').textContent = new Date().toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}
function renderToday() {
  const t = S.today[0];
  if (t) $('#shiftTotal').textContent = money(t.total_sales) + ' ج';
}

function demo() {
  ['PANADOL EXTRA 48TAB', 'AUGMENTIN 1GM 14TAB', 'VOLTAREN 50MG 20TAB'].forEach(nm => {
    const it = S.items.find(i => i.d.toUpperCase() === nm) || S.items.find(i => i._n.includes(norm(nm)));
    if (it) addItem(it.c);
  });
  if (S.cart.length) S.cart[0].qty = 2;
  S.cust = { n: 'عميل تجريبي', b: 0, cl: 0, ph: '', demo: true };
  renderCust(); renderCart();
}

/* ---------- boot ---------- */
(async function boot() {
  clock(); setInterval(clock, 30000);
  bindUI(); bindCust(); renderCart();
  await loadData();
  await loadStock();
  await loadDeliveries();
  await refreshShift();
  try {
    const a2 = (() => { try { return JSON.parse(localStorage.getItem('pos.auth') || 'null'); } catch (e) { return null; } })();
    if (a2 && a2.token) {
      const rr = await fetch('https://kxqtzoqymgztpcsdujae.supabase.co/rest/v1/rpc/pos_next_numbers', {
        method: 'POST',
        headers: { apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cXR6b3F5bWd6dHBjc2R1amFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0ODE1NzQsImV4cCI6MjExNDA1NzU3NH0.TH1x9NvE1bta0G0_m8eoF8EOwkC27Fh15szmtuFEHug', 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_token: a2.token })
      });
      const jj = await rr.json();
      if (jj && jj.ok) { S.inv = jj.invoice; const el2 = $('#invNo'); if (el2) el2.textContent = '#' + S.inv; }
    }
  } catch (e) {}
  const params = new URLSearchParams(location.search);
  if (params.has('demo')) demo();
  if (params.get('pay')) {
    S.mode = params.get('pay');
    $('#pay').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.m === S.mode));
    renderCart();
  }
  if (params.get('q')) { S.q = params.get('q'); $('#q').value = S.q; renderResults(); }
  if (params.has('sheet')) document.body.classList.add('sheet-open');
  else document.body.classList.remove('sheet-open');
  const cats = $('#cats'); if (cats) cats.style.display = 'none';
  $('#q').focus();
})();
