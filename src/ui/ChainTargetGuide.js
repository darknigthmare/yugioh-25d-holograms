// Only public, stationary slots can anchor a guide. Piles and hands have
// no slot, and a moved card must never point to a later occupant.
export function chainRoutes(rows) {
  const routes = [];
  for (const link of rows) {
    if (!link.live || !link.source?.selector || !['pending','solving'].includes(link.status)) continue;
    const seen = new Set([link.source.selector]);
    for (const {selector} of link.targets) {
      if (!selector || seen.has(selector)) continue;
      seen.add(selector);
      routes.push({ n:link.n, side:link.source.side, from:link.source.selector, to:selector });
    }
  }
  return routes;
}

// Work in projected pixels. This also follows the CSS3D camera, which can
// reparent the field, and the independently scrolling compact mobile board.
export function chainCurve(from, to, n) {
  if (!from?.width || !to?.width || !from.height || !to.height) return null;
  const x = from.left + from.width / 2, y = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - x, dy = to.top + to.height / 2 - y;
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length < 20) return null;
  const ux = dx / length, uy = dy / length;
  const start = Math.min(length * .2, from.width * .28, from.height * .28);
  const end = length - Math.min(length * .24, to.width * .32, to.height * .32);
  const bend = Math.min(64, length * .24) * (n % 2 ? 1 : -1);
  const ex = x + end * ux, ey = y + end * uy;
  const cx = x + dx * .5 - uy * bend, cy = y + dy * .5 + ux * bend;
  const angle = Math.atan2(ey - cy, ex - cx) * 180 / Math.PI;
  return { d: `M${x + start*ux} ${y + start*uy} Q${cx} ${cy} ${ex} ${ey}`,
    tip: `translate(${ex} ${ey}) rotate(${angle})` };
}

export class ChainTargetGuide {
  constructor(doc) { this.doc = doc; }

  clear() {
    if (this.frame != null) this.doc.defaultView.cancelAnimationFrame(this.frame);
    this.frame = null;
    this.svg?.remove();
    this.svg = null;
  }

  show(rows) {
    this.clear();
    const routes = chainRoutes(rows);
    if (!routes.length || !this.doc.createElementNS) return;
    const host = this.doc.getElementById('parallax-container');
    if (!host) return;
    const make = (name, parent, attrs) => {
      const node = this.doc.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
      parent.appendChild(node);
      return node;
    };
    const svg = this.svg = make('svg', this.doc.body,
      { class:'chain-guide', 'aria-hidden':'true', focusable:'false' });
    const lines = routes.map(route => {
      const group = make('g', svg, { 'data-link':route.n, 'data-side':route.side });
      const base = make('path', group, { class:'chain-guide-edge' });
      const beam = make('path', group, { class:'chain-guide-beam' });
      const tip = make('path', group, { d:'M-14 -7 L0 0 L-14 7 L-10 0 Z', class:'chain-guide-tip' });
      return { route, group, base, beam, tip };
    });
    let lastClip;
    const paint = () => {
      if (this.svg !== svg) return;
      if (!host.isConnected || !svg.isConnected) { this.clear(); return; }
      const rect = host.getBoundingClientRect();
      const bounds = [rect.left, rect.top, rect.width, rect.height].join(' ');
      if (lastClip !== bounds) {
        lastClip = bounds;
        svg.setAttribute('viewBox', '0 0 ' + (rect.width || 1) + ' ' + (rect.height || 1));
        Object.assign(svg.style, { left:rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px' });
      }
      const boxes = new Map();
      const box = selector => {
        if (!boxes.has(selector)) {
          const r = this.doc.querySelector(selector)?.getBoundingClientRect();
          boxes.set(selector, r && { left:r.left-rect.left, top:r.top-rect.top, width:r.width, height:r.height });
        }
        return boxes.get(selector);
      };
      for (const line of lines) {
        const { route, group, base, beam, tip } = line;
        const path = chainCurve(box(route.from), box(route.to), route.n);
        if (!path) {
          if (line.d !== null) group.setAttribute('display','none');
          line.d = null;
        } else if (line.d !== path.d) {
          group.removeAttribute('display');
          base.setAttribute('d',path.d);
          beam.setAttribute('d',path.d);
          tip.setAttribute('transform',path.tip);
          line.d = path.d;
        }
      }
      this.frame = this.doc.defaultView.requestAnimationFrame(paint);
    };
    paint();
  }
}
