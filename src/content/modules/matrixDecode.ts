/** Visual-only Matrix decoding. Never changes WhatsApp message text. */
const MASK = 'bhive-wag-matrix-mask';
const HOST = 'bhive-wag-matrix-host';
const CANVAS = 'bhive-wag-matrix-canvas';
const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZアイウエオカキクケコサシスセソタチツテト';
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const MAX_GLYPHS = 3500;

type Glyph = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  font: string;
  color: string;
  direction: CanvasDirection;
  cipher: string;
};
type Decoder = {
  root: Element;
  text: HTMLElement;
  canvas: HTMLCanvasElement;
  signature: string;
  width: number;
  height: number;
  allowHover: boolean;
  dispose: () => void;
  update: (allow: boolean) => void;
};
const decoders = new Map<HTMLElement, Decoder>();

function randomGlyph(): string {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '0';
}

function measure(text: HTMLElement, origin: DOMRect): Glyph[] | null {
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const glyphs: Glyph[] = [];
  let count = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || parent.closest('[aria-hidden="true"], button, [role="button"]')) continue;
    const style = getComputedStyle(parent);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    for (const part of segmenter.segment(node.textContent ?? '')) {
      if (++count > MAX_GLYPHS) return null;
      if (/^\s+$/u.test(part.segment)) continue;
      range.setStart(node, part.index);
      range.setEnd(node, part.index + part.segment.length);
      const rect = range.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      glyphs.push({
        text: part.segment,
        x: rect.left - origin.left,
        y: rect.top - origin.top,
        width: rect.width,
        height: rect.height,
        font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
        color: style.color,
        direction: style.direction === 'rtl' ? 'rtl' : 'ltr',
        cipher: randomGlyph(),
      });
    }
  }
  return glyphs.length ? glyphs : null;
}

function createDecoder(text: HTMLElement, root: Element, allowHover: boolean): Decoder | null {
  const bounds = text.getBoundingClientRect();
  if (bounds.width < 1 || bounds.height < 1 || bounds.width > 2200 || bounds.height > 2400)
    return null;
  const glyphs = measure(text, bounds);
  if (!glyphs) return null;
  const canvas = document.createElement('canvas');
  canvas.className = CANVAS;
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) return null;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  // Allow a small buffer for glyph ascenders and overhangs.
  const padding = 3;
  const width = Math.ceil(bounds.width) + padding * 2;
  const height = Math.ceil(bounds.height) + padding * 2;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.left = '0px';
  canvas.style.top = '0px';
  text.classList.add(HOST);
  text.append(canvas);
  const origin = canvas.getBoundingClientRect();
  canvas.style.left = `${bounds.left - origin.left - padding}px`;
  canvas.style.top = `${bounds.top - origin.top - padding}px`;
  context.setTransform(scale, 0, 0, scale, padding * scale, padding * scale);
  context.textBaseline = 'middle';
  let frame = 0;
  let hovering = false;
  let permitted = allowHover;
  let disposed = false;

  function stop(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function paint(revealed: number, shuffle: boolean): void {
    if (!context) return;
    context.clearRect(-padding, -padding, width, height);
    for (let i = 0; i < glyphs!.length; i++) {
      const g = glyphs![i];
      const decoded = i < revealed;
      if (shuffle && !decoded && Math.random() < 0.24) g.cipher = randomGlyph();
      context.font = decoded
        ? g.font
        : `${Math.max(9, Math.min(g.height * 0.78, 18))}px Consolas, monospace`;
      context.fillStyle = decoded ? g.color : '#39ff78';
      context.direction = g.direction;
      context.textAlign = 'center';
      context.fillText(
        decoded ? g.text : g.cipher,
        g.x + g.width / 2,
        g.y + g.height / 2,
        Math.max(1, g.width),
      );
    }
  }
  function conceal(): void {
    stop();
    hovering = false;
    paint(0, false);
    canvas.hidden = false;
    text.classList.add(MASK);
  }
  function finish(): void {
    stop();
    text.classList.remove(MASK);
    canvas.hidden = true;
  }
  function reveal(): void {
    if (disposed || !permitted || hovering) return;
    hovering = true;
    if (reducedMotion.matches) {
      finish();
      return;
    }
    const start = performance.now();
    const duration = Math.min(1800, Math.max(420, glyphs!.length * 4));
    let lastPaint = -Infinity;
    const tick = (time: number): void => {
      frame = 0;
      if (disposed || !hovering || !permitted || !root.isConnected || !text.isConnected) return;
      const progress = Math.max(0, Math.min(1, (time - start) / duration));
      if (progress >= 1) {
        finish();
        return;
      }
      if (time - lastPaint >= 1000 / 30) {
        paint(Math.floor(progress * glyphs!.length), true);
        lastPaint = time;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  const onEnter = (): void => reveal();
  const onLeave = (): void => conceal();
  const onMotionChange = (): void => {
    if (hovering && reducedMotion.matches) finish();
  };
  root.addEventListener('pointerenter', onEnter);
  root.addEventListener('pointerleave', onLeave);
  reducedMotion.addEventListener('change', onMotionChange);
  conceal();
  if (permitted && root.matches(':hover')) reveal();

  return {
    root,
    text,
    canvas,
    signature: text.textContent ?? '',
    width: bounds.width,
    height: bounds.height,
    allowHover,
    update(allow) {
      if (allow === permitted) return;
      permitted = allow;
      conceal();
      if (allow && root.matches(':hover')) reveal();
    },
    dispose() {
      disposed = true;
      stop();
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      reducedMotion.removeEventListener('change', onMotionChange);
      canvas.remove();
      text.classList.remove(MASK, HOST);
    },
  };
}

export function clearMatrixDecode(): void {
  for (const decoder of decoders.values()) decoder.dispose();
  decoders.clear();
}

/** Reconcile only real message bodies under the existing conversation blur targets. */
export function syncMatrixDecode(
  roots: ReadonlySet<Element>,
  enabled: boolean,
  allowHover: boolean,
): void {
  if (!enabled) {
    clearMatrixDecode();
    return;
  }
  const candidates = new Map<HTMLElement, Element>();
  for (const root of roots) {
    if (
      !root.closest('#main') ||
      !root.matches('.message-in,.message-out,[data-testid="msg-container"]')
    )
      continue;
    for (const text of root.querySelectorAll<HTMLElement>('.selectable-text')) {
      if (
        text.parentElement?.closest('.selectable-text') ||
        text.closest('header,footer,[contenteditable="true"]')
      )
        continue;
      if (!text.textContent?.trim()) continue;
      const rect = text.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth)
        continue;
      candidates.set(text, root);
    }
  }
  for (const [text, decoder] of decoders) {
    const rect = text.getBoundingClientRect();
    if (
      candidates.get(text) !== decoder.root ||
      !decoder.canvas.isConnected ||
      decoder.signature !== text.textContent ||
      Math.abs(rect.width - decoder.width) > 1 ||
      Math.abs(rect.height - decoder.height) > 1
    ) {
      decoder.dispose();
      decoders.delete(text);
    } else decoder.update(allowHover);
  }
  for (const [text, root] of candidates) {
    if (decoders.has(text)) continue;
    const decoder = createDecoder(text, root, allowHover);
    if (decoder) decoders.set(text, decoder);
  }
}
