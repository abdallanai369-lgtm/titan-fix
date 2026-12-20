/* ==========================================================================
   TITAN FIX — نظام إدارة محلات الموبايلات والكمبيوتر والصيانة
   نسخة 1.0 — واجهة واحدة، بيانات محلية على الجهاز (localStorage)
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------ ثوابت ------------------------------ */

  const DB_KEY = 'titan_fix_v1';

  const STATUSES = [
    { k: 'received',  label: 'مستلم' },
    { k: 'inspect',   label: 'تحت الفحص' },
    { k: 'part',      label: 'مستني قطعة' },
    { k: 'ready',     label: 'جاهز' },
    { k: 'delivered', label: 'اتسلم' }
  ];
  const STATUS_LABEL = STATUSES.reduce((m, s) => (m[s.k] = s.label, m), {});

  const DEVICE_TYPES = ['موبايل', 'تابلت', 'لابتوب', 'كمبيوتر', 'أخرى'];

  const NAV = [
    { k: 'devices',   label: 'الأجهزة',  icon: 'device' },
    { k: 'inventory', label: 'المخزون',  icon: 'box' },
    { k: 'invoices',  label: 'الفواتير', icon: 'receipt' }
  ];
  const ROUTES = ['devices', 'intake', 'inventory', 'invoices'];

  /* ------------------------------ أيقونات ------------------------------ */

  const ICONS = {
    home:    '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1H9.5v-5.5h5V21h3a1 1 0 0 0 1-1V9.5"/>',
    device:  '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    plus:    '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    box:     '<path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5v-7z"/><path d="M3 8.5 12 14l9-5.5M12 14v7"/>',
    receipt: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2v-19z"/><path d="M9.5 7h5M9.5 11h5M9.5 15h3"/>',
    gear:    '<path d="M4 6.5h16M4 12h16M4 17.5h16"/><circle cx="9" cy="6.5" r="2.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="12" r="2.2" fill="currentColor" stroke="none"/><circle cx="9" cy="17.5" r="2.2" fill="currentColor" stroke="none"/>',
    wa:      '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.6a8.4 8.4 0 1 1 15.4-4.3z"/><path d="M9 8.6c-.3.7-.2 1.6.4 2.6.8 1.3 2 2.2 3.3 2.6.9.3 1.7.2 2.2-.3l.5-.6-1.7-1-.6.6c-.7-.2-1.6-.8-2.1-1.6l.5-.6-.9-1.7-.7.2z"/>',
    search:  '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    alert:   '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17.2v.1"/>',
    check:   '<path d="m4.5 12.5 5 5 10-11"/>',
    truck:   '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
    money:   '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/>',
    print:   '<path d="M7 9V3.5h10V9"/><rect x="4" y="9" width="16" height="7" rx="1.5"/><path d="M7 16h10v4.5H7z"/>',
    trash:   '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13.5h9L17.5 7"/>',
    edit:    '<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5 17.5 10.5"/>',
    minus:   '<path d="M5 12h14"/>',
    phone:   '<path d="M7 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5.5a2 2 0 0 1 2-2z"/>',
    x:       '<path d="M6 6l12 12M18 6 6 18"/>',
    chev:    '<path d="m6 9 6 6 6-6"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }

  /* ------------------------------ أدوات ------------------------------ */

  const $ = (sel, root) => (root || document).querySelector(sel);

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(n) {
    const v = Number(n || 0);
    return v.toLocaleString('en-US');
  }

  function money(n) {
    return '<span class="num">' + num(n) + '</span>';
  }

  function egp(n) {
    return num(n) + ' ج.م';
  }

  function pad(n, len) {
    let s = String(n);
    while (s.length < len) s = '0' + s;
    return s;
  }

  function dayKey(d) {
    const x = d ? new Date(d) : new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1, 2) + '-' + pad(x.getDate(), 2);
  }

  function timeShort(isoStr) {
    const d = new Date(isoStr);
    return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2);
  }

  function dateAr(isoStr) {
    const d = new Date(isoStr);
    const today = dayKey();
    const y = new Date(Date.now() - 86400000);
    if (dayKey(d) === today) return 'النهاردة ' + timeShort(isoStr);
    if (dayKey(d) === dayKey(y)) return 'امبارح ' + timeShort(isoStr);
    return pad(d.getDate(), 2) + '/' + pad(d.getMonth() + 1, 2) + ' ' + timeShort(isoStr);
  }

  function agoAr(isoStr) {
    const diff = Date.now() - new Date(isoStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return 'من أقل من ساعة';
    if (h < 24) return 'من ' + h + ' ساعة';
    const d = Math.floor(h / 24);
    if (d === 1) return 'من يوم';
    if (d === 2) return 'من يومين';
    if (d < 11) return 'من ' + d + ' أيام';
    return 'من ' + d + ' يوم';
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  /* أرقام مصرية → صيغة دولية للواتساب */
  function waNumber(raw) {
    let d = String(raw || '').replace(/[^\d+]/g, '').replace(/\+/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('20') === 0) return d;
    if (d.charAt(0) === '0' && d.length === 11) return '20' + d.slice(1);
    if (d.length === 10 && d.charAt(0) === '1') return '20' + d;
    if (d.length >= 11) return d;
    return '';
  }

  function phoneOk(raw) {
    return !!waNumber(raw);
  }

  function fmtPhone(raw) {
    const d = String(raw || '').replace(/[^\d+]/g, '');
    return d || '—';
  }

  /* ------------------------------ الحالة ------------------------------ */

  let db = null;
  let route = 'devices';
  let filters = { status: 'all', q: '' };
  let lastIntake = null;

  function save() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      toast('مش قادر أحفظ البيانات على الجهاز', 'alert');
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.devices)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  /* ------------------------------ بيانات تجريبية ------------------------------ */

  function seed() {
    const now = Date.now();
    const H = 3600000;
    const D = 86400000;
    const at = (daysAgo, hour, min) => {
      const d = new Date(now - daysAgo * D);
      d.setHours(hour, min || 0, 0, 0);
      return d.toISOString();
    };

    const devices = [
      {
        id: 'dev_seed1', receipt: 'TF-0001', name: 'أحمد سيد', phone: '01012345678',
        type: 'موبايل', model: 'iPhone 11', fault: 'شاشة مكسورة — اللمس شغال',
        estimate: 1800, status: 'ready', notes: 'الشاشة أصلية، الضمان أسبوع.',
        createdAt: at(3, 11, 20), updatedAt: at(0, 10, 5), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed2', receipt: 'TF-0002', name: 'محمود عبد الرحمن', phone: '01123456789',
        type: 'لابتوب', model: 'Lenovo IdeaPad 3', fault: 'مش بيشحن + الكيبورد فيه أزرار بايظة',
        estimate: 950, status: 'inspect', notes: 'محتاج فحص البوردة قبل التسعير النهائي.',
        createdAt: at(1, 17, 40), updatedAt: at(0, 9, 30), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed3', receipt: 'TF-0003', name: 'مصطفى كامل', phone: '01234567890',
        type: 'موبايل', model: 'Redmi Note 12', fault: 'البطارية بتنزل بسرعة وبتهنج',
        estimate: 450, status: 'part', notes: 'مستني بطارية أصلية من المورد.',
        createdAt: at(4, 13, 10), updatedAt: at(1, 12, 0), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed4', receipt: 'TF-0004', name: 'هبة فتحي', phone: '01098765432',
        type: 'موبايل', model: 'Samsung Galaxy A52', fault: 'شاشة مكسورة بعد وقعة',
        estimate: 1200, status: 'ready', notes: 'تم تغيير الشاشة، العميل هيجي النهاردة.',
        createdAt: at(2, 16, 5), updatedAt: at(0, 12, 40), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed5', receipt: 'TF-0005', name: 'كريم الديب', phone: '01555667788',
        type: 'كمبيوتر', model: 'Dell OptiPlex 3070', fault: 'بيسخن وبيفصل لوحده',
        estimate: 700, status: 'delivered', notes: 'تنظيف + تغيير معجون حراري.',
        createdAt: at(5, 10, 15), updatedAt: at(0, 13, 20), deliveredAt: at(0, 13, 20),
        finalPrice: 750, paid: 750, invoiceId: null
      },
      {
        id: 'dev_seed6', receipt: 'TF-0006', name: 'سارة منصور', phone: '01066554433',
        type: 'موبايل', model: 'Oppo Reno 8', fault: 'منفذ الشحن مش بيقرأ',
        estimate: 600, status: 'received', notes: '',
        createdAt: at(0, 10, 50), updatedAt: at(0, 10, 50), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed7', receipt: 'TF-0007', name: 'عمرو حسن', phone: '01277889900',
        type: 'تابلت', model: 'iPad 9', fault: 'زجاج مكسور من الركنة',
        estimate: 1500, status: 'delivered', notes: 'دفع 1000 مقدم، الباقي عند الاستلام.',
        createdAt: at(6, 12, 30), updatedAt: at(1, 18, 10), deliveredAt: at(1, 18, 10),
        finalPrice: 1500, paid: 1000, invoiceId: null
      }
    ];

    const parts = [
      { id: 'prt_seed1', name: 'شاشة iPhone 11', code: 'SCR-IP11', qty: 2, min: 3, price: 1650, updatedAt: at(1, 12, 0) },
      { id: 'prt_seed2', name: 'بطارية Samsung A52', code: 'BAT-A52', qty: 8, min: 4, price: 420, updatedAt: at(2, 12, 0) },
      { id: 'prt_seed3', name: 'شاحن USB-C 25W', code: 'CHG-USBC25', qty: 15, min: 5, price: 250, updatedAt: at(0, 11, 0) },
      { id: 'prt_seed4', name: 'شاشة Redmi Note 12', code: 'SCR-RN12', qty: 1, min: 2, price: 780, updatedAt: at(3, 15, 0) },
      { id: 'prt_seed5', name: 'كيبورد لابتوب Lenovo', code: 'KBD-LNV', qty: 3, min: 2, price: 690, updatedAt: at(4, 10, 0) },
      { id: 'prt_seed6', name: 'مروحة لابتوب 12V', code: 'FAN-LNV', qty: 4, min: 2, price: 180, updatedAt: at(5, 9, 0) },
      { id: 'prt_seed7', name: 'لاصق شاشة كامل', code: 'ADH-SCR', qty: 40, min: 10, price: 35, updatedAt: at(6, 9, 0) },
      { id: 'prt_seed8', name: 'بوردة شحن Oppo Reno', code: 'PCB-OPR8', qty: 2, min: 1, price: 340, updatedAt: at(2, 9, 0) }
    ];

    const invoices = [
      {
        id: 'inv_seed1', no: 'INV-0101', customer: 'كريم الديب', phone: '01555667788',
        items: [{ desc: 'شاحن USB-C 25W', qty: 1, price: 250 }],
        total: 250, paid: 250, paidAt: at(0, 13, 25), createdAt: at(0, 13, 25), method: 'كاش'
      },
      {
        id: 'inv_seed2', no: 'INV-0102', customer: 'سارة منصور', phone: '01066554433',
        items: [{ desc: 'شاشة حماية زجاج', qty: 1, price: 150 }],
        total: 150, paid: 150, paidAt: at(0, 11, 5), createdAt: at(0, 11, 5), method: 'كاش'
      },
      {
        id: 'inv_seed3', no: 'INV-0103', customer: 'عمرو حسن', phone: '01277889900',
        items: [{ desc: 'كفر سيليكون', qty: 1, price: 200 }, { desc: 'شاشة حماية', qty: 1, price: 100 }],
        total: 300, paid: 0, paidAt: null, createdAt: at(1, 18, 15), method: 'كاش'
      }
    ];

    const activity = [
      { ts: at(0, 13, 25), text: 'فاتورة INV-0101 اتحصّلت من كريم الديب — 250 ج.م', kind: 'money' },
      { ts: at(0, 13, 20), text: 'جهاز TF-0005 (كريم الديب) اتسلّم للعميل', kind: 'deliver' },
      { ts: at(0, 12, 40), text: 'جهاز TF-0004 (هبة فتحي) بقى جاهز', kind: 'ready' },
      { ts: at(0, 10, 50), text: 'استلام جهاز جديد TF-0006 — سارة منصور (Oppo Reno 8)', kind: 'intake' },
      { ts: at(1, 12, 0), text: 'مخزون: شاشة Redmi Note 12 وصلت للحد الأدنى', kind: 'stock' }
    ];

    return {
      v: 1,
      settings: {
        shopName: 'TITAN FIX',
        shopPhone: '01012345678',
        address: 'القاهرة — مدينة نصر',
        receiptPrefix: 'TF'
      },
      counters: { receipt: 7, invoice: 103 },
      devices: devices,
      parts: parts,
      invoices: invoices,
      activity: activity
    };
  }

  function log(text, kind) {
    db.activity.unshift({ ts: new Date().toISOString(), text: text, kind: kind || 'info' });
    if (db.activity.length > 60) db.activity.length = 60;
  }

  /* ------------------------------ حسابات ------------------------------ */

  function openDevices() {
    return db.devices.filter(d => d.status !== 'delivered');
  }

  function lowParts() {
    return db.parts.filter(p => Number(p.qty) <= Number(p.min));
  }

  function deviceCollected(day) {
    return db.devices.reduce((sum, d) => {
      if (!d.deliveredAt || d.invoiceId) return sum;
      if (dayKey(d.deliveredAt) !== day) return sum;
      return sum + Number(d.paid || 0);
    }, 0);
  }

  function invoiceCollected(day) {
    return db.invoices.reduce((sum, i) => {
      if (!i.paidAt) return sum;
      if (dayKey(i.paidAt) !== day) return sum;
      return sum + Number(i.paid || 0);
    }, 0);
  }

  function statsFor(day) {
    const inToday = db.devices.filter(d => dayKey(d.createdAt) === day).length;
    const outToday = db.devices.filter(d => d.deliveredAt && dayKey(d.deliveredAt) === day).length;
    const money = deviceCollected(day) + invoiceCollected(day);
    const open = openDevices().length;
    const ready = db.devices.filter(d => d.status === 'ready').length;
    return { inToday, outToday, money, open, ready };
  }

  function nextReceipt() {
    const n = Number(db.counters.receipt || 0) + 1;
    return (db.settings.receiptPrefix || 'TF') + '-' + pad(n, 4);
  }

  function nextInvoiceNo() {
    const n = Number(db.counters.invoice || 100) + 1;
    return 'INV-' + pad(n, 4);
  }

  /* ------------------------------ واجهة عامة ------------------------------ */

  function toast(text, kind) {
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = icon(kind === 'alert' ? 'alert' : 'check') + '<span>' + esc(text) + '</span>';
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2400);
    setTimeout(() => el.remove(), 2750);
  }

  function openModal(opts) {
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="modal-head"><h3>' + esc(opts.title) + '</h3>' +
          '<button class="icon-btn" data-close="1" type="button" aria-label="إغلاق">' + icon('x') + '</button>' +
        '</div>' +
        '<div class="modal-body">' + opts.body + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div>';
    root.appendChild(wrap);

    const close = () => wrap.remove();
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
      if (e.target.closest('[data-close]')) close();
    });
    if (opts.onMount) opts.onMount(wrap, close);
    return { wrap, close };
  }

  function renderNav() {
    const low = lowParts().length;
    const ready = db.devices.filter(d => d.status === 'ready').length;

    const badgeFor = (k) => {
      if (k === 'inventory' && low) return '<span class="count alert">' + low + '</span>';
      if (k === 'devices' && ready) return '<span class="count">' + ready + '</span>';
      return '';
    };

    $('#side-nav').innerHTML = NAV.map(n =>
      '<button class="side-link" data-go="' + n.k + '" type="button" aria-current="' +
      (route === n.k ? 'true' : 'false') + '">' + icon(n.icon) +
      '<span>' + n.label + '</span>' + badgeFor(n.k) + '</button>'
    ).join('');

    $('#tabbar').innerHTML = NAV.map(n => {
      const b = (n.k === 'inventory' && low)
        ? '<span class="tab-badge">' + low + '</span>'
        : (n.k === 'devices' && ready ? '<span class="tab-badge" style="background:var(--ok)">' + ready + '</span>' : '');
      return '<button class="tab" data-go="' + n.k + '" type="button" aria-current="' +
        (route === n.k ? 'true' : 'false') + '">' + icon(n.icon) + '<span>' + n.label + '</span>' + b + '</button>';
    }).join('');

    $('#top-shop').textContent = db.settings.shopName;
    $('#side-shop').textContent = db.settings.address || 'مركز صيانة';
    const d = new Date();
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    $('#top-date').textContent = days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()];
  }

  function go(next) {
    route = next;
    if (location.hash !== '#' + next) {
      try { history.replaceState(null, '', '#' + next); } catch (e) { location.hash = next; }
    }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    renderNav();
    ROUTES.forEach(k => {
      const sec = $('#screen-' + k);
      if (sec) sec.hidden = (k !== route);
    });
    const sec = $('#screen-' + route);
    if (!sec) return;
    if (route === 'devices') sec.innerHTML = viewDevices();
    if (route === 'intake') sec.innerHTML = viewIntake();
    if (route === 'inventory') sec.innerHTML = viewInventory();
    if (route === 'invoices') sec.innerHTML = viewInvoices();
  }

  /* ------------------------------ مساعدة مخفية ------------------------------ */

  function help(text) {
    return '<details class="qh"><summary aria-label="توضيح">?</summary>' +
      '<div class="qh-pop">' + esc(text) + '</div></details>';
  }

  function alertBar(low) {
    if (!low.length) return '';
    return '<div class="alert-bar">' + icon('alert') +
      '<div class="ab-body"><b class="num">' + num(low.length) + '</b> ' +
      (low.length === 1 ? 'صنف وصل' : 'أصناف وصلوا') + ' للحد الأدنى' +
      help('أصناف كميتها أقل من أو تساوي الحد الأدنى — محتاجة طلب من المورد.') +
      '</div>' +
      '<button class="ab-go" data-go="inventory" type="button">راجع</button></div>';
  }

  function daySummary() {
    const s = statsFor(dayKey());
    const acts = db.activity.slice(0, 8);
    return '<div class="stat-grid">' +
        '<div class="stat"><div class="k">' + icon('device') + ' دخلت النهاردة</div><div class="v">' + num(s.inToday) + '<small>جهاز</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('truck') + ' خرجت النهاردة</div><div class="v">' + num(s.outToday) + '<small>جهاز</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('box') + ' شغل مفتوح</div><div class="v">' + num(s.open) + '<small>جهاز</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('check') + ' جاهز للعميل</div><div class="v">' + num(s.ready) + '<small>جهاز</small></div></div>' +
      '</div>' +
      '<div class="section-title"><h2>آخر الحركة</h2></div>' +
      '<div class="card card-pad"><div class="act-list">' +
        (acts.length
          ? acts.map(a => '<div class="act"><span class="dot"></span><span class="txt">' + esc(a.text) + '</span>' +
              '<span class="tm">' + timeShort(a.ts) + '</span></div>').join('')
          : '<div class="muted" style="font-size:12.5px;font-weight:600">مفيش حركة لسه</div>') +
      '</div></div>';
  }

  /* ------------------------------ شاشة الأجهزة (الرئيسية) ------------------------------ */

  function drow(d) {
    return '<article class="drow" data-dev-open="' + d.id + '">' +
      '<div class="drow-main">' +
        '<div class="drow-nm">' + esc(d.name) + '</div>' +
        '<div class="drow-meta"><span class="bidi">' + esc(d.model || d.type) + '</span>' +
          '<span class="sep">·</span><span class="num">' + esc(d.receipt) + '</span></div>' +
      '</div>' +
      '<button class="status-btn" data-status-pick="' + d.id + '" type="button" aria-label="تغيير حالة ' + esc(d.receipt) + '">' +
        '<span class="pill st-' + d.status + '">' + STATUS_LABEL[d.status] + '</span>' + icon('chev') +
      '</button>' +
    '</article>';
  }

  function viewDevices() {
    const q = filters.q.trim();
    let list = db.devices.slice();
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter(d =>
        (d.name || '').toLowerCase().includes(needle) ||
        (d.phone || '').includes(needle) ||
        (d.receipt || '').toLowerCase().includes(needle) ||
        (d.model || '').toLowerCase().includes(needle) ||
        (d.fault || '').toLowerCase().includes(needle)
      );
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return '' +
      '<div class="home-head"><h1>الأجهزة' +
        help('كل جهاز في المحل. اضغط على أي جهاز تشوف التفاصيل والإيصال والملاحظات.') + '</h1></div>' +

      '<button class="btn btn-primary btn-hero" data-go="intake" type="button">' + icon('plus') + ' جهاز جديد</button>' +

      '<div class="home-search">' +
        '<input type="search" id="dev-search" placeholder="ابحث بالاسم أو الرقم أو الإيصال…" value="' + esc(filters.q) + '">' +
      '</div>' +

      (list.length
        ? '<div class="drow-list">' + list.map(drow).join('') + '</div>'
        : '<div class="card empty">' + icon('search') + '<div class="t">مفيش أجهزة</div>' +
          '<div class="d">اضغط «جهاز جديد» وابدأ.</div></div>');
  }

  /* ------------------------------ اختيار سريع للحالة ------------------------------ */

  function openStatusPicker(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const wa = waNumber(d.phone);
    const body =
      '<div class="pick-list">' +
        STATUSES.map(st =>
          '<button class="pick' + (d.status === st.k ? ' on' : '') + '" data-set-status="' + st.k + '" data-dev="' + d.id + '" type="button">' +
            '<span class="pill st-' + st.k + '">' + st.label + '</span>' +
            (d.status === st.k ? '<span class="pick-on">' + icon('check') + '</span>' : '') +
          '</button>'
        ).join('') +
      '</div>' +
      (d.status === 'ready' && wa
        ? '<a class="btn btn-wa btn-block mt-12" data-wa="' + d.id + '" href="' + esc(waLink(d)) + '" target="_blank" rel="noopener">' +
            icon('wa') + ' ابعت للعميل: جهازك جاهز</a>'
        : '') +
      '<button class="btn btn-ghost btn-block mt-12" data-dev-open="' + d.id + '" type="button">تفاصيل الجهاز</button>';

    openModal({ title: esc(d.name) + ' — ' + esc(d.model || d.type), body: body });
  }

  function applyStatus(deviceId, next) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d || next === d.status) return;
    if (next === 'delivered') { $('#modal-root').innerHTML = ''; openDeliver(d.id); return; }
    const prev = d.status;
    d.status = next;
    d.updatedAt = new Date().toISOString();
    if (prev === 'delivered') { d.deliveredAt = null; d.finalPrice = null; d.paid = 0; }
    if (next === 'ready') log('جهاز ' + d.receipt + ' (' + d.name + ') بقى جاهز', 'ready');
    else log('جهاز ' + d.receipt + ' (' + d.name + '): ' + STATUS_LABEL[next], 'status');
    save();
    $('#modal-root').innerHTML = '';
    render();
    toast('تم تحديث حالة ' + d.receipt + ' إلى «' + STATUS_LABEL[next] + '»');
  }

  /* ------------------------------ شاشة: استلام ------------------------------ */

  function viewIntake() {
    const receipt = nextReceipt();
    return '' +
      '<div class="page-head">' +
        '<div><h1>جهاز جديد</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-go="devices" type="button">رجوع</button>' +
      '</div>' +

      (lastIntake
        ? '<div class="card card-pad" style="border-color:#bfe6cf;background:#f6fdf9;margin-bottom:12px">' +
            '<div class="flex-between wrap">' +
              '<div><div style="font-size:13px;font-weight:800;color:var(--ok)">تم استلام الجهاز ✓</div>' +
              '<div style="font-size:12.5px;color:var(--ink-2);font-weight:600;margin-top:2px">' +
              esc(lastIntake.name) + ' — ' + esc(lastIntake.model) + ' · إيصال <b class="num">' + esc(lastIntake.receipt) + '</b></div></div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-sm" data-receipt="' + lastIntake.id + '" type="button">' + icon('print') + ' طباعة الإيصال</button>' +
                '<button class="btn btn-sm btn-ghost" data-clear-last="1" type="button">إخفاء</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '') +

      '<div class="card">' +
        '<div class="card-head"><h2>البيانات</h2>' +
          '<span class="sub">إيصال <b class="num">' + esc(receipt) + '</b></span></div>' +
        '<div class="card-pad">' +
          '<form id="intake-form" novalidate>' +
            '<div class="form-grid">' +
            '<div class="form-grid">' +
              '<div class="field">' +
                '<label for="f-name">اسم العميل</label>' +
                '<input id="f-name" name="name" type="text" placeholder="أحمد سيد" autocomplete="off" required>' +
                '<span class="err" data-err="name" hidden>اكتب اسم العميل</span>' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-phone">الموبايل</label>' +
                '<input id="f-phone" name="phone" type="tel" inputmode="tel" class="input-ltr" placeholder="01012345678" autocomplete="off" required>' +
                '<span class="err" data-err="phone" hidden>رقم غير صحيح — اكتب 11 رقم يبدأ بـ 01</span>' +
              '</div>' +
              '<div class="field span-2">' +
                '<label for="f-model">نوع الجهاز</label>' +
                '<input id="f-model" name="model" type="text" placeholder="iPhone 11 / Lenovo IdeaPad 3" autocomplete="off" list="device-suggestions">' +
                '<datalist id="device-suggestions">' +
                  '<option value="iPhone 11"></option><option value="iPhone 13"></option>' +
                  '<option value="Samsung Galaxy A52"></option><option value="Oppo Reno 8"></option>' +
                  '<option value="Redmi Note 12"></option><option value="Lenovo IdeaPad 3"></option>' +
                '</datalist>' +
              '</div>' +
              '<div class="field span-2">' +
                '<label for="f-fault">العطل</label>' +
                '<textarea id="f-fault" name="fault" placeholder="العميل بيشتكي من إيه؟" required></textarea>' +
                '<span class="err" data-err="fault" hidden>اكتب وصف العطل</span>' +
              '</div>' +
            '</div>' +

            '<details class="more">' +
              '<summary>تفاصيل أكتر</summary>' +
              '<div class="more-body"><div class="form-grid mt-12">' +
                '<div class="field">' +
                  '<label for="f-type">التصنيف</label>' +
                  '<select id="f-type" name="type">' +
                    DEVICE_TYPES.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('') +
                  '</select>' +
                '</div>' +
                '<div class="field">' +
                  '<label for="f-estimate">السعر التقديري (ج.م) — اختياري</label>' +
                  '<input id="f-estimate" name="estimate" type="number" min="0" step="25" inputmode="numeric" placeholder="0">' +
                '</div>' +
                '<div class="field span-2">' +
                  '<label for="f-notes">ملاحظات</label>' +
                  '<input id="f-notes" name="notes" type="text" placeholder="خدوش، ضمان، أي حاجة تانية" autocomplete="off">' +
                '</div>' +
              '</div></div>' +
            '</details>' +
            '<div class="form-actions">' +
              '<button class="btn btn-primary" type="submit">' + icon('check') + ' سجّل الاستلام</button>' +
              '<button class="btn btn-ghost" type="reset">تفريغ</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';
  }

  function submitIntake(form) {
    const data = {
      name: form.name.value.trim(),
      phone: form.phone.value.trim(),
      type: form.type.value,
      model: form.model.value.trim(),
      fault: form.fault.value.trim(),
      estimate: Number(form.estimate.value || 0),
      notes: form.notes.value.trim()
    };

    let bad = false;
    const showErr = (field, on) => {
      const el = $('[data-err="' + field + '"]');
      if (el) el.hidden = !on;
      const input = form[field];
      if (input) input.style.borderColor = on ? 'var(--danger)' : '';
    };

    if (!data.name) { showErr('name', true); bad = true; } else showErr('name', false);
    if (!phoneOk(data.phone)) { showErr('phone', true); bad = true; } else showErr('phone', false);
    if (!data.fault) { showErr('fault', true); bad = true; } else showErr('fault', false);
    if (bad) return;

    db.counters.receipt = Number(db.counters.receipt || 0) + 1;
    const dev = {
      id: uid('dev'),
      receipt: nextReceiptFrom(db.counters.receipt),
      name: data.name,
      phone: data.phone,
      type: data.type,
      model: data.model || data.type,
      fault: data.fault,
      estimate: data.estimate,
      status: 'received',
      notes: data.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deliveredAt: null,
      finalPrice: null,
      paid: 0,
      invoiceId: null
    };
    db.devices.push(dev);
    log('استلام جهاز جديد ' + dev.receipt + ' — ' + dev.name + ' (' + dev.model + ')', 'intake');
    save();
    lastIntake = dev;
    render();
    toast('تم تسجيل الجهاز — إيصال ' + dev.receipt);
    setTimeout(() => printReceipt(dev.id), 300);
  }

  function nextReceiptFrom(n) {
    return (db.settings.receiptPrefix || 'TF') + '-' + pad(n, 4);
  }

  /* ------------------------------ شاشة: المخزون ------------------------------ */

  function viewInventory() {
    const low = lowParts();
    const parts = db.parts.slice().sort((a, b) => {
      const la = Number(a.qty) <= Number(a.min) ? 0 : 1;
      const lb = Number(b.qty) <= Number(b.min) ? 0 : 1;
      if (la !== lb) return la - lb;
      return String(a.name).localeCompare(String(b.name), 'ar');
    });

    const value = db.parts.reduce((s, p) => s + Number(p.qty) * Number(p.price || 0), 0);

    return '' +
      '<div class="page-head">' +
        '<div><h1>قطع الغيار' + help('قيمة المخزون الحالية ' + money(value) + ' ج.م') + '</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-add-part="1" type="button">' + icon('plus') + ' صنف جديد</button>' +
      '</div>' +

      (low.length ? alertBar(low) : '') +

      '<div class="inv-list">' +
        parts.map(p => {
          const isLow = Number(p.qty) <= Number(p.min);
          return '<div class="inv-row' + (isLow ? ' low' : '') + '">' +
            '<div class="inv-main">' +
              '<div class="nm">' + esc(p.name) +
                (isLow ? ' <span class="tag danger">تحت الحد</span>' : '') +
              '</div>' +
              '<div class="sub">' +
                (p.code ? '<span class="num">' + esc(p.code) + '</span>' : '') +
                '<span>أقل حد <b class="num">' + num(p.min) + '</b></span>' +
                '<span>سعر ' + money(p.price) + ' ج.م</span></div>' +
            '</div>' +
            '<div class="qty-ctrl">' +
              '<button class="qbtn" data-part-dec="' + p.id + '" type="button" aria-label="أنقص">' + icon('minus') + '</button>' +
              '<span class="q num">' + num(p.qty) + '</span>' +
              '<button class="qbtn" data-part-inc="' + p.id + '" type="button" aria-label="زوّد">' + icon('plus') + '</button>' +
              '<button class="qbtn" data-part-edit="' + p.id + '" type="button" aria-label="تعديل">' + icon('edit') + '</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
  }

  /* ------------------------------ شاشة: الفواتير ------------------------------ */

  function viewInvoices() {
    const day = dayKey();
    const s = statsFor(day);
    const unpaid = db.invoices.filter(i => !i.paidAt).reduce((sum, i) => sum + Number(i.total || 0), 0);
    const list = db.invoices.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return '' +
      '<div class="page-head">' +
        '<div><h1>الفواتير' + help('فاتورة بيع قطعة أو خدمة وتحصيلها. حساب اليوم والحركة جوه «حساب اليوم».') + '</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-new-invoice="1" type="button">' + icon('plus') + ' فاتورة</button>' +
      '</div>' +

      '<div class="stat-grid">' +
        '<div class="stat hero"><div class="k">' + icon('money') + ' اتحصّل النهاردة</div>' +
          '<div class="v">' + num(s.money) + '<small>ج.م</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('alert') + ' متأخر / غير مدفوع</div>' +
          '<div class="v">' + num(unpaid) + '<small>ج.م</small></div></div>' +
      '</div>' +

      '<details class="more mt-12"><summary>حساب اليوم والحركة</summary>' +
        '<div class="mt-12">' + daySummary() + '</div></details>' +

      '<div class="section-title"><h2>كل الفواتير</h2></div>' +

      (list.length
        ? '<div class="inv-list">' + list.map(invCard).join('') + '</div>'
        : '<div class="card empty">' + icon('receipt') + '<div class="t">مفيش فواتير لسه</div>' +
          '<div class="d">اعمل فاتورة من زرار «فاتورة».</div></div>');
  }

  function invCard(i) {
    const items = (i.items || []).map(it => '<span class="bidi">' + esc(it.desc) + ' ×' + num(it.qty) + '</span>').join(' + ');
    return '<div class="inv-card">' +
      '<div class="top">' +
        '<div><div class="no">' + esc(i.no) + '</div><div class="nm">' + esc(i.customer) + '</div></div>' +
        (i.paidAt ? '<span class="tag ok">مدفوعة</span>' : '<span class="tag danger">غير مدفوعة</span>') +
      '</div>' +
      '<div class="items">' + items + '</div>' +
      '<div class="bottom">' +
        '<div class="total">' + money(i.total) + '<small>ج.م</small></div>' +
        (i.paidAt
          ? '<span class="muted" style="font-size:11.5px;font-weight:700">' + esc(dateAr(i.paidAt)) + '</span>'
          : '<button class="btn btn-sm" data-inv-pay="' + i.id + '" type="button">' + icon('check') + ' تحصيل</button>') +
      '</div>' +
    '</div>';
  }

  /* ------------------------------ طباعة الإيصال ------------------------------ */

  function printReceipt(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const s = db.settings;
    const area = $('#print-area');
    area.innerHTML =
      '<div class="receipt">' +
        '<h1>' + esc(s.shopName) + '</h1>' +
        '<div class="sub">' + esc(s.address || '') + (s.shopPhone ? ' · ' + esc(s.shopPhone) : '') + '</div>' +
        '<div class="sub" style="font-weight:700">إيصال استلام جهاز</div>' +
        '<div class="r-code">' + esc(d.receipt) + '</div>' +
        '<div class="r-line"><span>التاريخ</span><b>' + esc(dateAr(d.createdAt)) + '</b></div>' +
        '<div class="r-line"><span>العميل</span><b>' + esc(d.name) + '</b></div>' +
        '<div class="r-line"><span>الموبايل</span><b>' + esc(fmtPhone(d.phone)) + '</b></div>' +
        '<div class="r-line"><span>الجهاز</span><b>' + esc(d.model) + '</b></div>' +
        '<div class="r-line"><span>العطل</span><b>' + esc(d.fault) + '</b></div>' +
        '<div class="r-line"><span>تقديري</span><b>' + esc(egp(d.estimate)) + '</b></div>' +
        (d.notes ? '<div class="r-line"><span>ملاحظات</span><b>' + esc(d.notes) + '</b></div>' : '') +
        '<div class="r-foot">' +
          'الجهاز يُحفظ ٣٠ يوم من تاريخ الاستلام.<br>' +
          'الضمان على الإصلاح أسبوع من التسليم.<br>' +
          'برجاء إحضار الإيصال عند الاستلام.<br>' +
          '<b>شكراً لثقتكم</b>' +
        '</div>' +
      '</div>';
    window.print();
  }

  /* ------------------------------ تفاصيل الجهاز ------------------------------ */

  function openDevice(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const wa = waNumber(d.phone);
    const body =
      '<div class="form-grid" style="gap:10px">' +
        '<div class="kv"><span class="lbl">الإيصال:</span><span class="val num">' + esc(d.receipt) + '</span></div>' +
        '<div class="kv"><span class="lbl">الحالة:</span><span class="pill st-' + d.status + '">' + STATUS_LABEL[d.status] + '</span></div>' +
        '<div class="kv"><span class="lbl">العميل:</span><span class="val">' + esc(d.name) + '</span></div>' +
        '<div class="kv"><span class="lbl">الموبايل:</span><span class="val num">' + esc(fmtPhone(d.phone)) + '</span></div>' +
        '<div class="kv"><span class="lbl">الجهاز:</span><span class="val">' + esc(d.type) + ' — ' + esc(d.model) + '</span></div>' +
        '<div class="kv"><span class="lbl">العطل:</span><span class="val">' + esc(d.fault) + '</span></div>' +
        '<div class="kv"><span class="lbl">تقديري:</span><span class="val">' + money(d.estimate) + ' ج.م</span></div>' +
        '<div class="kv"><span class="lbl">دخل:</span><span class="val">' + esc(dateAr(d.createdAt)) + '</span></div>' +
        (d.deliveredAt ? '<div class="kv"><span class="lbl">اتسلّم:</span><span class="val">' + esc(dateAr(d.deliveredAt)) +
          ' · ' + money(d.finalPrice) + ' ج.م</span></div>' : '') +
        (d.notes ? '<div class="kv"><span class="lbl">ملاحظات:</span><span class="val">' + esc(d.notes) + '</span></div>' : '') +
      '</div>' +
      '<div class="mt-16"><label class="field"><span style="font-size:12.5px;font-weight:800">تحديث ملاحظات</span>' +
        '<textarea id="dev-notes" placeholder="ملاحظات فنية…">' + esc(d.notes || '') + '</textarea></label></div>';

    const foot =
      '<button class="btn btn-ghost" data-close="1" type="button">إغلاق</button>' +
      (wa ? '<a class="btn btn-wa" data-wa="' + d.id + '" href="' + esc(waLink(d)) + '" target="_blank" rel="noopener">' + icon('wa') + ' واتساب</a>' : '') +
      '<button class="btn btn-primary" data-save-notes="' + d.id + '" type="button">حفظ</button>';

    openModal({ title: 'تفاصيل الجهاز ' + d.receipt, body: body, foot: foot });
  }

  /* ------------------------------ تسليم الجهاز ------------------------------ */

  function openDeliver(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const body =
      '<div class="field"><label for="dl-final">المبلغ النهائي (ج.م)</label>' +
        '<input id="dl-final" type="number" min="0" step="25" inputmode="numeric" value="' +
        esc(d.estimate || 0) + '"></div>' +
      '<div class="field mt-12"><label for="dl-paid">المبلغ المحصّل (ج.م)</label>' +
        '<input id="dl-paid" type="number" min="0" step="25" inputmode="numeric" value="' +
        esc(d.estimate || 0) + '">' +
        '<span class="hint">سيب 0 لو العميل هيدفع بعدين</span></div>' +
      '<div class="field mt-12"><label for="dl-method">طريقة الدفع</label>' +
        '<select id="dl-method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>فيزا</option></select></div>' +
      '<p class="hint mt-12" style="font-size:11.5px;color:var(--muted)">التسليم بيقفل الجهاز ويحسب المبلغ في تحصيل اليوم.</p>';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-confirm-deliver="' + d.id + '" type="button">' + icon('check') + ' تم التسليم</button>';

    openModal({ title: 'تسليم الجهاز ' + d.receipt, body: body, foot: foot });
  }

  function confirmDeliver(deviceId, wrap, close) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const finalPrice = Number($('#dl-final', wrap).value || 0);
    const paid = Number($('#dl-paid', wrap).value || 0);
    const method = $('#dl-method', wrap).value;
    d.status = 'delivered';
    d.finalPrice = finalPrice;
    d.paid = paid;
    d.method = method;
    d.deliveredAt = new Date().toISOString();
    d.updatedAt = d.deliveredAt;
    log('جهاز ' + d.receipt + ' (' + d.name + ') اتسلّم — ' + egp(paid) + ' محصّل', 'deliver');
    save();
    close();
    render();
    toast('تم تسليم ' + d.receipt + ' — ' + egp(paid));
  }

  /* ------------------------------ واتساب ------------------------------ */

  function waLink(d) {
    const n = waNumber(d.phone);
    if (!n) return '';
    const msg = 'أهلاً ' + d.name + '، جهازك ' + (d.model || d.type) + ' جاهز للاستلام في ' +
      db.settings.shopName + '.\nرقم الإيصال: ' + d.receipt +
      (db.settings.shopPhone ? '\nللاستفسار: ' + db.settings.shopPhone : '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg);
  }

  function noteWhatsApp(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    if (!waNumber(d.phone)) { toast('رقم العميل غير صحيح', 'alert'); return; }
    log('رسالة واتساب «جهازك جاهز» اتبعتت لـ ' + d.name + ' (' + d.receipt + ')', 'wa');
    save();
    toast('بنفتح واتساب برسالة جاهزة');
  }

  /* ------------------------------ فاتورة جديدة ------------------------------ */

  function itemRow(idx) {
    return '<div class="inv-item" data-row="' + idx + '" style="display:grid;grid-template-columns:1fr 62px 84px 34px;gap:6px;margin-bottom:6px">' +
      '<input type="text" data-it="desc" placeholder="الوصف" value="">' +
      '<input type="number" data-it="qty" min="1" step="1" value="1" inputmode="numeric" aria-label="الكمية">' +
      '<input type="number" data-it="price" min="0" step="5" value="" placeholder="سعر" inputmode="numeric" aria-label="السعر">' +
      '<button class="qbtn" data-del-row="1" type="button" aria-label="حذف">' + icon('trash') + '</button>' +
    '</div>';
  }

  function openNewInvoice() {
    const body =
      '<div class="form-row">' +
        '<div class="field"><label for="in-cust">اسم العميل</label>' +
          '<input id="in-cust" type="text" placeholder="مثال: كريم الديب" autocomplete="off"></div>' +
        '<div class="field"><label for="in-phone">الموبايل</label>' +
          '<input id="in-phone" type="tel" class="input-ltr" placeholder="01012345678" autocomplete="off"></div>' +
      '</div>' +
      '<div class="field mt-12"><label>البنود</label>' +
        '<div id="in-items">' + itemRow(0) + '</div>' +
        '<button class="btn btn-sm btn-ghost" data-add-row="1" type="button" style="align-self:flex-start">' + icon('plus') + ' بند جديد</button>' +
      '</div>' +
      '<div class="flex-between mt-16" style="padding-top:12px;border-top:1px dashed var(--line)">' +
        '<span style="font-size:13px;font-weight:800">الإجمالي</span>' +
        '<span style="font-size:20px;font-weight:800" id="in-total">0 ج.م</span>' +
      '</div>' +
      '<div class="flex-between mt-12">' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700">' +
          '<input type="checkbox" id="in-paid" checked style="width:18px;height:18px;accent-color:var(--brand)"> اتحصّلت كاش</label>' +
        '<select id="in-method" style="width:auto;padding:7px 10px;padding-left:30px;font-size:12.5px">' +
          '<option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>فيزا</option></select>' +
      '</div>';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-save-invoice="1" type="button">' + icon('check') + ' حفظ الفاتورة</button>';

    openModal({
      title: 'فاتورة جديدة', body: body, foot: foot,
      onMount: (wrap) => {
        const recalc = () => {
          let total = 0;
          wrap.querySelectorAll('.inv-item').forEach(row => {
            const q = Number(row.querySelector('[data-it="qty"]').value || 0);
            const p = Number(row.querySelector('[data-it="price"]').value || 0);
            total += q * p;
          });
          const t = wrap.querySelector('#in-total');
          if (t) t.textContent = num(total) + ' ج.م';
        };
        wrap.addEventListener('input', recalc);
        recalc();
      }
    });
  }

  function saveInvoice(wrap, close) {
    const items = [];
    wrap.querySelectorAll('.inv-item').forEach(row => {
      const desc = row.querySelector('[data-it="desc"]').value.trim();
      const qty = Number(row.querySelector('[data-it="qty"]').value || 0);
      const price = Number(row.querySelector('[data-it="price"]').value || 0);
      if (desc && qty > 0) items.push({ desc: desc, qty: qty, price: price });
    });
    if (!items.length) { toast('ضيف بند واحد على الأقل', 'alert'); return; }

    const total = items.reduce((s, i) => s + i.qty * i.price, 0);
    const paidBox = wrap.querySelector('#in-paid');
    const isPaid = paidBox && paidBox.checked;

    db.counters.invoice = Number(db.counters.invoice || 100) + 1;
    const inv = {
      id: uid('inv'),
      no: nextInvoiceNo(),
      customer: wrap.querySelector('#in-cust').value.trim() || 'عميل نقدي',
      phone: wrap.querySelector('#in-phone').value.trim(),
      items: items,
      total: total,
      paid: isPaid ? total : 0,
      paidAt: isPaid ? new Date().toISOString() : null,
      createdAt: new Date().toISOString(),
      method: wrap.querySelector('#in-method').value
    };
    db.invoices.push(inv);
    log('فاتورة ' + inv.no + ' — ' + inv.customer + ' — ' + egp(total) + (isPaid ? ' (مدفوعة)' : ' (غير مدفوعة)'), 'money');
    save();
    close();
    render();
    toast('تم حفظ الفاتورة ' + inv.no);
  }

  /* ------------------------------ الإعدادات ------------------------------ */

  function openSettings() {
    const s = db.settings;
    const body =
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="st-shop">اسم المحل</label>' +
          '<input id="st-shop" type="text" value="' + esc(s.shopName) + '"></div>' +
        '<div class="field"><label for="st-phone">رقم المحل</label>' +
          '<input id="st-phone" type="tel" class="input-ltr" value="' + esc(s.shopPhone || '') + '"></div>' +
        '<div class="field"><label for="st-prefix">بادئة الإيصال</label>' +
          '<input id="st-prefix" type="text" class="input-ltr" value="' + esc(s.receiptPrefix || 'TF') + '"></div>' +
        '<div class="field span-2"><label for="st-address">العنوان</label>' +
          '<input id="st-address" type="text" value="' + esc(s.address || '') + '"></div>' +
      '</div>' +
      '<div class="mt-16" style="padding-top:14px;border-top:1px dashed var(--line)">' +
        '<div style="font-size:12.5px;font-weight:800;margin-bottom:8px">البيانات</div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-sm" data-export="1" type="button">تصدير نسخة احتياطية</button>' +
          '<button class="btn btn-sm" data-import="1" type="button">استيراد نسخة</button>' +
          '<button class="btn btn-sm btn-danger" data-reset="1" type="button">إعادة البيانات التجريبية</button>' +
        '</div>' +
        '<p class="hint mt-12" style="font-size:11.5px;color:var(--muted)">' +
          'البيانات محفوظة على الجهاز ده (المتصفح). التصدير بيحمّل ملف JSON تقدر ترجّعه في أي وقت.</p>' +
        '<input type="file" id="import-file" accept="application/json" hidden>' +
      '</div>';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إغلاق</button>' +
      '<button class="btn btn-primary" data-save-settings="1" type="button">حفظ</button>';

    openModal({ title: 'الإعدادات', body: body, foot: foot });
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'titan-fix-backup-' + dayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('تم تحميل نسخة احتياطية');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.devices)) throw new Error('bad');
        db = parsed;
        save();
        render();
        $('#modal-root').innerHTML = '';
        toast('تم استيراد البيانات');
      } catch (e) {
        toast('الملف غير صالح', 'alert');
      }
    };
    reader.readAsText(file);
  }

  /* ------------------------------ المخزون: إضافة وتعديل ------------------------------ */

  function openAddPart() {
    const body =
      '<form id="part-form" novalidate>' +
        '<div class="form-grid">' +
          '<div class="field span-2"><label for="p-name">اسم القطعة</label>' +
            '<input id="p-name" name="name" type="text" placeholder="مثال: شاشة iPhone 11" autocomplete="off" required></div>' +
          '<div class="field"><label for="p-code">كود (اختياري)</label>' +
            '<input id="p-code" name="code" type="text" class="input-ltr" placeholder="SCR-IP11" autocomplete="off"></div>' +
          '<div class="field"><label for="p-price">سعر الشراء (ج.م)</label>' +
            '<input id="p-price" name="price" type="number" min="0" step="5" inputmode="numeric" placeholder="0"></div>' +
          '<div class="field"><label for="p-qty">الكمية</label>' +
            '<input id="p-qty" name="qty" type="number" min="0" step="1" inputmode="numeric" value="1"></div>' +
          '<div class="field"><label for="p-min">أقل حد للتنبيه</label>' +
            '<input id="p-min" name="min" type="number" min="0" step="1" inputmode="numeric" value="2">' +
            '<span class="hint">لما الكمية توصل للرقم ده هيظهر تنبيه</span></div>' +
        '</div>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + icon('plus') + ' أضف للمخزون</button></div>' +
      '</form>';
    openModal({ title: 'صنف جديد', body: body });
  }

  function submitPart(form) {
    const name = form.name.value.trim();
    if (!name) { toast('اكتب اسم القطعة', 'alert'); form.name.focus(); return; }
    const part = {
      id: uid('prt'),
      name: name,
      code: form.code.value.trim(),
      qty: Number(form.qty.value || 0),
      min: Number(form.min.value || 0),
      price: Number(form.price.value || 0),
      updatedAt: new Date().toISOString()
    };
    db.parts.push(part);
    log('مخزون: إضافة صنف «' + part.name + '» بكمية ' + part.qty, 'stock');
    save();
    const mb = document.querySelector('#modal-root .modal-backdrop');
    if (mb) mb.remove();
    render();
    toast('تمت إضافة «' + part.name + '»');
  }

  function changeQty(partId, delta) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    const before = Number(p.qty);
    p.qty = Math.max(0, before + delta);
    p.updatedAt = new Date().toISOString();
    if (p.qty <= Number(p.min) && before > Number(p.min)) {
      log('مخزون: «' + p.name + '» وصل للحد الأدنى (' + p.qty + ')', 'stock');
    }
    save();
    render();
  }

  function openPartEdit(partId) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    const body =
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="ep-name">اسم القطعة</label>' +
          '<input id="ep-name" type="text" value="' + esc(p.name) + '"></div>' +
        '<div class="field"><label for="ep-code">الكود</label>' +
          '<input id="ep-code" type="text" class="input-ltr" value="' + esc(p.code || '') + '"></div>' +
        '<div class="field"><label for="ep-price">سعر الشراء (ج.م)</label>' +
          '<input id="ep-price" type="number" min="0" step="5" value="' + esc(p.price || 0) + '"></div>' +
        '<div class="field"><label for="ep-qty">الكمية</label>' +
          '<input id="ep-qty" type="number" min="0" step="1" value="' + esc(p.qty) + '"></div>' +
        '<div class="field"><label for="ep-min">أقل حد</label>' +
          '<input id="ep-min" type="number" min="0" step="1" value="' + esc(p.min) + '"></div>' +
      '</div>';
    const foot = '<button class="btn btn-danger btn-sm" data-del-part="' + p.id + '" type="button">حذف</button>' +
      '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-save-part="' + p.id + '" type="button">حفظ</button>';
    openModal({ title: 'تعديل قطعة', body: body, foot: foot });
  }

  function savePart(partId, wrap, close) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    p.name = wrap.querySelector('#ep-name').value.trim() || p.name;
    p.code = wrap.querySelector('#ep-code').value.trim();
    p.price = Number(wrap.querySelector('#ep-price').value || 0);
    p.qty = Math.max(0, Number(wrap.querySelector('#ep-qty').value || 0));
    p.min = Math.max(0, Number(wrap.querySelector('#ep-min').value || 0));
    p.updatedAt = new Date().toISOString();
    save();
    close();
    render();
    toast('تم تحديث «' + p.name + '»');
  }

  /* ------------------------------ الأحداث ------------------------------ */

  document.addEventListener('click', (e) => {
    const t = e.target;
    const hit = (attr) => {
      const el = t.closest('[' + attr + ']');
      return el ? el.getAttribute(attr) : null;
    };

    let v;
    if ((v = hit('data-go'))) { go(v); return; }
    if ((v = hit('data-filter'))) { filters.status = v; render(); return; }
    if ((v = hit('data-wa'))) { noteWhatsApp(v); return; }
    if ((v = hit('data-status-pick'))) { openStatusPicker(v); return; }
    if ((v = hit('data-set-status'))) { applyStatus(t.closest('[data-set-status]').getAttribute('data-dev'), v); return; }
    if ((v = hit('data-dev-open'))) {
      const st = t.closest('.modal-backdrop');
      if (st) st.remove();
      openDevice(v); return;
    }
    if ((v = hit('data-receipt'))) { printReceipt(v); return; }
    if ((v = hit('data-part-inc'))) { changeQty(v, 1); return; }
    if ((v = hit('data-part-dec'))) { changeQty(v, -1); return; }
    if ((v = hit('data-part-edit'))) { openPartEdit(v); return; }
    if (hit('data-add-part') !== null && t.closest('[data-add-part]')) { openAddPart(); return; }
    if (hit('data-new-invoice') !== null && t.closest('[data-new-invoice]')) { openNewInvoice(); return; }
    if (hit('open-settings') !== null && t.closest('[data-action="open-settings"]')) { openSettings(); return; }
    if (hit('data-clear-last') !== null && t.closest('[data-clear-last]')) { lastIntake = null; render(); return; }
    if ((v = hit('data-inv-pay'))) {
      const inv = db.invoices.find(x => x.id === v);
      if (inv) {
        inv.paid = inv.total;
        inv.paidAt = new Date().toISOString();
        log('فاتورة ' + inv.no + ' اتحصّلت من ' + inv.customer + ' — ' + egp(inv.total), 'money');
        save(); render(); toast('تم تحصيل ' + egp(inv.total));
      }
      return;
    }
    if ((v = hit('data-save-notes'))) {
      const d = db.devices.find(x => x.id === v);
      const box = $('#dev-notes');
      if (d && box) { d.notes = box.value.trim(); d.updatedAt = new Date().toISOString(); save(); $('#modal-root').innerHTML = ''; render(); toast('تم حفظ الملاحظات'); }
      return;
    }
    if ((v = hit('data-confirm-deliver'))) {
      const wrap = t.closest('.modal-backdrop');
      const closeFn = () => wrap && wrap.remove();
      confirmDeliver(v, wrap, closeFn);
      return;
    }
    if (hit('data-add-row') !== null && t.closest('[data-add-row]')) {
      const box = $('#in-items');
      if (box) {
        const n = box.querySelectorAll('.inv-item').length;
        box.insertAdjacentHTML('beforeend', itemRow(n));
      }
      return;
    }
    if (hit('data-del-row') !== null && t.closest('[data-del-row]')) {
      const row = t.closest('.inv-item');
      const box = $('#in-items');
      if (row && box && box.querySelectorAll('.inv-item').length > 1) row.remove();
      return;
    }
    if (hit('data-save-invoice') !== null && t.closest('[data-save-invoice]')) {
      const wrap = t.closest('.modal-backdrop');
      saveInvoice(wrap, () => wrap.remove());
      return;
    }
    if (hit('data-save-settings') !== null && t.closest('[data-save-settings]')) {
      const wrap = t.closest('.modal-backdrop');
      db.settings.shopName = wrap.querySelector('#st-shop').value.trim() || 'TITAN FIX';
      db.settings.shopPhone = wrap.querySelector('#st-phone').value.trim();
      db.settings.receiptPrefix = (wrap.querySelector('#st-prefix').value.trim() || 'TF').toUpperCase();
      db.settings.address = wrap.querySelector('#st-address').value.trim();
      save(); wrap.remove(); render(); toast('تم حفظ الإعدادات');
      return;
    }
    if (hit('data-export') !== null && t.closest('[data-export]')) { exportData(); return; }
    if (hit('data-import') !== null && t.closest('[data-import]')) {
      const f = $('#import-file');
      if (f) f.click();
      return;
    }
    if (hit('data-reset') !== null && t.closest('[data-reset]')) {
      const wrap = t.closest('.modal-backdrop');
      if (wrap) wrap.remove();
      openModal({
        title: 'إعادة البيانات التجريبية',
        body: '<p style="font-size:13.5px;font-weight:600;line-height:1.8">ده هيمسح كل الأجهزة والفواتير والمخزون اللي على الجهاز ده، ويرجّع بيانات الديمو الأصلية. متأكد؟</p>',
        foot: '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
              '<button class="btn btn-danger" data-do-reset="1" type="button">امسح وأرجع الديمو</button>'
      });
      return;
    }
    if (hit('data-do-reset') !== null && t.closest('[data-do-reset]')) {
      db = seed(); save(); $('#modal-root').innerHTML = ''; render(); toast('تمت إعادة البيانات التجريبية');
      return;
    }
    if ((v = hit('data-save-part'))) {
      const wrap = t.closest('.modal-backdrop');
      savePart(v, wrap, () => wrap.remove());
      return;
    }
    if ((v = hit('data-del-part'))) {
      const idx = db.parts.findIndex(x => x.id === v);
      if (idx > -1) {
        const nm = db.parts[idx].name;
        db.parts.splice(idx, 1);
        save();
        $('#modal-root').innerHTML = '';
        render();
        toast('تم حذف «' + nm + '»');
      }
      return;
    }
  });

  document.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-status-for]');
    if (sel) {
      const d = db.devices.find(x => x.id === sel.getAttribute('data-status-for'));
      if (!d) return;
      const next = sel.value;
      if (next === d.status) return;
      if (next === 'delivered') { sel.value = d.status; openDeliver(d.id); return; }
      applyStatus(d.id, next);
      return;
    }
    const imp = e.target.closest('#import-file');
    if (imp && imp.files && imp.files[0]) importData(imp.files[0]);
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'intake-form') {
      e.preventDefault();
      submitIntake(e.target);
      return;
    }
   TITAN FIX — نظام إدارة محلات الموبايلات والكمبيوتر والصيانة
   نسخة 1.0 — واجهة واحدة، بيانات محلية على الجهاز (localStorage)
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------ ثوابت ------------------------------ */

  const DB_KEY = 'titan_fix_v1';

  const STATUSES = [
    { k: 'received',  label: 'مستلم' },
    { k: 'inspect',   label: 'تحت الفحص' },
    { k: 'part',      label: 'مستني قطعة' },
    { k: 'ready',     label: 'جاهز' },
    { k: 'delivered', label: 'اتسلم' }
  ];
  const STATUS_LABEL = STATUSES.reduce((m, s) => (m[s.k] = s.label, m), {});

  const DEVICE_TYPES = ['موبايل', 'تابلت', 'لابتوب', 'كمبيوتر', 'أخرى'];

  const NAV = [
    { k: 'today',     label: 'اليوم',    icon: 'home' },
    { k: 'devices',   label: 'الأجهزة',  icon: 'device' },
    { k: 'intake',    label: 'استلام',   icon: 'plus' },
    { k: 'inventory', label: 'المخزون',  icon: 'box' },
    { k: 'invoices',  label: 'الفواتير', icon: 'receipt' }
  ];

  /* ------------------------------ أيقونات ------------------------------ */

  const ICONS = {
    home:    '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1H9.5v-5.5h5V21h3a1 1 0 0 0 1-1V9.5"/>',
    device:  '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    plus:    '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    box:     '<path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5v-7z"/><path d="M3 8.5 12 14l9-5.5M12 14v7"/>',
    receipt: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2v-19z"/><path d="M9.5 7h5M9.5 11h5M9.5 15h3"/>',
    gear:    '<path d="M4 6.5h16M4 12h16M4 17.5h16"/><circle cx="9" cy="6.5" r="2.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="12" r="2.2" fill="currentColor" stroke="none"/><circle cx="9" cy="17.5" r="2.2" fill="currentColor" stroke="none"/>',
    wa:      '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.6a8.4 8.4 0 1 1 15.4-4.3z"/><path d="M9 8.6c-.3.7-.2 1.6.4 2.6.8 1.3 2 2.2 3.3 2.6.9.3 1.7.2 2.2-.3l.5-.6-1.7-1-.6.6c-.7-.2-1.6-.8-2.1-1.6l.5-.6-.9-1.7-.7.2z"/>',
    search:  '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    alert:   '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17.2v.1"/>',
    check:   '<path d="m4.5 12.5 5 5 10-11"/>',
    truck:   '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
    money:   '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/>',
    print:   '<path d="M7 9V3.5h10V9"/><rect x="4" y="9" width="16" height="7" rx="1.5"/><path d="M7 16h10v4.5H7z"/>',
    trash:   '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13.5h9L17.5 7"/>',
    edit:    '<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5 17.5 10.5"/>',
    minus:   '<path d="M5 12h14"/>',
    phone:   '<path d="M7 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5.5a2 2 0 0 1 2-2z"/>',
    x:       '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }

  /* ------------------------------ أدوات ------------------------------ */

  const $ = (sel, root) => (root || document).querySelector(sel);

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(n) {
    const v = Number(n || 0);
    return v.toLocaleString('en-US');
  }

  function money(n) {
    return '<span class="num">' + num(n) + '</span>';
  }

  function egp(n) {
    return num(n) + ' ج.م';
  }

  function pad(n, len) {
    let s = String(n);
    while (s.length < len) s = '0' + s;
    return s;
  }

  function dayKey(d) {
    const x = d ? new Date(d) : new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1, 2) + '-' + pad(x.getDate(), 2);
  }

  function timeShort(isoStr) {
    const d = new Date(isoStr);
    return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2);
  }

  function dateAr(isoStr) {
    const d = new Date(isoStr);
    const today = dayKey();
    const y = new Date(Date.now() - 86400000);
    if (dayKey(d) === today) return 'النهاردة ' + timeShort(isoStr);
    if (dayKey(d) === dayKey(y)) return 'امبارح ' + timeShort(isoStr);
    return pad(d.getDate(), 2) + '/' + pad(d.getMonth() + 1, 2) + ' ' + timeShort(isoStr);
  }

  function agoAr(isoStr) {
    const diff = Date.now() - new Date(isoStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return 'من أقل من ساعة';
    if (h < 24) return 'من ' + h + ' ساعة';
    const d = Math.floor(h / 24);
    if (d === 1) return 'من يوم';
    if (d === 2) return 'من يومين';
    if (d < 11) return 'من ' + d + ' أيام';
    return 'من ' + d + ' يوم';
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  /* أرقام مصرية → صيغة دولية للواتساب */
  function waNumber(raw) {
    let d = String(raw || '').replace(/[^\d+]/g, '').replace(/\+/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('20') === 0) return d;
    if (d.charAt(0) === '0' && d.length === 11) return '20' + d.slice(1);
    if (d.length === 10 && d.charAt(0) === '1') return '20' + d;
    if (d.length >= 11) return d;
    return '';
  }

  function phoneOk(raw) {
    return !!waNumber(raw);
  }

  function fmtPhone(raw) {
    const d = String(raw || '').replace(/[^\d+]/g, '');
    return d || '—';
  }

  /* ------------------------------ الحالة ------------------------------ */

  let db = null;
  let route = 'today';
  let filters = { status: 'all', q: '' };
  let lastIntake = null;

  function save() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      toast('مش قادر أحفظ البيانات على الجهاز', 'alert');
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.devices)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  /* ------------------------------ بيانات تجريبية ------------------------------ */

  function seed() {
    const now = Date.now();
    const H = 3600000;
    const D = 86400000;
    const at = (daysAgo, hour, min) => {
      const d = new Date(now - daysAgo * D);
      d.setHours(hour, min || 0, 0, 0);
      return d.toISOString();
    };

    const devices = [
      {
        id: 'dev_seed1', receipt: 'TF-0001', name: 'أحمد سيد', phone: '01012345678',
        type: 'موبايل', model: 'iPhone 11', fault: 'شاشة مكسورة — اللمس شغال',
        estimate: 1800, status: 'ready', notes: 'الشاشة أصلية، الضمان أسبوع.',
        createdAt: at(3, 11, 20), updatedAt: at(0, 10, 5), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed2', receipt: 'TF-0002', name: 'محمود عبد الرحمن', phone: '01123456789',
        type: 'لابتوب', model: 'Lenovo IdeaPad 3', fault: 'مش بيشحن + الكيبورد فيه أزرار بايظة',
        estimate: 950, status: 'inspect', notes: 'محتاج فحص البوردة قبل التسعير النهائي.',
        createdAt: at(1, 17, 40), updatedAt: at(0, 9, 30), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed3', receipt: 'TF-0003', name: 'مصطفى كامل', phone: '01234567890',
        type: 'موبايل', model: 'Redmi Note 12', fault: 'البطارية بتنزل بسرعة وبتهنج',
        estimate: 450, status: 'part', notes: 'مستني بطارية أصلية من المورد.',
        createdAt: at(4, 13, 10), updatedAt: at(1, 12, 0), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed4', receipt: 'TF-0004', name: 'هبة فتحي', phone: '01098765432',
        type: 'موبايل', model: 'Samsung Galaxy A52', fault: 'شاشة مكسورة بعد وقعة',
        estimate: 1200, status: 'ready', notes: 'تم تغيير الشاشة، العميل هيجي النهاردة.',
        createdAt: at(2, 16, 5), updatedAt: at(0, 12, 40), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed5', receipt: 'TF-0005', name: 'كريم الديب', phone: '01555667788',
        type: 'كمبيوتر', model: 'Dell OptiPlex 3070', fault: 'بيسخن وبيفصل لوحده',
        estimate: 700, status: 'delivered', notes: 'تنظيف + تغيير معجون حراري.',
        createdAt: at(5, 10, 15), updatedAt: at(0, 13, 20), deliveredAt: at(0, 13, 20),
        finalPrice: 750, paid: 750, invoiceId: null
      },
      {
        id: 'dev_seed6', receipt: 'TF-0006', name: 'سارة منصور', phone: '01066554433',
        type: 'موبايل', model: 'Oppo Reno 8', fault: 'منفذ الشحن مش بيقرأ',
        estimate: 600, status: 'received', notes: '',
        createdAt: at(0, 10, 50), updatedAt: at(0, 10, 50), deliveredAt: null,
        finalPrice: null, paid: 0, invoiceId: null
      },
      {
        id: 'dev_seed7', receipt: 'TF-0007', name: 'عمرو حسن', phone: '01277889900',
        type: 'تابلت', model: 'iPad 9', fault: 'زجاج مكسور من الركنة',
        estimate: 1500, status: 'delivered', notes: 'دفع 1000 مقدم، الباقي عند الاستلام.',
        createdAt: at(6, 12, 30), updatedAt: at(1, 18, 10), deliveredAt: at(1, 18, 10),
        finalPrice: 1500, paid: 1000, invoiceId: null
      }
    ];

    const parts = [
      { id: 'prt_seed1', name: 'شاشة iPhone 11', code: 'SCR-IP11', qty: 2, min: 3, price: 1650, updatedAt: at(1, 12, 0) },
      { id: 'prt_seed2', name: 'بطارية Samsung A52', code: 'BAT-A52', qty: 8, min: 4, price: 420, updatedAt: at(2, 12, 0) },
      { id: 'prt_seed3', name: 'شاحن USB-C 25W', code: 'CHG-USBC25', qty: 15, min: 5, price: 250, updatedAt: at(0, 11, 0) },
      { id: 'prt_seed4', name: 'شاشة Redmi Note 12', code: 'SCR-RN12', qty: 1, min: 2, price: 780, updatedAt: at(3, 15, 0) },
      { id: 'prt_seed5', name: 'كيبورد لابتوب Lenovo', code: 'KBD-LNV', qty: 3, min: 2, price: 690, updatedAt: at(4, 10, 0) },
      { id: 'prt_seed6', name: 'مروحة لابتوب 12V', code: 'FAN-LNV', qty: 4, min: 2, price: 180, updatedAt: at(5, 9, 0) },
      { id: 'prt_seed7', name: 'لاصق شاشة كامل', code: 'ADH-SCR', qty: 40, min: 10, price: 35, updatedAt: at(6, 9, 0) },
      { id: 'prt_seed8', name: 'بوردة شحن Oppo Reno', code: 'PCB-OPR8', qty: 2, min: 1, price: 340, updatedAt: at(2, 9, 0) }
    ];

    const invoices = [
      {
        id: 'inv_seed1', no: 'INV-0101', customer: 'كريم الديب', phone: '01555667788',
        items: [{ desc: 'شاحن USB-C 25W', qty: 1, price: 250 }],
        total: 250, paid: 250, paidAt: at(0, 13, 25), createdAt: at(0, 13, 25), method: 'كاش'
      },
      {
        id: 'inv_seed2', no: 'INV-0102', customer: 'سارة منصور', phone: '01066554433',
        items: [{ desc: 'شاشة حماية زجاج', qty: 1, price: 150 }],
        total: 150, paid: 150, paidAt: at(0, 11, 5), createdAt: at(0, 11, 5), method: 'كاش'
      },
      {
        id: 'inv_seed3', no: 'INV-0103', customer: 'عمرو حسن', phone: '01277889900',
        items: [{ desc: 'كفر سيليكون', qty: 1, price: 200 }, { desc: 'شاشة حماية', qty: 1, price: 100 }],
        total: 300, paid: 0, paidAt: null, createdAt: at(1, 18, 15), method: 'كاش'
      }
    ];

    const activity = [
      { ts: at(0, 13, 25), text: 'فاتورة INV-0101 اتحصّلت من كريم الديب — 250 ج.م', kind: 'money' },
      { ts: at(0, 13, 20), text: 'جهاز TF-0005 (كريم الديب) اتسلّم للعميل', kind: 'deliver' },
      { ts: at(0, 12, 40), text: 'جهاز TF-0004 (هبة فتحي) بقى جاهز', kind: 'ready' },
      { ts: at(0, 10, 50), text: 'استلام جهاز جديد TF-0006 — سارة منصور (Oppo Reno 8)', kind: 'intake' },
      { ts: at(1, 12, 0), text: 'مخزون: شاشة Redmi Note 12 وصلت للحد الأدنى', kind: 'stock' }
    ];

    return {
      v: 1,
      settings: {
        shopName: 'TITAN FIX',
        shopPhone: '01012345678',
        address: 'القاهرة — مدينة نصر',
        receiptPrefix: 'TF'
      },
      counters: { receipt: 7, invoice: 103 },
      devices: devices,
      parts: parts,
      invoices: invoices,
      activity: activity
    };
  }

  function log(text, kind) {
    db.activity.unshift({ ts: new Date().toISOString(), text: text, kind: kind || 'info' });
    if (db.activity.length > 60) db.activity.length = 60;
  }

  /* ------------------------------ حسابات ------------------------------ */

  function openDevices() {
    return db.devices.filter(d => d.status !== 'delivered');
  }

  function lowParts() {
    return db.parts.filter(p => Number(p.qty) <= Number(p.min));
  }

  function deviceCollected(day) {
    return db.devices.reduce((sum, d) => {
      if (!d.deliveredAt || d.invoiceId) return sum;
      if (dayKey(d.deliveredAt) !== day) return sum;
      return sum + Number(d.paid || 0);
    }, 0);
  }

  function invoiceCollected(day) {
    return db.invoices.reduce((sum, i) => {
      if (!i.paidAt) return sum;
      if (dayKey(i.paidAt) !== day) return sum;
      return sum + Number(i.paid || 0);
    }, 0);
  }

  function statsFor(day) {
    const inToday = db.devices.filter(d => dayKey(d.createdAt) === day).length;
    const outToday = db.devices.filter(d => d.deliveredAt && dayKey(d.deliveredAt) === day).length;
    const money = deviceCollected(day) + invoiceCollected(day);
    const open = openDevices().length;
    const ready = db.devices.filter(d => d.status === 'ready').length;
    return { inToday, outToday, money, open, ready };
  }

  function nextReceipt() {
    const n = Number(db.counters.receipt || 0) + 1;
    return (db.settings.receiptPrefix || 'TF') + '-' + pad(n, 4);
  }

  function nextInvoiceNo() {
    const n = Number(db.counters.invoice || 100) + 1;
    return 'INV-' + pad(n, 4);
  }

  /* ------------------------------ واجهة عامة ------------------------------ */

  function toast(text, kind) {
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = icon(kind === 'alert' ? 'alert' : 'check') + '<span>' + esc(text) + '</span>';
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2400);
    setTimeout(() => el.remove(), 2750);
  }

  function openModal(opts) {
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="modal-head"><h3>' + esc(opts.title) + '</h3>' +
          '<button class="icon-btn" data-close="1" type="button" aria-label="إغلاق">' + icon('x') + '</button>' +
        '</div>' +
        '<div class="modal-body">' + opts.body + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div>';
    root.appendChild(wrap);

    const close = () => wrap.remove();
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
      if (e.target.closest('[data-close]')) close();
    });
    if (opts.onMount) opts.onMount(wrap, close);
    return { wrap, close };
  }

  function renderNav() {
    const low = lowParts().length;
    const ready = db.devices.filter(d => d.status === 'ready').length;

    const badgeFor = (k) => {
      if (k === 'inventory' && low) return '<span class="count alert">' + low + '</span>';
      if (k === 'devices' && ready) return '<span class="count">' + ready + '</span>';
      return '';
    };

    $('#side-nav').innerHTML = NAV.map(n =>
      '<button class="side-link" data-go="' + n.k + '" type="button" aria-current="' +
      (route === n.k ? 'true' : 'false') + '">' + icon(n.icon) +
      '<span>' + n.label + '</span>' + badgeFor(n.k) + '</button>'
    ).join('');

    $('#tabbar').innerHTML = NAV.map(n => {
      const b = (n.k === 'inventory' && low)
        ? '<span class="tab-badge">' + low + '</span>'
        : (n.k === 'devices' && ready ? '<span class="tab-badge" style="background:var(--ok)">' + ready + '</span>' : '');
      return '<button class="tab" data-go="' + n.k + '" type="button" aria-current="' +
        (route === n.k ? 'true' : 'false') + '">' + icon(n.icon) + '<span>' + n.label + '</span>' + b + '</button>';
    }).join('');

    $('#top-shop').textContent = db.settings.shopName;
    $('#side-shop').textContent = db.settings.address || 'مركز صيانة';
    const d = new Date();
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    $('#top-date').textContent = days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()];
  }

  function go(next) {
    route = next;
    if (location.hash !== '#' + next) {
      try { history.replaceState(null, '', '#' + next); } catch (e) { location.hash = next; }
    }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    renderNav();
    ['today', 'devices', 'intake', 'inventory', 'invoices'].forEach(k => {
      const sec = $('#screen-' + k);
      if (sec) sec.hidden = (k !== route);
    });
    const sec = $('#screen-' + route);
    if (!sec) return;
    if (route === 'today') sec.innerHTML = viewToday();
    if (route === 'devices') sec.innerHTML = viewDevices();
    if (route === 'intake') sec.innerHTML = viewIntake();
    if (route === 'inventory') sec.innerHTML = viewInventory();
    if (route === 'invoices') sec.innerHTML = viewInvoices();
  }

  /* ------------------------------ شاشة: اليوم ------------------------------ */

  function viewToday() {
    const s = statsFor(dayKey());
    const low = lowParts();
    const readyList = db.devices.filter(d => d.status === 'ready');
    const acts = db.activity.slice(0, 6);

    return '' +
      '<div class="page-head">' +
        '<div><h1>حساب اليوم</h1><p>دخول · خروج · تحصيل</p></div>' +
        '<button class="btn btn-primary btn-sm" data-go="intake" type="button">' + icon('plus') + ' استلام جهاز</button>' +
      '</div>' +

      '<div class="stat-grid">' +
        '<div class="stat hero"><div class="k">' + icon('money') + ' اتحصّل النهاردة</div>' +
          '<div class="v">' + num(s.money) + '<small>ج.م</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('device') + ' أجهزة دخلت</div>' +
          '<div class="v">' + num(s.inToday) + '<small>جهاز</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('truck') + ' أجهزة خرجت</div>' +
          '<div class="v">' + num(s.outToday) + '<small>جهاز</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('box') + ' شغل مفتوح</div>' +
          '<div class="v">' + num(s.open) + '<small>جهاز</small></div></div>' +
      '</div>' +

      (low.length ? '<div class="mt-12">' + alertBar(low) + '</div>' : '') +

      '<div class="two-col mt-16">' +
        '<div>' +
          '<div class="section-title"><h2>أجهزة جاهزة للعميل</h2>' +
            '<button class="link" data-go="devices" type="button">كل الأجهزة</button></div>' +
          (readyList.length
            ? '<div class="dev-list">' + readyList.map(devCard).join('') + '</div>'
            : '<div class="card empty">' + icon('check') + '<div class="t">مفيش أجهزة جاهزة</div></div>') +
        '</div>' +
        '<div>' +
          '<div class="section-title"><h2>آخر الحركة</h2></div>' +
          '<div class="card card-pad"><div class="act-list">' +
            acts.map(a =>
              '<div class="act"><span class="dot"></span><span class="txt">' + esc(a.text) + '</span>' +
              '<span class="tm">' + timeShort(a.ts) + '</span></div>'
            ).join('') +
          '</div></div>' +
        '</div>' +
      '</div>';
  }

  function alertBar(low) {
    return '<div class="alert-bar">' + icon('alert') +
      '<div>' + (low.length === 2 ? 'صنفين' : '<b class="num">' + num(low.length) + '</b> ' + (low.length === 1 ? 'صنف' : 'أصناف')) + ' تحت الحد الأدنى — ' +
      '<button class="link" data-go="inventory" type="button" style="color:inherit;text-decoration:underline;background:none;border:0;font:inherit;font-weight:800;cursor:pointer;padding:0">راجع المخزون</button></div></div>';
  }

  /* ------------------------------ شاشة: الأجهزة ------------------------------ */

  function devCard(d) {
    const isReady = d.status === 'ready';
    const isDelivered = d.status === 'delivered';
    const wa = waNumber(d.phone);

    const statusOpts = STATUSES.map(s =>
      '<option value="' + s.k + '"' + (d.status === s.k ? ' selected' : '') + '>' + s.label + '</option>'
    ).join('');

    return '' +
      '<article class="dev' + (isReady ? ' is-ready' : '') + '" data-dev="' + d.id + '">' +
        '<div class="dev-top">' +
          '<div class="dev-id">' +
            '<span class="no">' + esc(d.receipt) + '</span>' +
            '<span class="nm">' + esc(d.name) + '</span>' +
            '<span class="meta"><span class="num">' + esc(fmtPhone(d.phone)) + '</span> · ' + esc(d.type) + '</span>' +
          '</div>' +
          '<span class="pill st-' + d.status + '">' + STATUS_LABEL[d.status] + '</span>' +
        '</div>' +
        '<div class="dev-body">' +
          '<div class="kv"><span class="lbl">الجهاز:</span><span class="val">' + esc(d.model || d.type) + '</span></div>' +
          '<div class="kv"><span class="lbl">العطل:</span><span class="val">' + esc(d.fault) + '</span></div>' +
          '<div class="kv"><span class="lbl">تقديري:</span><span class="val">' + money(d.estimate) + ' ج.م</span></div>' +
          '<div class="kv"><span class="lbl">دخل:</span><span class="val">' + esc(agoAr(d.createdAt)) + '</span></div>' +
          (isDelivered ? '<div class="kv"><span class="lbl">اتسلّم:</span><span class="val">' +
            esc(dateAr(d.deliveredAt)) + '</span></div>' : '') +
        '</div>' +
        '<div class="dev-actions">' +
          '<select class="status-select" data-status-for="' + d.id + '" aria-label="حالة الجهاز ' + esc(d.receipt) + '">' + statusOpts + '</select>' +
          '<div class="dev-btns">' +
          (isReady && wa
            ? '<a class="btn btn-wa btn-sm" data-wa="' + d.id + '" href="' + esc(waLink(d)) + '" target="_blank" rel="noopener">' + icon('wa') + ' واتساب: جهازك جاهز</a>'
            : '') +
          (!isDelivered
            ? '<button class="btn btn-sm" data-receipt="' + d.id + '" type="button" title="طباعة إيصال الاستلام">' + icon('print') + ' إيصال</button>'
            : '') +
          '<button class="btn btn-sm btn-ghost" data-dev-open="' + d.id + '" type="button">تفاصيل</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function viewDevices() {
    const counts = { all: db.devices.length };
    STATUSES.forEach(s => { counts[s.k] = db.devices.filter(d => d.status === s.k).length; });

    const q = filters.q.trim();
    let list = db.devices.slice();
    if (filters.status !== 'all') list = list.filter(d => d.status === filters.status);
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter(d =>
        (d.name || '').toLowerCase().includes(needle) ||
        (d.phone || '').includes(needle) ||
        (d.receipt || '').toLowerCase().includes(needle) ||
        (d.model || '').toLowerCase().includes(needle) ||
        (d.fault || '').toLowerCase().includes(needle)
      );
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const chips = [{ k: 'all', label: 'الكل' }].concat(STATUSES.map(s => ({ k: s.k, label: s.label })));

    return '' +
      '<div class="page-head">' +
        '<div><h1>الأجهزة</h1><p>' + num(openDevices().length) + ' شغل مفتوح</p></div>' +
        '<button class="btn btn-primary btn-sm" data-go="intake" type="button">' + icon('plus') + ' استلام</button>' +
      '</div>' +

      '<div class="field" style="margin-bottom:10px">' +
        '<input type="search" id="dev-search" placeholder="ابحث بالاسم أو الرقم أو الإيصال…" value="' + esc(filters.q) + '">' +
      '</div>' +

      '<div class="chips" role="group" aria-label="فلترة بالحالة">' +
        chips.map(c => '<button class="chip" data-filter="' + c.k + '" type="button" aria-pressed="' +
          (filters.status === c.k ? 'true' : 'false') + '">' + c.label +
          '<span class="c">' + num(counts[c.k] || 0) + '</span></button>').join('') +
      '</div>' +

      (list.length
        ? '<div class="dev-list">' + list.map(devCard).join('') + '</div>'
        : '<div class="card empty">' + icon('search') + '<div class="t">مفيش نتائج</div></div>');
  }

  /* ------------------------------ شاشة: استلام ------------------------------ */

  function viewIntake() {
    const receipt = nextReceipt();
    return '' +
      '<div class="page-head">' +
        '<div><h1>استلام جهاز</h1></div>' +
      '</div>' +

      (lastIntake
        ? '<div class="card card-pad" style="border-color:#bfe6cf;background:#f6fdf9;margin-bottom:12px">' +
            '<div class="flex-between wrap">' +
              '<div><div style="font-size:13px;font-weight:800;color:var(--ok)">تم استلام الجهاز ✓</div>' +
              '<div style="font-size:12.5px;color:var(--ink-2);font-weight:600;margin-top:2px">' +
              esc(lastIntake.name) + ' — ' + esc(lastIntake.model) + ' · إيصال <b class="num">' + esc(lastIntake.receipt) + '</b></div></div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-sm" data-receipt="' + lastIntake.id + '" type="button">' + icon('print') + ' طباعة الإيصال</button>' +
                '<button class="btn btn-sm btn-ghost" data-clear-last="1" type="button">إخفاء</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '') +

      '<div class="card">' +
        '<div class="card-head"><h2>البيانات</h2>' +
          '<span class="sub">إيصال رقم <b class="num">' + esc(receipt) + '</b></span></div>' +
        '<div class="card-pad">' +
          '<form id="intake-form" novalidate>' +
            '<div class="form-grid">' +
              '<div class="field">' +
                '<label for="f-name">اسم العميل</label>' +
                '<input id="f-name" name="name" type="text" placeholder="مثال: أحمد سيد" autocomplete="off" required>' +
                '<span class="err" data-err="name" hidden>اكتب اسم العميل</span>' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-phone">رقم الموبايل</label>' +
                '<input id="f-phone" name="phone" type="tel" inputmode="tel" class="input-ltr" placeholder="01012345678" autocomplete="off" required>' +
                '<span class="err" data-err="phone" hidden>رقم غير صحيح — اكتب 11 رقم يبدأ بـ 01</span>' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-type">النوع — اختياري</label>' +
                '<select id="f-type" name="type">' +
                  DEVICE_TYPES.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('') +
                '</select>' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-model">الجهاز (الماركة والموديل)</label>' +
                '<input id="f-model" name="model" type="text" placeholder="iPhone 11 / Lenovo IdeaPad 3" autocomplete="off" required>' +
                '<span class="err" data-err="model" hidden>اكتب نوع الجهاز</span>' +
              '</div>' +
              '<div class="field span-2">' +
                '<label for="f-fault">العطل / المشكلة</label>' +
                '<textarea id="f-fault" name="fault" placeholder="العطل / شكوى العميل" required></textarea>' +
                '<span class="err" data-err="fault" hidden>اكتب وصف العطل</span>' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-estimate">السعر التقديري — اختياري</label>' +
                '<input id="f-estimate" name="estimate" type="number" min="0" step="25" inputmode="numeric" placeholder="0">' +
              '</div>' +
              '<div class="field">' +
                '<label for="f-notes">ملاحظات — اختياري</label>' +
                '<input id="f-notes" name="notes" type="text" placeholder="مثال: الجهاز فيه خدوش، الضمان أسبوع" autocomplete="off">' +
              '</div>' +
            '</div>' +
            '<div class="form-actions">' +
              '<button class="btn btn-primary" type="submit">' + icon('check') + ' سجّل الاستلام</button>' +
              '<button class="btn btn-ghost" type="reset">تفريغ</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';
  }

  function submitIntake(form) {
    const data = {
      name: form.name.value.trim(),
      phone: form.phone.value.trim(),
      type: form.type.value,
      model: form.model.value.trim(),
      fault: form.fault.value.trim(),
      estimate: Number(form.estimate.value || 0),
      notes: form.notes.value.trim()
    };

    let bad = false;
    const showErr = (field, on) => {
      const el = $('[data-err="' + field + '"]');
      if (el) el.hidden = !on;
      const input = form[field];
      if (input) input.style.borderColor = on ? 'var(--danger)' : '';
    };

    if (!data.name) { showErr('name', true); bad = true; } else showErr('name', false);
    if (!phoneOk(data.phone)) { showErr('phone', true); bad = true; } else showErr('phone', false);
    if (!data.model) { showErr('model', true); bad = true; } else showErr('model', false);
    if (!data.fault) { showErr('fault', true); bad = true; } else showErr('fault', false);
    if (bad) return;

    db.counters.receipt = Number(db.counters.receipt || 0) + 1;
    const dev = {
      id: uid('dev'),
      receipt: nextReceiptFrom(db.counters.receipt),
      name: data.name,
      phone: data.phone,
      type: data.type,
      model: data.model || data.type,
      fault: data.fault,
      estimate: data.estimate,
      status: 'received',
      notes: data.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deliveredAt: null,
      finalPrice: null,
      paid: 0,
      invoiceId: null
    };
    db.devices.push(dev);
    log('استلام جهاز جديد ' + dev.receipt + ' — ' + dev.name + ' (' + dev.model + ')', 'intake');
    save();
    lastIntake = dev;
    render();
    toast('تم تسجيل الجهاز — إيصال ' + dev.receipt);
    setTimeout(() => printReceipt(dev.id), 300);
  }

  function nextReceiptFrom(n) {
    return (db.settings.receiptPrefix || 'TF') + '-' + pad(n, 4);
  }

  /* ------------------------------ شاشة: المخزون ------------------------------ */

  function viewInventory() {
    const low = lowParts();
    const parts = db.parts.slice().sort((a, b) => {
      const la = Number(a.qty) <= Number(a.min) ? 0 : 1;
      const lb = Number(b.qty) <= Number(b.min) ? 0 : 1;
      if (la !== lb) return la - lb;
      return String(a.name).localeCompare(String(b.name), 'ar');
    });

    const value = db.parts.reduce((s, p) => s + Number(p.qty) * Number(p.price || 0), 0);

    return '' +
      '<div class="page-head">' +
        '<div><h1>قطع الغيار</h1><p>' + num(db.parts.length) + ' صنف</p></div>' +
        '<button class="btn btn-primary btn-sm" data-add-part="1" type="button">' + icon('plus') + ' صنف جديد</button>' +
      '</div>' +

      (low.length ? alertBar(low) : '') +

      '<div class="section-title"><h2>الأصناف</h2></div>' +

      '<div class="inv-list">' +
        parts.map(p => {
          const isLow = Number(p.qty) <= Number(p.min);
          return '<div class="inv-row' + (isLow ? ' low' : '') + '">' +
            '<div class="inv-main">' +
              '<div class="nm">' + esc(p.name) +
                (isLow ? ' <span class="tag danger">تحت الحد</span>' : '') +
              '</div>' +
              '<div class="sub">' +
                (p.code ? '<span class="num">' + esc(p.code) + '</span>' : '') +
                '<span>أقل حد <b class="num">' + num(p.min) + '</b></span>' +
                '<span>سعر ' + money(p.price) + ' ج.م</span></div>' +
            '</div>' +
            '<div class="qty-ctrl">' +
              '<button class="qbtn" data-part-dec="' + p.id + '" type="button" aria-label="أنقص">' + icon('minus') + '</button>' +
              '<span class="q num">' + num(p.qty) + '</span>' +
              '<button class="qbtn" data-part-inc="' + p.id + '" type="button" aria-label="زوّد">' + icon('plus') + '</button>' +
              '<button class="qbtn" data-part-edit="' + p.id + '" type="button" aria-label="تعديل">' + icon('edit') + '</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
  }

  /* ------------------------------ شاشة: الفواتير ------------------------------ */

  function viewInvoices() {
    const day = dayKey();
    const paidToday = invoiceCollected(day);
    const unpaid = db.invoices.filter(i => !i.paidAt).reduce((s, i) => s + Number(i.total || 0), 0);
    const list = db.invoices.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return '' +
      '<div class="page-head">' +
        '<div><h1>الفواتير</h1><p>' + num(db.invoices.length) + ' فاتورة · ' + num(db.invoices.filter(i => !i.paidAt).length) + ' غير محصّلة</p></div>' +
        '<button class="btn btn-primary btn-sm" data-new-invoice="1" type="button">' + icon('plus') + ' فاتورة</button>' +
      '</div>' +

      '<div class="stat-grid" style="grid-template-columns:repeat(2,1fr)">' +
        '<div class="stat"><div class="k">' + icon('money') + ' تحصيل فواتير النهاردة</div>' +
          '<div class="v">' + num(paidToday) + '<small>ج.م</small></div></div>' +
        '<div class="stat"><div class="k">' + icon('alert') + ' متأخر / غير مدفوع</div>' +
          '<div class="v">' + num(unpaid) + '<small>ج.م</small></div></div>' +
      '</div>' +

      '<div class="section-title"><h2>كل الفواتير</h2></div>' +

      (list.length
        ? '<div class="inv-list">' + list.map(invCard).join('') + '</div>'
        : '<div class="card empty">' + icon('receipt') + '<div class="t">مفيش فواتير لسه</div></div>');
  }

  function invCard(i) {
    const items = (i.items || []).map(it => '<span class="bidi">' + esc(it.desc) + ' ×' + num(it.qty) + '</span>').join(' + ');
    return '<div class="inv-card">' +
      '<div class="top">' +
        '<div><div class="no">' + esc(i.no) + '</div><div class="nm">' + esc(i.customer) + '</div></div>' +
        (i.paidAt ? '<span class="tag ok">مدفوعة</span>' : '<span class="tag danger">غير مدفوعة</span>') +
      '</div>' +
      '<div class="items">' + items + '</div>' +
      '<div class="bottom">' +
        '<div class="total">' + money(i.total) + '<small>ج.م</small></div>' +
        (i.paidAt
          ? '<span class="muted" style="font-size:11.5px;font-weight:700">' + esc(dateAr(i.paidAt)) + '</span>'
          : '<button class="btn btn-sm" data-inv-pay="' + i.id + '" type="button">' + icon('check') + ' تحصيل</button>') +
      '</div>' +
    '</div>';
  }

  /* ------------------------------ طباعة الإيصال ------------------------------ */

  function printReceipt(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const s = db.settings;
    const area = $('#print-area');
    area.innerHTML =
      '<div class="receipt">' +
        '<h1>' + esc(s.shopName) + '</h1>' +
        '<div class="sub">' + esc(s.address || '') + (s.shopPhone ? ' · ' + esc(s.shopPhone) : '') + '</div>' +
        '<div class="sub" style="font-weight:700">إيصال استلام جهاز</div>' +
        '<div class="r-code">' + esc(d.receipt) + '</div>' +
        '<div class="r-line"><span>التاريخ</span><b>' + esc(dateAr(d.createdAt)) + '</b></div>' +
        '<div class="r-line"><span>العميل</span><b>' + esc(d.name) + '</b></div>' +
        '<div class="r-line"><span>الموبايل</span><b>' + esc(fmtPhone(d.phone)) + '</b></div>' +
        '<div class="r-line"><span>الجهاز</span><b>' + esc(d.model) + '</b></div>' +
        '<div class="r-line"><span>العطل</span><b>' + esc(d.fault) + '</b></div>' +
        '<div class="r-line"><span>تقديري</span><b>' + esc(egp(d.estimate)) + '</b></div>' +
        (d.notes ? '<div class="r-line"><span>ملاحظات</span><b>' + esc(d.notes) + '</b></div>' : '') +
        '<div class="r-foot">' +
          'الجهاز يُحفظ ٣٠ يوم من تاريخ الاستلام.<br>' +
          'الضمان على الإصلاح أسبوع من التسليم.<br>' +
          'برجاء إحضار الإيصال عند الاستلام.<br>' +
          '<b>شكراً لثقتكم</b>' +
        '</div>' +
      '</div>';
    window.print();
  }

  /* ------------------------------ تفاصيل الجهاز ------------------------------ */

  function openDevice(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const wa = waNumber(d.phone);
    const body =
      '<div class="form-grid" style="gap:10px">' +
        '<div class="kv"><span class="lbl">الإيصال:</span><span class="val num">' + esc(d.receipt) + '</span></div>' +
        '<div class="kv"><span class="lbl">الحالة:</span><span class="pill st-' + d.status + '">' + STATUS_LABEL[d.status] + '</span></div>' +
        '<div class="kv"><span class="lbl">العميل:</span><span class="val">' + esc(d.name) + '</span></div>' +
        '<div class="kv"><span class="lbl">الموبايل:</span><span class="val num">' + esc(fmtPhone(d.phone)) + '</span></div>' +
        '<div class="kv"><span class="lbl">الجهاز:</span><span class="val">' + esc(d.type) + ' — ' + esc(d.model) + '</span></div>' +
        '<div class="kv"><span class="lbl">العطل:</span><span class="val">' + esc(d.fault) + '</span></div>' +
        '<div class="kv"><span class="lbl">تقديري:</span><span class="val">' + money(d.estimate) + ' ج.م</span></div>' +
        '<div class="kv"><span class="lbl">دخل:</span><span class="val">' + esc(dateAr(d.createdAt)) + '</span></div>' +
        (d.deliveredAt ? '<div class="kv"><span class="lbl">اتسلّم:</span><span class="val">' + esc(dateAr(d.deliveredAt)) +
          ' · ' + money(d.finalPrice) + ' ج.م</span></div>' : '') +
        (d.notes ? '<div class="kv"><span class="lbl">ملاحظات:</span><span class="val">' + esc(d.notes) + '</span></div>' : '') +
      '</div>' +
      '<div class="mt-16"><label class="field"><span style="font-size:12.5px;font-weight:800">تحديث ملاحظات</span>' +
        '<textarea id="dev-notes" placeholder="ملاحظات فنية…">' + esc(d.notes || '') + '</textarea></label></div>';

    const foot =
      '<button class="btn btn-ghost" data-close="1" type="button">إغلاق</button>' +
      (wa ? '<a class="btn btn-wa" data-wa="' + d.id + '" href="' + esc(waLink(d)) + '" target="_blank" rel="noopener">' + icon('wa') + ' واتساب</a>' : '') +
      '<button class="btn btn-primary" data-save-notes="' + d.id + '" type="button">حفظ</button>';

    openModal({ title: 'تفاصيل الجهاز ' + d.receipt, body: body, foot: foot });
  }

  /* ------------------------------ تسليم الجهاز ------------------------------ */

  function openDeliver(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const body =
      '<div class="field"><label for="dl-final">المبلغ النهائي (ج.م)</label>' +
        '<input id="dl-final" type="number" min="0" step="25" inputmode="numeric" value="' +
        esc(d.estimate || 0) + '"></div>' +
      '<div class="field mt-12"><label for="dl-paid">المبلغ المحصّل (ج.م)</label>' +
        '<input id="dl-paid" type="number" min="0" step="25" inputmode="numeric" value="' +
        esc(d.estimate || 0) + '">' +
        '</div>' +
      '<div class="field mt-12"><label for="dl-method">طريقة الدفع</label>' +
        '<select id="dl-method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>فيزا</option></select></div>' +
      '';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-confirm-deliver="' + d.id + '" type="button">' + icon('check') + ' تم التسليم</button>';

    openModal({ title: 'تسليم الجهاز ' + d.receipt, body: body, foot: foot });
  }

  function confirmDeliver(deviceId, wrap, close) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    const finalPrice = Number($('#dl-final', wrap).value || 0);
    const paid = Number($('#dl-paid', wrap).value || 0);
    const method = $('#dl-method', wrap).value;
    d.status = 'delivered';
    d.finalPrice = finalPrice;
    d.paid = paid;
    d.method = method;
    d.deliveredAt = new Date().toISOString();
    d.updatedAt = d.deliveredAt;
    log('جهاز ' + d.receipt + ' (' + d.name + ') اتسلّم — ' + egp(paid) + ' محصّل', 'deliver');
    save();
    close();
    render();
    toast('تم تسليم ' + d.receipt + ' — ' + egp(paid));
  }

  /* ------------------------------ واتساب ------------------------------ */

  function waLink(d) {
    const n = waNumber(d.phone);
    if (!n) return '';
    const msg = 'أهلاً ' + d.name + '، جهازك ' + (d.model || d.type) + ' جاهز للاستلام في ' +
      db.settings.shopName + '.\nرقم الإيصال: ' + d.receipt +
      (db.settings.shopPhone ? '\nللاستفسار: ' + db.settings.shopPhone : '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg);
  }

  function noteWhatsApp(deviceId) {
    const d = db.devices.find(x => x.id === deviceId);
    if (!d) return;
    if (!waNumber(d.phone)) { toast('رقم العميل غير صحيح', 'alert'); return; }
    log('رسالة واتساب «جهازك جاهز» اتبعتت لـ ' + d.name + ' (' + d.receipt + ')', 'wa');
    save();
    toast('بنفتح واتساب برسالة جاهزة');
  }

  /* ------------------------------ فاتورة جديدة ------------------------------ */

  function itemRow(idx) {
    return '<div class="inv-item" data-row="' + idx + '" style="display:grid;grid-template-columns:1fr 62px 84px 34px;gap:6px;margin-bottom:6px">' +
      '<input type="text" data-it="desc" placeholder="الوصف" value="">' +
      '<input type="number" data-it="qty" min="1" step="1" value="1" inputmode="numeric" aria-label="الكمية">' +
      '<input type="number" data-it="price" min="0" step="5" value="" placeholder="سعر" inputmode="numeric" aria-label="السعر">' +
      '<button class="qbtn" data-del-row="1" type="button" aria-label="حذف">' + icon('trash') + '</button>' +
    '</div>';
  }

  function openNewInvoice() {
    const body =
      '<div class="form-row">' +
        '<div class="field"><label for="in-cust">اسم العميل</label>' +
          '<input id="in-cust" type="text" placeholder="مثال: كريم الديب" autocomplete="off"></div>' +
        '<div class="field"><label for="in-phone">الموبايل</label>' +
          '<input id="in-phone" type="tel" class="input-ltr" placeholder="01012345678" autocomplete="off"></div>' +
      '</div>' +
      '<div class="field mt-12"><label>البنود</label>' +
        '<div id="in-items">' + itemRow(0) + '</div>' +
        '<button class="btn btn-sm btn-ghost" data-add-row="1" type="button" style="align-self:flex-start">' + icon('plus') + ' بند جديد</button>' +
      '</div>' +
      '<div class="flex-between mt-16" style="padding-top:12px;border-top:1px dashed var(--line)">' +
        '<span style="font-size:13px;font-weight:800">الإجمالي</span>' +
        '<span style="font-size:20px;font-weight:800" id="in-total">0 ج.م</span>' +
      '</div>' +
      '<div class="flex-between mt-12">' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700">' +
          '<input type="checkbox" id="in-paid" checked style="width:18px;height:18px;accent-color:var(--brand)"> اتحصّلت كاش</label>' +
        '<select id="in-method" style="width:auto;padding:7px 10px;padding-left:30px;font-size:12.5px">' +
          '<option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>فيزا</option></select>' +
      '</div>';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-save-invoice="1" type="button">' + icon('check') + ' حفظ الفاتورة</button>';

    openModal({
      title: 'فاتورة جديدة', body: body, foot: foot,
      onMount: (wrap) => {
        const recalc = () => {
          let total = 0;
          wrap.querySelectorAll('.inv-item').forEach(row => {
            const q = Number(row.querySelector('[data-it="qty"]').value || 0);
            const p = Number(row.querySelector('[data-it="price"]').value || 0);
            total += q * p;
          });
          const t = wrap.querySelector('#in-total');
          if (t) t.textContent = num(total) + ' ج.م';
        };
        wrap.addEventListener('input', recalc);
        recalc();
      }
    });
  }

  function saveInvoice(wrap, close) {
    const items = [];
    wrap.querySelectorAll('.inv-item').forEach(row => {
      const desc = row.querySelector('[data-it="desc"]').value.trim();
      const qty = Number(row.querySelector('[data-it="qty"]').value || 0);
      const price = Number(row.querySelector('[data-it="price"]').value || 0);
      if (desc && qty > 0) items.push({ desc: desc, qty: qty, price: price });
    });
    if (!items.length) { toast('ضيف بند واحد على الأقل', 'alert'); return; }

    const total = items.reduce((s, i) => s + i.qty * i.price, 0);
    const paidBox = wrap.querySelector('#in-paid');
    const isPaid = paidBox && paidBox.checked;

    db.counters.invoice = Number(db.counters.invoice || 100) + 1;
    const inv = {
      id: uid('inv'),
      no: nextInvoiceNo(),
      customer: wrap.querySelector('#in-cust').value.trim() || 'عميل نقدي',
      phone: wrap.querySelector('#in-phone').value.trim(),
      items: items,
      total: total,
      paid: isPaid ? total : 0,
      paidAt: isPaid ? new Date().toISOString() : null,
      createdAt: new Date().toISOString(),
      method: wrap.querySelector('#in-method').value
    };
    db.invoices.push(inv);
    log('فاتورة ' + inv.no + ' — ' + inv.customer + ' — ' + egp(total) + (isPaid ? ' (مدفوعة)' : ' (غير مدفوعة)'), 'money');
    save();
    close();
    render();
    toast('تم حفظ الفاتورة ' + inv.no);
  }

  /* ------------------------------ الإعدادات ------------------------------ */

  function openSettings() {
    const s = db.settings;
    const body =
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="st-shop">اسم المحل</label>' +
          '<input id="st-shop" type="text" value="' + esc(s.shopName) + '"></div>' +
        '<div class="field"><label for="st-phone">رقم المحل</label>' +
          '<input id="st-phone" type="tel" class="input-ltr" value="' + esc(s.shopPhone || '') + '"></div>' +
        '<div class="field"><label for="st-prefix">بادئة الإيصال</label>' +
          '<input id="st-prefix" type="text" class="input-ltr" value="' + esc(s.receiptPrefix || 'TF') + '"></div>' +
        '<div class="field span-2"><label for="st-address">العنوان</label>' +
          '<input id="st-address" type="text" value="' + esc(s.address || '') + '"></div>' +
      '</div>' +
      '<div class="mt-16" style="padding-top:14px;border-top:1px dashed var(--line)">' +
        '<div style="font-size:12.5px;font-weight:800;margin-bottom:8px">البيانات</div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-sm" data-export="1" type="button">تصدير نسخة احتياطية</button>' +
          '<button class="btn btn-sm" data-import="1" type="button">استيراد نسخة</button>' +
          '<button class="btn btn-sm btn-danger" data-reset="1" type="button">إعادة البيانات التجريبية</button>' +
        '</div>' +
        '<p class="hint mt-12" style="font-size:11.5px;color:var(--muted)">' +
          'البيانات محفوظة على الجهاز ده (المتصفح). التصدير بيحمّل ملف JSON تقدر ترجّعه في أي وقت.</p>' +
        '<input type="file" id="import-file" accept="application/json" hidden>' +
      '</div>';

    const foot = '<button class="btn btn-ghost" data-close="1" type="button">إغلاق</button>' +
      '<button class="btn btn-primary" data-save-settings="1" type="button">حفظ</button>';

    openModal({ title: 'الإعدادات', body: body, foot: foot });
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'titan-fix-backup-' + dayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('تم تحميل نسخة احتياطية');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.devices)) throw new Error('bad');
        db = parsed;
        save();
        render();
        $('#modal-root').innerHTML = '';
        toast('تم استيراد البيانات');
      } catch (e) {
        toast('الملف غير صالح', 'alert');
      }
    };
    reader.readAsText(file);
  }

  /* ------------------------------ المخزون: إضافة وتعديل ------------------------------ */

  function openAddPart() {
    const body =
      '<form id="part-form" novalidate>' +
        '<div class="form-grid">' +
          '<div class="field span-2"><label for="p-name">اسم القطعة</label>' +
            '<input id="p-name" name="name" type="text" placeholder="مثال: شاشة iPhone 11" autocomplete="off" required></div>' +
          '<div class="field"><label for="p-code">كود (اختياري)</label>' +
            '<input id="p-code" name="code" type="text" class="input-ltr" placeholder="SCR-IP11" autocomplete="off"></div>' +
          '<div class="field"><label for="p-price">سعر الشراء (ج.م)</label>' +
            '<input id="p-price" name="price" type="number" min="0" step="5" inputmode="numeric" placeholder="0"></div>' +
          '<div class="field"><label for="p-qty">الكمية</label>' +
            '<input id="p-qty" name="qty" type="number" min="0" step="1" inputmode="numeric" value="1"></div>' +
          '<div class="field"><label for="p-min">أقل حد للتنبيه</label>' +
            '<input id="p-min" name="min" type="number" min="0" step="1" inputmode="numeric" value="2">' +
            '<span class="hint">لما الكمية توصل للرقم ده هيظهر تنبيه</span></div>' +
        '</div>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + icon('plus') + ' أضف للمخزون</button></div>' +
      '</form>';
    openModal({ title: 'صنف جديد', body: body });
  }

  function submitPart(form) {
    const name = form.name.value.trim();
    if (!name) { toast('اكتب اسم القطعة', 'alert'); form.name.focus(); return; }
    const part = {
      id: uid('prt'),
      name: name,
      code: form.code.value.trim(),
      qty: Number(form.qty.value || 0),
      min: Number(form.min.value || 0),
      price: Number(form.price.value || 0),
      updatedAt: new Date().toISOString()
    };
    db.parts.push(part);
    log('مخزون: إضافة صنف «' + part.name + '» بكمية ' + part.qty, 'stock');
    save();
    const mb = document.querySelector('#modal-root .modal-backdrop');
    if (mb) mb.remove();
    render();
    toast('تمت إضافة «' + part.name + '»');
  }

  function changeQty(partId, delta) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    const before = Number(p.qty);
    p.qty = Math.max(0, before + delta);
    p.updatedAt = new Date().toISOString();
    if (p.qty <= Number(p.min) && before > Number(p.min)) {
      log('مخزون: «' + p.name + '» وصل للحد الأدنى (' + p.qty + ')', 'stock');
    }
    save();
    render();
  }

  function openPartEdit(partId) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    const body =
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="ep-name">اسم القطعة</label>' +
          '<input id="ep-name" type="text" value="' + esc(p.name) + '"></div>' +
        '<div class="field"><label for="ep-code">الكود</label>' +
          '<input id="ep-code" type="text" class="input-ltr" value="' + esc(p.code || '') + '"></div>' +
        '<div class="field"><label for="ep-price">سعر الشراء (ج.م)</label>' +
          '<input id="ep-price" type="number" min="0" step="5" value="' + esc(p.price || 0) + '"></div>' +
        '<div class="field"><label for="ep-qty">الكمية</label>' +
          '<input id="ep-qty" type="number" min="0" step="1" value="' + esc(p.qty) + '"></div>' +
        '<div class="field"><label for="ep-min">أقل حد</label>' +
          '<input id="ep-min" type="number" min="0" step="1" value="' + esc(p.min) + '"></div>' +
      '</div>';
    const foot = '<button class="btn btn-danger btn-sm" data-del-part="' + p.id + '" type="button">حذف</button>' +
      '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
      '<button class="btn btn-primary" data-save-part="' + p.id + '" type="button">حفظ</button>';
    openModal({ title: 'تعديل قطعة', body: body, foot: foot });
  }

  function savePart(partId, wrap, close) {
    const p = db.parts.find(x => x.id === partId);
    if (!p) return;
    p.name = wrap.querySelector('#ep-name').value.trim() || p.name;
    p.code = wrap.querySelector('#ep-code').value.trim();
    p.price = Number(wrap.querySelector('#ep-price').value || 0);
    p.qty = Math.max(0, Number(wrap.querySelector('#ep-qty').value || 0));
    p.min = Math.max(0, Number(wrap.querySelector('#ep-min').value || 0));
    p.updatedAt = new Date().toISOString();
    save();
    close();
    render();
    toast('تم تحديث «' + p.name + '»');
  }

  /* ------------------------------ الأحداث ------------------------------ */

  document.addEventListener('click', (e) => {
    const t = e.target;
    const hit = (attr) => {
      const el = t.closest('[' + attr + ']');
      return el ? el.getAttribute(attr) : null;
    };

    let v;
    if ((v = hit('data-go'))) { go(v); return; }
    if ((v = hit('data-filter'))) { filters.status = v; render(); return; }
    if ((v = hit('data-wa'))) { noteWhatsApp(v); return; }
    if ((v = hit('data-dev-open'))) { openDevice(v); return; }
    if ((v = hit('data-receipt'))) { printReceipt(v); return; }
    if ((v = hit('data-part-inc'))) { changeQty(v, 1); return; }
    if ((v = hit('data-part-dec'))) { changeQty(v, -1); return; }
    if ((v = hit('data-part-edit'))) { openPartEdit(v); return; }
    if (hit('data-add-part') !== null && t.closest('[data-add-part]')) { openAddPart(); return; }
    if (hit('data-new-invoice') !== null && t.closest('[data-new-invoice]')) { openNewInvoice(); return; }
    if (hit('open-settings') !== null && t.closest('[data-action="open-settings"]')) { openSettings(); return; }
    if (hit('data-clear-last') !== null && t.closest('[data-clear-last]')) { lastIntake = null; render(); return; }
    if ((v = hit('data-inv-pay'))) {
      const inv = db.invoices.find(x => x.id === v);
      if (inv) {
        inv.paid = inv.total;
        inv.paidAt = new Date().toISOString();
        log('فاتورة ' + inv.no + ' اتحصّلت من ' + inv.customer + ' — ' + egp(inv.total), 'money');
        save(); render(); toast('تم تحصيل ' + egp(inv.total));
      }
      return;
    }
    if ((v = hit('data-save-notes'))) {
      const d = db.devices.find(x => x.id === v);
      const box = $('#dev-notes');
      if (d && box) { d.notes = box.value.trim(); d.updatedAt = new Date().toISOString(); save(); $('#modal-root').innerHTML = ''; render(); toast('تم حفظ الملاحظات'); }
      return;
    }
    if ((v = hit('data-confirm-deliver'))) {
      const wrap = t.closest('.modal-backdrop');
      const closeFn = () => wrap && wrap.remove();
      confirmDeliver(v, wrap, closeFn);
      return;
    }
    if (hit('data-add-row') !== null && t.closest('[data-add-row]')) {
      const box = $('#in-items');
      if (box) {
        const n = box.querySelectorAll('.inv-item').length;
        box.insertAdjacentHTML('beforeend', itemRow(n));
      }
      return;
    }
    if (hit('data-del-row') !== null && t.closest('[data-del-row]')) {
      const row = t.closest('.inv-item');
      const box = $('#in-items');
      if (row && box && box.querySelectorAll('.inv-item').length > 1) row.remove();
      return;
    }
    if (hit('data-save-invoice') !== null && t.closest('[data-save-invoice]')) {
      const wrap = t.closest('.modal-backdrop');
      saveInvoice(wrap, () => wrap.remove());
      return;
    }
    if (hit('data-save-settings') !== null && t.closest('[data-save-settings]')) {
      const wrap = t.closest('.modal-backdrop');
      db.settings.shopName = wrap.querySelector('#st-shop').value.trim() || 'TITAN FIX';
      db.settings.shopPhone = wrap.querySelector('#st-phone').value.trim();
      db.settings.receiptPrefix = (wrap.querySelector('#st-prefix').value.trim() || 'TF').toUpperCase();
      db.settings.address = wrap.querySelector('#st-address').value.trim();
      save(); wrap.remove(); render(); toast('تم حفظ الإعدادات');
      return;
    }
    if (hit('data-export') !== null && t.closest('[data-export]')) { exportData(); return; }
    if (hit('data-import') !== null && t.closest('[data-import]')) {
      const f = $('#import-file');
      if (f) f.click();
      return;
    }
    if (hit('data-reset') !== null && t.closest('[data-reset]')) {
      const wrap = t.closest('.modal-backdrop');
      if (wrap) wrap.remove();
      openModal({
        title: 'إعادة البيانات التجريبية',
        body: '<p style="font-size:13.5px;font-weight:600;line-height:1.8">ده هيمسح كل الأجهزة والفواتير والمخزون اللي على الجهاز ده، ويرجّع بيانات الديمو الأصلية. متأكد؟</p>',
        foot: '<button class="btn btn-ghost" data-close="1" type="button">إلغاء</button>' +
              '<button class="btn btn-danger" data-do-reset="1" type="button">امسح وأرجع الديمو</button>'
      });
      return;
    }
    if (hit('data-do-reset') !== null && t.closest('[data-do-reset]')) {
      db = seed(); save(); $('#modal-root').innerHTML = ''; render(); toast('تمت إعادة البيانات التجريبية');
      return;
    }
    if ((v = hit('data-save-part'))) {
      const wrap = t.closest('.modal-backdrop');
      savePart(v, wrap, () => wrap.remove());
      return;
    }
    if ((v = hit('data-del-part'))) {
      const idx = db.parts.findIndex(x => x.id === v);
      if (idx > -1) {
        const nm = db.parts[idx].name;
        db.parts.splice(idx, 1);
        save();
        $('#modal-root').innerHTML = '';
        render();
        toast('تم حذف «' + nm + '»');
      }
      return;
    }
  });

  document.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-status-for]');
    if (sel) {
      const d = db.devices.find(x => x.id === sel.getAttribute('data-status-for'));
      if (!d) return;
      const next = sel.value;
      if (next === d.status) return;
      if (next === 'delivered') {
        sel.value = d.status;
        openDeliver(d.id);
        return;
      }
      const prev = d.status;
      d.status = next;
      d.updatedAt = new Date().toISOString();
      if (prev === 'delivered') { d.deliveredAt = null; d.finalPrice = null; d.paid = 0; }
      if (next === 'ready') log('جهاز ' + d.receipt + ' (' + d.name + ') بقى جاهز', 'ready');
      else log('جهاز ' + d.receipt + ' (' + d.name + '): ' + STATUS_LABEL[next], 'status');
      save();
      render();
      toast('تم تحديث حالة ' + d.receipt + ' إلى «' + STATUS_LABEL[next] + '»');
      return;
    }
    const imp = e.target.closest('#import-file');
    if (imp && imp.files && imp.files[0]) importData(imp.files[0]);
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'intake-form') {
      e.preventDefault();
      submitIntake(e.target);
      return;
    }
    if (e.target.id === 'part-form') {
      e.preventDefault();
      submitPart(e.target);
      return;
    }
  });

  let searchTimer = null;
  document.addEventListener('input', (e) => {
    if (e.target.id === 'dev-search') {
      const val = e.target.value;
      filters.q = val;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        render();
        const box = $('#dev-search');
        if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
      }, 180);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const m = $('#modal-root .modal-backdrop');
      if (m) m.remove();
    }
  });

  /* ------------------------------ التشغيل ------------------------------ */

  function paintStaticIcons() {
    document.querySelectorAll('[data-ico]').forEach(el => { el.innerHTML = icon(el.getAttribute('data-ico')); });
  }

  function init() {
    paintStaticIcons();
    const saved = load();
    db = saved || seed();
    if (!saved) save();
    const fromHash = (location.hash || '').replace('#', '');
    if (NAV.some(n => n.k === fromHash)) route = fromHash;
    render();
  }

  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').replace('#', '');
    if (NAV.some(n => n.k === h) && h !== route) { route = h; render(); }
  });

  init();
})();
