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

const pieInteractionTemplate = document.getElementById('pie-interaction-template');
const percentFormat = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 });

function renderPie(chart, entries) {
  const pie = chart.querySelector('.overview-pie');
  const visibleEntries = entries.filter(({ count }) => count > 0);
  const total = visibleEntries.reduce((sum, entry) => sum + entry.count, 0);
  if (!total) return;

  const controls = pieInteractionTemplate.content.cloneNode(true);
  const raised = controls.querySelector('.overview-pie-raised');
  const tooltip = controls.querySelector('.overview-pie-tooltip');
  const tooltipName = tooltip.querySelector('strong');
  const tooltipDetails = tooltip.querySelector('span');
  const stops = [];
  let cumulative = 0;
  let active = null;

  const slices = visibleEntries.map(({ label, count, color }) => {
    const start = cumulative / total;
    cumulative += count;
    const end = cumulative / total;
    const from = start * 100 + '%';
    const to = end * 100 + '%';
    const stop = [color, from, to].join(' ');
    stops.push(stop);

    const angle = (start + end) * Math.PI - Math.PI / 2;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const percentage = percentFormat.format(count / total);
    const countLabel = count + (count === 1 ? ' item' : ' items');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'overview-pie-label';
    button.textContent = percentage;
    button.setAttribute('aria-label', [label, percentage, countLabel].join(', '));
    button.style.setProperty('--label-x', 50 + x * 36 + '%');
    button.style.setProperty('--label-y', 50 + y * 36 + '%');

    const slice = {
      button, label, end,
      details: percentage + ' \u00b7 ' + countLabel,
      fill: 'conic-gradient(transparent 0% ' + from + ', ' + stop + ', transparent ' + to + ' 100%)',
      liftX: x * 7 + 'px',
      liftY: y * 7 - 1 + 'px',
    };
    button.style.setProperty('--lift-x', slice.liftX);
    button.style.setProperty('--lift-y', slice.liftY);
    button.addEventListener('focus', () => showSlice(slice));
    button.addEventListener('click', () => showSlice(slice));
    controls.append(button);
    return slice;
  });

  pie.style.setProperty('--pie', 'conic-gradient(' + stops.join(', ') + ')');
  pie.append(controls);

  function showSlice(slice) {
    if (active === slice) return;
    active?.button.removeAttribute('data-active');
    active = slice;
    raised.hidden = !slice;
    tooltip.hidden = !slice;
    if (!slice) return;

    slice.button.setAttribute('data-active', '');
    raised.style.setProperty('--slice-fill', slice.fill);
    raised.style.setProperty('--lift-x', slice.liftX);
    raised.style.setProperty('--lift-y', slice.liftY);
    tooltipName.textContent = slice.label;
    tooltipDetails.textContent = slice.details;
    positionTooltip(slice.button);
  }

  function positionTooltip(button) {
    const pieBounds = pie.getBoundingClientRect();
    const chartBounds = chart.getBoundingClientRect();
    const label = button.getBoundingClientRect();
    const tip = tooltip.getBoundingClientRect();
    const gap = 8;

    const leftEdge = Math.max(gap, chartBounds.left);
    const rightEdge = Math.min(document.documentElement.clientWidth - gap, chartBounds.right);
    const topEdge = Math.max(gap, pieBounds.top);
    const bottomEdge = Math.min(window.innerHeight - gap, pieBounds.bottom);

    const right = label.right + gap;
    const left = label.left - tip.width - gap;
    const rightFits = right + tip.width <= rightEdge;
    const leftFits = left >= leftEdge;
    const beside = rightFits || leftFits;

    const above = label.top - tip.height - gap;
    const x = rightFits ? right : leftFits ? left : label.left + (label.width - tip.width) / 2;
    const y = beside ? label.top + (label.height - tip.height) / 2
      : above >= topEdge ? above : label.bottom + gap;
    const clampedX = Math.max(leftEdge, Math.min(x, rightEdge - tip.width));
    const clampedY = Math.max(topEdge, Math.min(y, bottomEdge - tip.height));

    tooltip.style.setProperty('--tooltip-x', clampedX - pieBounds.left + 'px');
    tooltip.style.setProperty('--tooltip-y', clampedY - pieBounds.top + 'px');
  }

  function sliceAt({ clientX, clientY }) {
    const bounds = pie.getBoundingClientRect();
    const x = (clientX - bounds.left) / bounds.width - .5;
    const y = (clientY - bounds.top) / bounds.height - .5;
    if (Math.hypot(x, y) > .5) return null;

    // The top of the pie is the start of the CSS conic gradient.
    const turn = (Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1;
    return slices.find(({ end }) => turn < end) ?? null;
  }

  pie.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') showSlice(sliceAt(event));
  });
  pie.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !pie.querySelector(':focus-visible')) showSlice(null);
  });
  pie.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') showSlice(sliceAt(event));
  });
  pie.addEventListener('focusout', event => {
    if (!pie.contains(event.relatedTarget)) showSlice(null);
  });
  pie.addEventListener('keydown', event => {
    if (event.key === 'Escape') showSlice(null);
  });
  document.addEventListener('pointerdown', event => {
    if (!pie.contains(event.target)) showSlice(null);
  });
}

renderMetrics(document.querySelector('[data-overview-metrics="browse"]'), browseMetrics);
renderMetrics(document.querySelector('[data-overview-metrics="services"]'), serviceMetrics);
renderLegend(document.querySelector('[data-overview-legend="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="browse"]'), browseCategories);
renderPie(document.querySelector('[data-overview-chart="services"]'), serviceHighlights);
