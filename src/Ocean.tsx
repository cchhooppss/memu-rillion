import { useEffect, useRef, type CSSProperties } from 'react';
import './ocean.css';

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const fade = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const wrap = (value: number, range: number) => ((value % range) + range) % range;
const seed = (n: number) => {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function fish(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, direction: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.44, 0, 0, Math.PI * 2);
  ctx.moveTo(x - direction * size * 0.8, y);
  ctx.lineTo(x - direction * size * 1.8, y - size * 0.6);
  ctx.lineTo(x - direction * size * 1.8, y + size * 0.6);
  ctx.closePath();
  ctx.fill();
}

/** Local rendering of the reference's fish, marine snow, light chains and wreck. */
function drawFauna(ctx: CanvasRenderingContext2D, width: number, height: number, depth: number, time: number) {
  ctx.clearRect(0, 0, width, height);
  const deep = fade(500, 2500, depth);
  const count = width < 300 ? 12 : 22;

  // Fish pass behind the UI; two schools move at different parallax speeds.
  for (let i = 0; i < count; i++) {
    const direction = i % 3 === 0 ? -1 : 1;
    const x = wrap(seed(i + 1) * (width + 70) + time * (5 + seed(i + 2) * 10) * direction, width + 70) - 35;
    const y = wrap(height * (0.3 + seed(i + 9) * 0.9) - depth * (0.025 + seed(i + 4) * 0.03), height * 0.9) + height * 0.08 + Math.sin(time * 1.2 + i) * 4;
    const size = 2.5 + seed(i + 7) * 4;
    ctx.fillStyle = `rgba(2,12,24,${0.5 + seed(i + 6) * 0.35})`;
    fish(ctx, x, y, size, direction);
    if (deep > 0.1 && i % 3 === 0) {
      ctx.fillStyle = `rgba(120,218,235,${deep * (0.3 + 0.2 * Math.sin(time * 2 + i))})`;
      ctx.fillRect(Math.round(x + direction * size * 0.4), Math.round(y - 1), 1, 1);
    }
  }

  // A tighter school is most visible near the sunlit surface.
  const schoolOpacity = 1 - fade(400, 1400, depth);
  if (schoolOpacity > 0) {
    ctx.fillStyle = `rgba(2,14,26,${schoolOpacity * 0.8})`;
    const schoolX = wrap(time * 9 + width * 0.12, width + 150) - 60;
    for (let i = 0; i < 9; i++) {
      fish(ctx, schoolX + i * 12, height * 0.48 + Math.sin(time * 1.5 + i) * 4 + i % 3 * 9 - depth * 0.025, 3, 1);
    }
  }

  // Siphonophore-like chains of small lights, as in the original deep ocean.
  const lights = fade(450, 900, depth) * (1 - fade(2700, 3600, depth));
  if (lights > 0) {
    for (let chain = 0; chain < 2; chain++) {
      for (let i = 0; i < 22; i++) {
        const x = width * (0.12 + i * 0.033) + Math.sin(time * 0.2 + chain) * 12;
        const y = height * (0.53 + chain * 0.21) + Math.sin(time * 0.7 + i * 0.55) * 12 - depth % 800 * 0.035;
        ctx.fillStyle = `rgba(77,227,255,${lights * (0.25 + 0.2 * Math.sin(time * 3 + i))})`;
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    }
  }

  // A broken ship rests in the deep-water band.
  const wreckOpacity = fade(2800, 3500, depth) * (1 - fade(4300, 4900, depth));
  if (wreckOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = wreckOpacity;
    ctx.translate(width * 0.52, height * 0.73 - (depth - 3800) * 0.045);
    ctx.scale(Math.min(1, width / 380), Math.min(1, width / 380));
    ctx.rotate(0.06);
    ctx.fillStyle = '#020a12';
    ctx.beginPath();
    ctx.moveTo(-90, -4); ctx.lineTo(20, -4); ctx.lineTo(30, 12); ctx.lineTo(-100, 12); ctx.closePath(); ctx.fill();
    ctx.fillRect(-70, -14, 65, 10);
    for (let i = 0; i < 3; i++) ctx.fillRect(-63 + i * 22, -26, 6, 12);
    ctx.fillRect(45, 1, 45, 12);
    ctx.fillRect(-80, -31, 1, 27);
    ctx.fillStyle = '#214359';
    for (let i = 0; i < 8; i++) ctx.fillRect(-75 + i * 10, 1, 2, 2);
    ctx.restore();
  }

  // Sparse bioluminescence replaces surface fish highlights in the trench.
  const glow = fade(3000, 4300, depth);
  for (let i = 0; i < 16 && glow > 0; i++) {
    const x = seed(i + 200) * width + Math.sin(time + i) * 4;
    const y = height * (0.2 + seed(i + 220) * 0.65);
    ctx.fillStyle = `rgba(${i % 2 ? '255,93,143' : '77,227,255'},${glow * (0.2 + 0.2 * Math.sin(time * 2 + i))})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Marine snow moves at two speeds; camera depth moves it upward during dives.
  for (let i = 0; i < (width < 300 ? 55 : 100); i++) {
    const near = i % 4 === 0;
    const x = wrap(seed(i + 400) * width + Math.sin(time * 0.3 + i) * 5, width);
    const y = wrap(seed(i + 500) * height + time * (near ? 4 : 1.5) - depth * (near ? 0.12 : 0.045), height);
    ctx.fillStyle = `rgba(200,235,255,${near ? 0.28 : 0.13})`;
    ctx.fillRect(Math.round(x), Math.round(y), near ? 1.2 : 0.7, near ? 1.2 : 0.7);
  }

  // Small streams of bubbles rise from the kelp rather than covering the prompt.
  for (let i = 0; i < 12; i++) {
    const x = width * (i % 2 ? 0.84 : 0.13) + Math.sin(time + i * 2) * 6;
    const y = height - wrap(time * (5 + i % 3) + i * 31 + depth * 0.08, height);
    ctx.strokeStyle = `rgba(155,217,239,${0.15 * (1 - deep * 0.55)})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.arc(x, y, 1 + i % 3, 0, Math.PI * 2); ctx.stroke();
  }
}

export function Ocean({ depth: actualDepth, maxDepth, intro }: { depth: number; maxDepth: number; intro: boolean }) {
  // Stretch the scenery across the whole question set, ending at the seabed.
  const depth = clamp(actualDepth / maxDepth) * 5000;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const depthRef = useRef(depth);
  const repaint = useRef<(() => void) | null>(null);

  useEffect(() => {
    depthRef.current = depth;
    repaint.current?.();
  }, [depth]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let lastDraw = 0;
    const paint = (time: number) => drawFauna(ctx, canvas.width, canvas.height, depthRef.current, motion.matches ? 0 : time / 1000);
    const tick = (time: number) => {
      if (time - lastDraw >= 1000 / 30) { paint(time); lastDraw = time; }
      frame = requestAnimationFrame(tick);
    };
    const updatePlayback = () => {
      cancelAnimationFrame(frame);
      paint(performance.now());
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      // Half-resolution canvas deliberately preserves the reference's pixel look.
      canvas.width = Math.ceil(canvas.clientWidth / 2);
      canvas.height = Math.ceil(canvas.clientHeight / 2);
      paint(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    repaint.current = () => { if (motion.matches) paint(0); };
    motion.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);
    resize();
    updatePlayback();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', updatePlayback);
      document.removeEventListener('visibilitychange', updatePlayback);
      repaint.current = null;
    };
  }, []);

  const mid = fade(350, 1500, depth);
  const trench = fade(2600, 4300, depth);
  return <div className={`ocean ${intro ? 'ocean-surface' : 'ocean-submerged'}`} aria-hidden="true"
    data-zone={depth < 1000 ? 'sunlight' : depth < 3000 ? 'midnight' : 'abyss'}
    style={{ '--camera-shift': `${-Math.min(depth, 5000) * 0.008}vh` } as CSSProperties}>
    <div className="ocean-sky" />
    <div className="sea-space">
      <div className="ocean-water" />
      <div className="ocean-art ocean-shallows" style={{ opacity: 1 - mid }} />
      <div className="ocean-art ocean-midnight" style={{ opacity: mid * (1 - trench) }} />
      <div className="ocean-art ocean-trench" style={{ opacity: trench }} />
      <div className="ocean-floor" style={{ opacity: fade(4400, 5000, depth) * 0.7 }} />
      <div className="ocean-sunbeams" style={{ opacity: (1 - mid) * 0.6 }} />
      <canvas ref={canvasRef} className="ocean-fauna" />
      <div className="ocean-vignette" />
    </div>
  </div>;
}
