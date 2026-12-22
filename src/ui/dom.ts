/** Tiny DOM helper. Text always goes through textContent, so generated lines can never inject markup. */
type Kid = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && typeof v !== 'string') (e as any)[k] = v; else e.setAttribute(k, String(v)); }
  for (const c of kids) if (c || c === '') e.append(c as Node | string); return e;
}
export const $ = (s: string) => document.querySelector(s) as HTMLElement;
export const mmss = (s: number) => { const t = Math.max(0, Math.ceil(s)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const P: Record<string, string> = {
  battery: 'M3 8h15v8H3zM19 10.5h2v3h-2zM5 10h7v4H5z', heart: 'M12 20 4.5 12.6a4.6 4.6 0 0 1 6.5-6.5l1 1 1-1a4.6 4.6 0 0 1 6.5 6.5z', eye: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zm10 3.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', phone: 'M7 2.5h10v19H7zM9 5v12h6V5zm2 13.3h2v1.2h-2z', map: 'M3 6l6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5zM9 5.8v10.4l6 2.3V8z', bag: 'M5 8h14l1 12H4zM9 8V6.5a3 3 0 0 1 6 0V8h-1.6V6.5a1.4 1.4 0 0 0-2.8 0V8z', gear: 'M10.4 2h3.2l.5 2.6 1.9.8L18.200 4l2.200 2.200-1.500 2.100.8 1.900 2.600.5v3.200l-2.600.5-.8 1.900 1.500 2.200-2.200 2.200-2.200-1.500-1.900.8-.5 2.600h-3.200l-.5-2.600-1.900-.8-2.200 1.500-2.200-2.200 1.500-2.200-.8-1.900L1.700 13.900v-3.200l2.600-.5.8-1.900-1.500-2.100L5.800 4l2.200 1.400 1.900-.8zM12 15.400a3.400 3.400 0 1 0 0-6.800 3.400 3.400 0 0 0 0 6.800z',
  dress: 'M8 3 3 6l1.500 5L7 10v11h10V10l2.500 1L21 6l-5-3-2 2.500h-4z',
  sound: 'M3 9v6h4l5 4.500V4.500L7 9zM14.500 8.200v7.600a4.200 4.200 0 0 0 0-7.600zM14.500 3.800v2.100a6.300 6.300 0 0 1 0 12.200v2.100a8.400 8.400 0 0 0 0-16.400z',
  mute: 'M3 9v6h4l5 4.500V4.500L7 9zM14.300 9.700l1.400-1.400 2.300 2.300 2.300-2.300 1.400 1.400-2.300 2.300 2.300 2.300-1.400 1.400-2.300-2.300-2.300 2.300-1.400-1.400 2.300-2.300z',
  check: 'M4 12.500l2-2 4 4 8-8 2 2-10 10z', run: 'M13.500 5.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.500 8l4-1.500 2.500 3.500 3 .8-.5 2-4-1-1.200-1.500-1 3.200 2.700 2.500 1 5.500h-2.200l-.8-4.500-3.500-3-1.500 3.500-4.500 1-.4-2 3.400-.8z',
};
export function icon(n: string, cls = '') { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic ' + cls); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path') as SVGPathElement; p.setAttribute('d', P[n]); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s as unknown as Node; }
