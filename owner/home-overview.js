import { browseCategoryColors, createSwatch, renderMetrics, renderPie } from './overview.js';

const totalProducts = 35;
const browseCategories = [
  ['event', 'Event', 6],
  ['christmas', 'Christmas', 5],
  ['angpao', 'Angpao', 2],
  ['fridge-magnet', 'Fridge Magnet', 3],
  ['pouch', 'Pouch', 3],
  ['tote-bag', 'Tote Bag', 3],
  ['pen', 'Pen', 2],
  ['lanyard', 'Lanyard', 2],
  ['notes', 'Notes', 2],
  ['calendar', 'Calendar', 2],
  ['personalized-decor', 'Personalized Decor', 3],
  ['school', 'School', 2],
].map(([id, label, count]) => ({ label, count, color: browseCategoryColors.get(id) }));
const serviceHighlights = [
  { label: 'Event Booking', count: 8, color: '#287353' },
  { label: 'Bulk & Custom Orders', count: 6, color: '#8dc38c' },
  { label: 'School Supplies', count: 10, color: '#c6e27e' },
  { label: 'Portrait Prints', count: 7, color: '#e8e5c6' },
];

const browseMetrics = [
  { label: 'Total browse products', count: totalProducts },
  { label: 'Browse categories', count: browseCategories.length },
];
const serviceMetrics = serviceHighlights.map(({ label, count, color }) => ({
  label: label + ' highlights',
  count,
  color,
}));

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

renderMetrics(document.querySelector('[data-overview-metrics="browse"]'), browseMetrics);
renderMetrics(document.querySelector('[data-overview-metrics="services"]'), serviceMetrics);
renderLegend(document.querySelector('[data-overview-legend="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="services"]'), serviceHighlights);
