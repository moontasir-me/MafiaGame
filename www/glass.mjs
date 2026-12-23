/* Liquid Glass lens: bends whatever scrolls behind the floating tab bar at its rim.
   Only Chromium can use an SVG filter on a backdrop; everywhere else the CSS frosted glass stands alone. */
const chromium = typeof navigator !== "undefined" && !!navigator.userAgentData?.brands?.some(b => b.brand === "Chromium");
const calm = typeof matchMedia === "undefined" || matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches;
const weak = chromium && (navigator.deviceMemory || 8) < 4;
const NS = 'http://www.w3.org/2000/svg';
let size = '';

// Red and green carry how far, and which way, each pixel near the rim is pulled inwards.
export function rim(x, y, w, h, r, depth) {
  const cx = Math.max(r, Math.min(w - r, x)), cy = Math.max(r, Math.min(h - r, y));
  const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), edge = r - d;
  if (!d || edge < 0 || edge > depth) return [128, 128];
  const pull = (1 - edge / depth) ** 2;
  return [Math.round(128 - dx / d * pull * 127), Math.round(128 - dy / d * pull * 127)];
}
function map(w, h) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'), data = ctx.createImageData(w, h), r = Math.min(w, h) / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [red, green] = rim(x + .5, y + .5, w, h, r, r * .62), i = (y * w + x) * 4;
    data.data[i] = red; data.data[i + 1] = green; data.data[i + 2] = 128; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0); return canvas.toDataURL();
}
function lens() {
  const bar = document.querySelector('.kit-tabs'); if (!bar) return;
  const w = Math.round(bar.offsetWidth), h = Math.round(bar.offsetHeight), key = w + 'x' + h;
  if (!w || !h || key === size) return;
  size = key; document.querySelector('#glass-lens')?.closest('svg').remove();
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="glass-lens" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${map(w, h)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feDisplacementMap in="b" in2="m" scale="44" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  document.body.append(svg); document.documentElement.classList.add('has-lens');
}
if (typeof document !== 'undefined' && chromium && !calm && !weak) {
  let queued = 0; const queue = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; lens(); }); };
  queue(); addEventListener('resize', queue);
  new MutationObserver(queue).observe(document.querySelector('#app') || document.body, { childList: true });
}
