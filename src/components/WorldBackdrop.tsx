import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { World } from '../world/scene';
import { getSeasonalGreeting } from '../lib/season';
import { normalizeRoutePath } from '../seo/routes';

/** Which part of the 3D world sits behind each page */
const PAGE_STATION: Record<string, number> = {
  '/': 0,
  '/about': 0,
  '/verticals': 5,
  '/vision': 5,
  '/careers': 1,
  '/contact': 3,
};

function savesData() {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

function canRun3D() {
  if (savesData()) return false;
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

/** Where the visitor is on the home page journey, or null when the world is covered. */
function readJourney(): number | null {
  const h = window.innerHeight;
  const seen = Array.from(document.querySelectorAll<HTMLElement>('[data-station]'))
    .map((el) => ({ n: Number(el.dataset.station), r: el.getBoundingClientRect() }))
    .find(({ r }) => r.bottom > 0 && r.top < h);
  if (!seen) return null;
  // Settled while the text is pinned; travelling as the section leaves
  return seen.n < 4 ? seen.n + Math.max(0, Math.min(1, 1 - seen.r.bottom / h)) : seen.n;
}

/**
 * The 3D Kerala backwater behind every page. A photograph of the first stop
 * shows at once and stays in place until the live world is ready. Devices that
 * can't run 3D get the photographs, one per stop. Drawing stops whenever the
 * world is covered by other content or the tab is hidden.
 */
export const WorldBackdrop: React.FC = () => {
  const { pathname } = useLocation();
  const route = normalizeRoutePath(pathname);
  const isHome = route === '/';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [stop, setStop] = useState(PAGE_STATION[route] ?? 5);

  useEffect(() => {
    if (!canRun3D()) {
      setFlat(true);
      return;
    }
    let cancelled = false;
    let made: World | null = null;
    const start = async () => {
      try {
        const { createWorld } = await import('../world/scene');
        if (cancelled || !canvasRef.current) return;
        const page = PAGE_STATION[normalizeRoutePath(window.location.pathname)] ?? 5;
        made = await createWorld({
          canvas: canvasRef.current,
          festive: getSeasonalGreeting() !== null,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          start: readJourney() ?? page,
          onReady: () => {},
        });
        if (cancelled) made.dispose();
        else setWorld(made);
      } catch {
        if (!cancelled) setFlat(true);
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
    let shown = false;
    const update = () => {
      if (!isHome) {
        world.setStation(PAGE_STATION[route] ?? 5, !shown);
        shown = true;
        world.setActive(window.scrollY < window.innerHeight);
        return;
      }
      const station = readJourney();
      if (station !== null) world.setStation(station, !shown);
      shown = station !== null;
      world.setActive(shown);
    };
    const onResize = () => {
      world.resize();
      update();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') world.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };

    update();
    if (isHome) world.preload();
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

  // Without 3D, change the photograph as the visitor moves along
  useEffect(() => {
    if (!flat) return;
    const update = () => {
      if (!isHome) setStop(PAGE_STATION[route] ?? 5);
      else if (!savesData()) {
        const station = readJourney();
        if (station !== null) setStop(Math.round(station));
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [flat, route, isHome]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-lvh z-0 overflow-hidden bg-[#0a0c0c]">
      <picture key={stop} className={flat ? 'world-photo' : undefined}>
        <source media="(max-aspect-ratio: 17/20)" srcSet={`/world/photo/tall-${stop}.webp`} />
        <img src={`/world/photo/wide-${stop}.webp`} alt="" className="absolute inset-0 w-full h-full object-cover scale-[1.08]" />
      </picture>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
      {!isHome && <div className="absolute inset-0 bg-[#061812]/75" />}
    </div>
  );
};

export default WorldBackdrop;
