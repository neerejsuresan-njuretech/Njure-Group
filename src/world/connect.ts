/** The page's side of the 3D world, which runs in a background worker. */
import type { World } from './scene';

export interface StartOptions {
  width: number;
  height: number;
  dpr: number;
  lite: boolean;
  festive: boolean;
  still: boolean;
  start: number;
}

export type ToWorker =
  | ({ type: 'start'; canvas: OffscreenCanvas } & StartOptions)
  | { type: 'station'; value: number; jump: boolean }
  | { type: 'active'; value: boolean }
  | { type: 'pointer'; x: number; y: number }
  | { type: 'resize'; width: number; height: number; dpr: number }
  | { type: 'preload' };

export type FromWorker = { type: 'ready' } | { type: 'failed'; why: string };

export interface WorldLink {
  send: (message: Exclude<ToWorker, { type: 'start' }>) => void;
  stop: () => void;
}

/** The choice in the address the visit began with */
let asked: string | undefined;

/**
 * Which visitors get live 3D. Everyone else keeps the pictures. Add ?3d=on or
 * ?3d=off to the address to try either.
 */
export function wants3D(): { run: boolean; force: boolean } {
  asked ??= new URLSearchParams(window.location.search).get('3d') ?? '';
  if (asked === 'off') return { run: false, force: false };
  if (asked === 'on') return { run: true, force: true };
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const slowNetwork = Boolean(nav.connection?.saveData) || /2g/.test(nav.connection?.effectiveType ?? '');
  return { run: !slowNetwork && (nav.deviceMemory ?? 8) >= 2, force: false };
}

/** Starts the world on a new canvas inside `host`. Calls back once, when it's ready to show or can't run. */
export function connectWorld(host: HTMLElement, options: StartOptions, on: { ready: () => void; failed: (why: string) => void }): WorldLink {
  const canvas = document.createElement('canvas');
  canvas.className = 'absolute inset-0 w-full h-full';
  host.append(canvas);
  if (typeof OffscreenCanvas === 'undefined' || !('transferControlToOffscreen' in canvas)) return connectHere(canvas, options, on);
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const stop = () => {
    worker.terminate();
    canvas.remove();
  };
  const fail = (why: string) => {
    stop();
    on.failed(why);
  };
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => (data.type === 'ready' ? on.ready() : fail(data.why));
  worker.onerror = (e) => fail(e.message || 'worker did not start');
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ type: 'start', canvas: offscreen, ...options } satisfies ToWorker, [offscreen]);
  return { send: (message) => worker.postMessage(message), stop };
}

/** Passes a message on to the world itself. */
export function apply(world: World, m: Exclude<ToWorker, { type: 'start' }>) {
  if (m.type === 'station') world.setStation(m.value, m.jump);
  else if (m.type === 'active') world.setActive(m.value);
  else if (m.type === 'pointer') world.setPointer(m.x, m.y);
  else if (m.type === 'resize') world.resize(m.width, m.height, m.dpr);
  else world.preload();
}

/** Older browsers can't draw from a worker, so the world runs on the page. */
function connectHere(canvas: HTMLCanvasElement, options: StartOptions, on: { ready: () => void; failed: (why: string) => void }): WorldLink {
  let world: World | null = null;
  let over = false;
  const stop = () => {
    over = true;
    world?.dispose();
    world = null;
    canvas.remove();
  };
  const fail = (why: string) => {
    if (over) return;
    stop();
    on.failed(why);
  };
  import('./scene')
    .then(({ createWorld }) => createWorld({ ...options, canvas, onSlow: () => fail('too slow') }))
    .then((made) => {
      if (over) made.dispose();
      else {
        world = made;
        on.ready();
      }
    })
    .catch((e: unknown) => fail(String(e)));
  return { send: (m) => { if (world) apply(world, m); }, stop };
}
