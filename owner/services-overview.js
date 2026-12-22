import { renderMetrics, renderPie, sampleServiceHighlights, sortMetrics } from './overview.js';

const panel = document.querySelector('[data-services-overview]');
const sort = panel.querySelector('[data-service-sort]');
const metrics = panel.querySelector('[data-service-metrics]');
const chart = panel.querySelector('[data-service-chart]');
const total = sampleServiceHighlights.reduce((sum, service) => sum + service.count, 0);

let selectedId = '';
let setPieService;

function selectService(id) {
  selectedId = selectedId === id ? '' : id;
  for (const button of metrics.querySelectorAll('[data-select-service]')) {
    button.setAttribute('aria-pressed', String(button.dataset.selectService === selectedId));
  }
  setPieService(selectedId);
}

function renderOverview() {
  const entries = sortMetrics(sampleServiceHighlights, sort.value);
  renderMetrics(metrics, entries, {
    colorHeaders: true,
    decorate(value, { id, label }) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'products-category-select';
      button.dataset.selectService = id;
      button.setAttribute('aria-label', 'Highlight ' + label + ' on the chart');
      button.setAttribute('aria-pressed', String(id === selectedId));
      button.addEventListener('click', () => selectService(id));
      value.append(button);
    },
  });
  setPieService = renderPie(chart, entries, 'highlight', { selectedId, onSelect: selectService });
}

panel.querySelector('[data-service-total]').textContent = total + ' highlights \u00b7 Sample data';
sort.addEventListener('change', renderOverview);
renderOverview();
