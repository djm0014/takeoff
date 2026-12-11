/**
 * Drawing sheets to a PDF on the phone (Dec 2, 2026). iPhone won't open the
 * print screen from a home-screen app, so the sheets go out as a PDF through
 * the share sheet (Print, Messages, Mail, Files). Each page is drawn to an
 * image at 200 dpi (less on big paper) and placed full size on a page of its
 * paper size, so it prints at the drawing's scale.
 *
 * The page SVG is styled by the app's CSS; an SVG drawn as an image can't see
 * that, so every element's computed style is written onto it first. Lines that
 * keep their width on screen (non-scaling-stroke) get their width in drawing
 * units instead, so they print the same weight as on the page preview.
 */
import { DPI } from './page';

const enc = new TextEncoder();

/** A PDF of full-page JPEG images, one per page; each page is `pt` points (72 to the inch), letter when left out. */
export function jpegsToPdf(pages: { jpeg: Uint8Array; w: number; h: number; pt?: { w: number; h: number } }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (p: Uint8Array | string) => {
    const b = typeof p === 'string' ? enc.encode(p) : p;
    parts.push(b);
    size += b.length;
  };
  const obj = (n: number, body: (Uint8Array | string)[]) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push('\nendobj\n');
  };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[^\x00-\x7f]/g, '~'));
  const n = pages.length;
  // 1 catalog, 2 pages, then per page: page, contents, image.
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`]);
  pages.forEach((p, i) => {
    const pg = 3 + i * 3;
    const pw = Math.round(p.pt?.w ?? 612);
    const ph = Math.round(p.pt?.h ?? 792);
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(pg, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${pg + 2} 0 R >> >> /Contents ${pg + 1} 0 R >>`]);
    obj(pg + 1, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
    obj(pg + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, '\nendstream']);
  });
  const xref = size;
  const count = 3 + n * 3;
  let x = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let k = 1; k < count; k++) x += `${String(offsets[k]).padStart(10, '0')} 00000 n \n`;
  push(x);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'paint-order', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing'];

/** Write each element's computed look onto it, so the SVG draws the same as an image. */
function inlineStyles(root: SVGSVGElement): void {
  const rootM = root.getScreenCTM();
  const inv = rootM?.inverse();
  // Read every element's look first, then write: writing the page's own style first would lose the line weights it sets.
  const todo: [SVGElement, string][] = [];
  for (const el of [root, ...root.querySelectorAll<SVGElement>('*')]) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') {
      todo.push([el, 'display:none']);
      continue;
    }
    let st = PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';');
    let sw = parseFloat(cs.getPropertyValue('stroke-width')) || 0;
    let dash = cs.getPropertyValue('stroke-dasharray');
    if (cs.getPropertyValue('vector-effect') === 'non-scaling-stroke' && inv && el instanceof SVGGraphicsElement) {
      const m = el.getScreenCTM();
      if (m) {
        const k = inv.multiply(m);
        const scale = Math.hypot(k.a, k.b) || 1;
        sw = sw / scale;
        if (dash && dash !== 'none') dash = dash.split(/[\s,]+/).map((d) => `${(parseFloat(d) || 0) / scale}`).join(' ');
      }
    }
    st += `;stroke-width:${sw};stroke-dasharray:${dash || 'none'};vector-effect:none`;
    todo.push([el, st]);
  }
  for (const [el, st] of todo) el.setAttribute('style', st);
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, bad) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => bad(new Error('The page could not be drawn.'));
    img.src = src;
  });

/** Page SVGs (from pageSvg) to a PDF, a page at a time. */
export async function pagesToPdf(svgs: string[], onPage?: (i: number) => void, dpi = 200): Promise<Blob> {
  const holder = document.createElement('div');
  document.body.append(holder);
  const out: { jpeg: Uint8Array; w: number; h: number; pt: { w: number; h: number } }[] = [];
  try {
    for (let i = 0; i < svgs.length; i++) {
      onPage?.(i);
      // The page's size from its own SVG (8½×11 up to 24×36).
      const PW = Number(/^<svg\b[^>]*\swidth="([\d.]+)"/.exec(svgs[i]!)?.[1] ?? 8.5 * DPI);
      const PH = Number(/^<svg\b[^>]*\sheight="([\d.]+)"/.exec(svgs[i]!)?.[1] ?? 11 * DPI);
      const inW = PW / DPI;
      const inH = PH / DPI;
      // Big paper at a lower dpi: iPhone won't draw a picture much over 16 million pixels.
      const d = Math.min(dpi, Math.sqrt(16e6 / (inW * inH)));
      const W = Math.round(inW * d);
      const H = Math.round(inH * d);
      holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${PW}px;height:${PH}px;overflow:hidden;pointer-events:none`;
      holder.innerHTML = svgs[i]!;
      const svg = holder.querySelector('svg')!;
      svg.setAttribute('width', String(PW));
      svg.setAttribute('height', String(PH));
      inlineStyles(svg);
      svg.removeAttribute('class');
      const text = new XMLSerializer().serializeToString(svg);
      const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
      try {
        const img = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(img, 0, 0, W, H);
        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9));
        if (!blob) throw new Error('The page could not be saved as an image.');
        out.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: W, h: H, pt: { w: inW * 72, h: inH * 72 } });
        canvas.width = canvas.height = 0;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  } finally {
    holder.remove();
  }
  return new Blob([jpegsToPdf(out) as BlobPart], { type: 'application/pdf' });
}
