/** Decorative, local-only Matrix rain. No chat data is used. */
const names = ['ROSS', 'NEBULA', 'TRA', 'CHI', 'BLOSSOM', 'ORHAN', 'OHEE'];
const glyphs =
  'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function mountLockRain(shadow: ShadowRoot, form: HTMLFormElement): () => void {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;display:block;width:100vw;height:100vh;max-width:none;max-height:none;pointer-events:none;z-index:0;opacity:1;background:#000;';
  form.style.position = 'relative';
  form.style.zIndex = '1';
  form.style.background = '#000';
  form.style.isolation = 'isolate';
  shadow.insertBefore(canvas, form);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => canvas.remove();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0,
    width = 0,
    height = 0,
    previous = 0;
  const cell = 16;
  type Stream = {
    y: number;
    speed: number;
    word: string;
    length: number;
    phase: number;
  };
  let streams: Stream[] = [];
  const randomWord = () => names[Math.floor(Math.random() * names.length)];
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    if (width < 1 || height < 1) return;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    streams = Array.from({ length: Math.ceil(width / cell) }, (_, i) => ({
      y: Math.random() * (height + 350) - 200,
      speed: 75 + Math.random() * 150,
      word: i % 3 === 0 ? names[Math.floor(i / 3) % names.length] : '',
      length: 15 + Math.floor(Math.random() * 25),
      phase: Math.floor(Math.random() * 100),
    }));
  }
  function paint(dt: number) {
    const c = ctx!;
    c.clearRect(0, 0, width, height);
    c.font = 'bold 15px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    streams.forEach((s, i) => {
      s.y += dt * s.speed;
      if (s.y - s.length * cell > height) {
        s.y = -Math.random() * 300;
        s.word = i % 3 === 0 ? randomWord() : '';
        s.phase++;
      }
      for (let j = s.length - 1; j >= 0; j--) {
        const y = s.y - j * cell;
        if (y < -cell || y > height + cell) continue;
        // Head moves downward; word reads top-to-bottom within the stream.
        const wordIndex = s.word.length - 1 - j;
        const named = wordIndex >= 0 && wordIndex < s.word.length;
        const ch = named
          ? s.word[wordIndex]
          : glyphs[(i * 17 + j * 11 + s.phase + Math.floor(s.y / cell)) % glyphs.length];
        const alpha = named ? 0.92 : Math.max(0.04, 0.85 * Math.pow(1 - j / s.length, 1.5));
        c.fillStyle = j === 0 ? '#c7ffda' : `rgba(0,255,95,${alpha})`;
        c.shadowColor = '#00ff66';
        c.shadowBlur = j === 0 || named ? 8 : 0;
        c.fillText(ch, i * cell + cell / 2, y);
      }
    });
    c.shadowBlur = 0;
    // Leave an entirely clear area over the PIN card, including its border.
    const bounds = canvas.getBoundingClientRect();
    const box = form.getBoundingClientRect();
    c.clearRect(
      box.left - bounds.left - 2,
      box.top - bounds.top - 2,
      box.width + 4,
      box.height + 4,
    );
  }
  function tick(time: number) {
    if (!canvas.isConnected) return;
    if (time - previous >= 33) {
      paint(previous ? Math.min((time - previous) / 1000, 0.1) : 0);
      previous = time;
    }
    frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (document.hidden) return;
    resize();
    paint(0);
    if (!motion.matches) frame = requestAnimationFrame(tick);
  }
  window.addEventListener('resize', restart);
  const observer = new ResizeObserver(() => {
    if (motion.matches && !document.hidden) paint(0);
  });
  observer.observe(form);
  motion.addEventListener('change', restart);
  document.addEventListener('visibilitychange', restart);
  restart();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('resize', restart);
    motion.removeEventListener('change', restart);
    document.removeEventListener('visibilitychange', restart);
    canvas.remove();
  };
}
