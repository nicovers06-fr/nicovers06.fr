for (const diagram of document.querySelectorAll('[data-diagram]')) {
  const viewport = diagram.querySelector('.diagram-viewport');
  const image = viewport.querySelector('img');
  const indicator = diagram.querySelector('[data-zoom]');
  const zoomIn = diagram.querySelector('[data-action="in"]');
  const zoomOut = diagram.querySelector('[data-action="out"]');
  let scale = 1;
  let x = 0;
  let y = 0;
  let drag;

  function update() {
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    indicator.value = `${Math.round(scale * 100)} %`;
    zoomIn.disabled = scale >= 6;
    zoomOut.disabled = scale <= .5;
  }

  function zoom(factor, anchorX = 0, anchorY = 0) {
    const next = Math.max(.5, Math.min(6, scale * factor));
    const ratio = next / scale;
    x = anchorX + (x - anchorX) * ratio;
    y = anchorY + (y - anchorY) * ratio;
    scale = next;
    update();
  }

  function reset() {
    scale = 1;
    x = y = 0;
    update();
  }

  zoomIn.addEventListener('click', () => zoom(1.25));
  zoomOut.addEventListener('click', () => zoom(.8));
  diagram.querySelector('[data-action="reset"]').addEventListener('click', reset);
  viewport.addEventListener('wheel', (event) => {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const bounds = viewport.getBoundingClientRect();
    zoom(event.deltaY < 0 ? 1.14 : 1 / 1.14,
      event.clientX - bounds.left - bounds.width / 2,
      event.clientY - bounds.top - bounds.height / 2);
  }, { passive: false });

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    drag = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY, x, y };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('dragging');
  });
  viewport.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    x = drag.x + event.clientX - drag.clientX;
    y = drag.y + event.clientY - drag.clientY;
    update();
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = undefined;
    viewport.classList.remove('dragging');
  });

  viewport.addEventListener('keydown', (event) => {
    const direction = {
      ArrowLeft: [-24, 0],
      ArrowRight: [24, 0],
      ArrowUp: [0, -24],
      ArrowDown: [0, 24],
    }[event.key];
    if (direction) {
      x += direction[0];
      y += direction[1];
      update();
    } else if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(.8);
    else if (event.key === '0' || event.key === 'Home') reset();
    else return;
    event.preventDefault();
  });
}
