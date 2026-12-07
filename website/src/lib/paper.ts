export function tornPaperEdge(side: 'top' | 'bottom', scale = 1) {
  const segments = 92;
  return Array.from({ length: segments + 1 }, (_, point) => {
    const index = side === 'top' ? point : segments - point;
    const contour = index + (side === 'top' ? 0 : 7.5);
    const fibers = ((index * index * 17 + index * 13 + 7) % 19 - 9) / 2.8;
    const depth = Math.max(4, 19 + 9 * Math.sin(contour * .063) + 5 * Math.sin(contour * .26) + 2 * Math.sin(contour * 1.27) + fibers);
    const x = (index / segments * 100).toFixed(2) + '%';
    const inset = (depth * scale).toFixed(1) + 'px';
    return `${x} ${side === 'top' ? inset : `calc(100% - ${inset})`}`;
  }).join(', ');
}
