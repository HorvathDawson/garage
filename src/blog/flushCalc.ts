/* ============================================================
   Wheel fitment calculator for posts: `<div class="flush-calc"
   data-flush='{...}'></div>`. Plain DOM + SVG, no deps.

   Positions are mm from the hub face, + = outboard:
     outer bead seat = W/2 - ET,  inner = -(W/2 + ET),
     tyre centre = -ET, tyre faces = -ET ± section/2.
   The flange lip adds the same ~12 mm on every wheel, so it
   cancels when two wheels are compared.
   ============================================================ */

export interface FlushWheel { label: string; d: number; w: number; et: number; tyre?: string }
export interface FlushConfig { ref: FlushWheel; stock: FlushWheel; presets: FlushWheel[] }

const IN = 25.4;

/** What the number fields accept; anything outside isn't drawn, and is pulled to the nearest limit on leaving the field. */
const LIMITS = { d: [10, 18], w: [3, 12], et: [-60, 70] } as const;
const within = (v: number, [min, max]: readonly [number, number]) => v >= min && v <= max;

/** "165/55R14" -> section width and overall diameter, mm. Null for a size no car tyre comes in. */
function tyreDims(t: string | undefined): { sw: number; od: number } | null {
  const m = t?.match(/(\d{3})\/(\d{2})\s*R?\s*(\d{2})/i);
  if (!m) return null;
  const sw = +m[1];
  if (!within(sw, [125, 355]) || !within(+m[2], [20, 90]) || !within(+m[3], LIMITS.d)) return null;
  return { sw, od: +m[3] * IN + 2 * sw * (+m[2] / 100) };
}

function geo(w: FlushWheel) {
  const half = (w.w * IN) / 2;
  const t = tyreDims(w.tyre);
  return { outer: half - w.et, inner: -(half + w.et), centre: -w.et, tyreOut: t ? t.sw / 2 - w.et : null, tyreIn: t ? -t.sw / 2 - w.et : null, t };
}

/** Distance inboard of a reference, in words: positive is further in. */
const side = (v: number) => (Math.round(v) === 0 ? 'same' : `${Math.abs(Math.round(v))} mm further ${v > 0 ? 'in' : 'out'}`);
const fmt = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(Math.round(v))} mm`;
const NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text) e.textContent = text;
  return e;
}

export function mountFlush(root: HTMLElement, json: string): () => void {
  let cfg: FlushConfig;
  try { cfg = JSON.parse(json); } catch { root.textContent = 'Calculator settings could not be read.'; return () => {}; }
  root.textContent = '';
  const cur: FlushWheel = { ...cfg.presets[0] };

  const presets = el('div', { class: 'fc-presets' });
  cfg.presets.forEach((p) => {
    const b = el('button', { type: 'button' }, p.label);
    b.onclick = () => { Object.assign(cur, p); sync(); };
    presets.append(b);
  });

  const form = el('div', { class: 'fc-form' });
  const inputs: Record<string, HTMLInputElement> = {};
  const field = (key: 'd' | 'w' | 'et' | 'tyre', label: string, attrs: Record<string, string>) => {
    const lab = el('label', {}, label);
    const inp = el('input', attrs);
    inp.oninput = () => {
      if (key === 'tyre') cur.tyre = inp.value;
      else if (inp.value !== '' && within(+inp.value, LIMITS[key])) cur[key] = +inp.value;
      draw();
    };
    if (key !== 'tyre') {
      const [min, max] = LIMITS[key];
      inp.min = String(min);
      inp.max = String(max);
      inp.onchange = () => {
        if (inp.value !== '') cur[key] = Math.min(max, Math.max(min, +inp.value));
        inp.value = String(cur[key]);
        draw();
      };
    }
    inputs[key] = inp;
    lab.append(inp);
    form.append(lab);
  };
  field('d', 'Diameter (in)', { type: 'number', step: '1', inputmode: 'numeric' });
  field('w', 'Width (in)', { type: 'number', step: '0.5', inputmode: 'decimal' });
  field('et', 'Offset (mm)', { type: 'number', step: '1', inputmode: 'numeric' });
  field('tyre', 'Tyre', { type: 'text', placeholder: '165/55R14', spellcheck: 'false' });

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'fc-svg');
  svg.setAttribute('viewBox', '0 0 640 450');
  svg.setAttribute('role', 'img');
  const out = el('div', { class: 'fc-out' });
  root.append(presets, form, svg, out);

  function sync() {
    inputs.d.value = String(cur.d);
    inputs.w.value = String(cur.w);
    inputs.et.value = String(cur.et);
    inputs.tyre.value = cur.tyre ?? '';
    draw();
  }

  function draw() {
    const g = geo(cur), r = geo(cfg.ref), s = geo(cfg.stock);
    // The right-front corner as you'd see it standing in front of the car,
    // to scale. Car centre is to the left. x = mm out from the hub face.
    const sc = 0.6, x0 = 330, yAxle = 262;
    const X = (mm: number) => x0 + mm * sc;
    const Y = (mm: number) => yAxle - mm * sc;
    const parts: string[] = [];
    const refR = r.t ? r.t.od / 2 : (cfg.ref.d * IN) / 2;
    const bodyX = X(r.tyreOut ?? r.outer);
    const lipY = Y(refR + 35), topY = Y(refR + 110);
    // tyre seen head-on: tall rounded block, sidewalls bulge a little near the ground
    const tyre = (gg: ReturnType<typeof geo>, w: FlushWheel, cls: string) => {
      const R = gg.t ? gg.t.od / 2 : (w.d * IN) / 2;
      const xi = X(gg.tyreIn ?? gg.inner), xo = X(gg.tyreOut ?? gg.outer), yt = Y(R), yb = Y(-R);
      const rc = Math.min(22, (xo - xi) / 3), bul = 4;
      return `<path d="M${xi + rc} ${yt} L${xo - rc} ${yt} Q${xo} ${yt} ${xo} ${yt + rc} L${xo} ${Y(-R * 0.55)} Q${xo + bul} ${yb - rc} ${xo - rc * 0.6} ${yb} L${xi + rc * 0.6} ${yb} Q${xi - bul} ${yb - rc} ${xi} ${Y(-R * 0.55)} L${xi} ${yt + rc} Q${xi} ${yt} ${xi + rc} ${yt} Z" class="${cls}"/>`;
    };
    parts.push(tyre(g, cur, 'fc-cur-tyre'));
    // tread grooves
    if (g.tyreIn != null && g.tyreOut != null) {
      const R = g.t!.od / 2;
      for (const f of [0.3, 0.5, 0.7]) {
        const x = X(g.tyreIn + (g.tyreOut - g.tyreIn) * f);
        parts.push(`<line x1="${x}" y1="${Y(R) + 3}" x2="${x}" y2="${Y(-R) - 3}" class="fc-groove"/>`);
      }
    }
    // the rim's outer lip shows as a thin bright edge on the outside of the tyre
    parts.push(`<rect x="${X(g.outer) - 2}" y="${Y((cur.d * IN) / 2 + 12)}" width="4" height="${((cur.d * IN) + 24) * sc}" rx="2" class="fc-cur-lip"/>`);
    parts.push(tyre(s, cfg.stock, 'fc-stock-tyre'));
    // body: fender top, outer side down to the arch lip
    parts.push(`<path d="M0 ${topY} L${bodyX - 8} ${topY} Q${bodyX} ${topY} ${bodyX} ${topY + 8} L${bodyX} ${lipY - 6} Q${bodyX} ${lipY} ${bodyX - 6} ${lipY} L0 ${lipY} Z" class="fc-body"/>`);
    parts.push(`<text x="10" y="${topY + 18}" class="fc-t">body (fender)</text>`);
    parts.push(`<line x1="${bodyX}" y1="${lipY}" x2="${bodyX}" y2="${Y(-refR) + 4}" class="fc-ref"/>`);
    parts.push(`<text x="${bodyX + 6}" y="${lipY + 4}" class="fc-t fc-t--ref">side of the body</text>`);
    const ground = Y(-(g.t ? g.t.od / 2 : (cur.d * IN) / 2));
    parts.push(`<line x1="0" y1="${ground}" x2="640" y2="${ground}" class="fc-ground"/>`);
    parts.push(`<text x="10" y="${ground - 6}" class="fc-t">← car centre</text><text x="630" y="${ground - 6}" text-anchor="end" class="fc-t">outside →</text>`);
    parts.push(`<text x="10" y="${ground + 18}" class="fc-t">Standing in front of the car, to scale. Dashed: stock tyre.</text>`);
    svg.innerHTML = parts.join('');
    svg.setAttribute('aria-label', `${cur.d}x${cur.w} ${cur.et >= 0 ? '+' : ''}${cur.et} against the flush line`);

    const rows: [string, string][] = [
      ['Rim lip vs flush wheel', fmt(g.outer - r.outer)],
      ['Inner rim vs stock wheel', side(s.inner - g.inner)],
    ];
    if (g.tyreOut != null && r.tyreOut != null) rows.unshift(['Tyre face vs flush line', fmt(g.tyreOut - r.tyreOut)]);
    if (g.t && s.t) rows.push(['Tyre diameter vs stock', fmt(g.t.od - s.t.od).replace(' mm', ` mm (${Math.round(g.t.od)} mm)`)]);
    out.replaceChildren(...rows.map(([a, b]) => { const p = el('p'); p.append(el('span', {}, a), el('b', {}, b)); return p; }));
  }

  sync();
  return () => { root.textContent = ''; };
}
