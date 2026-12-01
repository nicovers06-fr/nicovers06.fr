const slot = document.querySelector<HTMLElement>('.actions-slot')!;
const bar = slot.parentElement!;
const actions = slot.querySelector<HTMLElement>('.actions')!;
const buttons = [...actions.querySelectorAll('button')];

function layoutActions() {
  // Measure the natural widths before the stacked layout stretches the buttons.
  actions.style.alignItems = 'center';
  const widths = buttons.filter(button => !button.hidden)
    .map(button => button.getBoundingClientRect().width);
  actions.style.removeProperty('align-items');
  const style = getComputedStyle(actions);
  const frame = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  const minimum = Math.max(...widths) + frame;
  const preferred = widths.reduce((total, width) => total + width, frame)
    + parseFloat(style.columnGap) * (widths.length - 1);

  bar.style.setProperty('--actions-minimum', `${minimum}px`);
  slot.style.setProperty('--actions-preferred', `${preferred}px`);
  actions.classList.toggle('is-stacked', slot.getBoundingClientRect().width + .05 < preferred);
}

const observer = new ResizeObserver(() => requestAnimationFrame(layoutActions));
observer.observe(slot);
buttons.forEach(button => observer.observe(button));
layoutActions();
