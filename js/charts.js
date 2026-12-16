/* =========================================================
   Charts — Interactive AI-Themed Chart.js Visualizations
   ========================================================= */

const Charts = {
  catChart: null,
  compChart: null,

  getTheme() {
    const s = getComputedStyle(document.documentElement);
    return {
      text: s.getPropertyValue('--text-secondary').trim() || '#94a3b8',
      border: s.getPropertyValue('--border').trim() || 'rgba(148,163,184,0.14)',
      surface: s.getPropertyValue('--surface-solid').trim() || '#13192b'
    };
  },

  renderCategoryChart(canvasId, catMap, onSliceClick) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (this.catChart) {
      this.catChart.destroy();
      this.catChart = null;
    }

    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return;

    const labels = entries.map(([c]) => c);
    const data = entries.map(([, v]) => v);
    const colors = labels.map(c => Store.getCategoryMeta(c, 'gasto').color);
    const theme = this.getTheme();

    this.catChart = new Chart(ctx, {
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
        onClick: (_, els) => {
          if (els.length > 0 && onSliceClick) onSliceClick(labels[els[0].index]);
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: theme.text,
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              padding: 10,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '700' }
            }
          },
          tooltip: {
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: (ctx) => {
                const total = data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
                return ` ${ctx.label}: ${Store.formatMoney(ctx.raw)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  },

  renderComparisonChart(canvasId, selectedMonthStr) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (this.compChart) {
      this.compChart.destroy();
      this.compChart = null;
    }

    const [cy, cm] = selectedMonthStr.split('-').map(Number);
    const prevDate = new Date(cy, cm - 2, 1);
    const py = prevDate.getFullYear();
    const pm = prevDate.getMonth() + 1;

    let currExp = 0;
    let prevExp = 0;

    Store.records.forEach(r => {
      if (r.type !== 'gasto') return;
      const d = new Date(r.date);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      if (y === cy && m === cm) currExp += r.amount;
      if (y === py && m === pm) prevExp += r.amount;
    });

    const theme = this.getTheme();
    const prevName = prevDate.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').toUpperCase();
    const currName = new Date(cy, cm - 1, 1).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').toUpperCase();

    const grad = ctx.createLinearGradient(0, 0, 0, 210);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(1, '#6366f1');

    this.compChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: [prevName, currName],
        datasets: [{
          label: 'Gastos',
          data: [prevExp, currExp],
          backgroundColor: ['rgba(148, 163, 184, 0.45)', grad],
          borderRadius: 10,
          maxBarThickness: 54
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: (ctx) => ` Total gastado: ${Store.formatMoney(ctx.raw)}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.text, font: { family: 'Plus Jakarta Sans', size: 12, weight: '700' } }
          },
          y: {
            grid: { color: theme.border, drawBorder: false },
            ticks: {
              color: theme.text,
              font: { family: 'JetBrains Mono', size: 10 },
              callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v
            }
          }
        }
      }
    });
  }
};
