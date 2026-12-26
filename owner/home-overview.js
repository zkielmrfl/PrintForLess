import { createSwatch, renderMetrics, renderPie } from './overview.js';

const metrics = document.querySelector('[data-overview-metrics="browse"]');
const legend = document.querySelector('[data-overview-legend="browse"]');
const chart = document.querySelector('[data-overview-chart="browse"]');
const pie = chart.querySelector('.overview-pie');
const status = document.querySelector('[data-home-products-status]');

function renderLegend(legend, entries) {
  for (const { label, count, color } of entries) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    const value = document.createElement('strong');

    name.textContent = label;
    value.textContent = count;
    item.append(createSwatch(color), name, value);
    legend.append(item);
  }
}


export function renderBrowseOverview(entries, total) {
  renderMetrics(metrics, [
    { label: 'Total browse products', count: total },
    { label: 'Browse categories', count: entries.length },
  ]);
  legend.replaceChildren();
  renderLegend(legend, entries);
  renderPie(chart, entries, 'product');
  pie.hidden = !total;
  setBrowseStatus(total ? '' : 'No products to chart.');
}

export function setBrowseStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}
