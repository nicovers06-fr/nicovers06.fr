const diameter = 120;
const thumbDiameter = 44;
const travel = (diameter - thumbDiameter) / 2 - 2;
const activationDistance = 4;

export function joystickOffset(dx: number, dy: number) {
  const distance = Math.hypot(dx, dy);
  const scale = distance > travel ? travel / distance : 1;
  const x = dx * scale;
  const y = dy * scale;
  const strength = Math.max(0, Math.min(1, (distance - activationDistance) / (travel - activationDistance)));
  return { x, y, strength };
}

export function mountTouchJoystick(surface: HTMLElement, base: HTMLElement, thumb: HTMLElement, side: 'left' | 'right') {
  base.style.setProperty('--joystick-size', `${diameter}px`);
  base.style.setProperty('--joystick-thumb-size', `${thumbDiameter}px`);
  let contact: { id: number; x: number; y: number } | undefined;
  let axes: [number, number] = [0, 0];

  function reset() {
    const id = contact?.id;
    contact = undefined;
    axes = [0, 0];
    base.hidden = true;
    if (id !== undefined && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }

  surface.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || contact) return;
    const touchSide = event.clientX < window.innerWidth / 2 ? 'left' : 'right';
    if (touchSide !== side) return;
    contact = { id: event.pointerId, x: event.clientX, y: event.clientY };
    surface.setPointerCapture(event.pointerId);
  });

  surface.addEventListener('pointermove', (event) => {
    if (!contact || contact.id !== event.pointerId) return;
    const offset = joystickOffset(event.clientX - contact.x, event.clientY - contact.y);
    if (!offset.strength && base.hidden) return;

    if (base.hidden) {
      base.style.left = `${contact.x}px`;
      base.style.top = `${contact.y}px`;
      base.hidden = false;
    }
    thumb.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
    const length = Math.hypot(offset.x, offset.y);
    axes = length > 0 ? [offset.x / length * offset.strength, -offset.y / length * offset.strength] : [0, 0];
  });

  const end = (event: PointerEvent) => {
    if (contact?.id === event.pointerId) reset();
  };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  surface.addEventListener('lostpointercapture', end);
  window.addEventListener('blur', reset);
  return { readAxes: () => axes, reset };
}
