'use strict';
/* ============ تنظیمات اپ ============ */
const APP_NAME = 'کاسب‌یار';            // برای تغییر نام: اینجا، manifest.webmanifest و index.html
const APP_VERSION = '1.0.0';
const STORE_KEY = 'kasebyar.v1';
const PREMIUM = { enabled: false };    // وقتی پرداخت درون‌برنامه‌ای اضافه شد، true می‌شود
function gate(/* feature */) { return true; } // محل قفل‌کردن امکانات پولی در آینده

/* ============ ابزارهای عمومی ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const fa = s => String(s).replace(/\d/g, d => FA_DIGITS[d]);
const p2 = n => String(n).padStart(2, '0');

function normDigits(s) {
  return String(s == null ? '' : s)
    .replace(/[۰-۹]/g, d => FA_DIGITS.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}
function parseNum(s) {
  if (typeof s === 'number') return isFinite(s) ? s : 0;
  const t = normDigits(s).replace(/[٬,،\s]/g, '').replace(/٫/g, '.');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
}
// عدد با جداکننده هزارگان و ارقام فارسی (متن ساده)
function fmt(n, maxDec) {
  n = Number(n) || 0;
  const neg = n < 0; n = Math.abs(n);
  const dec = maxDec == null ? 3 : maxDec;
  let s = (Math.round(n * Math.pow(10, dec)) / Math.pow(10, dec)).toString();
  if (/e/i.test(s)) s = n.toFixed(dec);
  let [i, f] = s.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return (neg ? '-' : '') + fa(i) + (f ? '٫' + fa(f) : '');
}
// قطعه‌ی HTML امن برای RTL (علامت منفی سمت چپ عدد می‌ماند)
const N = (n, maxDec) => `<span class="n">${fmt(n, maxDec == null ? 0 : maxDec)}</span>`;
const Q = n => `<span class="n">${fmt(n, 3)}</span>`;

/* ============ تقویم جلالی ============ */
const J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const _div = (a, b) => ~~(a / b), _mod = (a, b) => a - ~~(a / b) * b;
const _breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
function jalCal(jy) {
  const bl = _breaks.length; let gy = jy + 621, leapJ = -14, jp = _breaks[0], jm, jump, leap, leapG, march, n, i;
  if (jy < jp || jy >= _breaks[bl - 1]) throw new Error('Invalid Jalaali year ' + jy);
  for (i = 1; i < bl; i++) {
    jm = _breaks[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ += _div(jump, 33) * 8 + _div(_mod(jump, 33), 4); jp = jm;
  }
  n = jy - jp;
  leapJ += _div(n, 33) * 8 + _div(_mod(n, 33) + 3, 4);
  if (_mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = _div(gy, 4) - _div((_div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + _div(jump + 4, 33) * 33;
  leap = _mod(_mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  let d = _div((gy + _div(gm - 8, 6) + 100100) * 1461, 4) + _div(153 * _mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - _div(_div(gy + 100100 + _div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + _div(_div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = _div(_mod(j, 1461), 4) * 5 + 308;
  const gd = _div(_mod(i, 153), 5) + 1, gm = _mod(_div(i, 153), 12) + 1, gy = _div(j, 1461) - 100100 + _div(8 - gm, 6);
  return { gy, gm, gd };
}
function j2d(jy, jm, jd) { const r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - _div(jm, 7) * (jm - 7) + jd - 1; }
function d2j(jdn) {
  const gy = d2g(jdn).gy; let jy = gy - 621; const r = jalCal(jy), jdn1f = g2d(gy, 3, r.march); let jd, jm, k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) { jm = 1 + _div(k, 31); jd = _mod(k, 31) + 1; return { jy, jm, jd }; }
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  jm = 7 + _div(k, 30); jd = _mod(k, 30) + 1;
  return { jy, jm, jd };
}
const isoToJ = iso => { const [y, m, d] = iso.split('-').map(Number); return d2j(g2d(y, m, d)); };
const jToIso = (jy, jm, jd) => { const g = d2g(j2d(jy, jm, jd)); return `${g.gy}-${p2(g.gm)}-${p2(g.gd)}`; };
const jMonthLen = (jy, jm) => jm <= 6 ? 31 : jm <= 11 ? 30 : (jalCal(jy).leap === 0 ? 30 : 29);
function todayISO() { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
function dstr(iso) { if (!iso) return ''; const j = isoToJ(iso); return fa(`${j.jy}/${p2(j.jm)}/${p2(j.jd)}`); }
function dstrAscii(iso) { if (!iso) return ''; const j = isoToJ(iso); return `${j.jy}/${p2(j.jm)}/${p2(j.jd)}`; }
function dlong(iso) {
  const j = isoToJ(iso), [y, m, d] = iso.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${fa(j.jd)} ${J_MONTHS[j.jm - 1]}`;
}
function periodRange(key, from, to) {
  const t = todayISO(), j = isoToJ(t);
  switch (key) {
    case 'today': return [t, t];
    case 'week': return [addDays(t, -6), t];
    case 'month': return [jToIso(j.jy, j.jm, 1), jToIso(j.jy, j.jm, jMonthLen(j.jy, j.jm))];
    case 'prev': { let y = j.jy, m = j.jm - 1; if (m < 1) { m = 12; y--; } return [jToIso(y, m, 1), jToIso(y, m, jMonthLen(y, m))]; }
    case 'year': return [jToIso(j.jy, 1, 1), jToIso(j.jy, 12, jMonthLen(j.jy, 12))];
    case 'custom': return [from || t, to || t];
    default: return ['0000-00-00', '9999-99-99'];
  }
}
const PERIOD_NAMES = { today: 'امروز', week: '۷ روز اخیر', month: 'این ماه', prev: 'ماه قبل', year: 'امسال', custom: 'بازه دلخواه', all: 'همه‌ی زمان‌ها' };

/* ============ ذخیره‌سازی (فقط روی گوشی) ============ */
let S;
function freshState() { return { v: 1, shops: [], active: null, seq: 1, lastBackup: 0 }; }
function load() {
  try { S = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.shops)) S = freshState();
  if (S.active == null || !S.shops.find(s => s.id === S.active)) S.active = S.shops[0] ? S.shops[0].id : null;
}
let storageFailed = false;
function save() {
  invalidate();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); storageFailed = false; }
  catch (e) { if (!storageFailed) toast('ذخیره‌سازی ناموفق بود؛ فضای حافظه‌ی مرورگر را بررسی کنید', 'err'); storageFailed = true; }
}
const nid = () => S.seq++;
const shop = () => S.shops.find(s => s.id === S.active) || null;
const cur = () => (shop() && shop().currency === 'rial') ? 'ریال' : 'تومان';

/* ============ موتور محاسبه: موجودی، میانگین بها، سود ============ */
// موجودی و بهای میانگین موزون هر کالا با بازپخش همه‌ی رویدادها به ترتیب تاریخ ساخته می‌شود؛
// بنابراین ویرایش یا حذف هر تراکنش قدیمی، همه‌ی اعداد را درست و یکدست نگه می‌دارد.
const EPS = 1e-9;
function calcOn(products, txs) {
  const by = {};
  products.forEach(p => by[p.id] = { qty: 0, avg: p.buy || 0, sold: 0, rev: 0, cogs: 0, bought: 0, spent: 0 });
  const ev = txs.filter(t => t.pid && by[t.pid]).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);
  const d = {}, errors = [];
  for (const t of ev) {
    const s = by[t.pid];
    if (t.type === 'purchase' || t.type === 'open') {
      const before = Math.max(s.qty, 0);
      s.avg = (before + t.qty) > 0 ? (before * s.avg + t.qty * t.price) / (before + t.qty) : t.price;
      s.qty += t.qty;
      if (t.type === 'purchase') { s.bought += t.qty; s.spent += t.qty * t.price; }
    } else if (t.type === 'sale') {
      const cogs = t.qty * s.avg, rev = t.qty * t.price - (t.discount || 0);
      d[t.id] = { cogs, rev, profit: rev - cogs };
      s.qty -= t.qty; s.sold += t.qty; s.rev += rev; s.cogs += cogs;
      if (s.qty < -EPS) errors.push({ pid: t.pid, date: t.date });
    } else if (t.type === 'adjust') {
      if (t.qty < 0) {
        const loss = -t.qty * s.avg;
        d[t.id] = { loss: t.reason === 'waste' ? loss : 0, unit: s.avg };
        s.qty += t.qty;
        if (s.qty < -EPS) errors.push({ pid: t.pid, date: t.date });
      } else { d[t.id] = { loss: 0, unit: s.avg }; s.qty += t.qty; }
    }
  }
  return { by, d, errors };
}
let CACHE = null;
function invalidate() { CACHE = null; }
function calc() { if (!CACHE) { const sh = shop(); CACHE = sh ? calcOn(sh.products, sh.tx) : { by: {}, d: {}, errors: [] }; } return CACHE; }
function stockOf(pid) { const s = calc().by[pid]; return s ? s.qty : 0; }
function avgOf(pid) { const s = calc().by[pid]; return s ? s.avg : 0; }
function productById(id) { const sh = shop(); return sh ? sh.products.find(p => p.id === id) : null; }

function summary(from, to) {
  const sh = shop(), c = calc();
  const r = { sales: 0, cogs: 0, gross: 0, expenses: 0, waste: 0, net: 0, count: 0, purchases: 0, items: 0 };
  if (!sh) return r;
  for (const t of sh.tx) {
    if (t.date < from || t.date > to) continue;
    if (t.type === 'sale') { const x = c.d[t.id]; if (!x) continue; r.sales += x.rev; r.cogs += x.cogs; r.count++; r.items += t.qty; }
    else if (t.type === 'expense') r.expenses += t.amount;
    else if (t.type === 'purchase') r.purchases += t.qty * t.price;
    else if (t.type === 'adjust') { const x = c.d[t.id]; if (x) r.waste += x.loss || 0; }
  }
  r.gross = r.sales - r.cogs;
  r.net = r.gross - r.expenses - r.waste;
  return r;
}
function stockTotals() {
  const sh = shop(), c = calc(); let value = 0, units = 0, low = [], out = 0, n = 0;
  if (!sh) return { value, units, low, out, n };
  for (const p of sh.products) {
    if (p.archived) continue;
    n++;
    const s = c.by[p.id]; if (!s) continue;
    value += Math.max(s.qty, 0) * s.avg; units += Math.max(s.qty, 0);
    if (s.qty <= EPS) out++;
    if (p.min > 0 && s.qty <= p.min + EPS) low.push(p);
  }
  low.sort((a, b) => stockOf(a.id) - stockOf(b.id));
  return { value, units, low, out, n };
}
// طلب از مشتری‌ها و بدهی به تأمین‌کننده‌ها (تراکنش‌های تسویه‌نشده)
function openBalances() {
  const sh = shop(), c = calc(); const rec = {}, pay = {}; let recT = 0, payT = 0;
  if (!sh) return { rec, pay, recT, payT };
  for (const t of sh.tx) {
    if (t.paid !== false) continue;
    if (t.type === 'sale' && c.d[t.id]) { const k = t.party || 'بدون نام'; rec[k] = (rec[k] || 0) + c.d[t.id].rev; recT += c.d[t.id].rev; }
    if (t.type === 'purchase') { const k = t.party || 'بدون نام'; const v = t.qty * t.price; pay[k] = (pay[k] || 0) + v; payT += v; }
  }
  return { rec, pay, recT, payT };
}
function validateTxs(products, txs) {
  const r = calcOn(products, txs);
  if (!r.errors.length) return null;
  const e = r.errors[0], p = products.find(x => x.id === e.pid);
  return `موجودی «${p ? p.name : ''}» در تاریخ ${dstr(e.date)} منفی می‌شود. ابتدا خرید یا موجودی اولیه را بررسی کنید.`;
}

/* ============ عملیات روی داده ============ */
function addShop(name, owner, currency) {
  const sh = { id: nid(), name: name.trim(), owner: (owner || '').trim(), currency: currency || 'toman', created: Date.now(), products: [], tx: [] };
  S.shops.push(sh); S.active = sh.id; save(); return sh;
}
function addTxChecked(tx) {
  const sh = shop(); tx.id = nid(); tx.created = Date.now();
  const err = validateTxs(sh.products, sh.tx.concat([tx]));
  if (err) { S.seq--; return err; }
  sh.tx.push(tx); save(); return null;
}
function updateTxChecked(id, patch) {
  const sh = shop(); const i = sh.tx.findIndex(t => t.id === id); if (i < 0) return 'تراکنش پیدا نشد';
  const nt = Object.assign({}, sh.tx[i], patch);
  const list = sh.tx.slice(); list[i] = nt;
  const err = validateTxs(sh.products, list);
  if (err) return err;
  sh.tx[i] = nt; save(); return null;
}
function deleteTxChecked(id) {
  const sh = shop(); const list = sh.tx.filter(t => t.id !== id);
  const err = validateTxs(sh.products, list);
  if (err) return err;
  sh.tx = list; save(); return null;
}
function addProduct(f) {
  const sh = shop();
  const p = { id: nid(), name: f.name.trim(), code: f.code || '', cat: f.cat || '', unit: f.unit || 'عدد', buy: f.buy || 0, sell: f.sell || 0, min: f.min || 0, note: f.note || '' };
  sh.products.push(p);
  if (f.stock > 0) sh.tx.push({ id: nid(), created: Date.now(), type: 'open', date: f.date || todayISO(), pid: p.id, qty: f.stock, price: f.buy || 0, paid: true, note: '' });
  save(); return p;
}
function backupData() { return { app: 'kasebyar', version: 1, exported: new Date().toISOString(), state: S }; }

/* ============ پشتیبان‌گیری و دانلود ============ */
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function blobToBase64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); }); }
// داخل اپ اندروید دانلود مرورگر کار نمی‌کند؛ فایل در حافظه‌ی موقت نوشته و از منوی «اشتراک‌گذاری» اندروید ذخیره یا ارسال می‌شود
async function nativeSave(blob, name) {
  const P = window.Capacitor.Plugins, ext = (name.match(/\.[A-Za-z0-9]+$/) || ['.dat'])[0], safe = 'kasebyar-' + todayISO() + ext;
  const r = await P.Filesystem.writeFile({ path: safe, data: await blobToBase64(blob), directory: 'CACHE' });
  await P.Share.share({ title: safe, url: r.uri, dialogTitle: 'ذخیره یا ارسال فایل' });
}
function download(blob, name) {
  if (isNative()) { nativeSave(blob, name).catch(e => { if (!/cancel|dismiss/i.test(String((e && e.message) || e))) toast('ذخیره‌ی فایل ناموفق بود', 'err'); }); return; }
  const a = document.createElement('a'); const url = URL.createObjectURL(blob);
  a.href = url; a.download = name.replace(/[\\/:*?"<>|]/g, '-'); document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
}
