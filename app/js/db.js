// Local data storage (on the device) + business calculations
const DB_KEY = 'fertilizer_app_v1';

const DB = {
  data: null,

  defaults() {
    return {
      version: 1,
      types: [],      // {id, name, unit, defaultPrice, defaultSubsidized, notes}
      lots: [],       // purchases from the supplier: {id, date, ref, supplier, typeId, qty, unitCost, extraCost, notes}
      customers: [],  // {id, name, phone, address, farmerCard, nin, notes}
      sales: [],      // {id, no, date, customerId, lotId, qty, unitPrice, subsidized, subsidyPct, farmerPaid, dsaPaid, dsaPaidDate, notes}
      settings: {
        businessName: '', address: '', phone: '', nif: '', rc: '', nis: '', ai: '',
        defaultSubsidyPct: 50, defaultSupplier: 'ASMIDAL', invoicePrefix: 'F', nextInvoiceNo: 1,
      },
    };
  },

  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { d = null; }
    const def = this.defaults();
    if (!d || typeof d !== 'object') d = def;
    for (const k of ['types', 'lots', 'customers', 'sales']) if (!Array.isArray(d[k])) d[k] = [];
    d.settings = Object.assign({}, def.settings, d.settings || {});
    this.data = d;
  },

  save() { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); },

  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },

  get(col, id) { return this.data[col].find(x => x.id === id); },

  upsert(col, obj) {
    if (!obj.id) { obj.id = this.uid(); this.data[col].push(obj); }
    else {
      const i = this.data[col].findIndex(x => x.id === obj.id);
      if (i >= 0) this.data[col][i] = Object.assign(this.data[col][i], obj); else this.data[col].push(obj);
    }
    this.save();
    return obj;
  },

  remove(col, id) { this.data[col] = this.data[col].filter(x => x.id !== id); this.save(); },

  nextInvoiceNo() {
    const s = this.data.settings;
    const n = s.nextInvoiceNo || 1;
    s.nextInvoiceNo = n + 1;
    const year = new Date().getFullYear();
    return `${s.invoicePrefix || 'F'}-${year}-${String(n).padStart(4, '0')}`;
  },
};

// ---------- Calculations ----------
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;

function saleCalc(s) {
  const total = r2(s.qty * s.unitPrice);
  const dsaShare = s.subsidized ? r2(total * (Number(s.subsidyPct) || 0) / 100) : 0;
  const farmerShare = r2(total - dsaShare);
  const farmerPaid = r2(Math.min(Number(s.farmerPaid) || 0, farmerShare));
  const farmerDue = r2(farmerShare - farmerPaid);
  const dsaDue = s.subsidized && !s.dsaPaid ? dsaShare : 0;
  const dsaReceived = s.subsidized && s.dsaPaid ? dsaShare : 0;
  return { total, dsaShare, farmerShare, farmerPaid, farmerDue, dsaDue, dsaReceived, received: r2(farmerPaid + dsaReceived) };
}

function lotSales(lotId) { return DB.data.sales.filter(s => s.lotId === lotId); }

function lotCalc(lot) {
  const qty = Number(lot.qty) || 0;
  const capital = r2(qty * (Number(lot.unitCost) || 0) + (Number(lot.extraCost) || 0));
  const costPerUnit = qty ? capital / qty : 0;
  const sales = lotSales(lot.id);
  let sold = 0, revenue = 0, received = 0, farmerDue = 0, dsaDue = 0;
  for (const s of sales) {
    const c = saleCalc(s);
    sold += Number(s.qty) || 0; revenue += c.total; received += c.received; farmerDue += c.farmerDue; dsaDue += c.dsaDue;
  }
  const remaining = Math.max(0, r2(qty - sold));
  const cogs = r2(sold * costPerUnit);
  const profit = r2(revenue - cogs);
  const avgPrice = sold ? revenue / sold : 0;
  const expectedProfit = r2(profit + remaining * ((avgPrice || costPerUnit) - costPerUnit));
  return {
    capital, costPerUnit, sold: r2(sold), remaining, revenue: r2(revenue), cogs, profit,
    received: r2(received), pending: r2(farmerDue + dsaDue), farmerDue: r2(farmerDue), dsaDue: r2(dsaDue),
    stockValue: r2(remaining * costPerUnit), avgPrice, expectedProfit,
    margin: revenue ? profit / revenue * 100 : 0, closed: qty > 0 && remaining <= 0, count: sales.length,
  };
}

function customerCalc(c) {
  const sales = DB.data.sales.filter(s => s.customerId === c.id);
  let total = 0, farmerShare = 0, paid = 0, due = 0, dsa = 0;
  for (const s of sales) {
    const x = saleCalc(s);
    total += x.total; farmerShare += x.farmerShare; paid += x.farmerPaid; due += x.farmerDue; dsa += x.dsaShare;
  }
  return { count: sales.length, total: r2(total), farmerShare: r2(farmerShare), paid: r2(paid), due: r2(due), dsa: r2(dsa), sales };
}

function globalCalc() {
  const g = { capital: 0, revenue: 0, profit: 0, stockValue: 0, farmerDue: 0, dsaDue: 0 };
  for (const l of DB.data.lots) {
    const c = lotCalc(l);
    g.capital += c.capital; g.revenue += c.revenue; g.profit += c.profit; g.stockValue += c.stockValue;
    g.farmerDue += c.farmerDue; g.dsaDue += c.dsaDue;
  }
  for (const k in g) g[k] = r2(g[k]);
  return g;
}

function stockByType() {
  return DB.data.types.map(tp => {
    let qty = 0, remaining = 0, sold = 0;
    for (const l of DB.data.lots.filter(l => l.typeId === tp.id)) {
      const c = lotCalc(l); qty += Number(l.qty) || 0; remaining += c.remaining; sold += c.sold;
    }
    return { type: tp, qty: r2(qty), sold: r2(sold), remaining: r2(remaining) };
  });
}

// ---------- Demo data ----------
function demoData() {
  const d = DB.defaults();
  d.settings.businessName = 'Exemple — Point de vente engrais';
  d.settings.address = 'Sétif, Algérie';
  d.settings.phone = '0550 00 00 00';
  const t1 = { id: 't1', name: 'NPK 15-15-15', unit: 'qx', defaultPrice: 6500, defaultSubsidized: true, notes: '' };
  const t2 = { id: 't2', name: 'Urée 46%', unit: 'qx', defaultPrice: 5800, defaultSubsidized: true, notes: '' };
  const t3 = { id: 't3', name: 'Sulfazote 26%', unit: 'qx', defaultPrice: 4900, defaultSubsidized: false, notes: '' };
  d.types = [t1, t2, t3];
  d.lots = [
    { id: 'l1', date: '2026-10-05', ref: 'ASM-2026-1182', supplier: 'ASMIDAL', typeId: 't1', qty: 200, unitCost: 5900, extraCost: 40000, notes: '' },
    { id: 'l2', date: '2026-11-12', ref: 'ASM-2026-1420', supplier: 'ASMIDAL', typeId: 't2', qty: 150, unitCost: 5200, extraCost: 30000, notes: '' },
    { id: 'l3', date: '2026-12-01', ref: 'ASM-2026-1577', supplier: 'ASMIDAL', typeId: 't3', qty: 100, unitCost: 4300, extraCost: 20000, notes: '' },
  ];
  d.customers = [
    { id: 'c1', name: 'Ahmed Benali', phone: '0661 11 22 33', address: 'El Eulma', farmerCard: 'AGR-19-00451', nin: '', notes: '' },
    { id: 'c2', name: 'Karim Saidi', phone: '0770 44 55 66', address: 'Ain Arnat', farmerCard: 'AGR-19-01230', nin: '', notes: '' },
    { id: 'c3', name: 'Mohamed Larbi', phone: '0555 77 88 99', address: 'Bougaa', farmerCard: 'AGR-19-00987', nin: '', notes: '' },
  ];
  const mk = (n, date, c, l, qty, price, sub, paid, dsaPaid) => ({
    id: 's' + n, no: `F-2026-${String(n).padStart(4, '0')}`, date, customerId: c, lotId: l, qty, unitPrice: price,
    subsidized: sub, subsidyPct: 50, farmerPaid: paid, dsaPaid, dsaPaidDate: dsaPaid ? date : '', notes: '',
  });
  d.sales = [
    mk(1, '2026-10-10', 'c1', 'l1', 40, 6500, true, 130000, true),
    mk(2, '2026-10-18', 'c2', 'l1', 25, 6500, true, 50000, false),
    mk(3, '2026-11-02', 'c3', 'l1', 60, 6400, false, 384000, false),
    mk(4, '2026-11-20', 'c1', 'l2', 30, 5800, true, 87000, false),
    mk(5, '2026-12-05', 'c2', 'l3', 20, 4900, false, 60000, false),
  ];
  d.settings.nextInvoiceNo = 6;
  return d;
}
