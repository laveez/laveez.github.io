// Small tools of the dust: colours, a frame loop that sleeps, the pointer and the scroll.

export const LIME = '#E7FE4D';

export const inkOf = darkTheme => darkTheme ? '#F4F4F4' : '#141414';

export const mix = (from, to, share) => from + (to - from) * share;
export const clamp = value => Math.min(1, Math.max(0, value));
export const smooth = (from, to, value) => {
  const share = clamp((value - from) / (to - from));

  return share * share * (3 - 2 * share);
};

// Runs `step(elapsed)` once a frame for as long as it answers true, and again after `wake()`
export const frameLoop = step => {
  let frame = 0;
  let last = 0;
  const tick = now => {
    const elapsed = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame = step(elapsed) ? requestAnimationFrame(tick) : 0;
  };

  return {
    wake: () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop: () => cancelAnimationFrame(frame),
  };
};

// Where an element starts down the page, whatever an entrance is doing to it right now
const topIn = (element, root) => {
  let top = 0;
  for (let node = element; node && node !== root; node = node.offsetParent) top += node.offsetTop;

  return top;
};

// How much of what stands at a depth of the CV (0 at the top of Work, 1 at the closing line) is lime
export const limeShare = depth => 0.85 * smooth(0.1, 0.95, depth) ** 1.15;

// The stretch of the CV the dust builds up over: from the top of Work to the closing line
export const stretchOf = root => {
  const work = root.querySelector('#work');
  const closing = root.querySelector('.closing');
  const from = work ? topIn(work, root) : 0;
  const to = closing ? topIn(closing, root) : root.offsetHeight;

  return { from, to: Math.max(from + 1, to) };
};

// Canvas pixels per CSS pixel: sharp on a dense screen, within what a canvas may measure
export const ratioFor = (width, height) => {
  const fits = Math.min(30000 / Math.max(1, height), Math.sqrt(8e6 / Math.max(1, width * height)));

  return Math.max(1, Math.min(2, window.devicePixelRatio || 1, fits));
};

// The pointer and the scroll, for a graphic that sleeps until one of them moves
export const watchInput = (motionOn, wake) => {
  const input = { x: 0, y: 0, inside: false };
  const track = event => {
    // A finger does not hover: the dust would lean towards every touch and stay that way
    if (event.pointerType === 'touch') return;
    input.x = event.clientX;
    input.y = event.clientY;
    input.inside = true;
    wake();
  };
  const release = () => {
    input.inside = false;
    wake();
  };
  if (motionOn) {
    window.addEventListener('pointermove', track, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
  }

  return {
    input,
    stop: () => {
      window.removeEventListener('pointermove', track);
      window.removeEventListener('scroll', wake);
      document.documentElement.removeEventListener('pointerleave', release);
    },
  };
};
