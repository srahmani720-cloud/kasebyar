'use strict';
const U = { tab: 'home', hp: 'month', rp: 'month', rfrom: null, rto: null, pq: '', pf: 'all', lq: '', lf: 'all' };
const IC = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
  book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11M9 8h6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  chev: '<path d="M6 9l6 6 6-6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sale: '<path d="M3 4h2l2.4 11h10.2L20 8H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  purchase: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 016 0"/>',
  expense: '<path d="M4 7h15a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1z"/><path d="M4 7l12-3v3M15 13h3"/>',
  adjust: '<path d="M7 4v14M3 8l4-4 4 4M17 20V6M13 16l4 4 4-4"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', check: '<path d="M5 12l5 5 9-10"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>'
};
const ic = (n, c) => `<svg class="i ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const LOGO = '<svg class="logo" viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" rx="18" fill="#16213E"/><path d="M36 8l6 14 15-6-6 15 14 6-14 6 6 15-15-6-6 14-6-14-15 6 6-15-14-6 14-6-6-15 15 6z" fill="#F2B01E"/><rect x="25" y="38" width="6" height="12" rx="1.5" fill="#16213E"/><rect x="33" y="31" width="6" height="19" rx="1.5" fill="#16213E"/><rect x="41" y="24" width="6" height="26" rx="1.5" fill="#16213E"/></svg>';

/* ============ پیام، برگه، پرسش ============ */
let toastTimer;
function toast(msg, kind, label, fn) {
  const t = $('#toast'); t.innerHTML = `<div class="${kind === 'err' ? 'err' : ''}" role="status">${esc(msg)}${label ? `<button data-a="toastAct">${esc(label)}</button>` : ''}</div>`;
  window._toastFn = fn || null; clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.innerHTML = '', label ? 6000 : 3200);
}
let sheetOpen = false;
function openSheet(title, body, foot) {
  $('#toast').innerHTML = '';
  $('#sheetRoot').innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-a="close" aria-label="بستن">${ic('x')}</button></div><div class="sheet-body" id="sheetBody">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div></div>`;
  if (!sheetOpen) { try { history.pushState({ sheet: 1 }, ''); } catch (e) { } }
  sheetOpen = true;
}
function closeSheet() {
  if (!sheetOpen) return;
  $('#sheetRoot').innerHTML = ''; sheetOpen = false;
  try { if (history.state && history.state.sheet) history.back(); } catch (e) { }
  render();
}
window.addEventListener('popstate', () => { if (sheetOpen) { $('#sheetRoot').innerHTML = ''; sheetOpen = false; render(); } });
function ask(msg, okLabel, fn, danger) {
  $('#dialogRoot').innerHTML = `<div class="scrim" style="z-index:70;align-items:center;padding:20px"><div class="sheet" style="border-radius:20px;max-width:380px;background:#fff"><div class="sheet-body" style="padding-top:20px"><p style="margin:0 0 16px;font-weight:600">${esc(msg)}</p><div class="btn-row"><button class="btn ghost" data-a="dlgNo">انصراف</button><button class="btn ${danger ? 'danger' : ''}" data-a="dlgYes">${esc(okLabel)}</button></div></div></div></div>`;
  window._dlgFn = fn;
}
const closeDlg = () => { $('#dialogRoot').innerHTML = ''; window._dlgFn = null; };

/* ============ قطعه‌های مشترک ============ */
function dateSel(name, iso) {
  const j = isoToJ(iso || todayISO()), cy = isoToJ(todayISO()).jy;
  let ys = '', ms = '', ds = '';
  for (let y = cy - 6; y <= cy + 1; y++) ys += `<option value="${y}"${y === j.jy ? ' selected' : ''}>${fa(y)}</option>`;
  J_MONTHS.forEach((m, i) => ms += `<option value="${i + 1}"${i + 1 === j.jm ? ' selected' : ''}>${m}</option>`);
  for (let d = 1; d <= jMonthLen(j.jy, j.jm); d++) ds += `<option value="${d}"${d === j.jd ? ' selected' : ''}>${fa(d)}</option>`;
  return `<div class="grid3" data-date="${name}"><select class="in" name="${name}_d" aria-label="روز">${ds}</select><select class="in" name="${name}_m" aria-label="ماه" data-ch="dsel">${ms}</select><select class="in" name="${name}_y" aria-label="سال" data-ch="dsel">${ys}</select></div>`;
}
function readDate(root, name) {
  const g = n => parseInt($(`[name="${name}_${n}"]`, root).value, 10);
  const jy = g('y'), jm = g('m'); let jd = g('d'); jd = Math.min(jd, jMonthLen(jy, jm));
  return jToIso(jy, jm, jd);
}
function fixDays(box) {
  const dsel = $('[name$="_d"]', box), jy = +$('[name$="_y"]', box).value, jm = +$('[name$="_m"]', box).value, keep = +dsel.value, len = jMonthLen(jy, jm);
  let o = ''; for (let d = 1; d <= len; d++) o += `<option value="${d}"${d === Math.min(keep, len) ? ' selected' : ''}>${fa(d)}</option>`;
  dsel.innerHTML = o;
}
const seg = (name, opts, val, cls) => `<div class="seg ${cls || ''}" data-seg="${name}">${opts.map(([v, l, extra]) => `<button type="button" class="${v === val ? 'on' : ''} ${extra || ''}" data-a="seg" data-v="${v}">${l}</button>`).join('')}<input type="hidden" name="${name}" value="${esc(val)}"></div>`;
const emptyBox = (t, s) => `<div class="empty"><b>${t}</b>${s || ''}</div>`;
function lrow(label, val, cls) { return `<div class="lrow ${cls || ''}"><span>${label}</span><span class="dots"></span><span class="v">${val}</span></div>`; }
const money = n => `${N(n)} <small class="muted">${cur()}</small>`;

/* ============ رندر اصلی ============ */
function render() {
  const app = $('#app'), nav = $('#nav');
  if (!shop()) { nav.hidden = true; app.innerHTML = welcomeHtml(); return; }
  nav.hidden = false;
  const tabs = { home: homeHtml, products: productsHtml, ledger: ledgerHtml, reports: reportsHtml };
  app.innerHTML = tabs[U.tab]();
  $('#navIn').innerHTML = [['home', 'خانه', 'home'], ['products', 'کالاها', 'box']].map(navBtn).join('') + `<button class="fab" data-a="fab" aria-label="ثبت جدید">${ic('plus')}</button>` + [['ledger', 'دفتر', 'book'], ['reports', 'گزارش', 'chart']].map(navBtn).join('');
}
const navBtn = ([k, l, i]) => `<button class="tab ${U.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}" ${U.tab === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></button>`;

function welcomeHtml() {
  return `<div class="welcome">${LOGO}<h1>${APP_NAME}</h1><p class="muted" style="margin:0 0 22px">حساب‌وکتاب فروشگاه شما، روی همین گوشی. بدون اینترنت، بدون ثبت‌نام.</p>
  <form id="shopForm" data-form="newshop"><label class="f"><span>نام فروشگاه</span><input class="in" name="name" maxlength="60" placeholder="مثلاً: پوشاک ستاره" autocomplete="off"></label>
  <label class="f"><span>نام صاحب فروشگاه (اختیاری)</span><input class="in" name="owner" maxlength="60" autocomplete="off"></label>
  <div class="f"><span class="muted small">واحد پول</span>${seg('currency', [['toman', 'تومان'], ['rial', 'ریال']], 'toman')}</div>
  <div id="formErr"></div><button class="btn primary block" data-a="createShop">ساخت فروشگاه</button></form>
  <div class="btn-row" style="margin-top:14px"><button class="btn ghost" data-a="demo">امتحان با فروشگاه نمونه</button><button class="btn ghost" data-a="restore">بازیابی پشتیبان</button></div></div>`;
}

function heroHtml(s, label) {
  const sh = shop();
  const periods = [['today', 'امروز'], ['month', 'این ماه'], ['year', 'امسال']];
  return `<div class="hero"><div class="hero-top"><button class="shop-btn" data-a="shops" aria-label="تغییر فروشگاه"><span>${esc(sh.name)}</span>${ic('chev', 'sm')}</button><button class="icon-btn" data-a="settings" aria-label="تنظیمات">${ic('sliders')}</button></div>
  <div class="hero-label">${s.net < 0 ? 'زیان خالص' : 'سود خالص'} ${label}</div>
  <div class="hero-big ${s.net < 0 ? 'neg' : s.net > 0 ? 'pos' : ''}">${N(Math.abs(s.net))}<small>${cur()}</small></div>
  <div class="hero-row"><div><span>فروش</span><b>${N(s.sales)}</b></div><div><span>سود ناخالص</span><b>${N(s.gross)}</b></div><div><span>هزینه</span><b>${N(s.expenses + s.waste)}</b></div></div>
  <div class="chips" style="margin-top:14px">${periods.map(([k, l]) => `<button class="chip ${U.hp === k ? 'on' : ''}" data-a="hp" data-v="${k}">${l}</button>`).join('')}</div></div>`;
}

function homeHtml() {
  const sh = shop(), [f, t] = periodRange(U.hp), s = summary(f, t), st = stockTotals(), ob = openBalances();
  const label = U.hp === 'today' ? 'امروز' : U.hp === 'month' ? 'این ماه' : 'امسال';
  const old = Date.now() - Math.max(S.lastBackup || 0, sh.created || 0) > 14 * 864e5;
  const recent = sh.tx.slice().sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id).slice(0, 5);
  return heroHtml(s, label) + `<div class="page" style="padding-top:18px">
  ${sh.tx.length && old ? `<div class="banner">${ic('download')}<span>از اطلاعات فروشگاه پشتیبان نگرفته‌اید.</span><button data-a="backup">پشتیبان‌گیری</button></div>` : ''}
  <div class="quick"><button class="btn primary" data-a="newtx" data-v="sale">${ic('sale')}ثبت فروش</button><button class="btn ghost" data-a="newtx" data-v="purchase">${ic('purchase')}ثبت خرید</button></div>
  ${st.low.length ? `<div class="card"><h2>کم‌موجودی<span class="tag bad">${fa(st.low.length)} کالا</span></h2><div class="list">${st.low.slice(0, 5).map(p => `<button class="item" data-a="product" data-id="${p.id}"><div class="grow"><div class="t">${esc(p.name)}</div><div class="s">حداقل: ${Q(p.min)} ${esc(p.unit)}</div></div><div class="end bad"><b>${Q(stockOf(p.id))}</b> <span class="small">${esc(p.unit)}</span></div></button>`).join('')}</div></div>` : ''}
  <div class="card"><h2>انبار<button class="link" data-a="tab" data-v="products">همه‌ی کالاها</button></h2>${lrow('ارزش موجودی', money(st.value))}${lrow('تعداد کالا', `<span class="n">${fa(st.n)}</span>`)}${st.out ? lrow('ناموجود', `<span class="n bad">${fa(st.out)}</span>`) : ''}</div>
  ${(ob.recT > 0 || ob.payT > 0) ? `<div class="card"><h2>طلب و بدهی<button class="link" data-a="debts">جزئیات</button></h2>${ob.recT > 0 ? lrow('از مشتری‌ها طلب دارید', `<span class="good">${money(ob.recT)}</span>`) : ''}${ob.payT > 0 ? lrow('به تأمین‌کننده‌ها بدهکارید', `<span class="bad">${money(ob.payT)}</span>`) : ''}</div>` : ''}
  <div class="card"><h2>آخرین تراکنش‌ها<button class="link" data-a="tab" data-v="ledger">دفتر کامل</button></h2>${recent.length ? `<div class="list">${recent.map(txRow).join('')}</div>` : emptyBox('هنوز تراکنشی ثبت نشده', 'با دکمه‌ی + اولین فروش یا خرید را ثبت کنید.')}</div></div>`;
}

/* ---- کالاها ---- */
function productsHtml() {
  const sh = shop(), st = stockTotals(), q = U.pq.trim();
  let list = sh.products.filter(p => !p.archived);
  const low = p => p.min > 0 && stockOf(p.id) <= p.min + EPS, out = p => stockOf(p.id) <= EPS;
  const cnt = { all: list.length, low: list.filter(low).length, out: list.filter(out).length };
  if (U.pf === 'low') list = list.filter(low); else if (U.pf === 'out') list = list.filter(out);
  if (q) list = list.filter(p => (p.name + ' ' + p.code + ' ' + p.cat).includes(q));
  list.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
  const rows = list.map(p => { const s = stockOf(p.id), isLow = low(p);
    return `<div class="item"><button class="grow" style="text-align:start" data-a="product" data-id="${p.id}"><div class="t">${esc(p.name)}${isLow ? `<span class="tag bad">${s <= EPS ? 'ناموجود' : 'کم‌موجودی'}</span>` : ''}</div><div class="s">${p.sell ? `${N(p.sell)} ${cur()}` : 'بدون قیمت فروش'}${p.cat ? ' · ' + esc(p.cat) : ''}</div></button>
    <div class="stepper"><button data-a="step" data-id="${p.id}" data-d="-1" aria-label="یکی کم کن">${ic('minus', 'sm')}</button><span class="q ${isLow ? 'low' : ''}">${Q(s)}</span><button data-a="step" data-id="${p.id}" data-d="1" aria-label="یکی اضافه کن">${ic('plus', 'sm')}</button></div></div>`; }).join('');
  return `<div class="page" style="padding-top:18px"><div class="page-title"><h1>کالاها</h1><button class="btn" style="min-height:40px;padding:6px 14px" data-a="newproduct">${ic('plus', 'sm')}کالای جدید</button></div>
  <div class="search">${ic('search', 'sm')}<input id="pq" type="search" placeholder="جست‌وجوی نام یا کد کالا" value="${esc(U.pq)}" aria-label="جست‌وجو"></div>
  <div class="chips" style="margin-bottom:12px">${[['all', 'همه'], ['low', 'کم‌موجودی'], ['out', 'ناموجود']].map(([k, l]) => `<button class="chip ${U.pf === k ? 'on' : ''}" data-a="pf" data-v="${k}">${l} <span class="n">${fa(cnt[k])}</span></button>`).join('')}</div>
  <div class="card">${rows ? `<div class="list">${rows}</div>` : (sh.products.some(p => !p.archived) ? emptyBox('کالایی پیدا نشد') : emptyBox('هنوز کالایی ندارید', 'با «کالای جدید» اولین کالا را اضافه کنید.'))}</div>
  ${list.length ? `<p class="muted small" style="text-align:center">ارزش کل موجودی: ${money(st.value)}</p>` : ''}</div>`;
}

/* ---- دفتر تراکنش‌ها ---- */
const TX_TITLES = { sale: 'فروش', purchase: 'خرید', expense: 'هزینه', adjust: 'تعدیل موجودی', open: 'موجودی اولیه' };
function txRow(t) {
  const p = productById(t.pid), c = calc().d[t.id] || {}, name = p ? p.name : '(کالای حذف‌شده)', unit = p ? p.unit : '';
  let title, sub, end, cls = '';
  if (t.type === 'sale') { title = name; sub = `${Q(t.qty)} × ${N(t.price)}${t.party ? ' · ' + esc(t.party) : ''}`; end = `<b class="good">+${N(c.rev || 0)}</b>`; }
  else if (t.type === 'purchase') { title = name; sub = `${Q(t.qty)} × ${N(t.price)}${t.party ? ' · ' + esc(t.party) : ''}`; end = `<b>−${N(t.qty * t.price)}</b>`; }
  else if (t.type === 'expense') { title = t.cat || 'هزینه'; sub = esc(t.note || ''); end = `<b class="bad">−${N(t.amount)}</b>`; }
  else if (t.type === 'open') { title = name; sub = 'موجودی اولیه'; end = `<b>${Q(t.qty)} <span class="small">${esc(unit)}</span></b>`; }
  else { title = name; sub = 'تعدیل موجودی' + (t.reason === 'waste' ? ' · ضایعات' : '') + (t.note && !t.quick ? ' · ' + esc(t.note) : ''); end = `<b class="${t.qty < 0 ? 'bad' : 'good'}">${t.qty < 0 ? '−' : '+'}${Q(Math.abs(t.qty))} <span class="small">${esc(unit)}</span></b>`; }
  const unpaid = t.paid === false ? `<span class="tag">${t.type === 'sale' ? 'نسیه' : 'بدهی'}</span>` : '';
  return `<button class="item" data-a="edittx" data-id="${t.id}"><span class="dot ${t.type}"></span><div class="grow"><div class="t">${esc(title)}${unpaid}</div><div class="s">${sub}</div></div><div class="end">${end}</div></button>`;
}
function ledgerHtml() {
  const sh = shop(), q = U.lq.trim();
  let list = sh.tx.slice();
  if (U.lf === 'unpaid') list = list.filter(t => t.paid === false);
  else if (U.lf !== 'all') list = list.filter(t => t.type === U.lf || (U.lf === 'adjust' && t.type === 'open'));
  if (q) list = list.filter(t => { const p = productById(t.pid); return ((p ? p.name : '') + ' ' + (t.party || '') + ' ' + (t.cat || '') + ' ' + (t.note || '')).includes(q); });
  list.sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id);
  const shown = list.slice(0, 200); let html = '', day = '';
  for (const t of shown) { if (t.date !== day) { day = t.date; html += `<div class="daytitle">${dlong(day)} · ${dstr(day)}</div>`; } html += `<div class="card" style="padding:0 16px;margin-bottom:6px">${txRow(t)}</div>`; }
  const filters = [['all', 'همه'], ['sale', 'فروش'], ['purchase', 'خرید'], ['expense', 'هزینه'], ['adjust', 'تعدیل'], ['unpaid', 'تسویه‌نشده']];
  return `<div class="page" style="padding-top:18px"><div class="page-title"><h1>دفتر</h1></div>
  <div class="search">${ic('search', 'sm')}<input id="lq" type="search" placeholder="جست‌وجو در کالا، مشتری یا توضیح" value="${esc(U.lq)}" aria-label="جست‌وجو"></div>
  <div class="chips">${filters.map(([k, l]) => `<button class="chip ${U.lf === k ? 'on' : ''}" data-a="lf" data-v="${k}">${l}</button>`).join('')}</div>
  ${html || `<div class="card" style="margin-top:12px">${emptyBox('تراکنشی پیدا نشد', U.lf === 'all' && !q ? 'با دکمه‌ی + شروع کنید.' : '')}</div>`}
  ${list.length > 200 ? `<p class="muted small" style="text-align:center">۲۰۰ تراکنش اخیر نمایش داده شد. برای همه‌ی داده‌ها خروجی اکسل بگیرید.</p>` : ''}</div>`;
}

/* ---- گزارش‌ها ---- */
function chartSvg(from, to, mode) {
  const sh = shop(), c = calc(), b = {};
  for (const t of sh.tx) {
    if (t.type !== 'sale' || t.date < from || t.date > to) continue; const x = c.d[t.id]; if (!x) continue;
    const j = isoToJ(t.date), k = mode === 'day' ? t.date : `${j.jy}-${p2(j.jm)}`;
    (b[k] = b[k] || { sales: 0, gross: 0, jm: j.jm, jd: j.jd }); b[k].sales += x.rev; b[k].gross += x.profit;
  }
  let keys = Object.keys(b).sort(); if (mode !== 'day') keys = keys.slice(-12);
  if (!keys.length) return '';
  const W = 320, H = 150, padB = 22, padT = 8, n = keys.length, gw = (W - 8) / n, bw = Math.max(3, Math.min(14, gw / 2.6));
  const max = Math.max(...keys.map(k => Math.max(b[k].sales, b[k].gross, 1)));
  let g = `<line x1="0" x2="${W}" y1="${H - padB}" y2="${H - padB}" style="stroke:var(--line)"/>`;
  keys.forEach((k, i) => {
    const cx = W - 4 - (i + 0.5) * gw, h1 = (b[k].sales / max) * (H - padB - padT), h2 = (Math.max(b[k].gross, 0) / max) * (H - padB - padT);
    g += `<rect x="${(cx - bw - 0.5).toFixed(1)}" y="${(H - padB - h1).toFixed(1)}" width="${bw.toFixed(1)}" height="${h1.toFixed(1)}" rx="2" style="fill:var(--teal)"/><rect x="${(cx + 0.5).toFixed(1)}" y="${(H - padB - h2).toFixed(1)}" width="${bw.toFixed(1)}" height="${h2.toFixed(1)}" rx="2" style="fill:var(--saffron)"/>`;
    if (n <= 12 || i % Math.ceil(n / 12) === 0) g += `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="9.5" style="fill:var(--muted)">${mode === 'day' ? fa(b[k].jd) : (n <= 6 ? J_MONTHS[b[k].jm - 1] : fa(b[k].jm))}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="نمودار فروش و سود">${g}</svg><div class="legend"><span><i style="background:var(--teal)"></i>فروش</span><span><i style="background:var(--saffron)"></i>سود ناخالص</span></div>`;
}
function reportsHtml() {
  const sh = shop(), c = calc(); let [f, t] = periodRange(U.rp, U.rfrom, U.rto); if (f > t) [f, t] = [t, f]; const s = summary(f, t);
  const periods = [['today', 'امروز'], ['week', '۷ روز'], ['month', 'این ماه'], ['prev', 'ماه قبل'], ['year', 'امسال'], ['all', 'همه'], ['custom', 'بازه دلخواه']];
  const days = Math.round((Date.parse(t) - Date.parse(f)) / 864e5);
  const mode = (U.rp !== 'all' && days <= 35) ? 'day' : 'month';
  const margin = s.sales > 0 ? Math.round(s.gross / s.sales * 100) : 0;
  const rows = {}; 
  for (const tx of sh.tx) { if (tx.date < f || tx.date > t || tx.type !== 'sale') continue; const x = c.d[tx.id]; if (!x) continue; const p = productById(tx.pid); const k = tx.pid; (rows[k] = rows[k] || { name: p ? p.name : '(حذف‌شده)', qty: 0, rev: 0, profit: 0 }); rows[k].qty += tx.qty; rows[k].rev += x.rev; rows[k].profit += x.profit; }
  const top = Object.values(rows).sort((a, b) => b.profit - a.profit).slice(0, 8);
  const cats = {}; sh.tx.forEach(tx => { if (tx.type === 'expense' && tx.date >= f && tx.date <= t) cats[tx.cat || 'سایر'] = (cats[tx.cat || 'سایر'] || 0) + tx.amount; });
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  const ch = chartSvg(f, t, mode);
  return `<div class="page" style="padding-top:18px"><div class="page-title"><h1>گزارش</h1><button class="link" data-a="xlsx">${ic('download', 'sm')} خروجی اکسل</button></div>
  <div class="chips" style="margin-bottom:12px">${periods.map(([k, l]) => `<button class="chip ${U.rp === k ? 'on' : ''}" data-a="rp" data-v="${k}">${l}</button>`).join('')}</div>
  ${U.rp === 'custom' ? `<div class="card" id="customBox"><div class="small muted">از تاریخ</div>${dateSel('from', f)}<div class="small muted" style="margin-top:8px">تا تاریخ</div>${dateSel('to', t)}</div>` : ''}
  <div class="card"><h2>سود و زیان${U.rp !== 'all' ? `<span class="muted small">${dstr(f)} تا ${dstr(t)}</span>` : ''}</h2>
  ${lrow('فروش خالص', money(s.sales))}${lrow('بهای تمام‌شده‌ی کالا', money(s.cogs))}${lrow(`سود ناخالص${s.sales > 0 ? ` <span class="muted small">(${fa(margin)}٪)</span>` : ''}`, `<span class="${s.gross < 0 ? 'bad' : ''}">${money(s.gross)}</span>`)}${lrow('هزینه‌ها', money(s.expenses))}${s.waste > 0 ? lrow('ضایعات و کسری', money(s.waste)) : ''}
  ${lrow(s.net < 0 ? 'زیان خالص' : 'سود خالص', `<span class="${s.net < 0 ? 'bad' : 'good'}">${money(Math.abs(s.net))}</span>`, 'total')}
  <p class="muted small" style="margin:8px 0 0">${fa(s.count)} فروش · ${Q(s.items)} واحد کالا فروخته شد</p></div>
  ${ch ? `<div class="card"><h2>روند فروش</h2>${ch}</div>` : ''}
  ${top.length ? `<div class="card"><h2>کالاها بر اساس سود</h2><div class="list">${top.map(r => `<div class="item"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${Q(r.qty)} عدد · فروش ${N(r.rev)}</div></div><div class="end ${r.profit < 0 ? 'bad' : 'good'}"><b>${r.profit < 0 ? '−' : '+'}${N(Math.abs(r.profit))}</b></div></div>`).join('')}</div></div>` : ''}
  ${catRows.length ? `<div class="card"><h2>هزینه‌ها بر اساس دسته</h2>${catRows.map(([k, v]) => lrow(esc(k), money(v))).join('')}</div>` : ''}
  ${!sh.tx.length ? `<div class="card">${emptyBox('هنوز داده‌ای نیست', 'بعد از ثبت فروش و خرید، گزارش اینجا ساخته می‌شود.')}</div>` : ''}</div>`;
}

/* ============ برگه‌ها: کالا ============ */
function productForm(id) {
  const p = id ? productById(id) : null, sh = shop();
  const cats = [...new Set(sh.products.map(x => x.cat).filter(Boolean))];
  const body = `<form id="pf" data-form="product" data-id="${id || ''}"><label class="f"><span>نام کالا</span><input class="in" name="name" maxlength="80" value="${esc(p ? p.name : '')}" autocomplete="off"></label>
  <div class="grid2"><label class="f"><span>کد کالا (اختیاری)</span><input class="in" name="code" maxlength="30" value="${esc(p ? p.code : '')}" autocomplete="off"></label>
  <label class="f"><span>دسته (اختیاری)</span><input class="in" name="cat" list="dlCat" maxlength="30" value="${esc(p ? p.cat : '')}" autocomplete="off"></label></div>
  <datalist id="dlCat">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <div class="grid2"><label class="f"><span>واحد شمارش</span><input class="in" name="unit" list="dlUnit" maxlength="12" value="${esc(p ? p.unit : 'عدد')}" autocomplete="off"></label>
  <label class="f"><span>حداقل موجودی (برای هشدار)</span><input class="in qty" name="min" inputmode="decimal" value="${p ? fa(p.min || '') : ''}" placeholder="مثلاً ۳"></label></div>
  <datalist id="dlUnit">${['عدد', 'بسته', 'جفت', 'کیلو', 'گرم', 'متر', 'لیتر', 'کارتن', 'دست'].map(u => `<option value="${u}">`).join('')}</datalist>
  <div class="grid2"><label class="f"><span>قیمت خرید واحد (${cur()})</span><input class="in money" name="buy" inputmode="numeric" value="${p && p.buy ? fmt(p.buy, 0) : ''}"></label>
  <label class="f"><span>قیمت فروش واحد (${cur()})</span><input class="in money" name="sell" inputmode="numeric" value="${p && p.sell ? fmt(p.sell, 0) : ''}"></label></div>
  ${p ? '' : `<label class="f"><span>موجودی فعلی (اختیاری)</span><input class="in qty" name="stock" inputmode="decimal" placeholder="چند عدد دارید؟"></label>`}
  <label class="f"><span>توضیح (اختیاری)</span><textarea class="in" name="note" maxlength="300">${esc(p ? p.note : '')}</textarea></label><div id="formErr"></div></form>
  ${p ? `<button class="btn danger block" data-a="delproduct" data-id="${id}">${sh.tx.some(t => t.pid === id) ? 'بایگانی کالا' : 'حذف کالا'}</button>` : ''}`;
  openSheet(p ? 'ویرایش کالا' : 'کالای جدید', body, `<button class="btn primary block" data-a="saveProduct">ذخیره</button>`);
}
function productView(id) {
  const p = productById(id), s = calc().by[id]; if (!p || !s) return;
  const hist = shopTxFor(id).slice(0, 6);
  openSheet(p.name, `<div class="card">${lrow('موجودی', `<span class="${s.qty <= EPS ? 'bad' : ''}">${Q(s.qty)} ${esc(p.unit)}</span>`)}${lrow('بهای میانگین خرید', money(s.avg))}${lrow('قیمت فروش', money(p.sell))}${lrow('ارزش موجودی', money(Math.max(s.qty, 0) * s.avg))}${lrow('کل فروش‌رفته', `${Q(s.sold)} ${esc(p.unit)}`)}${lrow('سود کل این کالا', `<span class="${s.rev - s.cogs < 0 ? 'bad' : 'good'}">${money(s.rev - s.cogs)}</span>`)}</div>
  <div class="quick"><button class="btn primary" data-a="newtx" data-v="sale" data-pid="${id}">${ic('sale')}فروش</button><button class="btn ghost" data-a="newtx" data-v="purchase" data-pid="${id}">${ic('purchase')}خرید</button><button class="btn ghost" data-a="adjust" data-id="${id}">${ic('adjust')}تعدیل موجودی</button><button class="btn ghost" data-a="editproduct" data-id="${id}">${ic('edit')}ویرایش</button></div>
  ${hist.length ? `<div class="card"><h2>آخرین تراکنش‌ها</h2><div class="list">${hist.map(txRow).join('')}</div></div>` : ''}`);
}
function shopTxFor(pid) { return shop().tx.filter(t => t.pid === pid).sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id); }

function adjustForm(pid) {
  const p = productById(pid), s = stockOf(pid);
  openSheet('تعدیل موجودی', `<div class="picked"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">موجودی فعلی: ${Q(s)} ${esc(p.unit)}</div></div></div>
  <form id="af" data-form="adjust" data-pid="${pid}">${seg('mode', [['set', 'شمارش جدید'], ['inc', 'افزایش'], ['dec', 'کاهش']], 'set')}
  <label class="f"><span id="afLabel">موجودی واقعی که شمردید</span><input class="in qty" name="qty" inputmode="decimal" placeholder="مثلاً ۱۲"></label>
  <div id="reasonBox" hidden>${seg('reason', [['count', 'شمارش و اصلاح'], ['waste', 'ضایعات یا خرابی']], 'count')}<p class="muted small" style="margin-top:-6px">ضایعات به‌عنوان زیان در سود و زیان حساب می‌شود.</p></div>
  <label class="f"><span>توضیح (اختیاری)</span><input class="in" name="note" maxlength="100"></label>${dateRow('تاریخ', 'date', todayISO())}<div id="formErr"></div></form>`, `<button class="btn primary block" data-a="saveAdjust">ثبت تعدیل</button>`);
}
const dateRow = (label, name, iso) => `<div class="f"><span class="small muted" style="display:block;margin-bottom:3px">${label}</span>${dateSel(name, iso)}</div>`;

/* ============ برگه‌ها: تراکنش ============ */
function pickerHtml(pid) {
  if (pid) { const p = productById(pid); return `<div class="picked"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">موجودی: ${Q(stockOf(pid))} ${esc(p.unit)}</div></div><button type="button" class="link" data-a="unpick">تغییر</button></div>`; }
  return `<label class="f"><span>کالا</span><input class="in pq" id="pickq" data-act="pick" placeholder="نام یا کد کالا را بنویسید" autocomplete="off"></label><div id="pickRes"></div>`;
}
function pickResults(q, act) {
  const list = shop().products.filter(p => !p.archived && (!q || (p.name + ' ' + p.code).includes(q))).sort((a, b) => a.name.localeCompare(b.name, 'fa')).slice(0, 30);
  return list.length ? `<div class="results">${list.map(p => `<button type="button" data-a="${act || 'pick'}" data-id="${p.id}"><span>${esc(p.name)}</span><span class="muted small">${Q(stockOf(p.id))} ${esc(p.unit)}</span></button>`).join('')}</div>` : `<p class="muted small">کالایی پیدا نشد. ابتدا از بخش کالاها آن را اضافه کنید.</p>`;
}
function txForm(type, id, opt) {
  opt = opt || {};
  const sh = shop(), t = id ? sh.tx.find(x => x.id === id) : null, keep = opt.keep || {};
  if (id && !t) return;
  if (type !== 'expense' && !sh.products.some(p => !p.archived)) { toast('ابتدا یک کالا اضافه کنید', 'err'); return; }
  const pid = t ? t.pid : (opt.pid || null), p = pid ? productById(pid) : null;
  const date = t ? t.date : (keep.date || todayISO());
  const paid = t ? t.paid !== false : (keep.paid !== false);
  const title = (id ? 'ویرایش ' : 'ثبت ') + TX_TITLES[type];
  let fields = '';
  if (type === 'expense') {
    const cats = [...new Set(['اجاره', 'حمل و ارسال', 'تبلیغات', 'بسته‌بندی', 'حقوق', 'قبض و شارژ', 'کارمزد', ...sh.tx.filter(x => x.type === 'expense' && x.cat).map(x => x.cat)])];
    fields = `<label class="f"><span>مبلغ (${cur()})</span><input class="in money" name="amount" inputmode="numeric" value="${t ? fmt(t.amount, 0) : ''}"></label>
    <label class="f"><span>دسته‌ی هزینه</span><input class="in" name="cat" list="dlExp" maxlength="30" value="${esc(t ? t.cat : '')}" placeholder="مثلاً حمل و ارسال" autocomplete="off"></label><datalist id="dlExp">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    ${dateRow('تاریخ', 'date', date)}<label class="f"><span>توضیح (اختیاری)</span><input class="in" name="note" maxlength="120" value="${esc(t ? t.note : '')}"></label>`;
  } else {
    const isSale = type === 'sale', parties = [...new Set(sh.tx.filter(x => x.type === type && x.party).map(x => x.party))];
    const price = t ? t.price : (p ? (isSale ? p.sell : p.buy) : 0);
    fields = `<div id="pickBox">${pickerHtml(pid)}</div>
    <div class="grid2"><label class="f"><span>تعداد</span><input class="in qty" name="qty" inputmode="decimal" value="${t ? fa(String(t.qty).replace('.', '٫')) : '۱'}"></label>
    <label class="f"><span>${isSale ? 'قیمت فروش واحد' : 'قیمت خرید واحد'} (${cur()})</span><input class="in money" name="price" inputmode="numeric" value="${price ? fmt(price, 0) : ''}"></label></div>
    ${isSale ? `<label class="f"><span>تخفیف کل (اختیاری)</span><input class="in money" name="discount" inputmode="numeric" value="${t && t.discount ? fmt(t.discount, 0) : ''}"></label>` : ''}
    <div class="preview" id="live"></div>${dateRow('تاریخ', 'date', date)}
    <label class="f"><span>${isSale ? 'نام مشتری (اختیاری)' : 'نام تأمین‌کننده (اختیاری)'}</span><input class="in" name="party" list="dlParty" maxlength="50" value="${esc(t ? t.party : (keep.party || ''))}" autocomplete="off"></label><datalist id="dlParty">${parties.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <div class="f"><span class="small muted" style="display:block;margin-bottom:3px">وضعیت پرداخت</span>${seg('paid', [['1', 'پرداخت شد'], ['0', isSale ? 'نسیه' : 'بدهکارم', 'unpaid']], paid ? '1' : '0', 'paid')}</div>
    ${isSale ? `<label class="f"><span>روش پرداخت</span><select class="in" name="method">${[['cash', 'نقد'], ['card', 'کارتخوان'], ['transfer', 'کارت‌به‌کارت'], ['other', 'سایر']].map(([v, l]) => `<option value="${v}"${(t ? t.method : keep.method) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
    <label class="f"><span>توضیح (اختیاری)</span><input class="in" name="note" maxlength="120" value="${esc(t ? t.note : '')}"></label>`;
  }
  const foot = `<div class="btn-row"><button class="btn primary" data-a="saveTx">${id ? 'ذخیره‌ی تغییرات' : 'ثبت'}</button>${(!id && type !== 'expense') ? `<button class="btn ghost" data-a="saveTx" data-next="1">ثبت و ردیف بعدی</button>` : ''}</div>${id ? `<button class="btn danger block" style="margin-top:10px" data-a="deltx" data-id="${id}">${ic('trash', 'sm')}حذف این تراکنش</button>` : ''}`;
  openSheet(title, `<form id="txf" data-form="tx" data-type="${type}" data-id="${id || ''}" data-pid="${pid || ''}">${fields}<div id="formErr"></div></form>`, foot);
  if (type !== 'expense') liveUpdate();
}
function liveUpdate() {
  const f = $('#txf'), box = $('#live'); if (!f || !box) return;
  const type = f.dataset.type, id = +f.dataset.id || 0, pid = +(f.dataset.pid || 0);
  const q = parseNum(f.qty.value), price = parseNum(f.price.value), disc = f.discount ? parseNum(f.discount.value) : 0, tot = q * price - disc;
  let h = `مبلغ کل: <b>${money(tot)}</b>`;
  if (pid) {
    const s = stockOf(pid);
    if (type === 'sale') { const profit = tot - q * avgOf(pid); h += ` · ${profit < 0 ? 'زیان' : 'سود'} این فروش: <b class="${profit < 0 ? 'bad' : 'good'}">${money(Math.abs(profit))}</b>`; if (!id && q > s + EPS) h += `<br><span class="bad">موجودی کافی نیست (موجودی: ${Q(s)})</span>`; }
  }
  box.innerHTML = h;
}

/* ============ برگه‌ها: دیگر ============ */
function pickAdjustSheet() {
  openSheet('تعدیل موجودی کدام کالا؟', `<label class="f"><span>کالا</span><input class="in pq" data-act="adjust" placeholder="نام یا کد کالا را بنویسید" autocomplete="off"></label><div id="pickRes">${pickResults('', 'adjust')}</div>`);
}
function fabSheet() {
  const row = (k, ic_, t, s) => `<button class="act" data-a="newtx" data-v="${k}"><span class="ic ${k}">${ic(ic_)}</span><span>${t}<small>${s}</small></span></button>`;
  openSheet('ثبت جدید', row('sale', 'sale', 'فروش', 'کم‌شدن موجودی و حساب سود') + row('purchase', 'purchase', 'خرید کالا', 'اضافه‌شدن موجودی') + row('expense', 'expense', 'هزینه', 'اجاره، حمل، تبلیغات و مانند آن') + `<button class="act" data-a="pickAdjust"><span class="ic adjust">${ic('adjust')}</span><span>تعدیل موجودی<small>شمارش انبار، ضایعات، اصلاح</small></span></button>`);
}
function shopsSheet() {
  openSheet('فروشگاه‌ها', S.shops.map(s => `<button class="act" data-a="switch" data-id="${s.id}"><span class="ic ${s.id === S.active ? 'sale' : 'purchase'}">${ic(s.id === S.active ? 'check' : 'box')}</span><span>${esc(s.name)}<small>${fa(s.products.filter(p => !p.archived).length)} کالا</small></span></button>`).join('') + `<button class="btn ghost block" data-a="addshop">${ic('plus', 'sm')}فروشگاه جدید</button>`);
}
function addShopSheet() {
  openSheet('فروشگاه جدید', `<form id="shopForm" data-form="newshop"><label class="f"><span>نام فروشگاه</span><input class="in" name="name" maxlength="60" autocomplete="off"></label><label class="f"><span>نام صاحب فروشگاه (اختیاری)</span><input class="in" name="owner" maxlength="60"></label>${seg('currency', [['toman', 'تومان'], ['rial', 'ریال']], 'toman')}<div id="formErr"></div></form>`, `<button class="btn primary block" data-a="createShop">ساخت فروشگاه</button>`);
}
function settingsSheet() {
  const sh = shop(), arch = sh.products.filter(p => p.archived);
  openSheet('تنظیمات', `<form id="sf" data-form="shopedit"><div class="card"><h2>فروشگاه</h2><label class="f"><span>نام فروشگاه</span><input class="in" name="name" maxlength="60" value="${esc(sh.name)}"></label><label class="f"><span>صاحب فروشگاه</span><input class="in" name="owner" maxlength="60" value="${esc(sh.owner)}"></label>${seg('currency', [['toman', 'تومان'], ['rial', 'ریال']], sh.currency || 'toman')}<div id="formErr"></div><button type="button" class="btn ghost block" data-a="saveShop">ذخیره‌ی مشخصات</button></div></form>
  <div class="card"><h2>اطلاعات</h2><button class="act" data-a="xlsx"><span class="ic purchase">${ic('download')}</span><span>خروجی اکسل<small>کالاها، فروش، خرید، هزینه و سود هر کالا</small></span></button><button class="act" data-a="backup"><span class="ic adjust">${ic('download')}</span><span>پشتیبان‌گیری<small>ذخیره‌ی همه‌ی اطلاعات در یک فایل</small></span></button><button class="act" data-a="restore" style="margin-bottom:0"><span class="ic sale">${ic('plus')}</span><span>بازیابی از پشتیبان<small>جایگزین اطلاعات فعلی می‌شود</small></span></button></div>
  ${arch.length ? `<div class="card"><h2>کالاهای بایگانی‌شده</h2><div class="list">${arch.map(p => `<div class="item"><div class="grow t">${esc(p.name)}</div><button class="link" data-a="unarchive" data-id="${p.id}">بازگردانی</button></div>`).join('')}</div></div>` : ''}
  ${window._installEvt ? `<button class="btn ghost block" style="margin-bottom:12px" data-a="install">نصب ${APP_NAME} روی گوشی</button>` : ''}
  <p class="muted small">اطلاعات فقط روی همین گوشی ذخیره می‌شود و جایی ارسال نمی‌شود. برای جلوگیری از گم‌شدن، گاهی پشتیبان بگیرید.<br>${APP_NAME} · نسخه‌ی ${fa(APP_VERSION)}</p>
  <button class="btn danger block" data-a="delshop">حذف این فروشگاه</button>`);
}
function debtsSheet() {
  const ob = openBalances(), sec = (title, obj, kind) => Object.keys(obj).length ? `<div class="card"><h2>${title}</h2><div class="list">${Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="item"><div class="grow"><div class="t">${esc(k)}</div></div><div class="end"><b>${N(v)}</b></div><button class="btn ghost" style="min-height:38px;padding:4px 12px" data-a="settle" data-kind="${kind}" data-party="${esc(k)}">تسویه شد</button></div>`).join('')}</div></div>` : '';
  openSheet('طلب و بدهی', (sec('طلب از مشتری‌ها', ob.rec, 'sale') + sec('بدهی به تأمین‌کننده‌ها', ob.pay, 'purchase')) || emptyBox('همه‌چیز تسویه است'));
}
