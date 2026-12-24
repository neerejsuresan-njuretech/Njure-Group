/**
 * Runs the 3D world away from the page, so building and drawing it can never
 * hold up scrolling, typing or tapping.
 */
import { createWorld, type World } from './scene';
import { apply, type FromWorker, type ToWorker } from './connect';

const say = (message: FromWorker) => postMessage(message);
let world: World | null = null;
const waiting: ToWorker[] = [];

function handle(m: ToWorker) {
  if (m.type === 'start') return;
  if (!world) {
    waiting.push(m);
    return;
  }
  apply(world, m);
}

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type !== 'start') {
    handle(data);
    return;
  }
  data.canvas.addEventListener('webglcontextlost', () => say({ type: 'failed', why: 'graphics were reset' }));
  createWorld({ ...data, onSlow: () => say({ type: 'failed', why: 'too slow' }) }).then(
    (made) => {
      world = made;
      waiting.splice(0).forEach(handle);
      say({ type: 'ready' });
    },
    (e: unknown) => say({ type: 'failed', why: String(e) }),
  );
};
