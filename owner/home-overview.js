const totalProducts = 35;
const browseCategories = [
  { label: 'Event', count: 6, color: '#25704e' },
  { label: 'Christmas', count: 5, color: '#6ba96c' },
  { label: 'Angpao', count: 2, color: '#c9df89' },
  { label: 'Fridge Magnet', count: 3, color: '#8e9f53' },
  { label: 'Pouch', count: 3, color: '#4f976c' },
  { label: 'Tote Bag', count: 3, color: '#e6e5c4' },
  { label: 'Pen', count: 2, color: '#b4d7ae' },
  { label: 'Lanyard', count: 2, color: '#57ab86' },
  { label: 'Notes', count: 2, color: '#758749' },
  { label: 'Calendar', count: 2, color: '#34634f' },
  { label: 'Personalized Decor', count: 3, color: '#a7c664' },
  { label: 'School', count: 2, color: '#dae7cf' },
];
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
const metricTemplate = document.getElementById('metric-template');

function createSwatch(color) {
  const swatch = document.createElement('span');
  swatch.className = 'legend-swatch';
  swatch.setAttribute('aria-hidden', 'true');
  swatch.style.setProperty('--swatch', color);
  return swatch;
}

function renderMetrics(list, metrics) {
  for (const { label, count, color } of metrics) {
    const metric = metricTemplate.content.cloneNode(true);
    const value = metric.querySelector('dd');
    metric.querySelector('dt').textContent = label;
    value.textContent = count;
    if (color) value.prepend(createSwatch(color));
    list.append(metric);
  }
}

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

function renderPie(chart, entries) {
  const pie = chart.querySelector('.overview-pie');
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);
  const stops = [];
  let cumulative = 0;

  for (const { count, color } of entries) {
    if (count > 0) {
      const start = (cumulative / total) * 100;
      cumulative += count;
      const end = (cumulative / total) * 100;
      stops.push(color + ' ' + start + '% ' + end + '%');
    }
  }

  if (stops.length) {
    pie.style.setProperty('--pie', 'conic-gradient(' + stops.join(', ') + ')');
  }
}

renderMetrics(document.querySelector('[data-overview-metrics="browse"]'), browseMetrics);
renderMetrics(document.querySelector('[data-overview-metrics="services"]'), serviceMetrics);
renderLegend(document.querySelector('[data-overview-legend="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="services"]'), serviceHighlights);
