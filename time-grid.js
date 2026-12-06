'use strict';

const quietTime = (() => {
  const day = 86_400_000;
  const rowsByLayer = [5, 5, 2];
  const units = [1000, 60_000, 3_600_000];
  const field = document.querySelector('.field');
  const layers = [...field.querySelectorAll('.marks')];
  const timeValues = ['hours', 'minutes', 'seconds'].map(unit =>
    document.querySelector(`[data-time-value="${unit}"]`));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const marks = layers.map(() => []);
  const pending = layers.map(() => {
    const box = document.createElement('i');
    const fill = document.createElement('span');
    box.className = 'mark pending';
    fill.className = 'fill';
    box.append(fill);
    return { box, fill, animation: null };
  });
  const animations = new Set();
  let lastSecond;

  function parts(seconds) {
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  }

  function format(seconds) {
    return parts(seconds).map(value => String(value).padStart(2, '0')).join(':');
  }

  function animate(node, frames, duration, onFinish) {
    const animation = node.animate(frames, { duration, easing: 'ease-out' });
    animations.add(animation);
    animation.onfinish = animation.oncancel = () => {
      animations.delete(animation);
      onFinish?.();
    };
  }

  function clearMotion() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    field.querySelectorAll('.leaving').forEach(mark => mark.remove());
  }

  function place(mark, position, rows) {
    const column = Math.floor(position / rows);
    mark.style.setProperty('--column', column + 1);
    mark.style.setProperty('--quarter-column', column + Math.floor(column / 3) + 1);
    mark.style.setProperty('--row', rows - position % rows);
  }

  for (const [index, layer] of layers.entries()) {
    const rows = rowsByLayer[index];
    for (let position = 0; position < 12 * rows; position++) {
      const outline = document.createElement('i');
      outline.className = 'outline';
      place(outline, position, rows);
      layer.append(outline);
    }
  }

  function render(milliseconds, reconcile, { showProgress, rate, showStaticProgress = false }) {
    const second = Math.floor(milliseconds / 1000);
    if (reconcile) clearMotion();

    const midnight = lastSecond === day / 1000 - 1 && second === 0;
    const consecutive = !reconcile && !reducedMotion.matches &&
      (second === lastSecond + 1 || midnight);
    if (!consecutive && second !== lastSecond) clearMotion();

    const counts = parts(second).reverse();
    for (const [index, layer] of layers.entries()) {
      const active = marks[index];
      const rows = rowsByLayer[index];
      const count = counts[index];
      const consolidating = consecutive && count < active.length;
      const unit = units[index];

      while (active.length > count) {
        const mark = active.pop();
        if (consolidating) {
          mark.classList.add('leaving');
          const exit = midnight ? { opacity: 0 } : { opacity: 0, transform: 'translateY(.45rem) scale(.82)' };
          animate(mark, [{ opacity: 1 }, exit], 420, () => mark.remove());
        } else {
          mark.remove();
        }
      }

      while (active.length < count) {
        const mark = document.createElement('i');
        mark.className = 'mark';
        place(mark, active.length, rows);
        layer.append(mark);
        active.push(mark);
      }

      const progress = pending[index];
      progress.animation?.cancel();
      progress.animation = null;
      if (!showProgress || (reducedMotion.matches && !showStaticProgress)) {
        progress.box.remove();
        continue;
      }
      place(progress.box, count, rows);
      if (layer.lastElementChild !== progress.box) layer.append(progress.box);
      const remaining = unit - milliseconds % unit;
      const transform = `scaleY(${1 - remaining / unit})`;
      progress.fill.style.transform = transform;
      if (rate > 0 && !document.hidden && !reducedMotion.matches) {
        progress.animation = progress.fill.animate(
          [{ transform }, { transform: 'scaleY(1)' }],
          { duration: remaining / rate, fill: 'forwards' }
        );
      }
    }
    if (second !== lastSecond) {
      const values = format(second).split(':');
      timeValues.forEach((node, index) => { node.textContent = values[index]; });
    }
    lastSecond = second;
  }

  function schedule(update) {
    let timer;
    function refresh(reconcile = false) {
      clearTimeout(timer);
      const delay = update(reconcile);
      if (!document.hidden && Number.isFinite(delay)) {
        timer = setTimeout(refresh, Math.max(16, delay));
      }
    }
    document.addEventListener('visibilitychange', () => refresh(true));
    document.addEventListener('resume', () => refresh(true));
    window.addEventListener('pageshow', () => refresh(true));
    window.addEventListener('focus', () => refresh(true));
    reducedMotion.addEventListener('change', () => refresh(true));
    return refresh;
  }

  return { day, format, render, schedule };
})();
