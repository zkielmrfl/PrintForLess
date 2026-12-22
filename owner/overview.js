export const browseCategoryColors = new Map([
  ['event', '#25704e'],
  ['christmas', '#6ba96c'],
  ['angpao', '#c9df89'],
  ['fridge-magnet', '#8e9f53'],
  ['pouch', '#4f976c'],
  ['tote-bag', '#e6e5c4'],
  ['pen', '#b4d7ae'],
  ['lanyard', '#57ab86'],
  ['notes', '#758749'],
  ['calendar', '#34634f'],
  ['personalized-decor', '#a7c664'],
  ['school', '#dae7cf'],
]);

export const sampleServiceHighlights = [
  { id: 'event-booking', label: 'Event Booking', count: 8, color: '#287353' },
  { id: 'bulk-and-custom-orders', label: 'Bulk & Custom Orders', count: 6, color: '#8dc38c' },
  { id: 'school-supplies', label: 'School Supplies', count: 10, color: '#c6e27e' },
  { id: 'portrait-prints', label: 'Portrait Prints', count: 7, color: '#e8e5c6' },
];

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const compareNames = (a, b) => collator.compare(a.label, b.label);
const metricSorts = {
  'count-desc': (a, b) => b.count - a.count || compareNames(a, b),
  'count-asc': (a, b) => a.count - b.count || compareNames(a, b),
  'name-asc': compareNames,
  'name-desc': (a, b) => compareNames(b, a),
};

export function sortMetrics(entries, order) {
  return Object.hasOwn(metricSorts, order) ? entries.toSorted(metricSorts[order]) : entries;
}

const metricTemplate = document.getElementById('metric-template');

export function createSwatch(color) {
  const swatch = document.createElement('span');
  swatch.className = 'legend-swatch';
  swatch.setAttribute('aria-hidden', 'true');
  swatch.style.setProperty('--swatch', color);
  return swatch;
}

export function renderMetrics(list, metrics, { colorHeaders = false, decorate } = {}) {
  const cards = metrics.map(entry => {
    const { label, count, color } = entry;
    const metric = metricTemplate.content.cloneNode(true);
    const heading = metric.querySelector('dt');
    const value = metric.querySelector('dd');
    heading.textContent = label;
    value.textContent = count;
    if (colorHeaders) heading.style.setProperty('--category-color', color);
    else if (color) value.prepend(createSwatch(color));
    decorate?.(value, entry);
    return metric;
  });
  list.replaceChildren(...cards);
}

const pieInteractionTemplate = document.getElementById('pie-interaction-template');
const percentFormat = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 });

const pieEvents = new WeakMap();

export function renderPie(chart, entries, unit = 'item', { selectedId, onSelect } = {}) {
  const pie = chart.querySelector('.overview-pie');
  const plot = chart.querySelector('[data-pie-plot]');
  const labels = plot?.querySelector('[data-pie-callouts]');
  const leaders = plot?.querySelector('[data-pie-leaders]');
  pieEvents.get(pie)?.abort();
  pie.replaceChildren();
  labels?.replaceChildren();
  leaders?.replaceChildren();
  plot?.style.removeProperty('--callout-stack-height');
  pie.style.removeProperty('--pie');
  pie.classList.toggle('products-pie-selectable', Boolean(onSelect));
  const visibleEntries = entries.filter(({ count }) => count > 0);
  const total = visibleEntries.reduce((sum, entry) => sum + entry.count, 0);
  if (!total) return;

  const events = new AbortController();
  pieEvents.set(pie, events);
  const options = { signal: events.signal };

  const controls = pieInteractionTemplate.content.cloneNode(true);
  const raised = controls.querySelector('.overview-pie-raised');
  const selection = onSelect ? raised.cloneNode() : null;
  if (selection) {
    selection.classList.add('products-pie-selection');
    controls.prepend(selection);
  }
  const tooltip = controls.querySelector('.overview-pie-tooltip');
  const tooltipName = tooltip.querySelector('strong');
  const tooltipDetails = tooltip.querySelector('span');
  const stops = [];
  let cumulative = 0;
  let active = null;
  let selectedSlice = null;

  const slices = visibleEntries.map(({ id, label, count, color }) => {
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
    const share = count / total;
    const percentage = percentFormat.format(share);
    const countLabel = count + ' ' + unit + (count === 1 ? '' : 's');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'overview-pie-label';
    button.toggleAttribute('data-small-slice', share < .05);
    button.toggleAttribute('data-narrow-slice', share < .065);
    button.toggleAttribute('data-compact-slice', share < .095);
    button.textContent = percentage;
    const description = [label, percentage, countLabel].join(', ');
    button.setAttribute('aria-label', description);
    if (onSelect) button.setAttribute('aria-pressed', 'false');
    button.style.setProperty('--label-x', 50 + x * 36 + '%');
    button.style.setProperty('--label-y', 50 + y * 36 + '%');

    const slice = {
      id, button, label, end, x, y,
      details: percentage + ' \u00b7 ' + countLabel,
      fill: 'conic-gradient(transparent 0% ' + from + ', ' + stop + ', transparent ' + to + ' 100%)',
      liftX: x * 7 + 'px',
      liftY: y * 7 - 1 + 'px',
    };
    button.style.setProperty('--lift-x', slice.liftX);
    button.style.setProperty('--lift-y', slice.liftY);
    button.addEventListener('focus', () => showSlice(slice));
    button.addEventListener('click', () => activateSlice(slice));

    if (labels && leaders) {
      const callout = document.createElement('button');
      const leader = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      callout.type = 'button';
      callout.className = 'products-pie-callout';
      callout.dataset.side = x < 0 ? 'left' : 'right';
      callout.textContent = label;
      callout.setAttribute('aria-label', description);
      if (onSelect) callout.setAttribute('aria-pressed', 'false');
      callout.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') showSlice(slice);
      });
      callout.addEventListener('focus', () => showSlice(slice));
      callout.addEventListener('click', () => activateSlice(slice));
      labels.append(callout);
      leaders.append(leader);
      slice.callout = callout;
      slice.leader = leader;
      button.tabIndex = -1;
    }

    controls.append(button);
    return slice;
  });

  pie.style.setProperty('--pie', 'conic-gradient(' + stops.join(', ') + ')');
  pie.append(controls);
  if (plot && labels && leaders) {
    const resize = new ResizeObserver(() => positionCallouts(plot, pie, slices));
    resize.observe(plot);
    for (const slice of slices) resize.observe(slice.callout);
    events.signal.addEventListener('abort', () => resize.disconnect(), { once: true });
    positionCallouts(plot, pie, slices);
  }

  function activateSlice(slice) {
    showSlice(slice);
    onSelect?.(slice.id);
  }

  function paintSlice(layer, slice) {
    layer.hidden = !slice;
    if (!slice) return;
    layer.style.setProperty('--slice-fill', slice.fill);
    layer.style.setProperty('--lift-x', slice.liftX);
    layer.style.setProperty('--lift-y', slice.liftY);
  }

  function markSelected(slice, pressed) {
    if (!slice) return;
    for (const button of [slice.button, slice.callout]) {
      button?.setAttribute('aria-pressed', String(pressed));
      button?.toggleAttribute('data-selected', pressed);
    }
    slice.leader?.toggleAttribute('data-selected', pressed);
  }

  function setSelected(id) {
    const next = id ? slices.find(slice => slice.id === id) ?? null : null;
    if (!selection || next === selectedSlice) return;
    markSelected(selectedSlice, false);
    selectedSlice = next;
    markSelected(selectedSlice, true);
    paintSlice(selection, selectedSlice);
    paintSlice(raised, active === selectedSlice ? null : active);
  }

  function showSlice(slice) {
    if (active === slice) return;
    active?.button.removeAttribute('data-active');
    active?.callout?.removeAttribute('data-active');
    active?.leader?.removeAttribute('data-active');
    active = slice;
    paintSlice(raised, slice === selectedSlice ? null : slice);
    tooltip.hidden = !slice;
    if (!slice) return;

    slice.button.setAttribute('data-active', '');
    slice.callout?.setAttribute('data-active', '');
    slice.leader?.setAttribute('data-active', '');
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

  if (onSelect) {
    setSelected(selectedId);
    pie.addEventListener('click', event => {
      if (event.target !== pie) return;
      const slice = sliceAt(event);
      if (slice) activateSlice(slice);
    }, options);
  }
  pie.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') showSlice(sliceAt(event));
  }, options);
  pie.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !chart.querySelector(':focus-visible')) showSlice(null);
  }, options);
  pie.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') showSlice(sliceAt(event));
  }, options);
  plot?.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !chart.querySelector(':focus-visible')) showSlice(null);
  }, options);
  chart.addEventListener('focusout', event => {
    if (!chart.contains(event.relatedTarget)) showSlice(null);
  }, options);
  chart.addEventListener('keydown', event => {
    if (event.key === 'Escape') showSlice(null);
  }, options);
  document.addEventListener('pointerdown', event => {
    if (!chart.contains(event.target)) showSlice(null);
  }, options);

  return setSelected;
}

function positionCallouts(plot, pie, slices) {
  if (!plot.clientWidth) return;
  const gap = 5;
  const padding = 5;
  const sides = ['left', 'right'].map(side => slices
    .filter(({ callout }) => callout.dataset.side === side)
    .sort((a, b) => a.y - b.y)
    .map(slice => ({
      ...slice,
      width: slice.callout.offsetWidth,
      height: slice.callout.offsetHeight,
    })));

  // Reserve room for the longer stack, including names that wrap on a narrow screen.
  const requiredHeight = Math.max(...sides.map(stack =>
    stack.reduce((height, label) => height + label.height + gap, padding * 2)));
  const stackHeight = Math.ceil(requiredHeight) + 'px';
  if (plot.style.getPropertyValue('--callout-stack-height') !== stackHeight) {
    plot.style.setProperty('--callout-stack-height', stackHeight);
  }

  const bounds = plot.getBoundingClientRect();
  const circle = pie.getBoundingClientRect();
  const radius = circle.width / 2;
  const centerX = circle.left - bounds.left + radius;
  const centerY = circle.top - bounds.top + radius;

  for (const stack of sides) {
    let nextTop = padding;
    for (const label of stack) {
      const preferredTop = centerY + label.y * (radius + 6) - label.height / 2;
      label.top = Math.max(nextTop, preferredTop);
      nextTop = label.top + label.height + gap;
    }
    let nextBottom = bounds.height - padding;
    for (let index = stack.length - 1; index >= 0; index--) {
      const label = stack[index];
      label.top = Math.min(label.top, nextBottom - label.height);
      nextBottom = label.top - gap;
    }

    for (const { callout, leader, x, y, top, width, height } of stack) {
      callout.style.top = top + 'px';
      const left = callout.dataset.side === 'left';
      const labelX = left ? width : bounds.width - width;
      const labelY = top + height / 2;
      const anchorX = centerX + x * radius;
      const anchorY = centerY + y * radius;
      const elbowX = labelX + (left ? 4 : -4);
      const extendedX = anchorX + x * 6;
      const guideX = left ? Math.max(elbowX, extendedX) : Math.min(elbowX, extendedX);
      leader.setAttribute('points', [
        [anchorX, anchorY],
        [guideX, anchorY + y * 6],
        [elbowX, labelY],
        [labelX, labelY],
      ].map(point => point.join(',')).join(' '));
    }
  }
}
