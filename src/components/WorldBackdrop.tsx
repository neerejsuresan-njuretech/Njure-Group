import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { World } from '../world/scene';
import { getSeasonalGreeting } from '../lib/season';
import { normalizeRoutePath } from '../seo/routes';

/** Which part of the 3D world sits behind each page */
const PAGE_STATION: Record<string, number> = {
  '/about': 0,
  '/verticals': 5,
  '/vision': 5,
  '/careers': 1,
  '/contact': 3,
};

function canRun3D() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

/**
 * The 3D Kerala backwater behind every page. A still picture shows first and
 * stays in place on devices that can't run 3D. Drawing stops whenever the
 * world is covered by other content or the tab is hidden.
 */
export const WorldBackdrop: React.FC = () => {
  const { pathname } = useLocation();
  const route = normalizeRoutePath(pathname);
  const isHome = route === '/';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!canRun3D()) return;
    let cancelled = false;
    let made: World | null = null;
    const start = async () => {
      try {
        const { createWorld } = await import('../world/scene');
        if (cancelled || !canvasRef.current) return;
        made = await createWorld({
          canvas: canvasRef.current,
          festive: getSeasonalGreeting() !== null,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => {},
        });
        if (cancelled) made.dispose();
        else setWorld(made);
      } catch {
        // The still picture remains
      }
    };
    // Let the text appear before the heavier download starts
    const timer = window.setTimeout(start, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      made?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!world) return;
    const onResize = () => {
      world.resize();
      update();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') world.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };

    let shown = false;
    const update = () => {
      const h = window.innerHeight;
      if (!isHome) {
        world.setStation(PAGE_STATION[route] ?? 5, !shown);
        shown = true;
        world.setActive(window.scrollY < h);
        return;
      }
      const boxes = Array.from(document.querySelectorAll<HTMLElement>('[data-station]')).map((el) => ({
        n: Number(el.dataset.station),
        r: el.getBoundingClientRect(),
      }));
      const visible = boxes.filter(({ r }) => r.bottom > 0 && r.top < h);
      if (visible.length) {
        let station = visible[0].n;
        if (station < 4) {
          // Settled while the text is pinned; travelling as the section leaves
          station += Math.max(0, Math.min(1, 1 - visible[0].r.bottom / h));
        }
        world.setStation(station, !shown);
        shown = true;
      } else {
        shown = false;
      }
      world.setActive(visible.length > 0);
    };

    update();
    setReady(true);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [world, route, isHome]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-lvh z-0 overflow-hidden bg-[#0a0c0c]">
      <picture>
        <source media="(max-aspect-ratio: 17/20)" srcSet="/world/still-tall.webp" />
        <img src="/world/still-wide.webp" alt="" className="absolute inset-0 w-full h-full object-cover" />
      </picture>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
      {!isHome && <div className="absolute inset-0 bg-[#061812]/80" />}
    </div>
  );
};

export default WorldBackdrop;
