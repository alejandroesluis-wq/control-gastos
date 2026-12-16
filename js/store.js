/* =========================================================
   Store — Data, Colombian Banks & Credit Cards with SVG Logos
   ========================================================= */

const BANK_LOGOS = {
  bancolombia: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#18181b"/>
      <path d="M8 13.5 C15 10.5, 22 10, 28 11.5" stroke="#FDDA24" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M8 19 C15 16, 22 15.5, 28 17" stroke="#0033A0" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M8 24.5 C15 21.5, 22 21, 28 22.5" stroke="#E1251B" stroke-width="3.6" stroke-linecap="round" fill="none"/>
    </svg>`,
  nequi: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#200020"/>
      <rect x="7" y="9" width="4.5" height="4.5" rx="1.2" fill="#DA0081"/>
      <path d="M12.5 26 V12 L23.5 26 V10" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`,
  popular: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#00843D"/>
      <circle cx="18" cy="18" r="9" fill="none" stroke="#FFD100" stroke-width="3.2"/>
      <path d="M15 23 V13 H19.2 C21.5 13, 22.5 14.3, 22.5 16.2 C22.5 18.1, 21.5 19.3, 19.2 19.3 H15" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`,
  nu: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#820AD1"/>
      <text x="18" y="23.5" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16" letter-spacing="-0.8">nu</text>
    </svg>`,
  serfinanza: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#D90429"/>
      <path d="M23 13 C21 10.5, 14 10.5, 13.5 14.2 C13 17.6, 23 17.4, 22.5 21.8 C22 25.5, 14.8 25.5, 12.5 23" stroke="#FFD166" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    </svg>`,
  efectivo: `
    <svg viewBox="0 0 36 36" width="28" height="28">
      <rect width="36" height="36" rx="9" fill="#059669"/>
      <rect x="7" y="11" width="22" height="14" rx="3" fill="none" stroke="#a7f3d0" stroke-width="2.4"/>
      <circle cx="18" cy="18" r="3.4" fill="#a7f3d0"/>
    </svg>`
};

const PAYMENT_METHODS = [
  // Cuentas y Efectivo
  { id: 'Bancolombia', label: 'Bancolombia', group: 'cuentas', color: '#FDDA24', isCredit: false, logo: BANK_LOGOS.bancolombia },
  { id: 'Nequi', label: 'Nequi', group: 'cuentas', color: '#DA0081', isCredit: false, logo: BANK_LOGOS.nequi },
  { id: 'Popular', label: 'Popular', group: 'cuentas', color: '#00A859', isCredit: false, logo: BANK_LOGOS.popular },
  { id: 'Nu', label: 'Nu', group: 'cuentas', color: '#9D4EDD', isCredit: false, logo: BANK_LOGOS.nu },
  { id: 'Serfinanza', label: 'Serfinanza', group: 'cuentas', color: '#EF233C', isCredit: false, logo: BANK_LOGOS.serfinanza },
  { id: 'Efectivo', label: 'Efectivo', group: 'cuentas', color: '#10B981', isCredit: false, logo: BANK_LOGOS.efectivo },

  // Tarjetas de Crédito
  { id: 'TC Bancolombia', label: 'TC Bancolombia', group: 'credito', color: '#FDDA24', isCredit: true, logo: BANK_LOGOS.bancolombia },
  { id: 'TC Popular', label: 'TC Popular', group: 'credito', color: '#00A859', isCredit: true, logo: BANK_LOGOS.popular },
  { id: 'TC Nu', label: 'TC Nu', group: 'credito', color: '#9D4EDD', isCredit: true, logo: BANK_LOGOS.nu },
  { id: 'TC Serfinanza', label: 'TC Serfinanza', group: 'credito', color: '#EF233C', isCredit: true, logo: BANK_LOGOS.serfinanza }
];

const EXPENSE_CATEGORIES = [
  { name: 'Alimentación', icon: '🍽️', color: '#fb923c' },
  { name: 'Transporte', icon: '🚌', color: '#38bdf8' },
  { name: 'Vivienda', icon: '🏠', color: '#2dd4bf' },
  { name: 'Servicios/Facturas', icon: '💡', color: '#facc15' },
  { name: 'Materiales/Estudio', icon: '📚', color: '#818cf8' },
  { name: 'Ocio', icon: '🎬', color: '#f472b6' },
  { name: 'Salud', icon: '🩺', color: '#34d399' },
  { name: 'Compras', icon: '🛍️', color: '#fb7185' },
  { name: 'Otros', icon: '📦', color: '#94a3b8' }
];

const INCOME_CATEGORIES = [
  { name: 'Salario', icon: '💼', color: '#34d399' },
  { name: 'Rendimientos / Inversión', icon: '📈', color: '#22d3ee' },
  { name: 'Ventas', icon: '🛒', color: '#38bdf8' },
  { name: 'Honorarios', icon: '🧾', color: '#818cf8' },
  { name: 'Transferencias', icon: '🔄', color: '#4ade80' },
  { name: 'Otros', icon: '✨', color: '#94a3b8' }
];

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const Store = {
  records: safeParse('expenses_db', []).map(r => ({
    ...r,
    type: r.type || 'gasto',
    installments: Number(r.installments) || 1
  })),
  budgets: safeParse('budgets_db', {}),
  settings: {
    theme: 'dark',       // 'dark' | 'light'
    palette: 'aurora',   // 'aurora' | 'cyber' | 'sunset'
    ...safeParse('app_settings_db', {})
  },

  saveAll() {
    localStorage.setItem('expenses_db', JSON.stringify(this.records));
    localStorage.setItem('budgets_db', JSON.stringify(this.budgets));
    localStorage.setItem('app_settings_db', JSON.stringify(this.settings));
  },

  getPaymentMeta(methodName) {
    if (!methodName) return PAYMENT_METHODS[5]; // Efectivo
    const exact = PAYMENT_METHODS.find(m => m.id === methodName);
    if (exact) return exact;
    if (methodName.toLowerCase().includes('nequi') || methodName.toLowerCase().includes('débito')) {
      return PAYMENT_METHODS[1]; // Nequi
    }
    if (methodName.toLowerCase().includes('crédito')) {
      return PAYMENT_METHODS[6]; // TC Bancolombia
    }
    return { id: methodName, label: methodName, group: 'cuentas', color: '#38bdf8', isCredit: false, logo: BANK_LOGOS.efectivo };
  },

  getCategoryMeta(name, type = 'gasto') {
    const list = type === 'gasto' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    return list.find(c => c.name === name) ||
      [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.name === name) ||
      { name, icon: type === 'gasto' ? '💸' : '💰', color: '#94a3b8' };
  },

  formatMoney(amount, withSign = false, isExpense = false) {
    const abs = Math.abs(Number(amount) || 0);
    const formatted = abs.toLocaleString('es-CO', { maximumFractionDigits: 0 });
    const sign = withSign ? (isExpense ? '-' : '+') : (Number(amount) < 0 ? '-' : '');
    return `${sign}$${formatted}`;
  },

  getCurrentYearMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  },

  loadDemoData() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const mk = (mOff, day, hr = 12) => new Date(y, m + mOff, Math.min(day, 28), hr, 15).toISOString();

    const ymCurr = `${y}-${String(m + 1).padStart(2, '0')}`;
    const prevD = new Date(y, m - 1, 1);
    const ymPrev = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, '0')}`;

    this.records = [
      { id: 101, type: 'ingreso', amount: 3400000, category: 'Salario', desc: 'Nómina mensual', method: 'Bancolombia', date: mk(0, 1, 9) },
      { id: 102, type: 'ingreso', amount: 380000, category: 'Rendimientos / Inversión', desc: 'Cajita Nu rendimientos', method: 'Nu', date: mk(0, 5, 10) },
      { id: 103, type: 'gasto', amount: 1100000, category: 'Vivienda', desc: 'Arriendo mensual', method: 'Bancolombia', nature: 'Fijo', installments: 1, date: mk(0, 2, 10) },
      { id: 104, type: 'gasto', amount: 245000, category: 'Alimentación', desc: 'Mercado Olímpica', method: 'TC Serfinanza', nature: 'Variable', installments: 2, date: mk(0, 6, 17) },
      { id: 105, type: 'gasto', amount: 165000, category: 'Servicios/Facturas', desc: 'Internet y energía', method: 'Nequi', nature: 'Fijo', installments: 1, date: mk(0, 8, 11) },
      { id: 106, type: 'gasto', amount: 720000, category: 'Compras', desc: 'Audífonos Bluetooth', method: 'TC Nu', nature: 'Variable', installments: 6, date: mk(0, 10, 15) },
      { id: 107, type: 'gasto', amount: 120000, category: 'Transporte', desc: 'Combustible y transporte', method: 'Popular', nature: 'Variable', installments: 1, date: mk(0, 12, 8) },
      { id: 108, type: 'gasto', amount: 65000, category: 'Ocio', desc: 'Cine y café', method: 'Efectivo', nature: 'Variable', installments: 1, date: mk(0, 14, 19) },
      { id: 109, type: 'gasto', amount: 420000, category: 'Salud', desc: 'Consulta y lentes', method: 'TC Bancolombia', nature: 'Variable', installments: 3, date: mk(0, 15, 14) },

      // Mes anterior
      { id: 201, type: 'ingreso', amount: 3400000, category: 'Salario', desc: 'Nómina mensual', method: 'Bancolombia', date: mk(-1, 1, 9) },
      { id: 202, type: 'gasto', amount: 1100000, category: 'Vivienda', desc: 'Arriendo mensual', method: 'Bancolombia', nature: 'Fijo', installments: 1, date: mk(-1, 2, 10) },
      { id: 203, type: 'gasto', amount: 580000, category: 'Alimentación', desc: 'Supermercado y salidas', method: 'Nequi', nature: 'Variable', installments: 1, date: mk(-1, 11, 13) },
      { id: 204, type: 'gasto', amount: 310000, category: 'Servicios/Facturas', desc: 'Servicios hogar', method: 'Popular', nature: 'Fijo', installments: 1, date: mk(-1, 14, 10) }
    ];

    this.budgets = { [ymCurr]: 2800000, [ymPrev]: 2600000 };
    this.saveAll();
  }
};
