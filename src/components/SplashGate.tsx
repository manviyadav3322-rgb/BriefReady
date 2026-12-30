import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

const SEEN = 'briefready.splash';
const remember = () => { try { sessionStorage.setItem(SEEN, '1'); } catch { /* storage blocked */ } };
/** First visit in a tab only, and never for a shared ?brief= link. */
function needed() {
  if (new URLSearchParams(location.search).has('brief')) { remember(); return false; }
  try { return !sessionStorage.getItem(SEEN); } catch { return true; }
}
const AMBIENT = 1800, FADE = 700;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Full-screen canvas grid: cells light under the pointer, with a drifting pulse when idle. */
function PulseGrid() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext('2d');
    if (!ctx) return;
    const brand = getComputedStyle(document.documentElement).getPropertyValue('--color-brand').trim() || '#3b5bff';
    const reduced = still();
    let w = 0, h = 0, size = 56, cols = 0, rows = 0, top = 0, frame = 0;
    let glow = new Float32Array(0), last = 0, moved = -Infinity, spawned = 0;
    let prev: { x: number; y: number } | null = null;
    let pulses: { col: number; row: number; born: number }[] = [];

    // A few fixed cells tint emerald or amber instead of blue.
    const tint = (i: number) => { const n = (i * 2654435761 >>> 0) % 17; return n === 3 ? '#10b981' : n === 9 ? '#f59e0b' : brand; };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(1, Math.round(w / (w < 640 ? 48 : 58))); size = w / cols;
      rows = Math.ceil(h / size); top = (h - rows * size) / 2;
      glow = new Float32Array(cols * rows); pulses = []; prev = null;
      if (reduced) draw(0);
    }
    /** Lights cells around a point with radial falloff. */
    function light(x: number, y: number, strength: number) {
      const reach = size * 2.1;
      for (let r = Math.floor((y - top - reach) / size); r <= (y - top + reach) / size; r++)
        for (let c = Math.floor((x - reach) / size); c <= (x + reach) / size; c++) {
          if (r < 0 || c < 0 || r >= rows || c >= cols) continue;
          const d = Math.hypot((c + 0.5) * size - x, top + (r + 0.5) * size - y);
          const v = strength * Math.max(0, 1 - d / reach) ** 1.4;
          if (v > glow[r * cols + c]) glow[r * cols + c] = v;
        }
    }
    function draw(now: number) {
      const wave = new Map<number, number>();
      pulses = pulses.filter(p => now - p.born < AMBIENT);
      for (const p of pulses) {
        const lift = Math.sin((Math.PI * (now - p.born)) / AMBIENT);
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const c = p.col + dc, r = p.row + dr;
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          const i = r * cols + c, v = lift * (dr || dc ? 0.25 : 0.6);
          wave.set(i, Math.max(v, wave.get(i) ?? 0));
        }
      }
      ctx!.clearRect(0, 0, w, h);
      for (let i = 0; i < glow.length; i++) {
        const x = (i % cols) * size + 2, y = top + Math.floor(i / cols) * size + 2;
        ctx!.beginPath();
        ctx!.roundRect(x, y, size - 4, size - 4, 12);
        ctx!.globalAlpha = 0.65; ctx!.fillStyle = '#fff'; ctx!.fill();
        ctx!.strokeStyle = '#e2e8f0'; ctx!.stroke();
        const e = Math.max(glow[i], wave.get(i) ?? 0);
        if (e > 0.01) { ctx!.globalAlpha = e * 0.42; ctx!.fillStyle = tint(i); ctx!.fill(); ctx!.strokeStyle = tint(i); ctx!.stroke(); }
      }
      ctx!.globalAlpha = 1;
    }
    function tick(now: number) {
      const step = Math.min(now - (last || now), 50) / FADE; last = now;
      for (let i = 0; i < glow.length; i++) if (glow[i] > 0) glow[i] = Math.max(0, glow[i] - step);
      if (prev && now - moved < 120) light(prev.x, prev.y, 1);
      if (now - moved > 1500 && now - spawned > 260) {
        spawned = now;
        pulses.push({ col: Math.floor(Math.random() * cols), row: Math.floor(Math.random() * rows), born: now });
      }
      draw(now);
      frame = requestAnimationFrame(tick);
    }
    function point(e: PointerEvent) {
      const from = prev ?? { x: e.clientX, y: e.clientY };
      // Fill the gap between events so fast moves leave an unbroken trail.
      const steps = Math.max(1, Math.ceil(Math.hypot(e.clientX - from.x, e.clientY - from.y) / (size / 2)));
      for (let k = 1; k <= steps; k++) light(from.x + ((e.clientX - from.x) * k) / steps, from.y + ((e.clientY - from.y) * k) / steps, 1);
      prev = { x: e.clientX, y: e.clientY }; moved = performance.now();
    }
    const leave = () => { prev = null; moved = -Infinity; };
    const lift = (e: PointerEvent) => { if (e.pointerType === 'touch') leave(); };

    resize();
    window.addEventListener('resize', resize);
    if (!reduced) {
      window.addEventListener('pointermove', point);
      window.addEventListener('pointerdown', point);
      window.addEventListener('pointerup', lift);
      document.documentElement.addEventListener('pointerleave', leave);
      window.addEventListener('pointercancel', leave);
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', point);
      window.removeEventListener('pointerdown', point);
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pulse-canvas" />;
}

export default function SplashGate({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(needed);
  const [leaving, setLeaving] = useState(false);
  const app = useRef<HTMLDivElement>(null);
  // Keeps keyboard and screen-reader focus out of the app while the splash covers it.
  useEffect(() => { app.current?.toggleAttribute('inert', show); }, [show]);
  useEffect(() => {
    const replay = () => {
      try { sessionStorage.removeItem(SEEN); } catch { /* storage blocked */ }
      setLeaving(false); setShow(true);
    };
    window.addEventListener('briefready:replay-intro', replay);
    return () => window.removeEventListener('briefready:replay-intro', replay);
  }, []);
  function enter() {
    remember(); setLeaving(true);
    setTimeout(() => setShow(false), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500);
  }
  return (<>
    <div ref={app}>{children}</div>
    {show && <div role="dialog" aria-modal="true" aria-labelledby="splash-title" className={`splash ${leaving ? 'splash-out' : ''}`}>
      <PulseGrid />
      <div className="splash-content">
        <h1 id="splash-title" className="text-4xl font-bold tracking-tight">BriefReady</h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">Audit messy client requests before you quote.</p>
        <button autoFocus className="btn btn-dark mt-7 flex items-center gap-2 px-6 py-3" onClick={enter} disabled={leaving}>Dive In <ArrowRight size={16} aria-hidden /></button>
      </div>
    </div>}
  </>);
}
