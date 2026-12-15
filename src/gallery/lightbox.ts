import { lenis } from '../runtime/loop';

// Shared lightbox for every [data-lb] button. A modal <dialog> gives Esc, inert background and focus restore;
// we add arrows, a Tab wrap, swipe and the Lenis pause. Group = the closest [data-lb-group].
const L = {
  en: { close: 'Close', prev: 'Previous image', next: 'Next image', label: 'Image viewer' },
  vi: { close: 'Đóng', prev: 'Ảnh trước', next: 'Ảnh sau', label: 'Trình xem ảnh' },
};
const btn = (cls: string, text: string) => Object.assign(document.createElement('button'), { type: 'button', className: cls, textContent: text });

export function openLightbox(opener: HTMLElement) {
  const group = opener.closest('[data-lb-group]') ?? document;
  const list = [...group.querySelectorAll<HTMLElement>('[data-lb]')];
  let i = Math.max(0, list.indexOf(opener));
  const t = L[document.documentElement.lang.startsWith('vi') ? 'vi' : 'en'];

  const d = document.createElement('dialog');
  d.className = 'lb';
  d.setAttribute('aria-label', t.label);
  const fig = document.createElement('figure');
  const img = document.createElement('img');
  const cap = document.createElement('figcaption');
  fig.append(img, cap);
  const close = btn('lb-x', '×'), prev = btn('lb-n lb-p', '‹'), next = btn('lb-n lb-q', '›');
  close.setAttribute('aria-label', t.close); prev.setAttribute('aria-label', t.prev); next.setAttribute('aria-label', t.next);
  const nav = list.length > 1;
  d.append(fig, close, ...(nav ? [prev, next] : []));

  const show = (n: number) => {
    i = (n + list.length) % list.length;
    const o = list[i], src = o.querySelector('img')!;
    img.removeAttribute('data-ready');
    img.onload = () => img.setAttribute('data-ready', '');
    img.src = o.dataset.full ?? src.currentSrc;
    img.alt = src.alt;
    cap.textContent = (nav ? `${i + 1} / ${list.length} · ` : '') + src.alt;
  };
  prev.onclick = () => show(i - 1);
  next.onclick = () => show(i + 1);
  close.onclick = () => d.close();
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('keydown', (e) => {
    if (nav && e.key === 'ArrowLeft') show(i - 1);
    else if (nav && e.key === 'ArrowRight') show(i + 1);
    else if (e.key === 'Tab') { // wrap inside the dialog
      const f = [...d.querySelectorAll<HTMLElement>('button')];
      const end = e.shiftKey ? f[0] : f.at(-1);
      if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0])!.focus(); }
    }
  });
  let x0 = 0;
  fig.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  fig.addEventListener('pointerup', (e) => { const dx = e.clientX - x0; if (nav && Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); });
  d.addEventListener('close', () => { d.remove(); lenis.start(); });

  document.body.append(d);
  show(i);
  lenis.stop();
  d.showModal();
  close.focus();
}
