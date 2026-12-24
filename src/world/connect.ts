/** The page's side of the 3D world, which runs in a background worker. */

export interface StartOptions {
  width: number;
  height: number;
  dpr: number;
  lite: boolean;
  festive: boolean;
  still: boolean;
  start: number;
  /** Skip the check for a real graphics chip */
  force: boolean;
}

export type ToWorker =
  | ({ type: 'start'; canvas: OffscreenCanvas } & StartOptions)
  | { type: 'station'; value: number; jump: boolean }
  | { type: 'active'; value: boolean }
  | { type: 'pointer'; x: number; y: number }
  | { type: 'resize'; width: number; height: number; dpr: number }
  | { type: 'preload' };

export type FromWorker = { type: 'ready' } | { type: 'failed' };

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
  const able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;
  if (asked === 'on') return { run: able, force: able };
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const slowNetwork = Boolean(nav.connection?.saveData) || /2g|3g/.test(nav.connection?.effectiveType ?? '');
  const smallDevice = nav.deviceMemory !== undefined && (nav.deviceMemory < 4 || nav.hardwareConcurrency < 4);
  return { run: able && !slowNetwork && !smallDevice, force: false };
}

/** Starts the world on a new canvas inside `host`. Calls back once, when it's ready to show or can't run. */
export function connectWorld(host: HTMLElement, options: StartOptions, on: { ready: () => void; failed: () => void }): WorldLink {
  const canvas = document.createElement('canvas');
  canvas.className = 'absolute inset-0 w-full h-full';
  host.append(canvas);
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const stop = () => {
    worker.terminate();
    canvas.remove();
  };
  const fail = () => {
    stop();
    on.failed();
  };
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => (data.type === 'ready' ? on.ready() : fail());
  worker.onerror = fail;
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ type: 'start', canvas: offscreen, ...options } satisfies ToWorker, [offscreen]);
  return { send: (message) => worker.postMessage(message), stop };
}
