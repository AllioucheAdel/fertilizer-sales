// ================= Helpers =================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lang = localStorage.getItem('lang') || 'ar';

function t(k, vars) {
  let s = (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
  if (vars) for (const v in vars) s = s.replace('{' + v + '}', vars[v]);
  return s;
}
const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
const money = n => nf2.format(Number(n) || 0) + ' ' + t('currency');
const num = n => nf3.format(Number(n) || 0);
const unitLabel = u => t('unit_' + (u || 'qx'));
const today = () => new Date().toISOString().slice(0, 10);
const typeOf = id => DB.get('types', id) || { name: '?', unit: 'qx' };
const fmtDate = d => d ? d.split('-').reverse().join('/') : '';

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2500);
}

const ICONS = {
  dashboard: '<path d="M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z"/>',
  lots: '<path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9 1.96 2.5H17V9.5zM18 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>',
  sales: '<path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>',
  customers: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
  types: '<path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"/>',
  settings: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${ICONS[n]}</svg>`;
const NAV = ['dashboard', 'lots', 'sales', 'customers', 'types', 'settings'];

// ================= Modal form =================
function openModal(title, bodyHtml, onSave, opts = {}) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card"><form id="mform" novalidate>
    <h2>${esc(title)}</h2><div class="mbody">${bodyHtml}</div>
    <div class="mfoot"><button type="submit" class="btn primary">${t('save')}</button>
    <button type="button" class="btn" id="mcancel">${t('cancel')}</button></div></form></div>`;
  m.classList.add('open');
  const f = $('#mform');
  $('#mcancel').onclick = closeModal;
  m.onclick = e => { if (e.target === m) closeModal(); };
  f.onsubmit = e => {
    e.preventDefault();
    for (const el of $$('[required]', f)) {
      if (!String(el.value).trim()) { el.focus(); el.classList.add('err'); toast(t('required')); return; }
    }
    const fd = Object.fromEntries(new FormData(f).entries());
    $$('input[type=checkbox]', f).forEach(c => fd[c.name] = c.checked);
    if (onSave(fd, f) !== false) { closeModal(); render(); }
  };
  if (opts.onInit) opts.onInit(f);
  const first = $('input,select,textarea', f); if (first) first.focus();
}
function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; }

const field = (label, name, value = '', type = 'text', extra = '') =>
  `<label class="fld"><span>${esc(label)}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const textarea = (label, name, value = '') =>
  `<label class="fld full"><span>${esc(label)}</span><textarea name="${name}" rows="2">${esc(value)}</textarea></label>`;
const select = (label, name, options, value, extra = '') =>
  `<label class="fld"><span>${esc(label)}</span><select name="${name}" ${extra}>${options.map(o =>
    `<option value="${esc(o.v)}" ${String(o.v) === String(value) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label>`;
const checkbox = (label, name, checked) =>
  `<label class="fld chk"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`;

function confirmDel(cb) { if (confirm(t('confirm_delete'))) { cb(); render(); } }

// ================= Forms =================
function typeForm(tp = {}) {
  const units = ['qx', 'bag', 'kg', 't', 'l'].map(u => ({ v: u, l: unitLabel(u) }));
  openModal(tp.id ? t('edit') : t('new_type'), `
    ${field(t('type_name'), 'name', tp.name, 'text', 'required')}
    ${select(t('unit'), 'unit', units, tp.unit || 'qx')}
    ${field(t('default_price'), 'defaultPrice', tp.defaultPrice ?? '', 'number', 'step="any" min="0"')}
    ${checkbox(t('default_subsidized'), 'defaultSubsidized', tp.defaultSubsidized)}
    ${textarea(t('notes'), 'notes', tp.notes)}`,
    fd => { DB.upsert('types', { id: tp.id, name: fd.name.trim(), unit: fd.unit, defaultPrice: Number(fd.defaultPrice) || 0, defaultSubsidized: fd.defaultSubsidized, notes: fd.notes }); toast(t('saved')); });
}

function lotForm(lot = {}) {
  if (!DB.data.types.length) { toast(t('no_types_hint')); return; }
  const types = DB.data.types.map(x => ({ v: x.id, l: `${x.name} (${unitLabel(x.unit)})` }));
  openModal(lot.id ? t('edit') : t('new_lot'), `
    ${field(t('date'), 'date', lot.date || today(), 'date', 'required')}
    ${field(t('supplier'), 'supplier', lot.supplier ?? DB.data.settings.defaultSupplier)}
    ${field(t('lot_ref'), 'ref', lot.ref)}
    ${select(t('type'), 'typeId', types, lot.typeId)}
    ${field(t('qty'), 'qty', lot.qty ?? '', 'number', 'step="any" min="0" required')}
    ${field(t('unit_cost'), 'unitCost', lot.unitCost ?? '', 'number', 'step="any" min="0" required')}
    ${field(t('extra_cost'), 'extraCost', lot.extraCost ?? 0, 'number', 'step="any" min="0"')}
    <div class="calc full" id="lotcalc"></div>
    ${textarea(t('notes'), 'notes', lot.notes)}`,
    fd => {
      const qty = Number(fd.qty);
      if (lot.id) { const sold = lotCalc(lot).sold; if (qty < sold) { toast(t('qty_exceeds', { n: num(sold) })); return false; } }
      DB.upsert('lots', { id: lot.id, date: fd.date, supplier: fd.supplier, ref: fd.ref, typeId: fd.typeId, qty, unitCost: Number(fd.unitCost), extraCost: Number(fd.extraCost) || 0, notes: fd.notes });
      toast(t('saved'));
    },
    { onInit: f => {
      const upd = () => {
        const q = Number(f.qty.value) || 0, cap = q * (Number(f.unitCost.value) || 0) + (Number(f.extraCost.value) || 0);
        $('#lotcalc').innerHTML = `<b>${t('capital')}:</b> ${money(cap)} &nbsp;·&nbsp; <b>${t('cost_per_unit')}:</b> ${money(q ? cap / q : 0)}`;
      };
      f.oninput = upd; upd();
    } });
}

function customerForm(c = {}) {
  openModal(c.id ? t('edit') : t('new_customer'), `
    ${field(t('name'), 'name', c.name, 'text', 'required')}
    ${field(t('phone'), 'phone', c.phone, 'tel')}
    ${field(t('address'), 'address', c.address)}
    ${field(t('farmer_card'), 'farmerCard', c.farmerCard)}
    ${field(t('nin'), 'nin', c.nin)}
    ${textarea(t('notes'), 'notes', c.notes)}`,
    fd => { DB.upsert('customers', { id: c.id, name: fd.name.trim(), phone: fd.phone, address: fd.address, farmerCard: fd.farmerCard, nin: fd.nin, notes: fd.notes }); toast(t('saved')); });
}

function saleForm(s = {}, preset = {}) {
  if (!DB.data.customers.length || !DB.data.lots.length) { toast(t('need_lot_customer')); return; }
  const sel = Object.assign({}, preset, s);
  const lots = DB.data.lots
    .map(l => ({ l, c: lotCalc(l) }))
    .filter(x => x.c.remaining > 0 || x.l.id === sel.lotId)
    .map(x => ({ v: x.l.id, l: `${typeOf(x.l.typeId).name} — ${fmtDate(x.l.date)} ${x.l.ref ? '(' + x.l.ref + ')' : ''} — ${t('remaining')}: ${num(x.c.remaining)}` }));
  const customers = DB.data.customers.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => ({ v: c.id, l: c.name }));
  const subPct = s.subsidyPct ?? DB.data.settings.defaultSubsidyPct;
  openModal(s.id ? `${t('edit')} — ${s.no}` : t('new_sale'), `
    ${field(t('date'), 'date', s.date || today(), 'date', 'required')}
    ${select(t('customer'), 'customerId', [{ v: '', l: t('choose') }, ...customers], sel.customerId, 'required')}
    ${select(t('lot'), 'lotId', [{ v: '', l: t('choose') }, ...lots], sel.lotId, 'required')}
    ${field(t('qty'), 'qty', s.qty ?? '', 'number', 'step="any" min="0" required')}
    ${field(t('unit_price'), 'unitPrice', s.unitPrice ?? '', 'number', 'step="any" min="0" required')}
    ${checkbox(t('subsidized'), 'subsidized', s.subsidized)}
    ${field(t('subsidy_pct'), 'subsidyPct', subPct, 'number', 'step="any" min="0" max="100"')}
    ${field(t('farmer_paid'), 'farmerPaid', s.farmerPaid ?? 0, 'number', 'step="any" min="0"')}
    <div class="fld"><span>&nbsp;</span><button type="button" class="btn sm" id="payfull">${t('paid_full')}</button></div>
    ${checkbox(`${t('dsa_status')}: ${t('dsa_paid')}`, 'dsaPaid', s.dsaPaid)}
    <div class="calc full" id="salecalc"></div>
    ${textarea(t('notes'), 'notes', s.notes)}`,
    fd => {
      const lot = DB.get('lots', fd.lotId);
      const others = lotSales(lot.id).filter(x => x.id !== s.id).reduce((a, x) => a + (Number(x.qty) || 0), 0);
      const avail = r2((Number(lot.qty) || 0) - others);
      if (Number(fd.qty) > avail + 1e-9) { toast(t('qty_exceeds', { n: num(avail) })); return false; }
      const obj = {
        id: s.id, no: s.no || DB.nextInvoiceNo(), date: fd.date, customerId: fd.customerId, lotId: fd.lotId,
        qty: Number(fd.qty), unitPrice: Number(fd.unitPrice), subsidized: fd.subsidized,
        subsidyPct: fd.subsidyPct === undefined ? Number(subPct) : (Number(fd.subsidyPct) || 0), farmerPaid: Number(fd.farmerPaid) || 0,
        dsaPaid: fd.subsidized && fd.dsaPaid, dsaPaidDate: fd.dsaPaid ? (s.dsaPaidDate || today()) : '', notes: fd.notes,
      };
      DB.upsert('sales', obj); toast(t('saved'));
    },
    { onInit: f => {
      const read = () => ({ qty: Number(f.qty.value) || 0, unitPrice: Number(f.unitPrice.value) || 0, subsidized: f.subsidized.checked, subsidyPct: Number(f.subsidyPct.value) || 0, farmerPaid: Number(f.farmerPaid.value) || 0 });
      const upd = () => {
        const c = saleCalc(read());
        f.subsidyPct.disabled = !f.subsidized.checked; f.dsaPaid.disabled = !f.subsidized.checked;
        $('#salecalc').innerHTML = `<div><b>${t('total')}:</b> ${money(c.total)}</div>
          ${read().subsidized ? `<div><b>${t('dsa_share')}:</b> ${money(c.dsaShare)}</div>` : ''}
          <div><b>${t('farmer_share')}:</b> ${money(c.farmerShare)}</div>
          <div><b>${t('farmer_due')}:</b> <span class="${c.farmerDue > 0 ? 'neg' : 'pos'}">${money(c.farmerDue)}</span></div>`;
      };
      const applyLotDefaults = () => {
        const lot = DB.get('lots', f.lotId.value); if (!lot || s.id) return;
        const tp = typeOf(lot.typeId);
        if (!f.unitPrice.value && tp.defaultPrice) f.unitPrice.value = tp.defaultPrice;
        f.subsidized.checked = !!tp.defaultSubsidized; upd();
      };
      f.lotId.onchange = applyLotDefaults;
      $('#payfull').onclick = () => { f.farmerPaid.value = saleCalc(read()).farmerShare; upd(); };
      f.oninput = upd; f.onchange = e => { if (e.target !== f.lotId) upd(); };
      if (!s.id && sel.lotId) applyLotDefaults();
      upd();
    } });
}

// ================= Views =================
function pageHeader(title, btn) {
  return `<div class="phead"><h1>${esc(title)}</h1>${btn || ''}</div>`;
}
const stat = (label, value, cls = '') => `<div class="stat ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`;
const emptyRow = cols => `<tr><td colspan="${cols}" class="empty">${t('empty')}</td></tr>`;

function salesTable(sales, opts = {}) {
  const rows = sales.slice().sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no)).map(s => {
    const c = saleCalc(s), cu = DB.get('customers', s.customerId) || {}, lot = DB.get('lots', s.lotId) || {}, tp = typeOf(lot.typeId);
    return `<tr>
      <td><a href="#/invoice/${s.id}">${esc(s.no)}</a></td><td>${fmtDate(s.date)}</td>
      ${opts.noCustomer ? '' : `<td><a href="#/customer/${s.customerId}">${esc(cu.name)}</a></td>`}
      <td class="n"><b>${esc(tp.name)}</b><small class="muted">${num(s.qty)} ${unitLabel(tp.unit)} × ${money(s.unitPrice)}</small></td>
      <td class="n"><b>${money(c.total)}</b></td>
      <td class="n">${money(c.farmerShare)}${c.farmerDue > 0 ? `<small class="neg">${t('farmer_due')}: ${money(c.farmerDue)}</small>` : ''}</td>
      <td class="n">${s.subsidized ? `${money(c.dsaShare)}<br><span class="badge ${s.dsaPaid ? 'ok' : 'warn'}">${s.dsaPaid ? t('dsa_paid') : t('dsa_pending')}</span>` : '<span class="muted">—</span>'}</td>
      <td class="act">
        <a class="btn sm" href="#/invoice/${s.id}">${t('invoice')}</a>
        ${s.subsidized && !s.dsaPaid ? `<button class="btn sm" data-dsa="${s.id}" title="${t('mark_dsa_paid')}">✓ DSA</button>` : ''}
        <button class="btn sm" data-edit-sale="${s.id}" title="${t('edit')}">✎</button>
        <button class="btn sm danger" data-del-sale="${s.id}" title="${t('delete')}">🗑</button></td></tr>`;
  }).join('');
  const cols = opts.noCustomer ? 7 : 8;
  return `<div class="tbl"><table><thead><tr><th>${t('invoice_no')}</th><th>${t('date')}</th>
    ${opts.noCustomer ? '' : `<th>${t('customer')}</th>`}<th>${t('type')} / ${t('qty')}</th>
    <th>${t('total')}</th><th>${t('farmer_share')}</th><th>${t('dsa_share')}</th><th>${t('actions')}</th></tr></thead>
    <tbody>${rows || emptyRow(cols)}</tbody></table></div>`;
}

function bindSalesActions(root) {
  $$('[data-edit-sale]', root).forEach(b => b.onclick = () => saleForm(DB.get('sales', b.dataset.editSale)));
  $$('[data-del-sale]', root).forEach(b => b.onclick = () => confirmDel(() => DB.remove('sales', b.dataset.delSale)));
  $$('[data-dsa]', root).forEach(b => b.onclick = () => { DB.upsert('sales', { id: b.dataset.dsa, dsaPaid: true, dsaPaidDate: today() }); render(); });
}

const Views = {
  dashboard() {
    const g = globalCalc();
    const stock = stockByType();
    const recent = DB.data.sales.slice().sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no)).slice(0, 8);
    return `${pageHeader(t('nav_dashboard'), `<button class="btn primary" id="qsale">+ ${t('new_sale')}</button>`)}
      ${!DB.data.types.length ? `<div class="hint">${t('no_types_hint')}</div>` : ''}
      <div class="stats">
        ${stat(t('capital_total'), money(g.capital))}
        ${stat(t('revenue_total'), money(g.revenue))}
        ${stat(t('profit_total'), money(g.profit), g.profit >= 0 ? 'pos' : 'neg')}
        ${stat(t('stock_value'), money(g.stockValue))}
        ${stat(t('farmers_debt'), money(g.farmerDue), g.farmerDue > 0 ? 'warn' : '')}
        ${stat(t('dsa_receivable'), money(g.dsaDue), g.dsaDue > 0 ? 'warn' : '')}
      </div>
      <h2>${t('stock_by_type')}</h2>
      <div class="tbl"><table><thead><tr><th>${t('type')}</th><th>${t('qty')}</th><th>${t('sold')}</th><th>${t('remaining')}</th></tr></thead>
      <tbody>${stock.map(x => `<tr><td>${esc(x.type.name)}</td><td class="n">${num(x.qty)}</td><td class="n">${num(x.sold)}</td>
        <td class="n"><b>${num(x.remaining)}</b> ${unitLabel(x.type.unit)}</td></tr>`).join('') || emptyRow(4)}</tbody></table></div>
      <h2>${t('recent_sales')}</h2>${salesTable(recent)}`;
  },
  dashboard_bind(root) { $('#qsale').onclick = () => saleForm(); bindSalesActions(root); },

  lots() {
    const rows = DB.data.lots.slice().sort((a, b) => b.date.localeCompare(a.date)).map(l => {
      const c = lotCalc(l), tp = typeOf(l.typeId);
      return `<tr class="click" data-go="#/lot/${l.id}"><td>${fmtDate(l.date)}</td><td>${esc(l.ref)}</td><td>${esc(tp.name)}</td>
        <td class="n">${num(l.qty)} ${unitLabel(tp.unit)}</td><td class="n">${money(c.capital)}</td>
        <td class="n">${num(c.sold)}</td><td class="n">${num(c.remaining)}</td>
        <td class="n ${c.profit >= 0 ? 'pos' : 'neg'}"><b>${money(c.profit)}</b></td>
        <td><span class="badge ${c.closed ? 'ok' : 'info'}">${c.closed ? t('status_closed') : t('status_open')}</span></td></tr>`;
    }).join('');
    return `${pageHeader(t('nav_lots'), `<button class="btn primary" id="addlot">+ ${t('new_lot')}</button>`)}
      <div class="tbl"><table><thead><tr><th>${t('date')}</th><th>${t('lot_ref')}</th><th>${t('type')}</th><th>${t('qty')}</th>
      <th>${t('capital')}</th><th>${t('sold')}</th><th>${t('remaining')}</th><th>${t('profit')}</th><th>${t('status')}</th></tr></thead>
      <tbody>${rows || emptyRow(9)}</tbody></table></div>`;
  },
  lots_bind() { $('#addlot').onclick = () => lotForm(); },

  lot(id) {
    const l = DB.get('lots', id); if (!l) return Views.notFound();
    const c = lotCalc(l), tp = typeOf(l.typeId), u = unitLabel(tp.unit);
    return `${pageHeader(`${t('lot_account')}: ${tp.name}`, `<div class="btns">
        <button class="btn primary" id="lsale">+ ${t('new_sale')}</button>
        <button class="btn" id="ledit">${t('edit')}</button><button class="btn danger" id="ldel">${t('delete')}</button></div>`)}
      <p class="muted">${fmtDate(l.date)} · ${t('supplier')}: ${esc(l.supplier)} · ${t('lot_ref')}: ${esc(l.ref) || '—'}</p>
      <div class="account">
        <div class="acol"><h3>${t('capital')}</h3>
          <div class="line"><span>${t('qty')}</span><b>${num(l.qty)} ${u}</b></div>
          <div class="line"><span>${t('unit_cost')}</span><b>${money(l.unitCost)}</b></div>
          <div class="line"><span>${t('extra_cost')}</span><b>${money(l.extraCost)}</b></div>
          <div class="line tot"><span>${t('capital')}</span><b>${money(c.capital)}</b></div>
          <div class="line"><span>${t('cost_per_unit')}</span><b>${money(c.costPerUnit)}</b></div></div>
        <div class="acol"><h3>${t('revenue')}</h3>
          <div class="line"><span>${t('sold')}</span><b>${num(c.sold)} ${u}</b></div>
          <div class="line"><span>${t('remaining')}</span><b>${num(c.remaining)} ${u}</b></div>
          <div class="line"><span>${t('avg_price')}</span><b>${money(c.avgPrice)}</b></div>
          <div class="line tot"><span>${t('revenue')}</span><b>${money(c.revenue)}</b></div>
          <div class="line"><span>${t('received')}</span><b>${money(c.received)}</b></div>
          <div class="line"><span>${t('pending')}</span><b class="${c.pending > 0 ? 'neg' : ''}">${money(c.pending)}</b></div>
          <div class="line sub"><span>↳ ${t('farmers_debt')}</span><b>${money(c.farmerDue)}</b></div>
          <div class="line sub"><span>↳ ${t('dsa_receivable')}</span><b>${money(c.dsaDue)}</b></div></div>
        <div class="acol"><h3>${t('profit')}</h3>
          <div class="line"><span>${t('revenue')}</span><b>${money(c.revenue)}</b></div>
          <div class="line"><span>− ${t('cogs')}</span><b>${money(c.cogs)}</b></div>
          <div class="line tot"><span>${t('profit')}</span><b class="${c.profit >= 0 ? 'pos' : 'neg'}">${money(c.profit)}</b></div>
          <div class="line"><span>${t('margin')}</span><b>${c.margin.toFixed(1)} %</b></div>
          <div class="line"><span>${t('expected_profit')}</span><b>${money(c.expectedProfit)}</b></div>
          <div class="line"><span>${t('stock_value')}</span><b>${money(c.stockValue)}</b></div></div>
      </div>
      ${l.notes ? `<p class="note">${esc(l.notes)}</p>` : ''}
      <h2>${t('nav_sales')} (${c.count})</h2>${salesTable(lotSales(l.id))}
      <p><a href="#/lots" class="btn">← ${t('back')}</a></p>`;
  },
  lot_bind(root, id) {
    const l = DB.get('lots', id); if (!l) return;
    $('#lsale').onclick = () => saleForm({}, { lotId: id });
    $('#ledit').onclick = () => lotForm(l);
    $('#ldel').onclick = () => { if (lotSales(id).length) return toast(t('lot_has_sales')); confirmDel(() => { DB.remove('lots', id); location.hash = '#/lots'; }); };
    bindSalesActions(root);
  },

  sales() {
    const q = Views._salesFilter || { c: '', s: '' };
    let list = DB.data.sales;
    if (q.c) list = list.filter(s => s.customerId === q.c);
    if (q.s === 'y') list = list.filter(s => s.subsidized);
    if (q.s === 'n') list = list.filter(s => !s.subsidized);
    if (q.s === 'p') list = list.filter(s => s.subsidized && !s.dsaPaid);
    const tot = list.reduce((a, s) => { const c = saleCalc(s); a.t += c.total; a.f += c.farmerDue; a.d += c.dsaDue; return a; }, { t: 0, f: 0, d: 0 });
    const custs = DB.data.customers.slice().sort((a, b) => a.name.localeCompare(b.name));
    return `${pageHeader(t('nav_sales'), `<button class="btn primary" id="addsale">+ ${t('new_sale')}</button>`)}
      <div class="filters">
        <select id="fc"><option value="">${t('customer')}: ${t('all')}</option>${custs.map(c => `<option value="${c.id}" ${q.c === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select id="fs"><option value="">${t('filter_subsidy')}: ${t('all')}</option>
          <option value="y" ${q.s === 'y' ? 'selected' : ''}>${t('subsidized')}</option>
          <option value="n" ${q.s === 'n' ? 'selected' : ''}>${t('non_subsidized')}</option>
          <option value="p" ${q.s === 'p' ? 'selected' : ''}>DSA: ${t('dsa_pending')}</option></select>
      </div>
      <div class="stats small">${stat(t('total'), money(tot.t))}${stat(t('farmers_debt'), money(tot.f))}${stat(t('dsa_receivable'), money(tot.d))}</div>
      ${salesTable(list)}`;
  },
  sales_bind(root) {
    $('#addsale').onclick = () => saleForm();
    const upd = () => { Views._salesFilter = { c: $('#fc').value, s: $('#fs').value }; render(); };
    $('#fc').onchange = upd; $('#fs').onchange = upd;
    bindSalesActions(root);
  },

  customers() {
    const q = (Views._custQ || '').toLowerCase();
    const list = DB.data.customers.filter(c => !q || [c.name, c.phone, c.farmerCard, c.address].join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    const rows = list.map(c => { const x = customerCalc(c);
      return `<tr class="click" data-go="#/customer/${c.id}"><td><b>${esc(c.name)}</b></td><td dir="ltr">${esc(c.phone)}</td><td>${esc(c.farmerCard)}</td>
        <td class="n">${x.count}</td><td class="n">${money(x.total)}</td><td class="n ${x.due > 0 ? 'neg' : ''}">${money(x.due)}</td></tr>`; }).join('');
    return `${pageHeader(t('nav_customers'), `<button class="btn primary" id="addcust">+ ${t('new_customer')}</button>`)}
      <div class="filters"><input id="cq" type="search" placeholder="${t('search')}" value="${esc(Views._custQ || '')}"></div>
      <div class="tbl"><table><thead><tr><th>${t('name')}</th><th>${t('phone')}</th><th>${t('farmer_card')}</th><th>${t('purchases_count')}</th>
      <th>${t('total_bought')}</th><th>${t('total_due')}</th></tr></thead><tbody>${rows || emptyRow(6)}</tbody></table></div>`;
  },
  customers_bind() {
    $('#addcust').onclick = () => customerForm();
    const cq = $('#cq'); cq.oninput = () => { Views._custQ = cq.value; render(); const n = $('#cq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  },

  customer(id) {
    const c = DB.get('customers', id); if (!c) return Views.notFound();
    const x = customerCalc(c);
    return `${pageHeader(`${t('customer_file')}: ${c.name}`, `<div class="btns">
        <button class="btn primary" id="csale">+ ${t('new_sale')}</button>
        <a class="btn" href="#/statement/${c.id}">${t('statement')}</a>
        <button class="btn" id="cedit">${t('edit')}</button><button class="btn danger" id="cdel">${t('delete')}</button></div>`)}
      <div class="card info">
        <div><span>${t('phone')}</span><b dir="ltr">${esc(c.phone) || '—'}</b></div>
        <div><span>${t('address')}</span><b>${esc(c.address) || '—'}</b></div>
        <div><span>${t('farmer_card')}</span><b>${esc(c.farmerCard) || '—'}</b></div>
        <div><span>${t('nin')}</span><b>${esc(c.nin) || '—'}</b></div>
        ${c.notes ? `<div class="full"><span>${t('notes')}</span><b>${esc(c.notes)}</b></div>` : ''}
      </div>
      <div class="stats">${stat(t('purchases_count'), x.count)}${stat(t('total_bought'), money(x.total))}
        ${stat(t('dsa_share'), money(x.dsa))}${stat(t('farmer_share'), money(x.farmerShare))}
        ${stat(t('total_paid'), money(x.paid), 'pos')}${stat(t('total_due'), money(x.due), x.due > 0 ? 'neg' : '')}</div>
      <h2>${t('nav_sales')}</h2>${salesTable(x.sales, { noCustomer: true })}
      <p><a href="#/customers" class="btn">← ${t('back')}</a></p>`;
  },
  customer_bind(root, id) {
    const c = DB.get('customers', id); if (!c) return;
    $('#csale').onclick = () => saleForm({}, { customerId: id });
    $('#cedit').onclick = () => customerForm(c);
    $('#cdel').onclick = () => { if (customerCalc(c).count) return toast(t('customer_has_sales')); confirmDel(() => { DB.remove('customers', id); location.hash = '#/customers'; }); };
    bindSalesActions(root);
  },

  types() {
    const rows = DB.data.types.map(tp => `<tr><td><b>${esc(tp.name)}</b></td><td>${unitLabel(tp.unit)}</td>
      <td class="n">${money(tp.defaultPrice)}</td><td>${tp.defaultSubsidized ? `<span class="badge ok">${t('yes')}</span>` : t('no')}</td>
      <td>${esc(tp.notes)}</td><td class="act"><button class="btn sm" data-edit="${tp.id}">${t('edit')}</button>
      <button class="btn sm danger" data-del="${tp.id}">${t('delete')}</button></td></tr>`).join('');
    return `${pageHeader(t('nav_types'), `<button class="btn primary" id="addtype">+ ${t('new_type')}</button>`)}
      <div class="tbl"><table><thead><tr><th>${t('type_name')}</th><th>${t('unit')}</th><th>${t('default_price')}</th>
      <th>${t('default_subsidized')}</th><th>${t('notes')}</th><th>${t('actions')}</th></tr></thead><tbody>${rows || emptyRow(6)}</tbody></table></div>`;
  },
  types_bind() {
    $('#addtype').onclick = () => typeForm();
    $$('[data-edit]').forEach(b => b.onclick = () => typeForm(DB.get('types', b.dataset.edit)));
    $$('[data-del]').forEach(b => b.onclick = () => {
      if (DB.data.lots.some(l => l.typeId === b.dataset.del)) return toast(t('type_in_use'));
      confirmDel(() => DB.remove('types', b.dataset.del));
    });
  },

  settings() {
    const s = DB.data.settings;
    return `${pageHeader(t('nav_settings'))}
      <div class="card"><h2>${t('language')}</h2><div class="btns">
        ${[['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(([k, l]) => `<button class="btn ${lang === k ? 'primary' : ''}" data-lang="${k}">${l}</button>`).join('')}
      </div></div>
      <form class="card grid" id="sform"><h2 class="full">${t('business')}</h2>
        ${field(t('business_name'), 'businessName', s.businessName)}${field(t('phone'), 'phone', s.phone)}
        ${field(t('address'), 'address', s.address)}${field(t('nif'), 'nif', s.nif)}${field(t('rc'), 'rc', s.rc)}
        ${field(t('nis'), 'nis', s.nis)}${field(t('ai'), 'ai', s.ai)}
        ${field(t('default_supplier'), 'defaultSupplier', s.defaultSupplier)}
        ${field(t('default_subsidy'), 'defaultSubsidyPct', s.defaultSubsidyPct, 'number', 'step="any" min="0" max="100"')}
        ${field(t('invoice_prefix'), 'invoicePrefix', s.invoicePrefix)}
        <div class="full"><button class="btn primary" type="submit">${t('save')}</button></div></form>
      <div class="card"><h2>${t('backup')}</h2><p class="muted">${t('backup_hint')}</p><div class="btns">
        <button class="btn" id="bexp">⬇ ${t('export')}</button>
        <label class="btn">⬆ ${t('import')}<input type="file" id="bimp" accept=".json,application/json" hidden></label>
        <button class="btn" id="bdemo">${t('demo')}</button>
        <button class="btn danger" id="breset">${t('reset')}</button></div></div>
      <p class="muted small">v${APP_VERSION}</p>`;
  },
  settings_bind() {
    $$('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
    $('#sform').onsubmit = e => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target).entries());
      fd.defaultSubsidyPct = Number(fd.defaultSubsidyPct) || 0;
      Object.assign(DB.data.settings, fd); DB.save(); toast(t('saved'));
    };
    $('#bexp').onclick = () => {
      const blob = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `backup-engrais-${today()}.json`; a.click(); URL.revokeObjectURL(a.href);
    };
    $('#bimp').onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then(txt => {
        const d = JSON.parse(txt);
        if (!d || !Array.isArray(d.sales) || !Array.isArray(d.lots)) throw new Error();
        localStorage.setItem(DB_KEY, JSON.stringify(d)); DB.load(); toast(t('imported')); render();
      }).catch(() => toast(t('import_error')));
    };
    $('#bdemo').onclick = () => { if (confirm(t('demo_confirm'))) { DB.data = demoData(); DB.save(); location.hash = '#/'; render(); } };
    $('#breset').onclick = () => { if (confirm(t('reset_confirm'))) { DB.data = DB.defaults(); DB.save(); location.hash = '#/'; render(); } };
  },

  // ---------- Printable invoice ----------
  invoice(id) {
    const s = DB.get('sales', id); if (!s) return Views.notFound();
    const c = saleCalc(s), cu = DB.get('customers', s.customerId) || {}, lot = DB.get('lots', s.lotId) || {}, tp = typeOf(lot.typeId);
    const body = `<table class="inv-lines"><thead><tr><th>${t('designation')}</th><th>${t('qty')}</th><th>${t('unit')}</th><th>${t('unit_price')}</th><th>${t('total')}</th></tr></thead>
      <tbody><tr><td>${esc(tp.name)}</td><td class="n">${num(s.qty)}</td><td>${unitLabel(tp.unit)}</td><td class="n">${money(s.unitPrice)}</td><td class="n">${money(c.total)}</td></tr></tbody></table>
      <div class="inv-totals">
        <div class="line tot"><span>${t('total')}</span><b>${money(c.total)}</b></div>
        ${s.subsidized ? `<div class="line"><span>${t('dsa_share')} (${num(s.subsidyPct)}%) — ${t('paid_by_dsa')}</span><b>${money(c.dsaShare)}</b></div>` : ''}
        <div class="line tot"><span>${t('amount_to_pay')}</span><b>${money(c.farmerShare)}</b></div>
        <div class="line"><span>${t('farmer_paid')}</span><b>${money(c.farmerPaid)}</b></div>
        <div class="line"><span>${t('farmer_due')}</span><b>${money(c.farmerDue)}</b></div>
      </div>`;
    return invoiceShell(`${t('invoice')} N° ${esc(s.no)}`, s.date, cu, body);
  },
  invoice_bind() { bindPrint(); },

  statement(id) {
    const cu = DB.get('customers', id); if (!cu) return Views.notFound();
    const x = customerCalc(cu);
    const rows = x.sales.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => {
      const c = saleCalc(s), tp = typeOf((DB.get('lots', s.lotId) || {}).typeId);
      return `<tr><td>${esc(s.no)}</td><td>${fmtDate(s.date)}</td><td>${esc(tp.name)}</td><td class="n">${num(s.qty)} ${unitLabel(tp.unit)}</td>
        <td class="n">${money(c.total)}</td><td class="n">${money(c.dsaShare)}</td><td class="n">${money(c.farmerShare)}</td>
        <td class="n">${money(c.farmerPaid)}</td><td class="n">${money(c.farmerDue)}</td></tr>`; }).join('');
    const body = `<table class="inv-lines"><thead><tr><th>${t('invoice_no')}</th><th>${t('date')}</th><th>${t('designation')}</th><th>${t('qty')}</th>
      <th>${t('total')}</th><th>${t('dsa_share')}</th><th>${t('farmer_share')}</th><th>${t('total_paid')}</th><th>${t('total_due')}</th></tr></thead>
      <tbody>${rows || emptyRow(9)}</tbody></table>
      <div class="inv-totals"><div class="line"><span>${t('total_bought')}</span><b>${money(x.total)}</b></div>
        <div class="line"><span>${t('dsa_share')}</span><b>${money(x.dsa)}</b></div>
        <div class="line"><span>${t('farmer_share')}</span><b>${money(x.farmerShare)}</b></div>
        <div class="line"><span>${t('total_paid')}</span><b>${money(x.paid)}</b></div>
        <div class="line tot"><span>${t('total_due')}</span><b>${money(x.due)}</b></div></div>`;
    return invoiceShell(t('statement'), today(), cu, body);
  },
  statement_bind() { bindPrint(); },

  notFound() { return `<p class="empty">404</p><p><a class="btn" href="#/">${t('back')}</a></p>`; },
};

function invoiceShell(title, date, cu, body) {
  const st = DB.data.settings;
  const ids = ['nif', 'rc', 'nis', 'ai'].filter(k => st[k]).map(k => `${t(k)}: ${esc(st[k])}`).join(' · ');
  return `<div class="noprint btns" style="margin-bottom:12px"><button class="btn primary" id="doprint">🖨 ${t('print')}</button>
      <button class="btn" onclick="history.back()">← ${t('back')}</button></div>
    <div class="invoice">
      <div class="inv-head"><div><h2>${esc(st.businessName) || t('appName')}</h2>
        <div>${esc(st.address)}</div><div dir="ltr">${esc(st.phone)}</div><div class="small">${ids}</div></div>
        <div class="inv-title"><h1>${title}</h1><div>${t('date')}: ${fmtDate(date)}</div></div></div>
      <div class="inv-client"><b>${t('customer')}:</b> ${esc(cu.name)}
        ${cu.address ? `<br>${t('address')}: ${esc(cu.address)}` : ''}${cu.phone ? `<br>${t('phone')}: <span dir="ltr">${esc(cu.phone)}</span>` : ''}
        ${cu.farmerCard ? `<br>${t('farmer_card')}: ${esc(cu.farmerCard)}` : ''}${cu.nin ? `<br>${t('nin')}: ${esc(cu.nin)}` : ''}</div>
      ${body}
      <div class="inv-foot"><div>${t('thanks')}</div><div class="sign">${t('signature')}</div></div>
    </div>`;
}
function bindPrint() { $('#doprint').onclick = () => window.print(); }

// ================= Router / shell =================
function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/');
  return { name: parts[0] || 'dashboard', id: parts[1] };
}

function setLang(l) {
  lang = l; localStorage.setItem('lang', l);
  document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.title = t('appName'); render();
}

function render() {
  const r = route();
  const view = Views[r.name] ? r.name : 'notFound';
  const active = { lot: 'lots', customer: 'customers', invoice: 'sales', statement: 'customers' }[r.name] || r.name;
  $('#brand').textContent = t('appName');
  $('#langsel').value = lang;
  $('#nav').innerHTML = NAV.map(n => `<a href="#/${n}" class="${active === n ? 'active' : ''}">${icon(n)}<span>${t('nav_' + n)}</span></a>`).join('');
  const main = $('#main');
  main.innerHTML = Views[view](r.id);
  if (Views[view + '_bind']) Views[view + '_bind'](main, r.id);
  $$('[data-go]', main).forEach(tr => tr.onclick = e => { if (!e.target.closest('a,button')) location.hash = tr.dataset.go; });
}

// ================= Boot =================
const APP_VERSION = '0.1.0';
DB.load();
$('#langsel').onchange = e => setLang(e.target.value);
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
setLang(lang);

// Install as app (PWA)
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  const b = $('#installbtn'); b.hidden = false; b.textContent = t('install');
  b.onclick = () => { deferredPrompt.prompt(); deferredPrompt = null; b.hidden = true; };
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
