/* =========================================================
   Charts — Interactive Chart.js Visualizations
   ========================================================= */

const Charts = {
  categoryChart: null,
  cashFlowChart: null,

  getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue('--text-secondary').trim() || '#475955',
      grid: styles.getPropertyValue('--border').trim() || '#e2e8e6',
      surface: styles.getPropertyValue('--surface').trim() || '#ffffff',
      income: styles.getPropertyValue('--income').trim() || '#059669',
      expense: styles.getPropertyValue('--expense').trim() || '#e11d48',
      accent: styles.getPropertyValue('--accent').trim() || '#0d9488'
    };
  },

  renderCategoryChart(canvasId, categoryMap, type, onSliceClick) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (this.categoryChart) {
      this.categoryChart.destroy();
      this.categoryChart = null;
    }

    const entries = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return;

    const labels = entries.map(([cat]) => cat);
    const data = entries.map(([, val]) => val);
    const colors = labels.map(cat => Store.getCategoryMeta(cat, type).color);
    const theme = this.getThemeColors();

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderColor: theme.surface,
          borderWidth: 3,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        onClick: (_, elements) => {
          if (elements.length > 0 && typeof onSliceClick === 'function') {
            const idx = elements[0].index;
            onSliceClick(labels[idx]);
          }
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: theme.text,
              boxWidth: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 12,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (context) => {
                const total = data.reduce((a, b) => a + b, 0);
                const val = context.raw;
                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                return ` ${context.label}: ${Store.formatMoney(val)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  },

  renderCashFlowChart(canvasId, selectedMonthStr) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (this.cashFlowChart) {
      this.cashFlowChart.destroy();
      this.cashFlowChart = null;
    }

    const [selYear, selMonth] = selectedMonthStr.split('-').map(Number);
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(selYear, selMonth - 1 - i, 1);
      months.push({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        label: d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').toUpperCase(),
        income: 0,
        expense: 0
      });
    }

    Store.records.forEach(r => {
      const d = new Date(r.date);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const bucket = months.find(b => b.year === y && b.month === m);
      if (bucket) {
        if (r.type === 'ingreso') bucket.income += r.amount;
        else bucket.expense += r.amount;
      }
    });

    const theme = this.getThemeColors();
    const labels = months.map(m => m.label);
    const incomes = months.map(m => m.income);
    const expenses = months.map(m => m.expense);
    const net = months.map(m => m.income - m.expense);

    this.cashFlowChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Ingresos',
            data: incomes,
            backgroundColor: theme.income,
            borderRadius: 6,
            maxBarThickness: 22,
            order: 2
          },
          {
            label: 'Gastos',
            data: expenses,
            backgroundColor: theme.expense,
            borderRadius: 6,
            maxBarThickness: 22,
            order: 2
          },
          {
            label: 'Balance Neto',
            data: net,
            type: 'line',
            borderColor: theme.accent,
            backgroundColor: theme.accent,
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            tension: 0.35,
            fill: false,
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: theme.text,
              usePointStyle: true,
              boxWidth: 8,
              padding: 14,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (context) => ` ${context.dataset.label}: ${Store.formatMoney(context.raw)}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.text, font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' } }
          },
          y: {
            grid: { color: theme.grid, drawBorder: false },
            ticks: {
              color: theme.text,
              font: { family: 'JetBrains Mono', size: 10 },
              callback: (val) => {
                if (Math.abs(val) >= 1000000) return (val / 1000000).toFixed(1) + 'M';
                if (Math.abs(val) >= 1000) return (val / 1000).toFixed(0) + 'k';
                return val;
              }
            }
          }
        }
      }
    });
  }
};
