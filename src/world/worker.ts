/**
 * Runs the 3D world away from the page, so building and drawing it can never
 * hold up scrolling, typing or tapping.
 */
import { createWorld, type World } from './scene';
import type { FromWorker, ToWorker } from './connect';

const say = (message: FromWorker) => postMessage(message);
let world: World | null = null;
const waiting: ToWorker[] = [];

function handle(m: ToWorker) {
  if (m.type === 'start') return;
  if (!world) {
    waiting.push(m);
    return;
  }
  if (m.type === 'station') world.setStation(m.value, m.jump);
  else if (m.type === 'active') world.setActive(m.value);
  else if (m.type === 'pointer') world.setPointer(m.x, m.y);
  else if (m.type === 'resize') world.resize(m.width, m.height, m.dpr);
  else if (m.type === 'preload') world.preload();
}

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type !== 'start') {
    handle(data);
    return;
  }
  // Slow software drawing would be worse than the pictures
  const usable = data.force || data.canvas.getContext('webgl2', { alpha: true, antialias: true, failIfMajorPerformanceCaveat: true });
  if (!usable) {
    say({ type: 'failed' });
    return;
  }
  data.canvas.addEventListener('webglcontextlost', () => say({ type: 'failed' }));
  createWorld({ ...data, onSlow: () => say({ type: 'failed' }) }).then(
    (made) => {
      world = made;
      waiting.splice(0).forEach(handle);
      say({ type: 'ready' });
    },
    () => say({ type: 'failed' }),
  );
};
