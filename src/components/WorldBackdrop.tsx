import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { getSeasonalGreeting } from '../lib/season';
import { normalizeRoutePath } from '../seo/routes';
import { connectWorld, wants3D, type WorldLink } from '../world/connect';
import { PREVIEWS } from '../world/previews';

/** Which part of the world sits behind each page */
const PAGE_STATION: Record<string, number> = {
  '/': 0,
  '/about': 0,
  '/verticals': 5,
  '/vision': 5,
  '/careers': 1,
  '/contact': 3,
};

const TALL = '(max-aspect-ratio: 17/20)';
/** The first picture has its flames lit; the live world adds its own */
const picture = (shape: 'wide' | 'tall', stop: number) => `/world/photo/${shape}-${stop}${stop === 0 ? '-lit' : ''}.webp`;
const preview = (shape: 'wide' | 'tall', stop: number) => `url(data:image/webp;base64,${PREVIEWS[shape][stop]})`;

const loaded = new Map<string, Promise<void>>();
/** Fetches and decodes a picture before it is shown, so it never appears half-drawn. */
function fetchPicture(stop: number): Promise<void> {
  const src = picture(window.matchMedia(TALL).matches ? 'tall' : 'wide', stop);
  let job = loaded.get(src);
  if (!job) {
    const img = new Image();
    img.src = src;
    job = img.decode().catch(() => { loaded.delete(src); });
    loaded.set(src, job);
  }
  return job;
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
 * The Kerala backwater behind every page.
 *
 * Pictures come first: one is in the page from the start, and they change with
 * the scroll straight away. On the home page the live 3D world is then built in
 * a background worker and fades in over them once it is completely ready. If it
 * can't run, or can't keep up, the pictures simply stay.
 */
export const WorldBackdrop: React.FC = () => {
  const { pathname } = useLocation();
  const route = normalizeRoutePath(pathname);
  const isHome = route === '/';
  const first = PAGE_STATION[route] ?? 5;
  const box = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<WorldLink | null>(null);
  // The picture on show, and the one before it while they cross over
  const [stops, setStops] = useState([first]);
  // Shown only with ?3d=on, to see what a device is doing
  const [note, setNote] = useState('');

  // Pictures follow the visitor
  useEffect(() => {
    let wanted = -1;
    let gone = false;
    const show = (stop: number) => {
      if (stop === wanted) return;
      wanted = stop;
      void fetchPicture(stop).then(() => {
        if (gone || stop !== wanted) return;
        setStops((s) => (s[s.length - 1] === stop ? s : [s[s.length - 1], stop]));
        if (isHome && stop < 5) void fetchPicture(stop + 1);
      });
    };
    const update = () => {
      const station = isHome ? readJourney() : first;
      if (station === null) return;
      show(Math.round(station));
      // The camera pushes forward on the way out of a stop and settles on arrival
      box.current?.style.setProperty('--push', String(1 + 0.45 * (station - Math.round(station))));
    };
    update();
    if (isHome && !world) window.addEventListener('scroll', update, { passive: true });
    return () => {
      gone = true;
      window.removeEventListener('scroll', update);
    };
  }, [isHome, first, world]);

  // The 3D world, started only once the page itself has finished loading
  useEffect(() => {
    if (!isHome || !host.current) return;
    const { run, force } = wants3D();
    if (!run) return;
    if (force) {
      box.current?.classList.add('world-force');
      setNote('3D: starting');
    }
    const target = host.current;
    let link: WorldLink | null = null;
    let timer = 0;
    const start = () => {
      link = connectWorld(
        target,
        {
          width: target.clientWidth,
          height: target.clientHeight,
          dpr: window.devicePixelRatio || 1,
          lite: window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768,
          festive: getSeasonalGreeting() !== null,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches && !force,
          start: readJourney() ?? 0,
        },
        {
          ready: () => {
            setWorld(link);
            if (force) setNote('3D: running');
          },
          failed: (why) => {
            setWorld(null);
            if (force) setNote(`3D: stopped (${why.slice(0, 120)})`);
          },
        },
      );
    };
    const queue = () => { timer = window.setTimeout(start, 400); };
    if (document.readyState === 'complete') queue();
    else window.addEventListener('load', queue, { once: true });
    return () => {
      window.removeEventListener('load', queue);
      window.clearTimeout(timer);
      link?.stop();
      setWorld(null);
    };
  }, [isHome]);

  // Steers the 3D world
  useEffect(() => {
    if (!world || !host.current) return;
    const target = host.current;
    let shown = false;
    const update = () => {
      const station = readJourney();
      if (station !== null) world.send({ type: 'station', value: station, jump: !shown });
      const visible = station !== null && !document.hidden;
      if (visible !== shown) world.send({ type: 'active', value: visible });
      shown = visible;
    };
    const onResize = () => {
      world.send({ type: 'resize', width: target.clientWidth, height: target.clientHeight, dpr: window.devicePixelRatio || 1 });
      update();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') world.send({ type: 'pointer', x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 });
    };
    update();
    world.send({ type: 'preload' });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [world]);

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="world-preview pointer-events-none fixed inset-x-0 top-0 h-lvh z-0 overflow-hidden"
      style={{ '--wide': preview('wide', first), '--tall': preview('tall', first) } as React.CSSProperties}
    >
      {stops.map((stop, i) => (
        <picture key={stop} className={i > 0 ? 'world-photo world-push block absolute inset-0' : 'world-push block absolute inset-0'}>
          <source media={TALL} srcSet={picture('tall', stop)} />
          <img src={picture('wide', stop)} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 w-full h-full object-cover world-drift" />
        </picture>
      ))}
      <div ref={host} className={`absolute inset-0 transition-opacity duration-1000 ${world ? 'opacity-100' : 'opacity-0'}`} />
      {note && createPortal(<p id="world-note" className="fixed top-24 left-3 z-[70] rounded bg-black px-3 py-1.5 text-sm text-white">{note}</p>, document.body)}
      {!isHome && <div className="absolute inset-0 bg-[#061812]/75" />}
    </div>
  );
};

export default WorldBackdrop;
