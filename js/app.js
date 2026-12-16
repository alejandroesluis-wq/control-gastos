/* =========================================================
   App — Condensed Interactive Controller + Bank Cubitos Menu
   ========================================================= */

const App = {
  state: {
    view: 'inicio',
    period: 'month',
    selectedMonth: Store.getCurrentYearMonth(),
    formType: 'gasto',
    selectedMethod: 'Nequi',
    bankDrawerOpen: false,
    extraOpen: false,
    searchQuery: '',
    activeFilter: null, // { kind: 'category' | 'method', value: string }
    editingId: null,
    editMethod: 'Nequi',
    lastDeleted: null,
    lastNetBalance: 0
  },

  init() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    this.applyAppearance();
    const monthEl = document.getElementById('global-month');
    if (monthEl) monthEl.value = this.state.selectedMonth;

    this.renderBankDrawer('bank-drawer-grid', false);
    this.setFormType('gasto');
    this.updateBankTrigger();
    this.bindEvents();
    this.renderAll();
  },

  applyAppearance() {
    const theme = Store.settings.theme || 'dark';
    const palette = Store.settings.palette || 'aurora';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-palette', palette);

    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  },

  toggleTheme() {
    Store.settings.theme = Store.settings.theme === 'dark' ? 'light' : 'dark';
    Store.saveAll();
    this.applyAppearance();
    this.renderAll();
    this.haptic(15);
  },

  setPalette(palette) {
    Store.settings.palette = palette;
    Store.saveAll();
    this.applyAppearance();
    this.renderAjustes();
    this.renderAnalisis();
    this.haptic(15);
  },

  haptic(ms = 18) {
    if (navigator.vibrate) navigator.vibrate(ms);
  },

  bindEvents() {
    // Bottom nav
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => this.switchView(btn.dataset.nav));
    });

    // Global month picker
    document.getElementById('global-month').addEventListener('change', (e) => {
      if (e.target.value) {
        this.state.selectedMonth = e.target.value;
        this.renderAll();
      }
    });

    // Period pills in Analisis
    document.querySelectorAll('[data-period]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.state.period = btn.dataset.period;
        document.querySelectorAll('[data-period]').forEach(b => b.classList.toggle('active', b === btn));
        this.haptic(12);
        this.renderAll();
      });
    });

    // Quick form submit
    document.getElementById('quick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveQuickTx(e.submitter);
    });

    // Live installment preview
    ['q-amount', 'q-installments'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => this.updateInstallmentPreview());
      if (el) el.addEventListener('change', () => this.updateInstallmentPreview());
    });

    // Search input
    document.getElementById('search-input').addEventListener('input', (e) => {
      this.state.searchQuery = e.target.value;
      this.renderMovementsList();
    });

    // Edit modal form
    document.getElementById('edit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveEditedTx();
    });

    // Close modal on backdrop tap
    document.getElementById('edit-modal').addEventListener('click', (e) => {
      if (e.target.id === 'edit-modal') this.closeEditModal();
    });
  },

  switchView(viewName) {
    this.state.view = viewName;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === viewName));
    const body = document.getElementById('app-body');
    if (body) body.scrollTo({ top: 0, behavior: 'smooth' });
    this.haptic(12);
    this.renderAll();
  },

  /* ==================== BANK CUBITOS DRAWER ==================== */
  renderBankDrawer(containerId, isEditModal) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const cuentas = PAYMENT_METHODS.filter(m => m.group === 'cuentas');
    const credito = PAYMENT_METHODS.filter(m => m.group === 'credito');
    const current = isEditModal ? this.state.editMethod : this.state.selectedMethod;

    const renderCube = (m, idx) => `
      <button type="button"
        class="bank-cube ${current === m.id ? 'selected' : ''}"
        style="--bank-color:${m.color}; animation-delay:${idx * 26}ms;"
        onclick="${isEditModal ? `App.selectEditMethod('${m.id}')` : `App.selectMethod('${m.id}')`}">
        ${m.isCredit ? '<span class="bank-credit-chip">TC</span>' : ''}
        <div class="bank-cube-icon">${m.logo}</div>
        <span class="bank-cube-label">${m.label.replace('TC ', '')}</span>
      </button>`;

    container.innerHTML = `
      <div class="bank-group-label">Cuentas y Efectivo</div>
      <div class="bank-grid">
        ${cuentas.map((m, i) => renderCube(m, i)).join('')}
      </div>
      <div class="bank-group-label" style="margin-top:10px;">Tarjetas de Crédito</div>
      <div class="bank-grid">
        ${credito.map((m, i) => renderCube(m, i + cuentas.length)).join('')}
      </div>`;
  },

  toggleBankDrawer() {
    this.state.bankDrawerOpen = !this.state.bankDrawerOpen;
    document.getElementById('bank-trigger').classList.toggle('open', this.state.bankDrawerOpen);
    document.getElementById('bank-drawer').classList.toggle('open', this.state.bankDrawerOpen);
    if (this.state.bankDrawerOpen) {
      this.renderBankDrawer('bank-drawer-grid', false);
    }
    this.haptic(14);
  },

  selectMethod(methodId) {
    this.state.selectedMethod = methodId;
    this.state.bankDrawerOpen = false;
    document.getElementById('bank-trigger').classList.remove('open');
    document.getElementById('bank-drawer').classList.remove('open');
    this.updateBankTrigger();
    this.updateInstallmentPreview();
    this.haptic(20);
  },

  updateBankTrigger() {
    const meta = Store.getPaymentMeta(this.state.selectedMethod);
    document.getElementById('bank-trigger-logo').innerHTML = meta.logo;
    document.getElementById('bank-trigger-name').textContent = meta.label;
    document.getElementById('bank-trigger-sub').textContent = meta.isCredit
      ? 'Tarjeta de Crédito · Toca para cambiar'
      : 'Cuenta / Efectivo · Toca para cambiar';
  },

  toggleExtraOptions() {
    this.state.extraOpen = !this.state.extraOpen;
    document.getElementById('extra-options-wrap').style.display = this.state.extraOpen ? 'grid' : 'none';
    document.getElementById('extra-toggle-btn').textContent = this.state.extraOpen
      ? '− Ocultar opciones'
      : '+ Fecha y Fijo/Variable';
  },

  setFormType(type) {
    this.state.formType = type;
    document.getElementById('tab-gasto').className = type === 'gasto' ? 'active-expense' : '';
    document.getElementById('tab-ingreso').className = type === 'ingreso' ? 'active-income' : '';

    const cats = type === 'gasto' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    document.getElementById('q-category').innerHTML = cats.map(c =>
      `<option value="${c.name}">${c.icon} ${c.name}</option>`
    ).join('');

    document.getElementById('q-submit-btn').textContent = type === 'gasto' ? 'Guardar Gasto' : 'Guardar Ingreso';
    document.getElementById('q-date').value = new Date().toISOString().slice(0, 10);
    this.updateInstallmentPreview();
    this.haptic(12);
  },

  addQuickChip(amt) {
    const input = document.getElementById('q-amount');
    input.value = (parseFloat(input.value) || 0) + amt;
    this.updateInstallmentPreview();
    this.haptic(10);
  },

  updateInstallmentPreview() {
    const meta = Store.getPaymentMeta(this.state.selectedMethod);
    const box = document.getElementById('installments-box');
    const show = this.state.formType === 'gasto' && meta.isCredit;
    box.style.display = show ? 'block' : 'none';

    if (show) {
      const amt = parseFloat(document.getElementById('q-amount').value) || 0;
      const cuotas = parseInt(document.getElementById('q-installments').value, 10) || 1;
      document.getElementById('installment-preview').textContent = cuotas > 1 && amt > 0
        ? `Cuota mensual: ${Store.formatMoney(amt / cuotas)} × ${cuotas} meses`
        : 'Pago a 1 cuota (sin diferir)';
    }
  },

  saveQuickTx(btnEl) {
    const amount = parseFloat(document.getElementById('q-amount').value);
    if (!amount || amount <= 0) return;

    const category = document.getElementById('q-category').value;
    const desc = document.getElementById('q-desc').value.trim() || category;
    const dateVal = document.getElementById('q-date').value;
    const now = new Date();
    const dateObj = dateVal
      ? new Date(`${dateVal}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`)
      : now;

    const meta = Store.getPaymentMeta(this.state.selectedMethod);
    const record = {
      id: Date.now(),
      type: this.state.formType,
      amount,
      category,
      desc,
      method: this.state.selectedMethod,
      date: dateObj.toISOString()
    };

    if (this.state.formType === 'gasto') {
      record.nature = document.getElementById('q-nature').value || 'Variable';
      record.installments = meta.isCredit ? (parseInt(document.getElementById('q-installments').value, 10) || 1) : 1;
    }

    Store.records.push(record);
    Store.saveAll();

    document.getElementById('q-amount').value = '';
    document.getElementById('q-desc').value = '';
    document.getElementById('q-installments').value = '1';
    this.updateInstallmentPreview();

    this.haptic(28);
    if (btnEl) this.spawnSparkles(btnEl);
    this.showToast(record.type === 'gasto' ? `Gasto guardado (${meta.label})` : `Ingreso guardado (${meta.label})`);
    this.renderAll();
  },

  spawnSparkles(el) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#22d3ee', '#3b82f6', '#a855f7', '#ec4899', '#34d399'];

    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'sparkle-particle';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() * 0.4);
      const dist = 36 + Math.random() * 44;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 680);
    }
  },

  /* ==================== DATA FILTERING ==================== */
  getPeriodRecords() {
    const now = new Date();
    return Store.records.filter(r => {
      const d = new Date(r.date);
      if (this.state.period === 'week') {
        const ago = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        return d >= ago && d <= now;
      }
      if (this.state.period === 'month') {
        const [y, m] = this.state.selectedMonth.split('-').map(Number);
        return d.getFullYear() === y && (d.getMonth() + 1) === m;
      }
      return true;
    });
  },

  /* ==================== RENDERING ==================== */
  renderAll() {
    this.renderHero();
    this.renderMovementsList();
    this.renderAnalisis();
    this.renderAjustes();
  },

  animateNumber(el, from, to) {
    const duration = 360;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * eased);
      el.textContent = Store.formatMoney(val, true, val < 0);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  renderHero() {
    const list = this.getPeriodRecords();
    const inc = list.filter(r => r.type === 'ingreso').reduce((a, b) => a + b.amount, 0);
    const exp = list.filter(r => r.type === 'gasto').reduce((a, b) => a + b.amount, 0);
    const net = inc - exp;

    const netEl = document.getElementById('hero-net');
    this.animateNumber(netEl, this.state.lastNetBalance, net);
    this.state.lastNetBalance = net;

    document.getElementById('hero-income').textContent = Store.formatMoney(inc, true, false);
    document.getElementById('hero-expense').textContent = Store.formatMoney(exp, true, true);

    const savings = inc > 0 ? Math.max(0, Math.round((net / inc) * 100)) : 0;
    document.getElementById('hero-badge').textContent = `Ahorro ${savings}%`;

    const budget = Store.budgets[this.state.selectedMonth];
    const fill = document.getElementById('hero-budget-fill');
    const txt = document.getElementById('hero-budget-text');
    const pctEl = document.getElementById('hero-budget-pct');

    if (this.state.period === 'month' && budget > 0) {
      const pct = (exp / budget) * 100;
      fill.style.width = `${Math.min(pct, 100)}%`;
      fill.style.backgroundColor = pct < 75 ? '#34d399' : pct < 95 ? '#fbbf24' : '#fb7185';
      txt.textContent = `Presupuesto: ${Store.formatMoney(exp)} / ${Store.formatMoney(budget)}`;
      pctEl.textContent = `${Math.round(pct)}%`;
    } else {
      fill.style.width = '0%';
      txt.textContent = 'Sin presupuesto asignado (ver Análisis)';
      pctEl.textContent = '—';
    }
  },

  renderMovementsList() {
    let list = this.getPeriodRecords();
    const q = this.state.searchQuery.trim().toLowerCase();

    if (this.state.activeFilter) {
      const { kind, value } = this.state.activeFilter;
      list = list.filter(r => (kind === 'category' ? r.category === value : (r.method || 'Efectivo') === value));
    }

    if (q) {
      list = list.filter(r =>
        `${r.desc} ${r.category} ${r.method || ''} ${r.type}`.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => new Date(b.date) - new Date(a.date));

    const banner = document.getElementById('filter-banner');
    if (this.state.activeFilter) {
      banner.style.display = 'flex';
      document.getElementById('filter-banner-text').textContent =
        `Filtrado por ${this.state.activeFilter.value} (${list.length})`;
    } else {
      banner.style.display = 'none';
    }

    document.getElementById('tx-count').textContent = `${list.length}`;

    const container = document.getElementById('tx-list');
    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-msg">
          <p style="margin-bottom:10px;">Sin movimientos en este período.</p>
          ${Store.records.length === 0 ? '<button class="btn-outline" onclick="App.loadDemo()">✨ Cargar datos demo</button>' : ''}
        </div>`;
      return;
    }

    container.innerHTML = list.map(tx => {
      const isExp = tx.type === 'gasto';
      const cat = Store.getCategoryMeta(tx.category, tx.type);
      const bank = Store.getPaymentMeta(tx.method);
      const d = new Date(tx.date);
      const dateStr = `${d.getDate()}/${d.getMonth() + 1} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

      return `
        <div class="tx-item" onclick="App.openEditModal(${tx.id})">
          <div class="tx-left">
            <div class="tx-cat-icon" style="background:${cat.color}22; color:${cat.color};">${cat.icon}</div>
            <div class="tx-info">
              <div class="tx-desc">${this.esc(tx.desc)}</div>
              <div class="tx-sub">
                <span>${this.esc(tx.category)}</span>
                <span class="bank-mini-pill">
                  <span class="bank-mini-dot" style="background:${bank.color};"></span>
                  ${this.esc(bank.label)}
                </span>
                ${isExp && tx.installments > 1 ? `<span style="color:var(--warning); font-weight:700;">${tx.installments}c</span>` : ''}
                <span>${dateStr}</span>
              </div>
            </div>
          </div>
          <div class="tx-right">
            <span class="tx-amount mono ${isExp ? 'exp' : 'inc'}">${Store.formatMoney(tx.amount, true, isExp)}</span>
            <button class="btn-del" onclick="event.stopPropagation(); App.deleteTx(${tx.id})" aria-label="Eliminar">✕</button>
          </div>
        </div>`;
    }).join('');
  },

  clearActiveFilter() {
    this.state.activeFilter = null;
    this.renderMovementsList();
  },

  /* ==================== ANALISIS ==================== */
  renderAnalisis() {
    const budgetEl = document.getElementById('budget-input');
    if (budgetEl) budgetEl.value = Store.budgets[this.state.selectedMonth] || '';

    const expenses = this.getPeriodRecords().filter(r => r.type === 'gasto');
    const totalExp = expenses.reduce((a, b) => a + b.amount, 0);

    // By Category
    const catMap = {};
    expenses.forEach(e => catMap[e.category] = (catMap[e.category] || 0) + e.amount);

    Charts.renderCategoryChart('category-chart', catMap, (clickedCat) => {
      this.state.activeFilter = { kind: 'category', value: clickedCat };
      this.switchView('inicio');
    });
    Charts.renderComparisonChart('comparison-chart', this.state.selectedMonth);

    const catList = document.getElementById('cat-breakdown');
    const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    catList.innerHTML = catEntries.length === 0
      ? '<div class="empty-msg">Sin gastos para analizar en este período.</div>'
      : catEntries.map(([cat, sum]) => {
          const meta = Store.getCategoryMeta(cat, 'gasto');
          const pct = totalExp > 0 ? ((sum / totalExp) * 100).toFixed(0) : 0;
          return `
            <div class="breakdown-row" onclick="App.filterFromAnalisis('category', '${this.esc(cat)}')">
              <div class="breakdown-top">
                <span>${meta.icon} ${this.esc(cat)}</span>
                <span class="mono">${Store.formatMoney(sum)} <span style="color:var(--text-muted); font-size:0.73rem;">(${pct}%)</span></span>
              </div>
              <div class="progress-track subtle" style="height:5px;">
                <div class="progress-fill" style="width:${pct}%; background:${meta.color};"></div>
              </div>
            </div>`;
        }).join('');

    // By Bank / Card
    const bankMap = {};
    expenses.forEach(e => {
      const m = Store.getPaymentMeta(e.method).label;
      bankMap[m] = (bankMap[m] || 0) + e.amount;
    });
    const bankEntries = Object.entries(bankMap).sort((a, b) => b[1] - a[1]);
    const bankList = document.getElementById('bank-breakdown');
    bankList.innerHTML = bankEntries.length === 0
      ? '<div class="empty-msg">Sin gastos registrados por banco.</div>'
      : bankEntries.map(([name, sum]) => {
          const meta = Store.getPaymentMeta(name);
          const pct = totalExp > 0 ? ((sum / totalExp) * 100).toFixed(0) : 0;
          return `
            <div class="breakdown-row" onclick="App.filterFromAnalisis('method', '${this.esc(meta.id)}')">
              <div class="breakdown-top">
                <span style="display:flex; align-items:center; gap:8px;">
                  <span style="width:20px; height:20px; display:inline-grid; place-items:center; transform:scale(0.75);">${meta.logo}</span>
                  <span>${this.esc(meta.label)}</span>
                </span>
                <span class="mono">${Store.formatMoney(sum)} <span style="color:var(--text-muted); font-size:0.73rem;">(${pct}%)</span></span>
              </div>
              <div class="progress-track subtle" style="height:5px;">
                <div class="progress-fill" style="width:${pct}%; background:${meta.color};"></div>
              </div>
            </div>`;
        }).join('');
  },

  filterFromAnalisis(kind, value) {
    this.state.activeFilter = { kind, value };
    this.switchView('inicio');
  },

  updateBudget(val) {
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) Store.budgets[this.state.selectedMonth] = num;
    else delete Store.budgets[this.state.selectedMonth];
    Store.saveAll();
    this.renderHero();
    this.showToast('Presupuesto actualizado');
  },

  /* ==================== AJUSTES & CUOTAS ACTIVAS ==================== */
  renderAjustes() {
    document.querySelectorAll('[data-palette-btn]').forEach(b => {
      b.classList.toggle('active', b.dataset.paletteBtn === Store.settings.palette);
    });

    // Show active credit card installments ONLY if user has any
    const creditTxs = Store.records.filter(r => r.type === 'gasto' && (r.installments || 1) > 1);
    const wrap = document.getElementById('credit-card-section');
    if (creditTxs.length === 0) {
      wrap.style.display = 'none';
      return;
    }

    wrap.style.display = 'block';
    const now = new Date();
    document.getElementById('credit-list').innerHTML = creditTxs.map(tx => {
      const bank = Store.getPaymentMeta(tx.method);
      const start = new Date(tx.date);
      const passed = Math.max(1, (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1);
      const totalC = Number(tx.installments);
      const paidC = Math.min(passed, totalC);
      const monthly = tx.amount / totalC;
      return `
        <div class="breakdown-row" style="cursor:default;">
          <div class="breakdown-top">
            <span>${this.esc(tx.desc)} <span style="color:var(--text-muted); font-size:0.72rem;">(${bank.label})</span></span>
            <span class="mono" style="color:var(--expense);">${Store.formatMoney(monthly)}/mes</span>
          </div>
          <div style="font-size:0.72rem; color:var(--text-muted); display:flex; justify-content:space-between;">
            <span>Cuota ${paidC} de ${totalC}</span>
            <span>Total: ${Store.formatMoney(tx.amount)}</span>
          </div>
        </div>`;
    }).join('');
  },

  /* ==================== EDIT MODAL ==================== */
  openEditModal(id) {
    const tx = Store.records.find(r => r.id === id);
    if (!tx) return;
    this.state.editingId = id;
    this.state.editMethod = Store.getPaymentMeta(tx.method).id;

    document.getElementById('e-amount').value = tx.amount;
    document.getElementById('e-desc').value = tx.desc;
    document.getElementById('e-date').value = new Date(tx.date).toISOString().slice(0, 10);

    const cats = tx.type === 'gasto' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    document.getElementById('e-category').innerHTML = cats.map(c =>
      `<option value="${c.name}" ${c.name === tx.category ? 'selected' : ''}>${c.icon} ${c.name}</option>`
    ).join('');

    this.renderBankDrawer('edit-bank-grid', true);
    document.getElementById('edit-modal').classList.add('open');
    this.haptic(14);
  },

  selectEditMethod(methodId) {
    this.state.editMethod = methodId;
    this.renderBankDrawer('edit-bank-grid', true);
    this.haptic(15);
  },

  saveEditedTx() {
    const idx = Store.records.findIndex(r => r.id === this.state.editingId);
    if (idx === -1) return;
    const amt = parseFloat(document.getElementById('e-amount').value);
    if (!amt || amt <= 0) return;

    const existing = Store.records[idx];
    const dateVal = document.getElementById('e-date').value;
    const prevDate = new Date(existing.date);
    const updatedDate = dateVal
      ? new Date(`${dateVal}T${String(prevDate.getHours()).padStart(2, '0')}:${String(prevDate.getMinutes()).padStart(2, '0')}:00`).toISOString()
      : existing.date;

    Store.records[idx] = {
      ...existing,
      amount: amt,
      category: document.getElementById('e-category').value,
      desc: document.getElementById('e-desc').value.trim() || document.getElementById('e-category').value,
      method: this.state.editMethod,
      date: updatedDate
    };

    Store.saveAll();
    this.closeEditModal();
    this.renderAll();
    this.showToast('Movimiento actualizado');
  },

  closeEditModal() {
    document.getElementById('edit-modal').classList.remove('open');
  },

  deleteTx(id) {
    const idx = Store.records.findIndex(r => r.id === id);
    if (idx === -1) return;
    const [removed] = Store.records.splice(idx, 1);
    this.state.lastDeleted = removed;
    Store.saveAll();
    this.renderAll();
    this.haptic(20);
    this.showToast(`Eliminado: ${removed.desc}`, () => {
      if (this.state.lastDeleted) {
        Store.records.push(this.state.lastDeleted);
        this.state.lastDeleted = null;
        Store.saveAll();
        this.renderAll();
      }
    }, 'Deshacer');
  },

  /* ==================== EXPORT / BACKUP / DEMO ==================== */
  loadDemo() {
    Store.loadDemoData();
    this.state.selectedMonth = Store.getCurrentYearMonth();
    document.getElementById('global-month').value = this.state.selectedMonth;
    this.renderAll();
    this.showToast('Datos demo cargados');
  },

  clearAll() {
    if (!confirm('¿Borrar todos tus movimientos y presupuestos?')) return;
    Store.records = [];
    Store.budgets = {};
    Store.saveAll();
    this.renderAll();
    this.showToast('Datos borrados');
  },

  exportCSV() {
    if (Store.records.length === 0) return this.showToast('No hay datos para exportar');
    let csv = '\uFEFFID;Tipo;Fecha;Hora;Categoria;Descripcion;Banco_Medio;Naturaleza;Cuotas;Monto\n';
    Store.records.forEach(e => {
      const d = new Date(e.date);
      const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const h = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      csv += `${e.id};${e.type};${f};${h};"${e.category}";"${e.desc.replace(/"/g, '""')}";"${e.method || ''}";"${e.nature || ''}";"${e.installments || 1}";${e.amount}\n`;
    });
    this.download(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `control_gastos_${new Date().toISOString().slice(0, 10)}.csv`);
    this.showToast('Excel (CSV) descargado');
  },

  exportJSON() {
    const blob = new Blob([JSON.stringify({ expenses: Store.records, budgets: Store.budgets }, null, 2)], { type: 'application/json' });
    this.download(blob, `backup_gastos_${new Date().toISOString().slice(0, 10)}.json`);
    this.showToast('Backup JSON descargado');
  },

  importJSON(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.expenses) {
          Store.records = parsed.expenses.map(r => ({ ...r, type: r.type || 'gasto', installments: Number(r.installments) || 1 }));
          Store.budgets = parsed.budgets || {};
        } else if (Array.isArray(parsed)) {
          Store.records = parsed.map(r => ({ ...r, type: r.type || 'gasto', installments: Number(r.installments) || 1 }));
        } else throw new Error();
        Store.saveAll();
        this.renderAll();
        this.showToast('Copia restaurada');
      } catch {
        this.showToast('Archivo JSON inválido');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  },

  download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  showToast(msg, actionFn = null, actionLabel = '') {
    const wrap = document.getElementById('toast-wrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${this.esc(msg)}</span>`;
    if (actionFn && actionLabel) {
      const b = document.createElement('button');
      b.textContent = actionLabel;
      b.onclick = () => { actionFn(); el.remove(); };
      el.appendChild(b);
    }
    wrap.appendChild(el);
    setTimeout(() => el.remove(), actionFn ? 4800 : 2600);
  },

  esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
