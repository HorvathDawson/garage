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

/** "165/55R14" -> section width and overall diameter, mm. */
function tyreDims(t: string | undefined, rimIn: number): { sw: number; od: number } | null {
  const m = t?.match(/(\d{3})\/(\d{2})\s*R?\s*(\d{2})/i);
  if (!m) return null;
  const sw = +m[1];
  return { sw, od: Number(m[3] || rimIn) * IN + 2 * sw * (+m[2] / 100) };
}

function geo(w: FlushWheel) {
  const half = (w.w * IN) / 2;
  const t = tyreDims(w.tyre, w.d);
  return { outer: half - w.et, inner: -(half + w.et), centre: -w.et, tyreOut: t ? t.sw / 2 - w.et : null, tyreIn: t ? -t.sw / 2 - w.et : null, t };
}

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
      else if (inp.value !== '' && !Number.isNaN(+inp.value)) cur[key] = +inp.value;
      draw();
    };
    inputs[key] = inp;
    lab.append(inp);
    form.append(lab);
  };
  field('d', 'Diameter (in)', { type: 'number', step: '1', min: '10', max: '18', inputmode: 'numeric' });
  field('w', 'Width (in)', { type: 'number', step: '0.5', min: '3', max: '12', inputmode: 'decimal' });
  field('et', 'Offset (mm)', { type: 'number', step: '1', min: '-60', max: '70', inputmode: 'numeric' });
  field('tyre', 'Tyre', { type: 'text', placeholder: '165/55R14', spellcheck: 'false' });

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'fc-svg');
  svg.setAttribute('viewBox', '0 0 640 270');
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
    // Drawing: x = lateral mm (scaled), y = radius. Hub face at x0.
    const k = 1.6, x0 = 360, yAxle = 250;
    const X = (mm: number) => x0 + mm * k;
    const ry = (mm: number) => yAxle - mm * 0.75;
    const parts: string[] = [];
    // ground-to-axle frame
    parts.push(`<line x1="${x0}" y1="10" x2="${x0}" y2="${yAxle}" class="fc-hub"/>`);
    parts.push(`<text x="${x0 + 4}" y="22" class="fc-t">hub face</text>`);
    const fenderX = X(r.tyreOut ?? r.outer);
    parts.push(`<line x1="${fenderX}" y1="10" x2="${fenderX}" y2="${yAxle}" class="fc-ref"/>`);
    parts.push(`<text x="${fenderX + 4}" y="36" class="fc-t fc-t--ref">flush line</text>`);
    const wheel = (w: FlushWheel, gg: ReturnType<typeof geo>, cls: string) => {
      const rimR = ry((w.d * IN) / 2), tyR = gg.t ? ry(gg.t.od / 2) : rimR;
      let sv = `<rect x="${X(gg.inner)}" y="${rimR}" width="${(gg.outer - gg.inner) * k}" height="${yAxle - rimR}" class="${cls}-rim"/>`;
      if (gg.tyreIn != null && gg.tyreOut != null)
        sv += `<rect x="${X(gg.tyreIn)}" y="${tyR}" width="${(gg.tyreOut - gg.tyreIn) * k}" height="${rimR - tyR}" rx="10" class="${cls}-tyre"/>`;
      return sv;
    };
    parts.push(wheel(cfg.stock, s, 'fc-stock'));
    parts.push(wheel(cur, g, 'fc-cur'));
    parts.push(`<text x="10" y="22" class="fc-t">dashed grey: stock 13x4 +45</text>`);
    parts.push(`<text x="10" y="${yAxle - 6}" class="fc-t">inboard</text><text x="630" y="${yAxle - 6}" text-anchor="end" class="fc-t">outboard</text>`);
    svg.innerHTML = parts.join('');
    svg.setAttribute('aria-label', `${cur.d}x${cur.w} ${cur.et >= 0 ? '+' : ''}${cur.et} against the flush line`);

    const rows: [string, string][] = [
      ['Rim lip vs flush wheel', fmt(g.outer - r.outer)],
      ['Inner rim vs stock wheel', fmt(-(g.inner - s.inner)) + ' further in'],
    ];
    if (g.tyreOut != null && r.tyreOut != null) rows.unshift(['Tyre face vs flush line', fmt(g.tyreOut - r.tyreOut)]);
    if (g.t && s.t) rows.push(['Tyre diameter vs stock', fmt(g.t.od - s.t.od).replace(' mm', ` mm (${Math.round(g.t.od)} mm)`)]);
    out.replaceChildren(...rows.map(([a, b]) => { const p = el('p'); p.append(el('span', {}, a), el('b', {}, b)); return p; }));
  }

  sync();
  return () => { root.textContent = ''; };
}
