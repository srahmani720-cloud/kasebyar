'use strict';
/* سازنده‌ی فایل اکسل (.xlsx) بدون هیچ کتابخانه و بدون اینترنت.
   هر شیت: { name, widths:[...], rows:[ [cell,...], ... ] }
   cell: رشته | عدد | { v, s, f }   s: 'h' سرتیتر، 'm' مبلغ، 'q' تعداد، 'p' درصد، 'b' پررنگ، 'bm' جمع مبلغ، 't' عنوان */
const XS = { h: 1, m: 2, q: 3, p: 4, b: 5, bm: 6, t: 7 };

const _crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = _crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

function zipStore(files) {
  const enc = new TextEncoder(), chunks = [], central = []; let offset = 0;
  const now = new Date(), dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    chunks.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + data.length;
  }
  let cdSize = 0; central.forEach(c => cdSize += c.length);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob(chunks.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const xe = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

function sheetXml(sh, first) {
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
  x += `<sheetViews><sheetView workbookViewId="0" rightToLeft="1"${first ? ' tabSelected="1"' : ''}>`;
  if (sh.freeze) x += `<pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/>`;
  x += '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>';
  if (sh.widths) x += '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
  x += '<sheetData>';
  sh.rows.forEach((row, r) => {
    x += `<row r="${r + 1}">`;
    row.forEach((cell, c) => {
      if (cell == null || cell === '') return;
      const ref = colName(c) + (r + 1);
      let v = cell, s = 0, f = null;
      if (typeof cell === 'object') { v = cell.v; s = XS[cell.s] || 0; f = cell.f || null; }
      const sa = s ? ` s="${s}"` : '';
      if (f) x += `<c r="${ref}"${sa}><f>${xe(f)}</f><v>${Number(v) || 0}</v></c>`;
      else if (typeof v === 'number') x += `<c r="${ref}"${sa}><v>${isFinite(v) ? v : 0}</v></c>`;
      else x += `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
    });
    x += '</row>';
  });
  return x + '</sheetData></worksheet>';
}

const XLSX_STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.###"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>' +
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>' +
  '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFD7ECEF"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFBEFC8"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF16213E"/></top><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="8">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="3" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

function buildXlsx(sheets) {
  const names = sheets.map((s, i) => xe(String(s.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'Sheet' + (i + 1)));
  const files = [
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' + names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: XLSX_STYLES }
  ];
  sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s, i === 0) }));
  return zipStore(files);
}

/* ============ ساخت شیت‌های گزارش فروشگاه ============ */
function buildShopWorkbook() {
  const sh = shop(), c = calc(), unit = cur();
  const pname = id => { const p = productById(id); return p ? p.name : '(حذف‌شده)'; };
  const pcode = id => { const p = productById(id); return p ? p.code : ''; };
  const H = arr => arr.map(v => ({ v, s: 'h' }));
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id;
  const METHODS = { cash: 'نقد', card: 'کارتخوان', transfer: 'کارت‌به‌کارت', other: 'سایر' };
  const all = summary('0000-00-00', '9999-99-99'), st = stockTotals(), ob = openBalances();

  const sumRows = [
    [{ v: sh.name, s: 't' }],
    ['صاحب فروشگاه', sh.owner || ''],
    ['تاریخ تهیه‌ی گزارش', dstrAscii(todayISO())],
    ['واحد پول', unit],
    [],
    [{ v: 'خلاصه‌ی کل دوره', s: 'b' }, { v: unit, s: 'b' }],
    ['فروش خالص', { v: all.sales, s: 'm' }],
    ['بهای تمام‌شده‌ی کالای فروخته‌شده', { v: all.cogs, s: 'm' }],
    ['سود ناخالص', { v: all.gross, s: 'm' }],
    ['هزینه‌ها', { v: all.expenses, s: 'm' }],
    ['ضایعات و کسری', { v: all.waste, s: 'm' }],
    [{ v: all.net >= 0 ? 'سود خالص' : 'زیان خالص', s: 'b' }, { v: all.net, s: 'bm' }],
    [],
    ['ارزش موجودی انبار (به بهای میانگین)', { v: st.value, s: 'm' }],
    ['طلب از مشتریان (تسویه‌نشده)', { v: ob.recT, s: 'm' }],
    ['بدهی به تأمین‌کنندگان (تسویه‌نشده)', { v: ob.payT, s: 'm' }]
  ];

  const inv = [H(['کد', 'نام کالا', 'دسته', 'واحد', 'موجودی', 'بهای میانگین', 'قیمت فروش', 'ارزش موجودی', 'حداقل موجودی', 'وضعیت'])];
  const prods = sh.products.filter(p => !p.archived);
  prods.forEach((p, i) => {
    const s = c.by[p.id], r = i + 2;
    const status = s.qty <= EPS ? 'ناموجود' : (p.min > 0 && s.qty <= p.min + EPS ? 'کم‌موجودی' : 'موجود');
    inv.push([p.code, p.name, p.cat, p.unit, { v: s.qty, s: 'q' }, { v: Math.round(s.avg), s: 'm' }, { v: p.sell, s: 'm' }, { v: Math.round(Math.max(s.qty, 0) * s.avg), s: 'm', f: `MAX(E${r},0)*F${r}` }, { v: p.min, s: 'q' }, status]);
  });
  if (prods.length) inv.push(['', { v: 'جمع', s: 'b' }, '', '', '', '', '', { v: prods.reduce((a, p) => a + Math.round(Math.max(c.by[p.id].qty, 0) * c.by[p.id].avg), 0), s: 'bm', f: `SUM(H2:H${prods.length + 1})` }]);

  const sales = [H(['تاریخ', 'کالا', 'کد', 'تعداد', 'قیمت واحد', 'تخفیف', 'مبلغ فروش', 'بهای تمام‌شده', 'سود', 'مشتری', 'تسویه', 'روش پرداخت', 'توضیح'])];
  const stx = sh.tx.filter(t => t.type === 'sale').sort(byDate);
  stx.forEach((t, i) => { const d = c.d[t.id] || { rev: 0, cogs: 0, profit: 0 }, r = i + 2;
    sales.push([dstrAscii(t.date), pname(t.pid), pcode(t.pid), { v: t.qty, s: 'q' }, { v: t.price, s: 'm' }, { v: t.discount || 0, s: 'm' }, { v: Math.round(d.rev), s: 'm', f: `D${r}*E${r}-F${r}` }, { v: Math.round(d.cogs), s: 'm' }, { v: Math.round(d.profit), s: 'm', f: `G${r}-H${r}` }, t.party || '', t.paid === false ? 'تسویه‌نشده' : 'پرداخت‌شده', METHODS[t.method] || '', t.note || '']); });
  if (stx.length) {
    const n = stx.length + 1, keys = ['rev', 'cogs', 'profit'];
    const tot = keys.map(k => stx.reduce((a, t) => a + Math.round((c.d[t.id] || {})[k] || 0), 0));
    sales.push(['', { v: 'جمع', s: 'b' }, '', '', '', '', ...['G', 'H', 'I'].map((col, k) => ({ v: tot[k], s: 'bm', f: `SUM(${col}2:${col}${n})` }))]);
  }

  const buys = [H(['تاریخ', 'کالا', 'کد', 'تعداد', 'قیمت خرید واحد', 'مبلغ کل', 'تأمین‌کننده', 'تسویه', 'توضیح'])];
  const btx = sh.tx.filter(t => t.type === 'purchase').sort(byDate);
  btx.forEach((t, i) => { const r = i + 2; buys.push([dstrAscii(t.date), pname(t.pid), pcode(t.pid), { v: t.qty, s: 'q' }, { v: t.price, s: 'm' }, { v: Math.round(t.qty * t.price), s: 'm', f: `D${r}*E${r}` }, t.party || '', t.paid === false ? 'تسویه‌نشده' : 'پرداخت‌شده', t.note || '']); });
  if (btx.length) buys.push(['', { v: 'جمع', s: 'b' }, '', '', '', { v: Math.round(btx.reduce((a, t) => a + t.qty * t.price, 0)), s: 'bm', f: `SUM(F2:F${btx.length + 1})` }]);

  const exp = [H(['تاریخ', 'دسته', 'مبلغ', 'توضیح'])];
  const etx = sh.tx.filter(t => t.type === 'expense').sort(byDate);
  etx.forEach(t => exp.push([dstrAscii(t.date), t.cat || '', { v: t.amount, s: 'm' }, t.note || '']));
  if (etx.length) exp.push([{ v: 'جمع', s: 'b' }, '', { v: etx.reduce((a, t) => a + t.amount, 0), s: 'bm', f: `SUM(C2:C${etx.length + 1})` }]);

  const prof = [H(['کالا', 'تعداد فروش‌رفته', 'مبلغ فروش', 'بهای تمام‌شده', 'سود', 'حاشیه‌ی سود'])];
  const prow = prods.filter(p => c.by[p.id].sold > 0).sort((a, b) => (c.by[b.id].rev - c.by[b.id].cogs) - (c.by[a.id].rev - c.by[a.id].cogs));
  prow.forEach((p, i) => { const s = c.by[p.id], r = i + 2; prof.push([p.name, { v: s.sold, s: 'q' }, { v: Math.round(s.rev), s: 'm' }, { v: Math.round(s.cogs), s: 'm' }, { v: Math.round(s.rev - s.cogs), s: 'm', f: `C${r}-D${r}` }, { v: s.rev ? (s.rev - s.cogs) / s.rev : 0, s: 'p', f: `IF(C${r}=0,0,E${r}/C${r})` }]); });

  const adj = [H(['تاریخ', 'کالا', 'تغییر موجودی', 'علت', 'توضیح'])];
  sh.tx.filter(t => t.type === 'adjust' || t.type === 'open').sort(byDate).forEach(t => adj.push([dstrAscii(t.date), pname(t.pid), { v: t.qty, s: 'q' }, t.type === 'open' ? 'موجودی اولیه' : (t.reason === 'waste' ? 'ضایعات/خرابی' : 'شمارش و اصلاح'), t.note || '']));

  return buildXlsx([
    { name: 'خلاصه', widths: [38, 22], rows: sumRows },
    { name: 'موجودی', widths: [12, 28, 16, 10, 12, 14, 14, 16, 14, 12], rows: inv, freeze: 1 },
    { name: 'فروش', widths: [12, 26, 12, 10, 14, 12, 14, 14, 14, 18, 14, 14, 24], rows: sales, freeze: 1 },
    { name: 'خرید', widths: [12, 26, 12, 10, 16, 14, 18, 14, 24], rows: buys, freeze: 1 },
    { name: 'هزینه‌ها', widths: [12, 22, 14, 30], rows: exp, freeze: 1 },
    { name: 'سود هر کالا', widths: [28, 16, 14, 14, 14, 12], rows: prof, freeze: 1 },
    { name: 'تعدیل موجودی', widths: [12, 26, 14, 18, 28], rows: adj, freeze: 1 }
  ]);
}
