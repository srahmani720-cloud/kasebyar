'use strict';
const A = {};
const num = (el) => parseNum(el.value);
function fmtMoneyInput(el) { const d = normDigits(el.value).replace(/[^\d]/g, ''); el.value = d ? fa(d.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')) : ''; }
function fmtQtyInput(el) { let s = normDigits(el.value).replace(/٫/g, '.').replace(/[^\d.]/g, ''); const i = s.indexOf('.'); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, 3); el.value = fa(s).replace('.', '٫'); }
const failIn = m => { const b = $('#formErr'); if (b) b.innerHTML = `<div class="err" role="alert">${esc(m)}</div>`; };

/* ---- پیمایش ---- */
A.tab = el => { U.tab = el.dataset.v; closeIfOpen(); render(); window.scrollTo(0, 0); };
function closeIfOpen() { if (sheetOpen) { $('#sheetRoot').innerHTML = ''; sheetOpen = false; try { if (history.state && history.state.sheet) history.back(); } catch (e) { } } }
A.fab = () => fabSheet();
A.hp = el => { U.hp = el.dataset.v; render(); };
A.rp = el => { U.rp = el.dataset.v; if (U.rp === 'custom' && !U.rfrom) { U.rfrom = addDays(todayISO(), -30); U.rto = todayISO(); } render(); };
A.pf = el => { U.pf = el.dataset.v; render(); };
A.lf = el => { U.lf = el.dataset.v; render(); };
A.close = () => closeSheet();
A.scrim = (el, e) => { if (e.target === el) closeSheet(); };
A.toastAct = () => { const f = window._toastFn; $('#toast').innerHTML = ''; if (f) f(); };
A.dlgNo = () => closeDlg();
A.dlgYes = () => { const f = window._dlgFn; closeDlg(); if (f) f(); };
A.seg = el => {
  const box = el.closest('[data-seg]'); $$('button', box).forEach(b => b.classList.toggle('on', b === el)); $('input[type=hidden]', box).value = el.dataset.v;
  if (box.dataset.seg === 'mode') { const m = el.dataset.v; $('#afLabel').textContent = m === 'set' ? 'موجودی واقعی که شمردید' : m === 'inc' ? 'چند واحد اضافه شود؟' : 'چند واحد کم شود؟'; $('#reasonBox').hidden = m !== 'dec'; }
};

/* ---- ساخت و تغییر فروشگاه ---- */
A.createShop = () => {
  const f = $('#shopForm'), name = f.name.value.trim(); if (!name) return failIn('نام فروشگاه را وارد کنید');
  addShop(name, f.owner.value, f.currency.value); U.tab = 'home';
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  if (sheetOpen) closeSheet(); else render();
  toast('فروشگاه ساخته شد. حالا اولین کالا را اضافه کنید.');
};
A.shops = () => shopsSheet();
A.addshop = () => addShopSheet();
A.switch = el => { S.active = +el.dataset.id; save(); closeSheet(); };
A.settings = () => settingsSheet();
A.saveShop = () => { const f = $('#sf'), name = f.name.value.trim(); if (!name) return failIn('نام فروشگاه را وارد کنید'); const sh = shop(); sh.name = name; sh.owner = f.owner.value.trim(); sh.currency = f.currency.value; save(); closeSheet(); toast('ذخیره شد'); };
A.delshop = () => ask(`فروشگاه «${shop().name}» با همه‌ی کالاها و تراکنش‌هایش برای همیشه حذف شود؟ (ابتدا پشتیبان بگیرید.)`, 'حذف فروشگاه', () => { S.shops = S.shops.filter(s => s.id !== S.active); S.active = S.shops[0] ? S.shops[0].id : null; save(); closeIfOpen(); render(); toast('فروشگاه حذف شد'); }, true);

/* ---- کالا ---- */
A.newproduct = () => productForm();
A.editproduct = el => productForm(+el.dataset.id);
A.product = el => productView(+el.dataset.id);
A.saveProduct = () => {
  const f = $('#pf'), id = +f.dataset.id || 0, name = f.name.value.trim(); if (!name) return failIn('نام کالا را وارد کنید');
  const sh = shop(); if (sh.products.some(p => !p.archived && p.id !== id && p.name === name)) return failIn('کالایی با همین نام دارید');
  const d = { name, code: f.code.value.trim(), cat: f.cat.value.trim(), unit: f.unit.value.trim() || 'عدد', buy: num(f.buy), sell: num(f.sell), min: num(f.min), note: f.note.value.trim(), stock: f.stock ? num(f.stock) : 0 };
  if (id) { Object.assign(productById(id), { name: d.name, code: d.code, cat: d.cat, unit: d.unit, buy: d.buy, sell: d.sell, min: d.min, note: d.note }); save(); closeSheet(); }
  else { addProduct(d); closeSheet(); }
  toast('کالا ذخیره شد');
};
A.delproduct = el => {
  const id = +el.dataset.id, sh = shop(), used = sh.tx.some(t => t.pid === id);
  ask(used ? 'این کالا تراکنش دارد، پس بایگانی می‌شود. در گزارش‌ها می‌ماند ولی در لیست دیده نمی‌شود.' : 'این کالا حذف شود؟', used ? 'بایگانی' : 'حذف', () => {
    if (used) productById(id).archived = true; else sh.products = sh.products.filter(p => p.id !== id);
    save(); closeSheet();
  }, true);
};
A.unarchive = el => { productById(+el.dataset.id).archived = false; save(); settingsSheet(); };
A.step = el => {
  const pid = +el.dataset.id, d = +el.dataset.d, sh = shop();
  if (d < 0 && stockOf(pid) < 1 - EPS) return toast('موجودی کمتر از یک است', 'err');
  const last = sh.tx.slice().reverse().find(t => t.quick && t.pid === pid && t.date === todayISO() && Date.now() - t.created < 120000);
  let err;
  if (last) { const nq = last.qty + d; err = nq === 0 ? deleteTxChecked(last.id) : updateTxChecked(last.id, { qty: nq, created: Date.now() }); }
  else err = addTxChecked({ type: 'adjust', date: todayISO(), pid, qty: d, reason: 'count', note: '', quick: true, paid: true });
  if (err) return toast(err, 'err');
  render();
};
A.adjust = el => adjustForm(+el.dataset.id);
A.pickAdjust = () => pickAdjustSheet();
A.saveAdjust = () => {
  const f = $('#af'), pid = +f.dataset.pid, cur_ = stockOf(pid), mode = f.mode.value, v = num(f.qty);
  if (f.qty.value.trim() === '' || v < 0) return failIn('عدد را وارد کنید');
  let delta = mode === 'set' ? v - cur_ : mode === 'inc' ? v : -v;
  delta = Math.round(delta * 1000) / 1000;
  if (delta === 0) return failIn('تغییری در موجودی ایجاد نمی‌شود');
  const reason = (mode === 'dec' && f.reason.value === 'waste') ? 'waste' : 'count';
  const err = addTxChecked({ type: 'adjust', date: readDate(f, 'date'), pid, qty: delta, reason, note: f.note.value.trim(), paid: true });
  if (err) return failIn(err);
  closeSheet(); toast('موجودی اصلاح شد');
};

/* ---- تراکنش‌ها ---- */
A.newtx = el => { const v = el.dataset.v; if (v === 'expense') txForm('expense'); else txForm(v, null, { pid: el.dataset.pid ? +el.dataset.pid : null }); };
A.edittx = el => { const t = shop().tx.find(x => x.id === +el.dataset.id); if (!t) return; if (t.type === 'adjust' || t.type === 'open') adjustEdit(t); else txForm(t.type, t.id); };
function adjustEdit(t) {
  const p = productById(t.pid);
  openSheet(TX_TITLES[t.type], `<div class="card">${lrow('کالا', esc(p ? p.name : ''))}${lrow('تاریخ', dstr(t.date))}${lrow('تغییر موجودی', `${t.qty < 0 ? '−' : '+'}${Q(Math.abs(t.qty))} ${esc(p ? p.unit : '')}`)}${t.note && !t.quick ? lrow('توضیح', esc(t.note)) : ''}</div>`, `<button class="btn danger block" data-a="deltx" data-id="${t.id}">${ic('trash', 'sm')}حذف و برگرداندن موجودی</button>`);
}
A.pick = el => {
  const f = $('#txf'), id = +el.dataset.id, p = productById(id); f.dataset.pid = id; $('#pickBox').innerHTML = pickerHtml(id);
  if (!+f.dataset.id) { const pr = f.dataset.type === 'sale' ? p.sell : p.buy; f.price.value = pr ? fmt(pr, 0) : ''; }
  liveUpdate(); f.qty.focus(); f.qty.select();
};
A.unpick = () => { const f = $('#txf'); f.dataset.pid = ''; $('#pickBox').innerHTML = pickerHtml(null); $('#pickRes').innerHTML = pickResults('', 'pick'); liveUpdate(); };
A.saveTx = el => {
  const f = $('#txf'), type = f.dataset.type, id = +f.dataset.id || 0, next = !!el.dataset.next, date = readDate(f, 'date'), note = f.note.value.trim();
  let tx;
  if (type === 'expense') {
    const amount = num(f.amount); if (!(amount > 0)) return failIn('مبلغ هزینه را وارد کنید');
    tx = { type, date, amount, cat: f.cat.value.trim(), note, paid: true };
  } else {
    const pid = +f.dataset.pid; if (!pid) return failIn('کالا را انتخاب کنید');
    const qty = num(f.qty), price = num(f.price), discount = f.discount ? num(f.discount) : 0;
    if (!(qty > 0)) return failIn('تعداد باید بیشتر از صفر باشد');
    if (type === 'purchase' && !(price > 0)) return failIn('قیمت خرید را وارد کنید');
    if (discount > qty * price) return failIn('تخفیف از مبلغ فروش بیشتر است');
    tx = { type, date, pid, qty, price, discount, party: f.party.value.trim(), paid: f.paid.value === '1', method: f.method ? f.method.value : '', note };
  }
  const err = id ? updateTxChecked(id, tx) : addTxChecked(tx);
  if (err) return failIn(err);
  if (type === 'purchase') { const p = productById(tx.pid); if (p && !id) { p.buy = tx.price; save(); } }
  toast(id ? 'تغییرات ذخیره شد' : TX_TITLES[type] + ' ثبت شد');
  if (next) { txForm(type, null, { keep: { date, party: tx.party, paid: tx.paid, method: tx.method } }); render(); }
  else closeSheet();
};
A.deltx = el => ask('این تراکنش حذف شود؟ موجودی و سود دوباره محاسبه می‌شود.', 'حذف', () => { const err = deleteTxChecked(+el.dataset.id); if (err) return toast(err, 'err'); closeSheet(); toast('حذف شد'); }, true);
A.debts = () => debtsSheet();
A.settle = el => {
  const kind = el.dataset.kind, party = el.dataset.party;
  shop().tx.forEach(t => { if (t.paid === false && t.type === kind && (t.party || 'بدون نام') === party) t.paid = true; });
  save(); debtsSheet(); render();
};

/* ---- خروجی‌ها ---- */
A.xlsx = () => {
  if (!gate('xlsx')) return;
  try { download(buildShopWorkbook(), `${shop().name}-${dstrAscii(todayISO()).replace(/\//g, '-')}.xlsx`); toast('فایل اکسل ساخته شد'); }
  catch (e) { console.error(e); toast('ساخت فایل اکسل ناموفق بود', 'err'); }
};
A.backup = () => {
  download(new Blob([JSON.stringify(backupData())], { type: 'application/json' }), `${APP_NAME}-پشتیبان-${dstrAscii(todayISO()).replace(/\//g, '-')}.json`);
  S.lastBackup = Date.now(); save(); toast('فایل پشتیبان ذخیره شد'); render();
};
A.restore = () => { const i = $('#fileIn'); i.value = ''; i.click(); };
A.install = () => { const e = window._installEvt; if (e) { e.prompt(); window._installEvt = null; } };
A.demo = () => { seedDemo(); U.tab = 'home'; render(); toast('فروشگاه نمونه ساخته شد؛ هر وقت خواستید حذفش کنید.'); };

function seedDemo() {
  const sh = addShop('فروشگاه نمونه', '', 'toman'); let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const items = [['کابل شارژ', 'لوازم جانبی', 60000, 120000, 8], ['پاوربانک ۱۰۰۰۰', 'لوازم جانبی', 450000, 690000, 4], ['هندزفری', 'صوتی', 180000, 320000, 5], ['قاب گوشی', 'لوازم جانبی', 70000, 160000, 10], ['فلش ۳۲ گیگ', 'ذخیره‌سازی', 220000, 340000, 3], ['محافظ صفحه', 'لوازم جانبی', 25000, 90000, 10]];
  const start = addDays(todayISO(), -36);
  const ps = items.map(([name, cat, buy, sell, min]) => addProduct({ name, cat, buy, sell, min, unit: 'عدد', stock: 30, date: start }));
  for (let d = -35; d <= 0; d++) {
    const date = addDays(todayISO(), d);
    if (d === -18) ps.forEach(p => { sh.tx.push({ id: nid(), created: Date.now(), type: 'purchase', date, pid: p.id, qty: 20, price: Math.round(p.buy * 1.06), paid: true, party: 'عمده‌فروشی مرکزی', note: '' }); });
    const n = Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) { const p = ps[Math.floor(rnd() * ps.length)], q = 1 + Math.floor(rnd() * 3); sh.tx.push({ id: nid(), created: Date.now(), type: 'sale', date, pid: p.id, qty: q, price: p.sell, discount: 0, paid: rnd() > 0.1, party: '', method: 'cash', note: '' }); }
    if (d % 12 === 0) sh.tx.push({ id: nid(), created: Date.now(), type: 'expense', date, amount: 150000 + Math.floor(rnd() * 100000), cat: 'حمل و ارسال', note: '', paid: true });
  }
  if (validateTxs(sh.products, sh.tx)) { sh.tx = sh.tx.filter(t => t.type !== 'sale'); }
  save();
}

/* ============ رویدادها ============ */
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el) return; const fn = A[el.dataset.a]; if (fn) { if (el.tagName !== 'INPUT') e.preventDefault(); fn(el, e); } });
document.addEventListener('submit', e => { e.preventDefault(); const b = e.target.closest('.sheet') ? $('.sheet-foot [data-a]', e.target.closest('.sheet')) : $('.btn.primary', e.target); if (b) b.click(); });
document.addEventListener('input', e => {
  const el = e.target;
  if (el.classList.contains('money')) fmtMoneyInput(el); else if (el.classList.contains('qty')) fmtQtyInput(el);
  if (el.classList.contains('pq')) { const r = $('#pickRes'); if (r) r.innerHTML = pickResults(el.value.trim(), el.dataset.act); }
  if (el.id === 'pq' || el.id === 'lq') { if (el.id === 'pq') U.pq = el.value; else U.lq = el.value; const id = el.id, pos = el.selectionStart; render(); const n = $('#' + id); n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { } }
  if (el.closest('#txf')) liveUpdate();
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.ch === 'dsel') { const box = el.closest('[data-date]'); fixDays(box); }
  const cb = el.closest('#customBox'); if (cb) { U.rfrom = readDate(cb, 'from'); U.rto = readDate(cb, 'to'); render(); }
});
$('#fileIn').addEventListener('change', e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result); if (!d || d.app !== 'kasebyar' || !d.state || !Array.isArray(d.state.shops)) throw new Error('bad');
      ask('اطلاعات فعلی این گوشی با فایل پشتیبان جایگزین شود؟', 'بازیابی', () => {
        S = d.state; let mx = S.seq || 1; S.shops.forEach(s => { s.products = s.products || []; s.tx = s.tx || []; s.products.concat(s.tx, [s]).forEach(o => { if (o.id >= mx) mx = o.id + 1; }); }); S.seq = mx; S.active = S.shops[0] ? S.shops[0].id : null;
        save(); closeIfOpen(); U.tab = 'home'; render(); toast('اطلاعات بازیابی شد');
      }, true);
    } catch (x) { toast('این فایل، پشتیبان ' + APP_NAME + ' نیست', 'err'); }
  };
  r.readAsText(file);
});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window._installEvt = e; });

/* ============ شروع ============ */
load(); render();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
if (!window.Capacitor && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });


/* ---- اسکن بارکد کالا (BarcodeDetector / دوربین مرورگر) ---- */
let barcodeStream = null, barcodeTimer = null, barcodeBusy = false;
function stopBarcodeCamera() {
  if (barcodeTimer) { clearInterval(barcodeTimer); barcodeTimer = null; }
  if (barcodeStream) { barcodeStream.getTracks().forEach(t => t.stop()); barcodeStream = null; }
  barcodeBusy = false;
}
A.scanBarcode = async () => {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return toast('اسکن بارکد در این مرورگر پشتیبانی نمی‌شود؛ کد را دستی وارد کنید.', 'err');
  }
  const input = $('#pf [name="code"]');
  if (!input) return;
  const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'codabar', 'qr_code'];
  let detector;
  try { detector = new BarcodeDetector({ formats }); }
  catch (e) { try { detector = new BarcodeDetector(); } catch (x) { return toast('راه‌اندازی اسکنر بارکد ناموفق بود.', 'err'); } }
  openSheet('اسکن بارکد', '<p class="muted">بارکد را مقابل دوربین قرار دهید.</p><video id="barcodeVideo" autoplay playsinline muted style="display:block;width:100%;max-height:55vh;object-fit:cover;border-radius:14px;background:#111"></video><div id="barcodeErr" class="muted small" style="margin-top:10px"></div>', '<button type="button" class="btn ghost block" data-a="cancelBarcode">بستن اسکنر</button>');
  try {
    barcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    const video = $('#barcodeVideo');
    if (!video || !video.isConnected) { stopBarcodeCamera(); return; }
    video.srcObject = barcodeStream;
    await video.play();
    barcodeTimer = setInterval(async () => {
      if (!video.isConnected) { stopBarcodeCamera(); return; }
      if (barcodeBusy || video.readyState < 2) return;
      barcodeBusy = true;
      try {
        const found = await detector.detect(video);
        if (found && found.length && found[0].rawValue) {
          const code = found[0].rawValue.trim();
          stopBarcodeCamera();
          const target = $('#pf [name="code"]');
          if (target) { target.value = code.slice(0, 30); target.dispatchEvent(new Event('input', { bubbles: true })); }
          closeSheet(); toast('بارکد خوانده شد');
        }
      } catch (e) { /* فریم نامناسب؛ اسکن در فریم بعد تکرار می‌شود */ }
      finally { barcodeBusy = false; }
    }, 250);
  } catch (e) {
    stopBarcodeCamera();
    const err = $('#barcodeErr');
    if (err) err.textContent = 'دسترسی دوربین ممکن نشد. مجوز دوربین را بررسی کنید یا کد را دستی وارد کنید.';
  }
};
A.cancelBarcode = () => { stopBarcodeCamera(); closeSheet(); };
function installBarcodeButton() {
  const input = $('#pf [name="code"]');
  if (!input || input.parentElement.querySelector('[data-a="scanBarcode"]')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost'; b.dataset.a = 'scanBarcode';
  b.style.cssText = 'margin-top:8px;width:100%';
  b.textContent = 'اسکن بارکد با دوربین';
  input.parentElement.appendChild(b);
}
const barcodeFormObserver = new MutationObserver(installBarcodeButton);
barcodeFormObserver.observe(document.body, { childList: true, subtree: true });
installBarcodeButton();
