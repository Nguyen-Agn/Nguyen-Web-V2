// Five nested pixel-grid masks (SVG data URIs, same seed so each level is a superset of the previous one).
// Stepping mask-image through them dissolves an element in with big square "pixels", at no per-frame JS cost.
export function pixelMasks(cols = 24, rows = 15, levels = [0.1, 0.28, 0.5, 0.74, 0.92]): string[] {
  let s = 7;
  const r = Array.from({ length: cols * rows }, () => (s = (s * 16807) % 2147483647) / 2147483647);
  return levels.map((t) => {
    const d = r.flatMap((v, i) => (v < t ? [`M${i % cols} ${Math.floor(i / cols)}h1v1h-1z`] : [])).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${cols} ${rows}' preserveAspectRatio='none' shape-rendering='crispEdges'><path d='${d}'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  });
}
