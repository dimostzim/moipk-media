// Scroll-driven hero: the emblem's pieces scatter, then gather again as the small brand mark in the header.

// Each entry is the [start, end] of one movement, as a fraction of the scroll through the hero.
const TIMELINE = {
  intro: [0.02, 0.15],
  frameOut: [0.02, 0.16],
  gather: [0.4, 0.82],
  dock: [0.38, 0.86],
  frameIn: [0.66, 0.84],
  statement: [0.74, 0.92],
};
const SCATTER_START = 0.03;
// Outer cells leave first; the innermost cell starts this much later.
const SCATTER_STAGGER = 0.1;
const SCATTER_DURATION = 0.26;
// How far a cell flies, as a share of the distance from the screen centre to its corner.
const CELL_MIN_REACH = 0.4;
const CELL_MAX_REACH = 1;
const CELL_MAX_SPIN_DEGREES = 70;
const RING_GROWTH = 0.5;
const SKY_LIFT = 0.25;
const DOCKED_AT = 0.999;

const clamp = (value) => Math.min(1, Math.max(0, value));
const ramp = (progress, [start, end]) => clamp((progress - start) / (end - start));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function startHero(hero) {
  const root = document.documentElement;
  const stage = hero.querySelector('[data-hero-stage]');
  const emblem = hero.querySelector('[data-hero-emblem]');
  const svg = emblem.querySelector('svg');
  const intro = hero.querySelector('[data-hero-intro]');
  const statement = hero.querySelector('[data-hero-statement]');
  const mark = document.querySelector('[data-brand-mark]');
  // The parts that hold the cells together; they fade while the cells are apart.
  const frame = ['#base', '#lines', '#ring', '#moon', '#stars'].map((selector) => svg.querySelector(selector));
  const ring = svg.querySelector('#ring');
  const sky = [svg.querySelector('#moon'), svg.querySelector('#stars')];

  const viewBox = svg.viewBox.baseVal;
  const center = { x: viewBox.x + viewBox.width / 2, y: viewBox.y + viewBox.height / 2 };
  const radius = viewBox.width / 2;
  const cells = [...svg.querySelectorAll('#cells > path')].map((path, index) => describeCell(path, index, center, radius));

  root.classList.add('hero-animated');

  let dock;
  let reach;
  let animationFrame = 0;

  // Read after the pinned layout is in place: where the emblem must land, and how far cells fly.
  function measure() {
    emblem.style.transform = '';
    const stageBox = stage.getBoundingClientRect();
    const emblemBox = emblem.getBoundingClientRect();
    const markBox = mark.getBoundingClientRect();
    // The pinned stage sits at the top of the viewport, so offsets inside it are viewport offsets.
    dock = {
      x: markBox.left + markBox.width / 2 - (emblemBox.left - stageBox.left + emblemBox.width / 2),
      y: markBox.top + markBox.height / 2 - (emblemBox.top - stageBox.top + emblemBox.height / 2),
      scale: markBox.width / emblemBox.width,
    };
    const unitsPerPixel = viewBox.width / emblemBox.width;
    reach = (Math.hypot(window.innerWidth, window.innerHeight) / 2) * unitsPerPixel;
  }

  function render() {
    animationFrame = 0;
    const heroBox = hero.getBoundingClientRect();
    const progress = clamp(-heroBox.top / (heroBox.height - window.innerHeight));
    const gathered = easeInOut(ramp(progress, TIMELINE.gather));

    intro.style.opacity = 1 - ramp(progress, TIMELINE.intro);
    statement.style.opacity = ramp(progress, TIMELINE.statement);

    const frameOpacity = 1 - ramp(progress, TIMELINE.frameOut) + ramp(progress, TIMELINE.frameIn);
    for (const part of frame) part.style.opacity = frameOpacity;
    const apart = 1 - frameOpacity;
    const ringScale = 1 + RING_GROWTH * apart;
    ring.setAttribute('transform', `translate(${center.x} ${center.y}) scale(${ringScale}) translate(${-center.x} ${-center.y})`);
    for (const group of sky) group.setAttribute('transform', `translate(0 ${-reach * SKY_LIFT * apart})`);

    for (const cell of cells) {
      const scattered = easeOut(ramp(progress, [cell.start, cell.start + SCATTER_DURATION])) * (1 - gathered);
      const distance = reach * cell.reach * scattered;
      cell.path.setAttribute(
        'transform',
        `translate(${cell.directionX * distance} ${cell.directionY * distance}) rotate(${cell.spin * scattered} ${cell.x} ${cell.y})`,
      );
    }

    const docked = easeInOut(ramp(progress, TIMELINE.dock));
    const scale = 1 + (dock.scale - 1) * docked;
    emblem.style.transform = `translate(${dock.x * docked}px, ${dock.y * docked}px) scale(${scale})`;
    root.classList.toggle('hero-docked', progress >= DOCKED_AT);
  }

  function requestRender() {
    if (!animationFrame) animationFrame = requestAnimationFrame(render);
  }

  window.addEventListener('scroll', requestRender, { passive: true });
  window.addEventListener('resize', () => {
    measure();
    requestRender();
  });
  measure();
  render();
}

function describeCell(path, index, center, radius) {
  const box = path.getBBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const distance = Math.hypot(x - center.x, y - center.y);
  // A cell at the centre has no outward direction of its own; the golden angle spreads such cells evenly.
  const angle = distance > radius * 0.05 ? Math.atan2(y - center.y, x - center.x) : index * 2.4;
  // Index-derived variation keeps the scatter the same on every visit.
  const variation = ((index * 37) % 100) / 100;
  return {
    path,
    x,
    y,
    directionX: Math.cos(angle),
    directionY: Math.sin(angle),
    start: SCATTER_START + SCATTER_STAGGER * (1 - clamp(distance / radius)),
    reach: CELL_MIN_REACH + (CELL_MAX_REACH - CELL_MIN_REACH) * variation,
    spin: (variation - 0.5) * 2 * CELL_MAX_SPIN_DEGREES,
  };
}
