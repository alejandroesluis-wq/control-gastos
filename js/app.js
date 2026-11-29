/* =========================================================
   App — Main Controller, Rendering & Interactive Features
   ========================================================= */

const App = {
  state: {
    activeView: 'resumen',
    period: 'month',
    selectedMonth: Store.getCurrentYearMonth(),
    chartType: 'gasto',
    editingTxId: null,
    txTypeMode: 'gasto',
    filters: {
      query: '',
      type: 'all',
      category: 'all',
      method: 'all',
      nature: 'all',
      sort: 'newest'
    },
    lastDeletedTx: null
  },

  init() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    this.applyAppearance();
    const monthInput = document.getElementById('global-month');
    if (monthInput) monthInput.value = this.state.selectedMonth;

    this.bindEvents();
    this.renderAll();
  },

  applyAppearance() {
    const { theme, accent } = Store.settings;
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolvedTheme = theme === 'auto' ? (prefersDark ? 'dark' : 'light') : theme;

    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.setAttribute('data-accent', accent || 'esmeralda');

    const themeBtn = document.getElementById('quick-theme-btn');
    if (themeBtn) {
      themeBtn.innerHTML = resolvedTheme === 'dark' ? '☀️' : '🌙';
      themeBtn.title = resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    }
  },

  toggleQuickTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    Store.settings.theme = current === 'dark' ? 'light' : 'dark';
    Store.saveAll();
    this.applyAppearance();
    this.renderAll();
  },

  setTheme(mode) {
    Store.settings.theme = mode;
    Store.saveAll();
    this.applyAppearance();
    this.renderAll();
  },

  setAccent(accent) {
    Store.settings.accent = accent;
    Store.saveAll();
    this.applyAppearance();
    this.renderAll();
  },

  setCurrency(currency) {
    Store.settings.currency = currency;
    Store.saveAll();
    this.renderAll();
    this.showToast(`Moneda cambiada a ${currency}`);
  },

  bindEvents() {
    // Navigation buttons (sidebar + mobile)
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => this.switchView(btn.dataset.nav));
    });

    // Period pills
    document.querySelectorAll('[data-period]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.state.period = btn.dataset.period;
        document.querySelectorAll('[data-period]').forEach(b => b.classList.toggle('active', b === btn));
        const monthEl = document.getElementById('global-month');
        if (monthEl) monthEl.style.display = this.state.period === 'month' ? 'inline-block' : 'none';
        this.renderAll();
      });
    });

    // Month picker
    const monthPicker = document.getElementById('global-month');
    if (monthPicker) {
      monthPicker.addEventListener('change', (e) => {
        if (e.target.value) {
          this.state.selectedMonth = e.target.value;
          this.renderAll();
        }
      });
    }

    // Transaction Form submit
    const txForm = document.getElementById('tx-form');
    if (txForm) {
      txForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveTransaction();
      });
    }

    // Installments live preview
    ['tx-amount', 'tx-method', 'tx-installments'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => this.updateInstallmentPreview());
      if (el) el.addEventListener('change', () => this.updateInstallmentPreview());
    });

    // Filters in Movimientos
    const bindFilter = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const evt = el.tagName === 'INPUT' ? 'input' : 'change';
      el.addEventListener(evt, (e) => {
        this.state.filters[key] = e.target.value;
        this.renderMovimientos();
      });
    };
    bindFilter('filter-search', 'query');
    bindFilter('filter-type', 'type');
    bindFilter('filter-category', 'category');
    bindFilter('filter-method', 'method');
    bindFilter('filter-nature', 'nature');
    bindFilter('filter-sort', 'sort');

    // Goal Form
    const goalForm = document.getElementById('goal-form');
    if (goalForm) {
      goalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveGoal();
      });
    }

    // Recurring Form
    const recForm = document.getElementById('recurring-form');
    if (recForm) {
      recForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveRecurring();
      });
    }

    // Custom Category Form
    const catForm = document.getElementById('custom-cat-form');
    if (catForm) {
      catForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveCustomCategory();
      });
    }

    // Close modals on backdrop click or Escape
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });
  },

  switchView(viewName) {
    this.state.activeView = viewName;
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === viewName);
    });

    const titles = {
      resumen: ['Resumen Financiero', 'Panorama general de tus ingresos, gastos y salud financiera'],
      movimientos: ['Historial de Movimientos', 'Filtra, busca, edita o audita cada transacción'],
      metas: ['Presupuestos y Metas', 'Controla límites por categoría y construye tu ahorro'],
      cuotas: ['Cuotas y Recurrentes', 'Seguimiento de tarjeta de crédito y pagos frecuentes'],
      ajustes: ['Personalización y Respaldo', 'Colores, moneda, categorías y copias de seguridad']
    };
    const [h, sub] = titles[viewName] || titles.resumen;
    document.getElementById('page-heading').textContent = h;
    document.getElementById('page-subheading').textContent = sub;

    this.renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  getPeriodRecords() {
    const now = new Date();
    return Store.records.filter(item => {
      const d = new Date(item.date);
      if (this.state.period === 'week') {
        const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        return d >= weekAgo && d <= now;
      }
      if (this.state.period === 'month') {
        const [y, m] = this.state.selectedMonth.split('-').map(Number);
        return d.getFullYear() === y && (d.getMonth() + 1) === m;
      }
      return true;
    });
  },

  getPreviousMonthTotals() {
    const [y, m] = this.state.selectedMonth.split('-').map(Number);
    const prev = new Date(y, m - 2, 1);
    const py = prev.getFullYear();
    const pm = prev.getMonth() + 1;
    let expense = 0;
    let income = 0;
    Store.records.forEach(r => {
      const d = new Date(r.date);
      if (d.getFullYear() === py && (d.getMonth() + 1) === pm) {
        if (r.type === 'gasto') expense += r.amount;
        else income += r.amount;
      }
    });
    return { expense, income };
  },

  renderAll() {
    this.renderResumen();
    this.renderMovimientos();
    this.renderMetas();
    this.renderCuotas();
    this.renderAjustes();
  },

  /* ==================== RESUMEN ==================== */
  renderResumen() {
    const filtered = this.getPeriodRecords();
    const expenses = filtered.filter(r => r.type === 'gasto');
    const incomes = filtered.filter(r => r.type === 'ingreso');

    const totalIncome = incomes.reduce((acc, r) => acc + r.amount, 0);
    const totalExpense = expenses.reduce((acc, r) => acc + r.amount, 0);
    const netBalance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.max(0, (netBalance / totalIncome) * 100) : 0;

    // Period label
    let periodLabel = 'Balance Histórico Total';
    if (this.state.period === 'week') {
      periodLabel = 'Balance · Últimos 7 días';
    } else if (this.state.period === 'month') {
      const [y, m] = this.state.selectedMonth.split('-').map(Number);
      const name = new Date(y, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
      periodLabel = `Balance · ${name.charAt(0).toUpperCase() + name.slice(1)}`;
    }

    document.getElementById('hero-period-label').textContent = periodLabel;
    document.getElementById('hero-net').textContent = Store.formatMoney(netBalance, true, netBalance < 0);
    document.getElementById('hero-income').textContent = Store.formatMoney(totalIncome, true, false);
    document.getElementById('hero-expense').textContent = Store.formatMoney(totalExpense, true, true);
    document.getElementById('hero-savings').textContent = `${savingsRate.toFixed(0)}%`;

    // Daily average & projection
    const now = new Date();
    const [selY, selM] = this.state.selectedMonth.split('-').map(Number);
    const isCurrentMonth = selY === now.getFullYear() && selM === (now.getMonth() + 1);
    const daysInMonth = new Date(selY, selM, 0).getDate();
    const daysElapsed = this.state.period === 'week' ? 7 : (isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth);
    const dailyAvg = totalExpense / daysElapsed;
    document.getElementById('hero-daily').textContent = Store.formatMoney(dailyAvg);

    // Delta vs previous month
    const deltaEl = document.getElementById('hero-delta');
    if (this.state.period === 'month') {
      const prev = this.getPreviousMonthTotals();
      if (prev.expense > 0) {
        const diffPct = ((totalExpense - prev.expense) / prev.expense) * 100;
        const arrow = diffPct > 0 ? '↑' : '↓';
        deltaEl.textContent = `${arrow} ${Math.abs(diffPct).toFixed(0)}% gastos vs mes anterior`;
        deltaEl.style.display = 'inline-flex';
      } else {
        deltaEl.textContent = 'Primer mes registrado';
        deltaEl.style.display = 'inline-flex';
      }
    } else {
      deltaEl.style.display = 'none';
    }

    // Budget progress bar in hero
    const budget = Store.budgets[this.state.selectedMonth];
    const budgetBar = document.getElementById('hero-budget-fill');
    const budgetLabel = document.getElementById('hero-budget-text');
    const budgetPctEl = document.getElementById('hero-budget-pct');

    if (this.state.period === 'month' && budget > 0) {
      const pct = (totalExpense / budget) * 100;
      budgetBar.style.width = `${Math.min(pct, 100)}%`;
      budgetBar.style.backgroundColor = pct < 70 ? '#34d399' : pct < 90 ? '#fbbf24' : '#fb7185';
      budgetLabel.textContent = `Presupuesto mensual: ${Store.formatMoney(totalExpense)} de ${Store.formatMoney(budget)}`;
      budgetPctEl.textContent = `${pct.toFixed(0)}%`;
    } else {
      budgetBar.style.width = '0%';
      budgetLabel.textContent = 'Sin presupuesto mensual asignado (configúralo en Metas)';
      budgetPctEl.textContent = '—';
    }

    // Smart Financial Insights
    const fixedSum = expenses.filter(e => e.nature === 'Fijo').reduce((a, b) => a + b.amount, 0);
    const varSum = totalExpense - fixedSum;
    const fixedPct = totalExpense > 0 ? Math.round((fixedSum / totalExpense) * 100) : 0;
    document.getElementById('insight-fixed-val').textContent = `${fixedPct}% Fijo · ${100 - fixedPct}% Var`;
    document.getElementById('insight-fixed-hint').textContent =
      totalExpense === 0
        ? 'Registra gastos para analizar tu estructura'
        : fixedPct <= 55 ? 'Equilibrio saludable (meta ≤ 50% fijos)' : 'Alta carga fija; revisa suscripciones';

    const projected = dailyAvg * daysInMonth;
    document.getElementById('insight-proj-val').textContent = Store.formatMoney(projected);
    document.getElementById('insight-proj-hint').textContent =
      budget > 0
        ? (projected > budget ? `Superaría tu límite por ${Store.formatMoney(projected - budget)}` : `Dentro de tu límite mensual`)
        : `Basado en ${Store.formatMoney(dailyAvg)}/día`;

    // Category map for current chartType
    const activeItems = this.state.chartType === 'gasto' ? expenses : incomes;
    const catMap = {};
    activeItems.forEach(item => {
      catMap[item.category] = (catMap[item.category] || 0) + item.amount;
    });

    // Top expense category insight
    const expCatMap = {};
    expenses.forEach(e => expCatMap[e.category] = (expCatMap[e.category] || 0) + e.amount);
    const topExp = Object.entries(expCatMap).sort((a, b) => b[1] - a[1])[0];
    if (topExp) {
      const meta = Store.getCategoryMeta(topExp[0], 'gasto');
      const share = totalExpense > 0 ? ((topExp[1] / totalExpense) * 100).toFixed(0) : 0;
      document.getElementById('insight-top-val').textContent = `${meta.icon} ${topExp[0]}`;
      document.getElementById('insight-top-hint').textContent = `${Store.formatMoney(topExp[1])} (${share}% del total)`;
    } else {
      document.getElementById('insight-top-val').textContent = 'Sin datos';
      document.getElementById('insight-top-hint').textContent = 'Añade tu primer movimiento';
    }

    // Charts
    Charts.renderCashFlowChart('cashflow-chart', this.state.selectedMonth);
    Charts.renderCategoryChart('category-chart', catMap, this.state.chartType, (clickedCategory) => {
      this.filterByCategoryFromChart(clickedCategory, this.state.chartType);
    });

    // Category Breakdown Interactive List
    const breakdownEl = document.getElementById('resumen-category-breakdown');
    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const totalForType = this.state.chartType === 'gasto' ? totalExpense : totalIncome;

    if (entries.length === 0) {
      breakdownEl.innerHTML = `<div class="empty-state"><p>Sin ${this.state.chartType === 'gasto' ? 'gastos' : 'ingresos'} en este período.</p></div>`;
    } else {
      breakdownEl.innerHTML = entries.map(([cat, sum]) => {
        const meta = Store.getCategoryMeta(cat, this.state.chartType);
        const pct = totalForType > 0 ? ((sum / totalForType) * 100).toFixed(1) : 0;
        return `
          <div class="cat-row" onclick="App.filterByCategoryFromChart('${this.escapeHtml(cat)}', '${this.state.chartType}')" title="Clic para ver movimientos de ${this.escapeHtml(cat)}">
            <div class="cat-row-top">
              <span class="cat-name-wrap">
                <span class="cat-dot" style="background:${meta.color}"></span>
                <span>${meta.icon} ${this.escapeHtml(cat)}</span>
              </span>
              <span class="mono" style="font-weight:700;">${Store.formatMoney(sum)} <span style="color:var(--text-muted); font-size:0.76rem;">(${pct}%)</span></span>
            </div>
            <div class="progress-track progress-track-light" style="height:5px;">
              <div class="progress-fill" style="width:${pct}%; background:${meta.color};"></div>
            </div>
          </div>`;
      }).join('');
    }

    // Payment Methods Breakdown
    const wallets = {
      'Efectivo': { icon: '💵', total: 0, count: 0 },
      'Transferencia / Débito': { icon: '📱', total: 0, count: 0 },
      'Crédito': { icon: '💳', total: 0, count: 0 }
    };
    expenses.forEach(e => {
      const m = e.method || 'Efectivo';
      if (!wallets[m]) wallets[m] = { icon: '🏦', total: 0, count: 0 };
      wallets[m].total += e.amount;
      wallets[m].count += 1;
    });

    document.getElementById('wallets-grid').innerHTML = Object.entries(wallets).map(([name, info]) => `
      <div class="wallet-item">
        <div class="wallet-name">${info.icon} ${name}</div>
        <div class="wallet-amount mono">${Store.formatMoney(info.total)}</div>
        <div class="wallet-count">${info.count} movimiento${info.count === 1 ? '' : 's'}</div>
      </div>
    `).join('');

    // Recent Transactions (top 5)
    const recentEl = document.getElementById('resumen-recent-list');
    const recent = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    if (recent.length === 0) {
      recentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <p>Aún no tienes movimientos en este período.</p>
          <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
            <button class="btn btn-accent btn-sm" onclick="App.openTxModal()">+ Nuevo movimiento</button>
            <button class="btn btn-outline btn-sm" onclick="App.loadDemo()">✨ Cargar datos demo</button>
          </div>
        </div>`;
    } else {
      recentEl.innerHTML = recent.map(tx => this.renderTxItemHtml(tx)).join('');
    }
  },

  setChartType(type) {
    this.state.chartType = type;
    document.getElementById('chart-toggle-gasto').classList.toggle('active', type === 'gasto');
    document.getElementById('chart-toggle-ingreso').classList.toggle('active', type === 'ingreso');
    this.renderResumen();
  },

  filterByCategoryFromChart(category, type) {
    this.state.filters.category = category;
    this.state.filters.type = type;
    const catEl = document.getElementById('filter-category');
    const typeEl = document.getElementById('filter-type');
    if (typeEl) typeEl.value = type;
    this.populateFilterCategories();
    if (catEl) catEl.value = category;
    this.switchView('movimientos');
  },

  /* ==================== MOVIMIENTOS ==================== */
  populateFilterCategories() {
    const sel = document.getElementById('filter-category');
    if (!sel) return;
    const prev = this.state.filters.category;
    const allCats = [...new Set([
      ...Store.getCategories('gasto').map(c => c.name),
      ...Store.getCategories('ingreso').map(c => c.name)
    ])];
    sel.innerHTML = `<option value="all">Todas las categorías</option>` +
      allCats.map(c => `<option value="${this.escapeHtml(c)}">${this.escapeHtml(c)}</option>`).join('');
    sel.value = allCats.includes(prev) ? prev : 'all';
  },

  renderMovimientos() {
    this.populateFilterCategories();
    const { query, type, category, method, nature, sort } = this.state.filters;
    const q = query.trim().toLowerCase();

    let list = this.getPeriodRecords().filter(item => {
      if (type !== 'all' && item.type !== type) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (method !== 'all' && (item.method || '') !== method) return false;
      if (nature !== 'all' && (item.nature || '') !== nature) return false;
      if (q) {
        const hay = `${item.desc} ${item.category} ${item.method || ''} ${item.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort
    list.sort((a, b) => {
      if (sort === 'oldest') return new Date(a.date) - new Date(b.date);
      if (sort === 'highest') return b.amount - a.amount;
      if (sort === 'lowest') return a.amount - b.amount;
      return new Date(b.date) - new Date(a.date);
    });

    // Active filter banner
    const banner = document.getElementById('active-filter-banner');
    const hasFilters = type !== 'all' || category !== 'all' || method !== 'all' || nature !== 'all' || q !== '';
    if (hasFilters) {
      banner.style.display = 'flex';
      document.getElementById('active-filter-text').textContent =
        `Mostrando ${list.length} resultado${list.length === 1 ? '' : 's'} con filtros activos`;
    } else {
      banner.style.display = 'none';
    }

    document.getElementById('movimientos-count').textContent = `${list.length} movimiento${list.length === 1 ? '' : 's'}`;

    const container = document.getElementById('movimientos-list');
    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔎</div>
          <p>No se encontraron movimientos con los filtros actuales.</p>
          ${hasFilters ? '<button class="btn btn-outline btn-sm" onclick="App.clearFilters()">Limpiar filtros</button>' : ''}
        </div>`;
      return;
    }

    // Group by Day when sorted by date, otherwise flat list
    if (sort === 'newest' || sort === 'oldest') {
      const groups = {};
      list.forEach(item => {
        const d = new Date(item.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(item);
      });

      container.innerHTML = Object.entries(groups).map(([dayKey, items]) => {
        const [y, m, d] = dayKey.split('-').map(Number);
        const dateLabel = new Date(y, m - 1, d).toLocaleDateString('es-CO', {
          weekday: 'short', day: 'numeric', month: 'short'
        });
        const dayNet = items.reduce((acc, it) => acc + (it.type === 'ingreso' ? it.amount : -it.amount), 0);
        return `
          <div class="tx-day-group">
            <div class="tx-day-header">
              <span>${dateLabel}</span>
              <span class="mono">${Store.formatMoney(dayNet, true, dayNet < 0)}</span>
            </div>
            ${items.map(tx => this.renderTxItemHtml(tx)).join('')}
          </div>`;
      }).join('');
    } else {
      container.innerHTML = list.map(tx => this.renderTxItemHtml(tx)).join('');
    }
  },

  clearFilters() {
    this.state.filters = { query: '', type: 'all', category: 'all', method: 'all', nature: 'all', sort: 'newest' };
    ['filter-search', 'filter-type', 'filter-category', 'filter-method', 'filter-nature', 'filter-sort'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = id === 'filter-search' ? '' : (id === 'filter-sort' ? 'newest' : 'all');
    });
    this.renderMovimientos();
  },

  renderTxItemHtml(tx) {
    const isExp = tx.type === 'gasto';
    const meta = Store.getCategoryMeta(tx.category, tx.type);
    const d = new Date(tx.date);
    const timeStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    return `
      <div class="tx-item">
        <div class="tx-left">
          <div class="tx-icon" style="background:${meta.color}20; color:${meta.color};">${meta.icon}</div>
          <div class="tx-info">
            <div class="tx-desc">${this.escapeHtml(tx.desc)}</div>
            <div class="tx-meta">
              <span class="tag">${this.escapeHtml(tx.category)}</span>
              ${isExp && tx.method ? `<span class="tag">${this.escapeHtml(tx.method)}</span>` : ''}
              ${isExp && tx.nature === 'Fijo' ? `<span class="tag tag-fixed">Fijo</span>` : ''}
              ${isExp && tx.installments > 1 ? `<span class="tag tag-credit">${tx.installments} cuotas</span>` : ''}
              <span style="font-size:0.72rem; color:var(--text-muted);">${timeStr}</span>
            </div>
          </div>
        </div>
        <div class="tx-right">
          <span class="tx-amount mono ${isExp ? 'expense' : 'income'}">${Store.formatMoney(tx.amount, true, isExp)}</span>
          <div class="tx-actions">
            <button class="btn-micro" onclick="App.openTxModal(${tx.id})" title="Editar">✎</button>
            <button class="btn-micro danger" onclick="App.deleteTransaction(${tx.id})" title="Eliminar">✕</button>
          </div>
        </div>
      </div>`;
  },

  /* ==================== TRANSACTION MODAL (ADD / EDIT) ==================== */
  openTxModal(editId = null) {
    this.state.editingTxId = editId;
    const modal = document.getElementById('tx-modal');
    const titleEl = document.getElementById('tx-modal-title');
    const form = document.getElementById('tx-form');
    form.reset();

    // Render currency-aware quick amount chips
    const cfg = CURRENCY_CONFIG[Store.settings.currency] || CURRENCY_CONFIG.COP;
    document.getElementById('quick-amounts-wrap').innerHTML = cfg.quickAmounts.map(amt => `
      <button type="button" class="quick-chip mono" onclick="App.addQuickAmount(${amt})">+${amt.toLocaleString(cfg.locale)}</button>
    `).join('');

    if (editId) {
      const tx = Store.records.find(r => r.id === editId);
      if (!tx) return;
      titleEl.textContent = 'Editar Movimiento';
      this.setTxTypeMode(tx.type);
      document.getElementById('tx-amount').value = tx.amount;
      document.getElementById('tx-category').value = tx.category;
      document.getElementById('tx-desc').value = tx.desc;
      document.getElementById('tx-date').value = new Date(tx.date).toISOString().slice(0, 10);
      if (tx.type === 'gasto') {
        document.getElementById('tx-method').value = tx.method || 'Efectivo';
        document.getElementById('tx-nature').value = tx.nature || 'Variable';
        document.getElementById('tx-installments').value = tx.installments || 1;
      }
    } else {
      titleEl.textContent = 'Nuevo Movimiento';
      this.setTxTypeMode('gasto');
      document.getElementById('tx-date').value = new Date().toISOString().slice(0, 10);
    }

    this.updateInstallmentPreview();
    modal.classList.add('open');
    setTimeout(() => document.getElementById('tx-amount').focus(), 80);
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  },

  addQuickAmount(val) {
    const input = document.getElementById('tx-amount');
    const current = parseFloat(input.value) || 0;
    input.value = current + val;
    this.updateInstallmentPreview();
  },

  setTxTypeMode(type) {
    this.state.txTypeMode = type;
    document.getElementById('modal-tab-gasto').className = type === 'gasto' ? 'active-expense' : '';
    document.getElementById('modal-tab-ingreso').className = type === 'ingreso' ? 'active-income' : '';
    document.getElementById('tx-expense-fields').style.display = type === 'gasto' ? 'block' : 'none';

    const submitBtn = document.getElementById('tx-submit-btn');
    submitBtn.textContent = this.state.editingTxId
      ? 'Actualizar Movimiento'
      : (type === 'gasto' ? 'Guardar Gasto' : 'Guardar Ingreso');

    const cats = Store.getCategories(type);
    document.getElementById('tx-category').innerHTML = cats.map(c =>
      `<option value="${this.escapeHtml(c.name)}">${c.icon} ${this.escapeHtml(c.name)}</option>`
    ).join('');
    this.updateInstallmentPreview();
  },

  updateInstallmentPreview() {
    const method = document.getElementById('tx-method').value;
    const wrap = document.getElementById('tx-installments-wrap');
    const preview = document.getElementById('tx-installment-preview');
    const isCredit = this.state.txTypeMode === 'gasto' && method === 'Crédito';
    wrap.style.display = isCredit ? 'block' : 'none';

    if (isCredit) {
      const amount = parseFloat(document.getElementById('tx-amount').value) || 0;
      const cuotas = parseInt(document.getElementById('tx-installments').value, 10) || 1;
      preview.textContent = cuotas > 1 && amount > 0
        ? `Cuota mensual estimada: ${Store.formatMoney(amount / cuotas)} / mes`
        : 'Pago a 1 cuota (sin diferir)';
    }
  },

  saveTransaction() {
    const amount = parseFloat(document.getElementById('tx-amount').value);
    if (!amount || amount <= 0) return;

    const category = document.getElementById('tx-category').value;
    const desc = document.getElementById('tx-desc').value.trim() || category;
    const dateVal = document.getElementById('tx-date').value;
    const now = new Date();
    const dateObj = dateVal
      ? new Date(`${dateVal}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`)
      : now;

    const payload = {
      id: this.state.editingTxId || Date.now(),
      type: this.state.txTypeMode,
      amount,
      category,
      desc,
      date: dateObj.toISOString()
    };

    if (this.state.txTypeMode === 'gasto') {
      payload.method = document.getElementById('tx-method').value;
      payload.nature = document.getElementById('tx-nature').value;
      payload.installments = payload.method === 'Crédito'
        ? parseInt(document.getElementById('tx-installments').value, 10) || 1
        : 1;
    }

    if (this.state.editingTxId) {
      const idx = Store.records.findIndex(r => r.id === this.state.editingTxId);
      if (idx !== -1) Store.records[idx] = payload;
      this.showToast('Movimiento actualizado');
    } else {
      Store.records.push(payload);
      this.showToast(payload.type === 'gasto' ? 'Gasto registrado' : 'Ingreso registrado');
    }

    Store.saveAll();
    if (navigator.vibrate) navigator.vibrate(30);
    this.closeModal('tx-modal');
    this.renderAll();
  },

  deleteTransaction(id) {
    const idx = Store.records.findIndex(r => r.id === id);
    if (idx === -1) return;
    const [removed] = Store.records.splice(idx, 1);
    this.state.lastDeletedTx = removed;
    Store.saveAll();
    this.renderAll();
    this.showToast(`Eliminado: ${removed.desc}`, () => {
      if (this.state.lastDeletedTx) {
        Store.records.push(this.state.lastDeletedTx);
        this.state.lastDeletedTx = null;
        Store.saveAll();
        this.renderAll();
      }
    }, 'Deshacer');
  },

  /* ==================== PRESUPUESTOS Y METAS ==================== */
  renderMetas() {
    // Overall monthly budget input
    const monthInput = document.getElementById('overall-budget-input');
    if (monthInput) {
      monthInput.value = Store.budgets[this.state.selectedMonth] || '';
    }

    // Per-category spending for selected month
    const [selY, selM] = this.state.selectedMonth.split('-').map(Number);
    const spentByCat = {};
    Store.records.forEach(r => {
      if (r.type !== 'gasto') return;
      const d = new Date(r.date);
      if (d.getFullYear() === selY && (d.getMonth() + 1) === selM) {
        spentByCat[r.category] = (spentByCat[r.category] || 0) + r.amount;
      }
    });

    const expCats = Store.getCategories('gasto');
    document.getElementById('category-budgets-grid').innerHTML = expCats.map(cat => {
      const limit = Store.categoryBudgets[cat.name] || 0;
      const spent = spentByCat[cat.name] || 0;
      const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
      const statusColor = !limit ? 'var(--border-strong)' : (spent > limit ? 'var(--expense)' : pct >= 80 ? 'var(--warning)' : 'var(--income)');
      return `
        <div class="budget-cat-card">
          <div class="budget-cat-top">
            <span style="font-weight:700; font-size:0.88rem;">${cat.icon} ${this.escapeHtml(cat.name)}</span>
            <input type="number" class="form-control mono" style="width:125px; padding:5px 8px; font-size:0.8rem;"
              placeholder="Sin límite" value="${limit || ''}"
              onchange="App.updateCategoryBudget('${this.escapeHtml(cat.name)}', this.value)">
          </div>
          <div class="progress-track progress-track-light" style="height:6px;">
            <div class="progress-fill" style="width:${pct}%; background:${statusColor};"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-muted);">
            <span>Gastado: <strong class="mono" style="color:var(--text);">${Store.formatMoney(spent)}</strong></span>
            <span>${limit > 0 ? `${Math.round((spent / limit) * 100)}% del límite` : 'Sin tope'}</span>
          </div>
        </div>`;
    }).join('');

    // Savings Goals
    const goalsEl = document.getElementById('goals-grid');
    if (Store.goals.length === 0) {
      goalsEl.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">🎯</div>
          <p>Crea tu primera meta de ahorro (Fondo de emergencia, viaje, equipo...).</p>
        </div>`;
    } else {
      goalsEl.innerHTML = Store.goals.map(g => {
        const pct = g.target > 0 ? Math.min((g.saved / g.target) * 100, 100) : 0;
        const remaining = Math.max(0, g.target - g.saved);
        return `
          <div class="goal-card">
            <div class="goal-header">
              <div class="goal-title"><span>${g.icon || '🎯'}</span> <span>${this.escapeHtml(g.name)}</span></div>
              <button class="btn-micro danger" onclick="App.deleteGoal(${g.id})" title="Eliminar meta">✕</button>
            </div>
            <div class="progress-track progress-track-light" style="height:9px;">
              <div class="progress-fill" style="width:${pct}%; background:${g.color || 'var(--accent)'};"></div>
            </div>
            <div class="goal-amounts mono">
              <span><strong>${Store.formatMoney(g.saved)}</strong> / ${Store.formatMoney(g.target)}</span>
              <span style="font-weight:700; color:var(--accent);">${pct.toFixed(0)}%</span>
            </div>
            <div style="font-size:0.75rem; color:var(--text-muted);">
              ${remaining > 0 ? `Te faltan ${Store.formatMoney(remaining)}` : '¡Meta alcanzada! 🎉'}
            </div>
            <div class="goal-actions">
              <button class="btn btn-accent btn-sm" style="flex:1;" onclick="App.contributeGoal(${g.id})">+ Abonar</button>
            </div>
          </div>`;
      }).join('');
    }
  },

  updateOverallBudget(val) {
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) Store.budgets[this.state.selectedMonth] = num;
    else delete Store.budgets[this.state.selectedMonth];
    Store.saveAll();
    this.renderResumen();
    this.showToast('Presupuesto mensual actualizado');
  },

  updateCategoryBudget(category, val) {
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) Store.categoryBudgets[category] = num;
    else delete Store.categoryBudgets[category];
    Store.saveAll();
    this.renderMetas();
  },

  openGoalModal() {
    document.getElementById('goal-form').reset();
    document.getElementById('goal-modal').classList.add('open');
  },

  saveGoal() {
    const name = document.getElementById('goal-name').value.trim();
    const target = parseFloat(document.getElementById('goal-target').value);
    const saved = parseFloat(document.getElementById('goal-saved').value) || 0;
    const icon = document.getElementById('goal-icon').value || '🎯';
    if (!name || !target || target <= 0) return;

    Store.goals.push({ id: Date.now(), name, target, saved, icon, color: 'var(--accent)' });
    Store.saveAll();
    this.closeModal('goal-modal');
    this.renderMetas();
    this.showToast(`Meta "${name}" creada`);
  },

  contributeGoal(id) {
    const goal = Store.goals.find(g => g.id === id);
    if (!goal) return;
    const raw = prompt(`¿Cuánto deseas abonar a "${goal.name}"?`);
    const amt = parseFloat(raw);
    if (isNaN(amt) || amt <= 0) return;
    goal.saved += amt;
    Store.saveAll();
    this.renderMetas();
    this.showToast(`Abonaste ${Store.formatMoney(amt)} a ${goal.name}`);
  },

  deleteGoal(id) {
    Store.goals = Store.goals.filter(g => g.id !== id);
    Store.saveAll();
    this.renderMetas();
    this.showToast('Meta eliminada');
  },

  /* ==================== CUOTAS Y RECURRENTES ==================== */
  renderCuotas() {
    const now = new Date();
    const creditTxs = Store.records.filter(r => r.type === 'gasto' && r.method === 'Crédito' && (r.installments || 1) > 1);

    let totalMonthlyQuota = 0;
    let totalRemainingDebt = 0;

    const installmentsHtml = creditTxs.map(tx => {
      const start = new Date(tx.date);
      const monthsPassed = Math.max(1, (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1);
      const totalC = Number(tx.installments) || 1;
      const paidC = Math.min(monthsPassed, totalC);
      const remainingC = Math.max(0, totalC - paidC);
      const monthly = tx.amount / totalC;
      const remainingAmt = remainingC * monthly;
      if (remainingC > 0) {
        totalMonthlyQuota += monthly;
        totalRemainingDebt += remainingAmt;
      }
      const pct = (paidC / totalC) * 100;
      const meta = Store.getCategoryMeta(tx.category, 'gasto');

      return `
        <div class="recurring-item" style="flex-direction:column; align-items:stretch; gap:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-weight:700; font-size:0.92rem;">${meta.icon} ${this.escapeHtml(tx.desc)}</div>
              <div style="font-size:0.76rem; color:var(--text-muted);">
                Total: ${Store.formatMoney(tx.amount)} · Cuota ${paidC} de ${totalC}
              </div>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-weight:800; color:var(--expense);">${Store.formatMoney(monthly)}/mes</div>
              <span class="status-pill ${remainingC === 0 ? 'done' : 'pending'}">
                ${remainingC === 0 ? 'Pagado' : `${remainingC} restantes`}
              </span>
            </div>
          </div>
          <div class="progress-track progress-track-light" style="height:6px;">
            <div class="progress-fill" style="width:${pct}%; background:var(--warning);"></div>
          </div>
        </div>`;
    }).join('');

    document.getElementById('credit-monthly-total').textContent = Store.formatMoney(totalMonthlyQuota);
    document.getElementById('credit-remaining-total').textContent = Store.formatMoney(totalRemainingDebt);
    document.getElementById('installments-list').innerHTML = creditTxs.length > 0
      ? installmentsHtml
      : `<div class="empty-state"><div class="empty-state-icon">💳</div><p>No tienes compras diferidas a cuotas con tarjeta de crédito.</p></div>`;

    // Recurring Templates
    const [selY, selM] = this.state.selectedMonth.split('-').map(Number);
    const monthTxs = Store.records.filter(r => {
      const d = new Date(r.date);
      return d.getFullYear() === selY && (d.getMonth() + 1) === selM;
    });

    const recEl = document.getElementById('recurring-list');
    if (Store.recurring.length === 0) {
      recEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🔁</div><p>Guarda gastos o ingresos fijos (arriendo, internet, salario) para registrarlos en 1 clic.</p></div>`;
    } else {
      recEl.innerHTML = Store.recurring.map(rec => {
        const meta = Store.getCategoryMeta(rec.category, rec.type);
        const alreadyLogged = monthTxs.some(t => t.desc.toLowerCase() === rec.desc.toLowerCase() && t.type === rec.type);
        const isExp = rec.type === 'gasto';
        return `
          <div class="recurring-item">
            <div>
              <div style="font-weight:700; font-size:0.92rem;">${meta.icon} ${this.escapeHtml(rec.desc)}</div>
              <div style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">
                ${this.escapeHtml(rec.category)} · Día ${rec.day || 1} de cada mes
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
              <span class="mono" style="font-weight:800; color:${isExp ? 'var(--expense)' : 'var(--income)'};">
                ${Store.formatMoney(rec.amount, true, isExp)}
              </span>
              ${alreadyLogged
                ? `<span class="status-pill done">✓ Registrado</span>`
                : `<button class="btn btn-accent btn-sm" onclick="App.applyRecurring(${rec.id})">Registrar</button>`}
              <button class="btn-micro danger" onclick="App.deleteRecurring(${rec.id})" title="Eliminar plantilla">✕</button>
            </div>
          </div>`;
      }).join('');
    }
  },

  openRecurringModal() {
    document.getElementById('recurring-form').reset();
    this.updateRecurringCategories();
    document.getElementById('recurring-modal').classList.add('open');
  },

  updateRecurringCategories() {
    const type = document.getElementById('rec-type').value;
    const cats = Store.getCategories(type);
    document.getElementById('rec-category').innerHTML = cats.map(c =>
      `<option value="${this.escapeHtml(c.name)}">${c.icon} ${this.escapeHtml(c.name)}</option>`
    ).join('');
  },

  saveRecurring() {
    const type = document.getElementById('rec-type').value;
    const desc = document.getElementById('rec-desc').value.trim();
    const amount = parseFloat(document.getElementById('rec-amount').value);
    const category = document.getElementById('rec-category').value;
    const day = parseInt(document.getElementById('rec-day').value, 10) || 1;
    if (!desc || !amount || amount <= 0) return;

    Store.recurring.push({
      id: Date.now(),
      type,
      desc,
      amount,
      category,
      method: type === 'gasto' ? 'Transferencia / Débito' : undefined,
      nature: type === 'gasto' ? 'Fijo' : undefined,
      day
    });
    Store.saveAll();
    this.closeModal('recurring-modal');
    this.renderCuotas();
    this.showToast('Plantilla recurrente guardada');
  },

  applyRecurring(id) {
    const rec = Store.recurring.find(r => r.id === id);
    if (!rec) return;
    const [y, m] = this.state.selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1, Math.min(rec.day || 1, 28), 10, 0);

    Store.records.push({
      id: Date.now(),
      type: rec.type,
      amount: rec.amount,
      category: rec.category,
      desc: rec.desc,
      method: rec.method,
      nature: rec.nature,
      installments: 1,
      date: d.toISOString()
    });
    Store.saveAll();
    this.renderAll();
    this.showToast(`Registrado: ${rec.desc}`);
  },

  deleteRecurring(id) {
    Store.recurring = Store.recurring.filter(r => r.id !== id);
    Store.saveAll();
    this.renderCuotas();
    this.showToast('Plantilla eliminada');
  },

  /* ==================== AJUSTES Y RESPALDO ==================== */
  renderAjustes() {
    document.querySelectorAll('[data-theme-opt]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.themeOpt === Store.settings.theme);
    });
    document.querySelectorAll('[data-accent-opt]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.accentOpt === Store.settings.accent);
    });
    const curSel = document.getElementById('currency-select');
    if (curSel) curSel.value = Store.settings.currency;
  },

  saveCustomCategory() {
    const name = document.getElementById('custom-cat-name').value.trim();
    const type = document.getElementById('custom-cat-type').value;
    const icon = document.getElementById('custom-cat-icon').value.trim() || '🏷️';
    const color = document.getElementById('custom-cat-color').value || '#0d9488';
    if (!name) return;

    if (!Store.customCategories[type]) Store.customCategories[type] = [];
    Store.customCategories[type].push({ name, icon, color });
    Store.saveAll();
    document.getElementById('custom-cat-form').reset();
    this.renderAll();
    this.showToast(`Categoría "${name}" añadida`);
  },

  loadDemo() {
    Store.loadDemoData();
    this.state.selectedMonth = Store.getCurrentYearMonth();
    const monthPicker = document.getElementById('global-month');
    if (monthPicker) monthPicker.value = this.state.selectedMonth;
    this.renderAll();
    this.showToast('Datos de demostración cargados');
  },

  clearAllData() {
    if (!confirm('¿Seguro que deseas borrar todos tus movimientos, presupuestos y metas?')) return;
    Store.records = [];
    Store.budgets = {};
    Store.categoryBudgets = {};
    Store.goals = [];
    Store.recurring = [];
    Store.saveAll();
    this.renderAll();
    this.showToast('Todos los datos fueron borrados');
  },

  exportCSV() {
    if (Store.records.length === 0) return this.showToast('No hay datos para exportar');
    let csv = '\uFEFFID;Tipo;Fecha;Hora;Categoria;Descripcion;Metodo;Naturaleza;Cuotas;Monto\n';
    Store.records.forEach(e => {
      const d = new Date(e.date);
      const fecha = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      csv += `${e.id};${e.type};${fecha};${hora};"${e.category}";"${e.desc.replace(/"/g, '""')}";"${e.method || ''}";"${e.nature || ''}";"${e.installments || 1}";${e.amount}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, `control_financiero_${new Date().toISOString().slice(0, 10)}.csv`);
    this.showToast('Archivo CSV descargado');
  },

  exportJSON() {
    const payload = {
      expenses: Store.records,
      budgets: Store.budgets,
      categoryBudgets: Store.categoryBudgets,
      goals: Store.goals,
      recurring: Store.recurring,
      customCategories: Store.customCategories,
      settings: Store.settings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    this.downloadBlob(blob, `backup_financiero_${new Date().toISOString().slice(0, 10)}.json`);
    this.showToast('Copia de seguridad descargada');
  },

  importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.expenses) {
          Store.records = parsed.expenses.map(r => ({ ...r, type: r.type || 'gasto', installments: Number(r.installments) || 1 }));
          Store.budgets = parsed.budgets || {};
          if (parsed.categoryBudgets) Store.categoryBudgets = parsed.categoryBudgets;
          if (parsed.goals) Store.goals = parsed.goals;
          if (parsed.recurring) Store.recurring = parsed.recurring;
          if (parsed.customCategories) Store.customCategories = parsed.customCategories;
          if (parsed.settings) Store.settings = { ...Store.settings, ...parsed.settings };
        } else if (Array.isArray(parsed)) {
          Store.records = parsed.map(r => ({ ...r, type: r.type || 'gasto', installments: Number(r.installments) || 1 }));
        } else {
          throw new Error('Formato inválido');
        }
        Store.saveAll();
        this.applyAppearance();
        this.renderAll();
        this.showToast('Copia de seguridad restaurada');
      } catch {
        this.showToast('Error: El archivo JSON no es válido');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  },

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  showToast(message, actionFn = null, actionLabel = '') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${this.escapeHtml(message)}</span>`;
    if (actionFn && actionLabel) {
      const btn = document.createElement('button');
      btn.textContent = actionLabel;
      btn.onclick = () => {
        actionFn();
        toast.remove();
      };
      toast.appendChild(btn);
    }
    container.appendChild(toast);
    setTimeout(() => toast.remove(), actionFn ? 5000 : 3000);
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
