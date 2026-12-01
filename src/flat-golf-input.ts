import type { mountMiniGolf } from './minigolf';

const minimumHold = 120;
const maximumHold = 1200;
const dragThreshold = 4;

export function flatGolfPower(heldFor: number) {
  return Math.max(0, Math.min(1, heldFor / maximumHold));
}

export function mountFlatGolfInput(
  canvas: HTMLCanvasElement,
  golf: NonNullable<ReturnType<typeof mountMiniGolf>>,
  hasTarget: () => boolean,
) {
  const panel = document.querySelector<HTMLElement>('#golf-power')!;
  const meter = panel.querySelector<HTMLProgressElement>('progress')!;
  const hint = panel.querySelector<HTMLElement>('.golf-hint')!;
  let press: { id: number; x: number; y: number; started: number; touch: boolean } | undefined;
  let lockedPower = 0;
  let attempt = golf.attempt;

  const cancel = () => { press = undefined; };
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary) { cancel(); return; }
    if (event.button !== 0 || golf.flatState() !== 'ready' || hasTarget()) return;
    if (event.pointerType === 'mouse' && document.pointerLockElement !== canvas) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY,
      started: performance.now(), touch: event.pointerType === 'touch' };
  });
  const moved = (event: PointerEvent, start: NonNullable<typeof press>) =>
    start.touch && Math.hypot(event.clientX - start.x, event.clientY - start.y) > dragThreshold;
  canvas.addEventListener('pointermove', event => {
    if (press?.id === event.pointerId && moved(event, press)) cancel();
  });
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
  window.addEventListener('blur', cancel);
  document.addEventListener('pointerlockchange', () => {
    if (press && !press.touch && document.pointerLockElement !== canvas) cancel();
  });
  canvas.addEventListener('pointerup', event => {
    const start = press;
    cancel();
    if (!start || start.id !== event.pointerId || event.button !== 0 || moved(event, start)) return;
    const duration = performance.now() - start.started;
    if (duration < minimumHold) return;
    const power = flatGolfPower(duration);
    if (!golf.shootFlat(power)) return;
    event.preventDefault();
    lockedPower = power;
  }, { capture: true });

  return () => {
    const state = golf.flatState();
    panel.hidden = state === 'inactive';
    if (state !== 'ready') cancel();
    if (attempt !== golf.attempt) {
      attempt = golf.attempt;
      lockedPower = 0;
      cancel();
    }
    meter.value = press ? flatGolfPower(performance.now() - press.started) : lockedPower;

    const message = press ? 'Relâche pour tirer' : {
      inactive: '',
      ready: 'Vise et maintiens pour doser le tir',
      far: 'Approche-toi de la balle',
      rolling: 'Balle en mouvement',
      complete: 'Trou réussi',
    }[state];
    if (hint.textContent !== message) hint.textContent = message;
  };
}
