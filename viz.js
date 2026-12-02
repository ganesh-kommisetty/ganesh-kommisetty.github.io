/**
 * Viz.js - Tech Stack Bar Chart (DataViz Method)
 * Categorical bar chart with validated palette, hover tooltips, table view
 */

// ==========================================================================
// Data - Tech Stack (Category, Proficiency %, Years)
// ==========================================================================
const TECH_STACK = [
  { category: 'JavaScript/TypeScript', value: 95, years: 8, group: 'Languages' },
  { category: 'React', value: 90, years: 6, group: 'Frontend' },
  { category: 'Node.js', value: 88, years: 7, group: 'Backend' },
  { category: 'Python', value: 85, years: 5, group: 'Languages' },
  { category: 'CSS/Animations', value: 92, years: 6, group: 'Frontend' },
  { category: 'Three.js/WebGL', value: 78, years: 4, group: 'Creative' },
  { category: 'PostgreSQL', value: 82, years: 5, group: 'Data' },
  { category: 'Docker/AWS', value: 75, years: 4, group: 'DevOps' },
  { category: 'Git/CI/CD', value: 90, years: 7, group: 'Workflow' },
  { category: 'Testing (Jest/Vitest)', value: 80, years: 5, group: 'Quality' },
  { category: 'Accessibility (a11y)', value: 88, years: 4, group: 'Quality' },
  { category: 'Design Systems', value: 82, years: 3, group: 'Frontend' },
];

// Sort by value descending
TECH_STACK.sort((a, b) => b.value - a.value);

// ==========================================================================
// Chart Configuration
// ==========================================================================
const CONFIG = {
  margin: { top: 20, right: 40, bottom: 40, left: 180 },
  barHeight: 24,  // Max 24px per dataviz spec
  barGap: 4,      // Surface gap between bars
  categoryLabelWidth: 170,
  labelPadding: 8,
  transitionDuration: 150,
};

// ==========================================================================
// Utility Functions
// ==========================================================================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function formatNumber(n) {
  return n.toLocaleString();
}

// ==========================================================================
// Tooltip Component
// ==========================================================================
class Tooltip {
  constructor() {
    this.el = null;
    this.visible = false;
  }

  create() {
    if (this.el) return this.el;

    this.el = document.createElement('div');
    this.el.className = 'viz-tooltip';
    this.el.setAttribute('role', 'tooltip');
    document.body.appendChild(this.el);
    return this.el;
  }

  show(x, y, data, seriesColor) {
    const el = this.create();
    const swatchColor = seriesColor || getComputedStyle(document.documentElement).getPropertyValue('--series-1').trim();

    el.innerHTML = `
      <div class="viz-tooltip-row">
        <span class="viz-tooltip-swatch" style="background: ${swatchColor}"></span>
        <span class="viz-tooltip-label">${data.category}</span>
        <span class="viz-tooltip-value">${data.value}%</span>
      </div>
      <div class="viz-tooltip-row">
        <span class="viz-tooltip-swatch" style="background: ${swatchColor}"></span>
        <span class="viz-tooltip-label">Experience</span>
        <span class="viz-tooltip-value">${data.years} years</span>
      </div>
      <div class="viz-tooltip-row">
        <span class="viz-tooltip-swatch" style="background: ${swatchColor}"></span>
        <span class="viz-tooltip-label">Focus</span>
        <span class="viz-tooltip-value">${data.group}</span>
      </div>
    `;

    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.classList.add('visible');
    this.visible = true;
  }

  hide() {
    if (this.el) {
      this.el.classList.remove('visible');
      this.visible = false;
    }
  }

  destroy() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}

// ==========================================================================
// Bar Chart Renderer
// ==========================================================================
class TechStackChart {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.data = TECH_STACK;
    this.tooltip = new Tooltip();
    this.svg = null;
    this.width = 0;
    this.height = 0;
    this.innerWidth = 0;
    this.innerHeight = 0;
    this.xScale = null;
    this.yScale = null;
  }

  init() {
    if (!this.container) return;

    this.renderSkeleton();
    this.measure();
    this.createScales();
    this.renderChart();
    this.bindEvents();
  }

  renderSkeleton() {
    this.container.innerHTML = `
      <div class="viz-root" data-theme="auto">
        <div class="viz-chart">
          <svg class="viz-svg" role="img" aria-label="Horizontal bar chart showing tech stack proficiency">
            <g class="viz-grid"></g>
            <g class="viz-bars"></g>
            <g class="viz-labels"></g>
          </svg>
        </div>
        <div class="viz-legend" aria-hidden="true"></div>
        <div class="viz-table-wrapper">
          <table class="viz-table" role="table" aria-label="Tech stack proficiency table">
            <thead>
              <tr>
                <th scope="col">Technology</th>
                <th scope="col">Proficiency</th>
                <th scope="col">Years</th>
                <th scope="col">Focus</th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    `;

    this.svg = this.container.querySelector('.viz-svg');
    this.barsGroup = this.svg.querySelector('.viz-bars');
    this.labelsGroup = this.svg.querySelector('.viz-labels');
    this.gridGroup = this.svg.querySelector('.viz-grid');
    this.legendEl = this.container.querySelector('.viz-legend');
    this.tableBody = this.container.querySelector('.viz-table tbody');
  }

  measure() {
    const rect = this.container.getBoundingClientRect();
    this.width = rect.width;
    this.height = 400; // Fixed height per CSS

    this.innerWidth = this.width - CONFIG.margin.left - CONFIG.margin.right;
    this.innerHeight = this.height - CONFIG.margin.top - CONFIG.margin.bottom;
  }

  createScales() {
    const maxValue = Math.max(...this.data.map(d => d.value), 100);
    const maxDomain = Math.ceil(maxValue / 10) * 10; // Round to nearest 10

    // X scale (value -> pixel)
    this.xScale = (value) => {
      return (value / maxDomain) * this.innerWidth;
    };

    // Y scale (index -> pixel)
    const barTotalHeight = CONFIG.barHeight + CONFIG.barGap;
    this.yScale = (index) => {
      return CONFIG.margin.top + index * barTotalHeight + CONFIG.barHeight / 2;
    };

    this.yBandTop = (index) => {
      return CONFIG.margin.top + index * barTotalHeight;
    };

    this.xAxisScale = (value) => {
      return CONFIG.margin.left + (value / maxDomain) * this.innerWidth;
    };

    this.maxDomain = maxDomain;
  }

  renderChart() {
    if (!this.svg) return;

    // Set SVG viewBox
    this.svg.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);

    // Render gridlines (x-axis)
    this.renderGridlines();

    // Render bars
    this.renderBars();

    // Render category labels (y-axis)
    this.renderCategoryLabels();

    // Render x-axis
    this.renderXAxis();

    // Render legend
    this.renderLegend();

    // Render table view
    this.renderTable();
  }

  renderGridlines() {
    const ticks = 5; // 0, 25, 50, 75, 100
    const gridLines = [];

    for (let i = 0; i <= ticks; i++) {
      const value = (i / ticks) * this.maxDomain;
      const x = this.xAxisScale(value);
      gridLines.push(`
        <line class="viz-gridline" x1="${x}" y1="${CONFIG.margin.top}" x2="${x}" y2="${this.height - CONFIG.margin.bottom}" />
      `);
    }

    this.gridGroup.innerHTML = gridLines.join('');
  }

  renderBars() {
    const bars = this.data.map((d, i) => {
      const barWidth = this.xScale(d.value);
      const y = this.yBandTop(i);
      const seriesIndex = i % 8; // 8 categorical slots
      const seriesVar = `--series-${seriesIndex + 1}`;

      return `
        <rect
          class="viz-bar"
          data-index="${i}"
          data-category="${d.category}"
          data-value="${d.value}"
          data-years="${d.years}"
          data-group="${d.group}"
          data-series="${seriesVar}"
          x="${CONFIG.margin.left}"
          y="${y}"
          width="${barWidth}"
          height="${CONFIG.barHeight}"
          rx="0"
          ry="0"
          style="fill: var(${seriesVar});"
          role="graphics-symbol"
          aria-label="${d.category}: ${d.value}% proficiency, ${d.years} years experience"
          tabindex="0"
        />
      `;
    }).join('');

    this.barsGroup.innerHTML = bars;
  }

  renderCategoryLabels() {
    const labels = this.data.map((d, i) => {
      const y = this.yScale(i);
      return `
        <text
          class="viz-category-label"
          x="${CONFIG.margin.left - 12}"
          y="${y}"
        >${d.category}</text>
      `;
    }).join('');

    this.labelsGroup.innerHTML = labels;
  }

  renderXAxis() {
    const ticks = 5;
    const axisLines = [];

    for (let i = 0; i <= ticks; i++) {
      const value = (i / ticks) * this.maxDomain;
      const x = this.xAxisScale(value);
      const y = this.height - CONFIG.margin.bottom;

      axisLines.push(`
        <line class="viz-gridline" x1="${x}" y1="${y}" x2="${x}" y2="${y + 6}" />
        <text
          class="viz-axis-tick"
          x="${x}"
          y="${y + 18}"
          text-anchor="middle"
          fill="var(--text-secondary)"
          font-size="11"
          font-family="var(--font-mono)"
        >${Math.round(value)}%</text>
      `);
    }

    // Baseline
    axisLines.push(`
      <line class="viz-gridline" x1="${CONFIG.margin.left}" y1="${y}" x2="${this.width - CONFIG.margin.right}" y2="${y}" stroke="var(--baseline)" />
    `);

    // Add to SVG (create a new group for axis if needed)
    let axisGroup = this.svg.querySelector('.viz-x-axis');
    if (!axisGroup) {
      axisGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      axisGroup.classList.add('viz-x-axis');
      this.svg.appendChild(axisGroup);
    }
    axisGroup.innerHTML = axisLines.join('');
  }

  renderLegend() {
    // Only show legend if we have multiple distinct series (we do - 12 items)
    // But per dataviz method: "legend always present for >= 2 series"
    // We use the categorical colors in order
    const legendItems = [];

    for (let i = 0; i < Math.min(this.data.length, 8); i++) {
      const seriesVar = `--series-${i + 1}`;
      legendItems.push(`
        <span class="viz-legend-item">
          <span class="viz-legend-swatch" style="background: var(${seriesVar})"></span>
          <span>Series ${i + 1}</span>
        </span>
      `);
    }

    this.legendEl.innerHTML = legendItems.join('');
  }

  renderTable() {
    const rows = this.data.map((d, i) => {
      const seriesVar = `--series-${(i % 8) + 1}`;
      return `
        <tr>
          <td>
            <span class="viz-table-swatch" style="background: var(${seriesVar})"></span>
            ${d.category}
          </td>
          <td class="viz-table-trend">${d.value}%</td>
          <td>${d.years} yrs</td>
          <td>${d.group}</td>
        </tr>
      `;
    }).join('');

    this.tableBody.innerHTML = rows;
  }

  bindEvents() {
    // Bar hover/focus
    const bars = this.container.querySelectorAll('.viz-bar');

    bars.forEach(bar => {
      const showTooltip = (e) => {
        const rect = bar.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top;

        const data = {
          category: bar.dataset.category,
          value: parseInt(bar.dataset.value),
          years: parseInt(bar.dataset.years),
          group: bar.dataset.group
        };

        const seriesColor = getComputedStyle(bar).fill;
        this.tooltip.show(x, y, data, seriesColor);
      };

      const hideTooltip = () => {
        this.tooltip.hide();
      };

      bar.addEventListener('mouseenter', showTooltip);
      bar.addEventListener('mouseleave', hideTooltip);
      bar.addEventListener('focus', showTooltip);
      bar.addEventListener('blur', hideTooltip);

      // Keyboard support
      bar.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showTooltip(e);
        } else if (e.key === 'Escape') {
          hideTooltip();
        }
      });
    });

    // Hide tooltip on scroll/resize
    window.addEventListener('scroll', () => this.tooltip.hide(), { passive: true });
    window.addEventListener('resize', () => this.tooltip.hide());
  }

  destroy() {
    this.tooltip.destroy();
  }
}

// ==========================================================================
// Initialize
// ==========================================================================
let chartInstance = null;

function initTechStackChart() {
  chartInstance = new TechStackChart('viz-container');
  chartInstance.init();
}

// Auto-init on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTechStackChart);
} else {
  initTechStackChart();
}

// Export for debugging
window.VizAPI = {
  chart: () => chartInstance,
  reinit: () => {
    if (chartInstance) chartInstance.destroy();
    initTechStackChart();
  }
};