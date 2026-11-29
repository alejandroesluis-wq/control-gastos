/* =========================================================
   Store — State, Persistence, Categories & Demo Data
   ========================================================= */

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Alimentación', icon: '🍽️', color: '#f97316' },
  { name: 'Transporte', icon: '🚌', color: '#0ea5e9' },
  { name: 'Vivienda', icon: '🏠', color: '#14b8a6' },
  { name: 'Servicios/Facturas', icon: '💡', color: '#eab308' },
  { name: 'Materiales/Estudio', icon: '📚', color: '#6366f1' },
  { name: 'Ocio', icon: '🎬', color: '#ec4899' },
  { name: 'Salud', icon: '🩺', color: '#10b981' },
  { name: 'Compras', icon: '🛍️', color: '#f43f5e' },
  { name: 'Otros', icon: '📦', color: '#64748b' }
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salario', icon: '💼', color: '#10b981' },
  { name: 'Rendimientos / Inversión', icon: '📈', color: '#0d9488' },
  { name: 'Ventas', icon: '🛒', color: '#06b6d4' },
  { name: 'Honorarios', icon: '🧾', color: '#3b82f6' },
  { name: 'Transferencias', icon: '🔄', color: '#22c55e' },
  { name: 'Otros', icon: '✨', color: '#64748b' }
];

const CURRENCY_CONFIG = {
  COP: { locale: 'es-CO', symbol: '$', maxDecimals: 0, quickAmounts: [5000, 15000, 30000, 50000, 100000] },
  MXN: { locale: 'es-MX', symbol: '$', maxDecimals: 2, quickAmounts: [50, 150, 300, 500, 1000] },
  USD: { locale: 'en-US', symbol: '$', maxDecimals: 2, quickAmounts: [5, 15, 30, 50, 100] },
  EUR: { locale: 'es-ES', symbol: '€', maxDecimals: 2, quickAmounts: [5, 15, 30, 50, 100] }
};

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
    installments: r.installments ? Number(r.installments) : 1
  })),
  budgets: safeParse('budgets_db', {}),
  categoryBudgets: safeParse('category_budgets_db', {}),
  goals: safeParse('goals_db', []),
  recurring: safeParse('recurring_db', []),
  customCategories: safeParse('custom_categories_db', { gasto: [], ingreso: [] }),
  settings: {
    theme: 'auto',      // 'auto' | 'light' | 'dark'
    accent: 'esmeralda', // 'esmeralda' | 'oceano' | 'terracota' | 'bosque'
    currency: 'COP',
    ...safeParse('app_settings_db', {})
  },

  saveAll() {
    localStorage.setItem('expenses_db', JSON.stringify(this.records));
    localStorage.setItem('budgets_db', JSON.stringify(this.budgets));
    localStorage.setItem('category_budgets_db', JSON.stringify(this.categoryBudgets));
    localStorage.setItem('goals_db', JSON.stringify(this.goals));
    localStorage.setItem('recurring_db', JSON.stringify(this.recurring));
    localStorage.setItem('custom_categories_db', JSON.stringify(this.customCategories));
    localStorage.setItem('app_settings_db', JSON.stringify(this.settings));
  },

  getCategories(type = 'gasto') {
    const base = type === 'gasto' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;
    const custom = (this.customCategories && this.customCategories[type]) || [];
    return [...base, ...custom];
  },

  getCategoryMeta(name, type = 'gasto') {
    const all = [
      ...this.getCategories(type),
      ...this.getCategories(type === 'gasto' ? 'ingreso' : 'gasto')
    ];
    return all.find(c => c.name === name) || { name, icon: type === 'gasto' ? '💸' : '💰', color: '#64748b' };
  },

  formatMoney(amount, withSign = false, isExpense = false) {
    const cfg = CURRENCY_CONFIG[this.settings.currency] || CURRENCY_CONFIG.COP;
    const abs = Math.abs(Number(amount) || 0);
    const formatted = abs.toLocaleString(cfg.locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: cfg.maxDecimals
    });
    const sign = withSign ? (isExpense ? '-' : '+') : (Number(amount) < 0 ? '-' : '');
    return `${sign}${cfg.symbol}${formatted}`;
  },

  getCurrentYearMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  },

  loadDemoData() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-indexed

    const makeDate = (monthOffset, day, hour = 12) => {
      const target = new Date(y, m + monthOffset, Math.min(day, 28), hour, 15);
      return target.toISOString();
    };

    const ymCurr = `${y}-${String(m + 1).padStart(2, '0')}`;
    const prevDate = new Date(y, m - 1, 1);
    const ymPrev = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    this.records = [
      // Mes actual
      { id: 1001, type: 'ingreso', amount: 3400000, category: 'Salario', desc: 'Pago nómina mensual', date: makeDate(0, 1, 9) },
      { id: 1002, type: 'ingreso', amount: 420000, category: 'Honorarios', desc: 'Asesoría diseño web', date: makeDate(0, 8, 16) },
      { id: 1003, type: 'gasto', amount: 1100000, category: 'Vivienda', desc: 'Arriendo apartamento', method: 'Transferencia / Débito', nature: 'Fijo', installments: 1, date: makeDate(0, 2, 10) },
      { id: 1004, type: 'gasto', amount: 235000, category: 'Servicios/Facturas', desc: 'Energía, agua e internet', method: 'Transferencia / Débito', nature: 'Fijo', installments: 1, date: makeDate(0, 4, 11) },
      { id: 1005, type: 'gasto', amount: 380000, category: 'Alimentación', desc: 'Mercado quincenal supermercado', method: 'Transferencia / Débito', nature: 'Variable', installments: 1, date: makeDate(0, 5, 18) },
      { id: 1006, type: 'gasto', amount: 145000, category: 'Transporte', desc: 'Recarga transporte y apps', method: 'Efectivo', nature: 'Variable', installments: 1, date: makeDate(0, 7, 8) },
      { id: 1007, type: 'gasto', amount: 960000, category: 'Compras', desc: 'Monitor 27" escritorio', method: 'Crédito', nature: 'Variable', installments: 6, date: makeDate(0, 9, 15) },
      { id: 1008, type: 'gasto', amount: 120000, category: 'Ocio', desc: 'Cine y cena fin de semana', method: 'Crédito', nature: 'Variable', installments: 1, date: makeDate(0, 12, 20) },
      { id: 1009, type: 'gasto', amount: 85000, category: 'Salud', desc: 'Farmacia y vitaminas', method: 'Efectivo', nature: 'Variable', installments: 1, date: makeDate(0, 14, 13) },
      { id: 1010, type: 'gasto', amount: 195000, category: 'Alimentación', desc: 'Almuerzos y café semanal', method: 'Transferencia / Débito', nature: 'Variable', installments: 1, date: makeDate(0, 16, 12) },

      // Mes anterior (-1)
      { id: 2001, type: 'ingreso', amount: 3400000, category: 'Salario', desc: 'Pago nómina mensual', date: makeDate(-1, 1, 9) },
      { id: 2002, type: 'ingreso', amount: 180000, category: 'Rendimientos / Inversión', desc: 'Rendimientos CDT / cuenta', date: makeDate(-1, 15, 10) },
      { id: 2003, type: 'gasto', amount: 1100000, category: 'Vivienda', desc: 'Arriendo apartamento', method: 'Transferencia / Débito', nature: 'Fijo', installments: 1, date: makeDate(-1, 2, 10) },
      { id: 2004, type: 'gasto', amount: 220000, category: 'Servicios/Facturas', desc: 'Servicios públicos', method: 'Transferencia / Débito', nature: 'Fijo', installments: 1, date: makeDate(-1, 5, 11) },
      { id: 2005, type: 'gasto', amount: 610000, category: 'Alimentación', desc: 'Mercado y restaurantes', method: 'Transferencia / Débito', nature: 'Variable', installments: 1, date: makeDate(-1, 11, 14) },
      { id: 2006, type: 'gasto', amount: 480000, category: 'Materiales/Estudio', desc: 'Curso certificación técnica', method: 'Crédito', nature: 'Variable', installments: 3, date: makeDate(-1, 14, 19) },
      { id: 2007, type: 'gasto', amount: 210000, category: 'Ocio', desc: 'Salida con amigos', method: 'Efectivo', nature: 'Variable', installments: 1, date: makeDate(-1, 20, 21) },

      // Hace 2 meses (-2)
      { id: 3001, type: 'ingreso', amount: 3250000, category: 'Salario', desc: 'Pago nómina mensual', date: makeDate(-2, 1, 9) },
      { id: 3002, type: 'gasto', amount: 1100000, category: 'Vivienda', desc: 'Arriendo apartamento', method: 'Transferencia / Débito', nature: 'Fijo', installments: 1, date: makeDate(-2, 2, 10) },
      { id: 3003, type: 'gasto', amount: 540000, category: 'Alimentación', desc: 'Mercado mensual', method: 'Transferencia / Débito', nature: 'Variable', installments: 1, date: makeDate(-2, 9, 17) },
      { id: 3004, type: 'gasto', amount: 290000, category: 'Transporte', desc: 'Transporte y mantenimiento', method: 'Efectivo', nature: 'Variable', installments: 1, date: makeDate(-2, 18, 12) }
    ];

    this.budgets = {
      [ymCurr]: 2800000,
      [ymPrev]: 2700000
    };

    this.categoryBudgets = {
      'Alimentación': 650000,
      'Transporte': 250000,
      'Ocio': 250000,
      'Servicios/Facturas': 280000
    };

    this.goals = [
      { id: 501, name: 'Fondo de Emergencia', icon: '🛡️', target: 6000000, saved: 2450000, color: '#0d9488' },
      { id: 502, name: 'Viaje Vacaciones', icon: '✈️', target: 2500000, saved: 1100000, color: '#0284c7' },
      { id: 503, name: 'Renovar Portátil', icon: '💻', target: 3800000, saved: 950000, color: '#f97316' }
    ];

    this.recurring = [
      { id: 701, type: 'gasto', desc: 'Arriendo apartamento', amount: 1100000, category: 'Vivienda', method: 'Transferencia / Débito', nature: 'Fijo', day: 2 },
      { id: 702, type: 'gasto', desc: 'Internet y telefonía', amount: 115000, category: 'Servicios/Facturas', method: 'Transferencia / Débito', nature: 'Fijo', day: 5 },
      { id: 703, type: 'gasto', desc: 'Suscripción Gimnasio', amount: 95000, category: 'Salud', method: 'Crédito', nature: 'Fijo', day: 10 },
      { id: 704, type: 'ingreso', desc: 'Pago nómina mensual', amount: 3400000, category: 'Salario', day: 1 }
    ];

    this.saveAll();
  }
};
