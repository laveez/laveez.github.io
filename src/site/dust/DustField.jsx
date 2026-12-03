// The dust: one effect for both pages, drawn on two canvases the size of the window.
//   The air      Fine dust over the whole page. Near and far grains move at different speeds with
//                the scroll and lean with the pointer, which gives the page depth, and the dust
//                steps aside for the pointer. It runs through the content too, and fades out
//                softly towards every letter, picture and button, so nothing has an edge.
//   The fills    The section headings fill while their section is read: the script says which
//                letters are up, the stylesheet lets them rise. The last sentence of the CV is
//                built by dust: the last screen stands still while the scroll goes on, one front
//                crosses the sentence from the left, grains fly in out of the air and land in the
//                letters just ahead of it, and the solid text follows with a soft edge.
//   The passage  Going from the welcome page to the CV or back, the page turns to dust, the dust
//                flies to where the next page has its content, and that content takes its place.
//                The background dust goes along: its grains fly to their places on the next page,
//                and where the two pages do not have the same amount, the surplus is collected
//                into the content, or spread out of it. No speck pops in or out.
// Nothing hangs: when the scroll stops, the sentence finishes filling softly and every grain that
// has set out lands. After that the page is at rest and nothing runs until the next scroll or
// move of the pointer. With motion paused the dust is drawn once and stands still.
import { useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDarkTheme, useMotionOn } from '../state.js';
import {
  clamp, frameLoop, inkOf, LIME, limeShare, mix, ratioFor, smooth, stretchOf, watchInput,
} from './field.js';
import { distancesTo, drawInk, grain, INK_SCALE } from './inkmap.js';
import { LOOK } from './look.js';
import { comesThroughDust, passage, pathOf } from './passage.js';

const CELL = 30;
// What is fixed about a grain of the air is worked out once per row of cells and kept: where it is,
// how near it is, how far it keeps from text, and its draws for being lime and for its brightness
const KEPT = 7;
// A grain that builds the sentence: where in the window it comes from (as shares), where in the
// text it lands, when the solid text has covered it, how it swerves, how near it is, when it sets
// out, how quick it is, and its draw for taking part at all
const LANDS = 10;
// A grain of a passage: from, to, when it leaves, how it swerves, which ends of its way are lime
const PAIRS = 7;
// A grain of the background on a passage: from, to, when it leaves, how it swerves, and its size,
// its strength and whether it is lime at both ends
const FLOWN = 12;
// The solid text ends in an edge this soft, as a share of a word's width (the stylesheet has the
// same figure), and a fill spends this share of its way on dust alone before the solid text starts
const EDGE = 0.18;
const LEAD = 0.12;
// What is lime on a page, for the dust a page turns into
const ACCENTS = [
  '.label span', '.button-primary', '.nav a[aria-current]',
  '.heading-fill[data-built]', '.closing-fill[data-built]',
].join(', ');
const eased = share => share < 0.5 ? 4 * share ** 3 : 1 - (-2 * share + 2) ** 3 / 2;
// A value on its way to where it should be: quickly while it is far, slowly near the end (`time`
// is how long it takes to close most of the way, in seconds), and never slower than `least` a
// second, so it gets there. With no time at all it simply is there
const settleTo = (value, target, elapsed, time, least) => {
  if (time <= 0) return target;
  const gap = target - value;
  const step = Math.max(Math.abs(gap) * (1 - Math.exp(-elapsed / time)), least * elapsed);

  return Math.abs(gap) <= step ? target : value + Math.sign(gap) * step;
};

// Places in the ink of a picture, on a grid with a little scatter, as few as `most`
const scattered = (image, most, firstStep, take) => {
  for (let step = firstStep; ; step += 1) {
    const found = [];
    for (let y = 1; y < image.height - 1; y += step) {
      for (let x = 1; x < image.width - 1; x += step) {
        const jx = Math.min(image.width - 1, x + Math.floor(grain(x * 7 + y, 3) * step));
        const jy = Math.min(image.height - 1, y + Math.floor(grain(x + y * 5, 4) * step));
        if (image.data[(jy * image.width + jx) * 4 + 3] > 128) take(found, jx, jy);
      }
    }
    if (found.length <= most) return found;
  }
};

// The height the dust works with: its canvas's, which the stylesheet sets to the window with a phone
// browser's bars hidden. That height stays put while the bars slide in and out, where the window's
// own (innerHeight) changes and would set off a new layout of the whole page each time
const heightOf = canvas => canvas.clientHeight || window.innerHeight;

const DustField = ({ onCv = false }) => {
  const airRef = useRef(null);
  const topRef = useRef(null);
  const darkTheme = useDarkTheme();
  const motionOn = useMotionOn();
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const air = airRef.current;
    const top = topRef.current;
    const root = air.parentElement;
    const page = root.closest('.site');
    const context = air.getContext('2d');
    const above = top.getContext('2d');
    const ink = inkOf(darkTheme);
    const accent = darkTheme ? LIME : ink;
    // The pointer as the dust feels it: it eases in and out, and trails the real one a little
    const feel = { x: 0, y: 0, pull: 0 };
    let wide = 0;
    let tall = 0;
    let ratio = 1;
    let laid = '';
    let stretch = { from: 0, to: 1 };
    // Where the column of content starts and ends, and how far every point of the page is from ink
    let column = [ 0, 0 ];
    let map = null;
    // What stands still in the window while the page moves (pinned headings, the last screen), so
    // it is at no one place on the page: the dust keeps clear of where it is, frame by frame
    let held = [];
    let pinned = [];
    // The end of the held screen: its button and footer show only once the sentence is whole, and
    // until then a line in the footer's place says that the scroll goes on. `ended` is how far in
    // they are (0 to 1): the dust keeps clear of each as much as it shows
    let lastScreen = null;
    let lastThings = [];
    let cue = null;
    let sentence = null;
    let whole = false;
    let ended = 0;
    // Whether the last screen stands still while the scroll goes on, and the scroll position from
    // which it does. From there on the page does not move for the eye, so the dust must not
    // either: it takes the scroll as stopped there
    let holds = false;
    let heldFrom = Infinity;
    const scrolled = () => Math.min(window.scrollY, heldFrom);
    let builds = [];
    let drawnAbove = false;
    let leaving = null;
    let arriving = null;
    // The site's opening: the dust gathering into the name, while the page waits under the veil
    let opening = null;
    let nameLabel = null;
    let revealing = 0;
    // The scroll as the dust follows it: with the page, or a little behind it if LOOK.glide says so
    let trail = 0;
    let lastTrail = 0;
    let drift = 0;
    let quiet = 0;
    let watch = null;
    let mounted = true;
    // What a frame wants to write to the page waits until all of its measuring is done: a write in
    // between would make the browser work out the page's styles again for the next measurement
    const writes = [];
    // The letters that are to rise or to go back down
    const flips = [];
    const flush = () => {
      for (const [ element, wipe ] of writes) {
        element.style.setProperty('--wipe', String(wipe));
        element.toggleAttribute('data-built', wipe === 1);
      }
      for (const [ element, up ] of flips) element.toggleAttribute('data-up', up === 1);
      writes.length = 0;
      flips.length = 0;
      if (sentence) {
        const now = sentence.units.every(unit => unit.wipe === 1);
        if (now !== whole) {
          whole = now;
          lastScreen.toggleAttribute('data-whole', whole);
        }
      }
    };
    // The lime grains of a frame are drawn together after the others, with one change of colour
    let limes = new Float32Array(5 * 4096);
    // When set, a frame of the air also notes every grain it draws here: [ x, y, size, strength, lime ]
    let caught = null;

    // How much of a grain shows at a place on the page: nothing right at ink, all of it a little away.
    // Each grain keeps a distance of its own (`keeps`, `fades`), or the dust would trace the shapes it avoids
    const clearOfInk = (x, y, keeps, fades, least) => {
      if (!map) return 1;
      const column4 = Math.min(map.width - 1, Math.max(0, Math.round(x / INK_SCALE)));
      const row4 = Math.min(map.height - 1, Math.max(0, Math.round(y / INK_SCALE)));
      const begin = 6 + LOOK.text * keeps;
      const away = map.distance[row4 * map.width + column4] * INK_SCALE;

      return Math.max(least, smooth(begin, begin + 26 * fades, away));
    };
    const clearOfPinned = (x, y) => {
      let clear = 1;
      for (const box of pinned) {
        const dx = Math.max(box.left - x, 0, x - box.right);
        const dy = Math.max(box.top - y, 0, y - box.bottom);
        clear *= 1 - box.weight * (1 - smooth(6, 46, Math.hypot(dx, dy)));
      }

      return clear;
    };
    // To whole pixels: at the very end of the page the pinned screen sits a twentieth of a pixel
    // higher, and the dust around it must not flicker for that
    const boxOf = (thing, weight) => {
      const box = thing.getBoundingClientRect();

      return {
        left: Math.round(box.left),
        right: Math.round(box.right),
        top: Math.round(box.top),
        bottom: Math.round(box.bottom),
        weight,
      };
    };
    // How far the dust leans with the pointer: the near grains one way, the far ones the other
    const lean = () => [
      (feel.x / wide - 0.5) * feel.pull * 70 * LOOK.tilt,
      (feel.y / tall - 0.5) * feel.pull * 70 * LOOK.tilt,
    ];

    let kept = new Map();
    const grainsOf = (row, columns) => {
      let found = kept.get(row);
      if (found) return found;
      const depth = onCv ? clamp((row * CELL - stretch.from) / (stretch.to - stretch.from)) : 0.5;
      // How much dust a row has: by how far down the CV it is; the welcome page has the average
      const dense = onCv ? LOOK.low + (LOOK.high - LOOK.low) * depth ** LOOK.shape : (LOOK.low + LOOK.high) / 2;
      const list = [];
      for (let at = 0; at < columns; at += 1) {
        const cell = row * 2048 + at;
        const many = Math.floor(grain(cell, 40) * dense * LOOK.amount / 100);
        for (let which = 0; which < many; which += 1) {
          const key = cell * 8 + which;
          list.push(
            (at + grain(key, 60)) * CELL, (row + grain(key, 70)) * CELL, grain(key, 50),
            grain(key, 1) ** 2, 0.5 + grain(key, 2), grain(key, 80), grain(key, 90),
          );
        }
      }
      found = { depth, data: Float32Array.from(list) };
      if (kept.size > 600) kept.clear();
      kept.set(row, found);

      return found;
    };

    const drawAir = () => {
      // Where the page's top is for the eye (it stops where the last screen starts to stand
      // still), and which part of the page the dust is at
      const rootTop = root.getBoundingClientRect().top + window.scrollY;
      const pageTop = rootTop - scrolled();
      const focus = tall / 2 - (rootTop - trail);
      const spread = 0.9 * LOOK.depth / 100;
      const least = 1 - spread / 2;
      const firstRow = Math.max(0, Math.floor((focus - tall / 2 / least) / CELL));
      const lastRow = Math.ceil((focus + tall / 2 / least) / CELL);
      const columns = Math.ceil(wide / CELL);
      const [ leanX, leanY ] = lean();
      const reach = LOOK.reach;
      const under = LOOK.under / 100;
      pinned = held.map(thing => boxOf(thing, 1));
      if (ended > 0.01) pinned.push(...lastThings.map(thing => boxOf(thing, ended)));
      if (cue && ended < 0.99) pinned.push(boxOf(cue, 1 - ended));
      pinned = pinned.filter(box => box.bottom > 0 && box.top < tall);

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, wide, tall);
      context.fillStyle = ink;
      let waiting = 0;
      for (let row = firstRow; row <= lastRow; row += 1) {
        const { depth, data } = grainsOf(row, columns);
        const limeHere = Math.min(1, limeShare(depth) * LOOK.lime / 60);
        for (let at = 0; at < data.length; at += KEPT) {
          // How near a grain is: the near ones are larger and pass faster
          const near = least + spread * data[at + 2];
          let x = data[at] - leanX * (near - 1);
          let y = tall / 2 + (data[at + 1] - focus) * near - leanY * (near - 1);
          if (y < -20 || y > tall + 20) continue;

          if (feel.pull > 0.01 && reach > 0) {
            const dx = x - feel.x;
            const dy = y - feel.y;
            const away = Math.hypot(dx, dy);
            if (away < reach && away > 0.01) {
              const push = (1 - away / reach) ** 2 * reach * 0.27 * feel.pull;
              x += dx / away * push;
              y += dy / away * push;
            }
          }
          // Weaker inside the column of content than in the margins, with no line between the two
          const inside = smooth(column[0] - 50, column[0] + 50, x) * (1 - smooth(column[1] - 50, column[1] + 50, x));
          let strength = mix(1, LOOK.content / 100, inside) *
            clearOfInk(x, y - pageTop, data[at + 3], data[at + 4], under);
          if (strength > 0.03 && pinned.length > 0) strength *= clearOfPinned(x, y);
          if (strength < 0.03) continue;

          const isLime = darkTheme && data[at + 5] < limeHere;
          const size = (near > 1 ? 2 : 1) * LOOK.size;
          const streak = Math.min(16, Math.abs(drift) * near * 0.4);
          const from = drift > 0 ? y - streak : y;
          const bright = isLime ? 0.55 + 0.45 * data[at + 6] : 0.34 + (darkTheme ? 0.2 : 0.3) * depth + 0.22 * near;
          const alpha = bright * strength;
          if (caught) caught.push(x, y, size, alpha, isLime ? 1 : 0);
          if (isLime) {
            if (waiting + 5 > limes.length) {
              const longer = new Float32Array(limes.length * 2);
              longer.set(limes);
              limes = longer;
            }
            limes[waiting] = x;
            limes[waiting + 1] = from;
            limes[waiting + 2] = size;
            limes[waiting + 3] = size + streak;
            limes[waiting + 4] = alpha;
            waiting += 5;
            continue;
          }
          context.globalAlpha = alpha;
          context.fillRect(x, from, size, size + streak);
        }
      }
      context.fillStyle = LIME;
      for (let at = 0; at < waiting; at += 5) {
        context.globalAlpha = limes[at + 4];
        context.fillRect(limes[at], limes[at + 1], limes[at + 2], limes[at + 3]);
      }
    };

    // The background dust as it stands in the window right now
    const catchAir = () => {
      caught = [];
      drawAir();
      const grains = Float32Array.from(caught);
      caught = null;

      return grains;
    };

    // What fills as the page is read: a heading or the last sentence. One front crosses the text
    // from the left, through all of its parts (`fills`) at once. With `most` grains the fill is
    // built by dust; `letters` are cells that rise one by one as the front gets to them
    const buildOf = ({ anchor, fills, most = 0, seed = 0, lead = 0, letters = [], ...rest }) => {
      const box = anchor.getBoundingClientRect();
      const boxes = fills.map(fill => {
        const rect = fill.getBoundingClientRect();

        return {
          left: rect.left - box.left,
          right: rect.right - box.left,
          top: rect.top - box.top,
          bottom: rect.bottom - box.top,
          width: Math.max(1, rect.width),
        };
      });
      // The way of the front: from the left edge of the leftmost part to where the rightmost part
      // is whole (the soft edge of the solid text has to pass that too)
      const first = Math.min(...boxes.map(part => part.left));
      const way = Math.max(...boxes.map(part => part.left + part.width * (1 + EDGE))) - first;
      const units = fills.map((element, index) => (
        { element, left: boxes[index].left, width: boxes[index].width, wipe: -1 }
      ));

      let points = [];
      if (most > 0) {
        const image = drawInk(box, [ anchor ], page, { scale: 1, glyphsFrom: 0 });
        const firstStep = Math.min(6, Math.max(3, Math.round(parseFloat(getComputedStyle(anchor).fontSize) / 22)));
        points = scattered(image, most * 2, firstStep, (found, x, y) => found.push(x, y));
      }
      const count = points.length / 2;
      const data = new Float32Array(count * LANDS);
      for (let index = 0; index < count; index += 1) {
        const x = points[index * 2];
        const y = points[index * 2 + 1];
        // The part a grain belongs to: the one it is in, or nearest to
        let part = boxes[0];
        let nearest = Infinity;
        for (const candidate of boxes) {
          const dx = Math.max(candidate.left - x, 0, x - candidate.right);
          const dy = Math.max(candidate.top - y, 0, y - candidate.bottom);
          if (dx + dy < nearest) {
            nearest = dx + dy;
            part = candidate;
          }
        }
        const key = seed * 8192 + index;
        // The share of the front's way at which its soft edge gets to the grain's place, and at
        // which it has passed. The dust lands just before the first, and is under solid text
        // from the second
        const reached = (x - first) / way;
        const passed = (x - first + EDGE * part.width) / way;
        const lands = LEAD - 0.02 + (1 - LEAD) * reached - 0.03 * grain(key, 21);
        data.set([
          grain(key, 22), grain(key, 23), x, y,
          Math.min(1, LEAD + 0.02 + (1 - LEAD) * passed),
          (grain(key, 24) - 0.5) * 2, 0.6 + 0.8 * grain(key, 25),
          // It sets out `lead` before it is due to land, and never before the first scroll. The
          // left is quicker than the right, so what is set off all at once still fills from the left
          Math.max(0, lands - lead),
          1.3 - 0.45 * clamp(reached) + 0.1 * (grain(key, 26) - 0.5),
          grain(key, 27),
        ], index * LANDS);
      }

      return {
        anchor,
        units,
        data,
        // Where the pointer has knocked each landed grain to, and how fast it is moving back
        off: new Float32Array(count * 4),
        // How far every grain is on its way (0 waits in the air unseen, 1 has landed), how far
        // the solid text has come, and the progress at which all of it was last put at rest
        fly: new Float32Array(count),
        shown: 0,
        rested: -1,
        flying: 0,
        restless: false,
        first,
        way,
        // Each letter rises when the front gets to its left edge. What stands from an earlier run
        // of this effect is taken as it is
        letters,
        risesAt: Float32Array.from(letters, letter =>
          LEAD + (1 - LEAD) * clamp((letter.getBoundingClientRect().left - box.left - first) / way)),
        up: Uint8Array.from(letters, letter => letter.hasAttribute('data-up') ? 1 : 0),
        ...rest,
      };
    };

    // One fill for a frame. The scroll says how far it should be. The solid text follows that
    // softly, and a grain whose turn has come flies its whole way on the clock. So no grain ever
    // hangs in the air: when the scroll rests, what has set out lands, and what has landed is
    // part of the text, or under it, and steps aside for the pointer
    const drawBuild = (build, elapsed, silent) => {
      const box = build.anchor.getBoundingClientRect();
      // Nothing fills before the first scroll: what the window shows of a section at the very
      // top of the page (`base`) counts as its start
      const read = clamp((build.read() - build.base) / Math.max(0.05, 1 - build.base));
      // The end of a page is often a fraction of a pixel short of where it should be: as good as there is there
      const target = read > 0.998 ? 1 : read;
      const seen = box.bottom > -60 && box.top < tall + 60;
      const { data, off, fly, units, letters, risesAt, up } = build;
      if (!seen || build.rested === -1) {
        // Out of sight, or laid out a moment ago: everything is where it would have come to rest
        if (build.rested !== target) {
          for (let at = 7, index = 0; at < data.length; at += LANDS, index += 1) {
            fly[index] = target > data[at] ? 1 : 0;
          }
          build.rested = target;
          build.flying = 0;
        }
        build.shown = target;
      } else {
        build.rested = -2;
        build.shown = settleTo(build.shown, target, elapsed, LOOK.settle, 0.05);
      }

      // How much of each part is solid, by where the front is
      const { shown } = build;
      const front = build.first + clamp((shown - LEAD) / (1 - LEAD)) * build.way;
      for (const unit of units) {
        const wipe = Math.round(clamp((front - unit.left) / unit.width / (1 + EDGE)) * 250) / 250;
        if (wipe !== unit.wipe) {
          unit.wipe = wipe;
          writes.push([ unit.element, wipe ]);
        }
      }
      for (let index = 0; index < letters.length; index += 1) {
        const now = shown > risesAt[index] ? 1 : 0;
        if (now !== up[index]) {
          up[index] = now;
          flips.push([ letters[index], now ]);
        }
      }
      if (silent || !seen) return false;

      const moving = shown !== target;
      // A fill without dust has nothing to draw, but it is still on its way while this is so
      if (data.length === 0) return moving;
      const reach = watch.input.inside ? LOOK.reach * 0.7 : 0;
      const pointerX = watch.input.x;
      const pointerY = watch.input.y;
      const close = reach > 0 && pointerX > box.left - reach && pointerX < box.right + reach &&
        pointerY > box.top - reach && pointerY < box.bottom + reach;
      // Not begun, or all of it under the solid text: nothing is in the air and nothing shows
      const still = !moving && build.flying === 0 && !build.restless;
      if (still && (target <= 0 || target >= 1 && !close)) return false;

      const step = elapsed / LOOK.flight;
      const size = Math.max(1, Math.round(2 * LOOK.size));
      const [ leanX, leanY ] = lean();
      let flying = 0;
      let restless = false;
      above.fillStyle = build.colour;
      for (let at = 0, index = 0; at < data.length; at += LANDS, index += 1) {
        // Only a share of the dust flies at all, or the sentence would drown in it
        if (data[at + 9] >= LOOK.fly) continue;
        const out = target > data[at + 7] ? 1 : 0;
        let share = fly[index];
        if (share !== out) {
          // The way back out is quicker than the way in
          const pace = step * data[at + 8];
          share = out ? Math.min(1, share + pace) : Math.max(0, share - pace * 1.5);
          fly[index] = share;
          if (share !== out) flying += 1;
        }
        if (share <= 0) continue;
        const gone = eased(share);
        const toX = box.left + data[at + 2];
        const toY = box.top + data[at + 3];

        // The pointer knocks a landed grain off its place; a spring brings it back
        let offX = 0;
        let offY = 0;
        const slot = index * 4;
        const moved = off[slot] !== 0 || off[slot + 1] !== 0 || off[slot + 2] !== 0 || off[slot + 3] !== 0;
        if (close || moved) {
          offX = off[slot];
          offY = off[slot + 1];
          const dx = toX + offX - pointerX;
          const dy = toY + offY - pointerY;
          const away = Math.hypot(dx, dy);
          let pushX = 0;
          let pushY = 0;
          if (close && share >= 1 && away < reach && away > 0.01) {
            const push = (1 - away / reach) ** 2 * 2600;
            pushX = dx / away * push;
            pushY = dy / away * push;
          }
          off[slot + 2] += (pushX - 120 * offX - 11 * off[slot + 2]) * elapsed;
          off[slot + 3] += (pushY - 120 * offY - 11 * off[slot + 3]) * elapsed;
          offX += off[slot + 2] * elapsed;
          offY += off[slot + 3] * elapsed;
          // A grain the resting pointer holds out of place is not moving: no reason to keep drawing
          const speed = Math.abs(off[slot + 2]) + Math.abs(off[slot + 3]);
          if (pushX === 0 && pushY === 0 && Math.abs(offX) + Math.abs(offY) < 0.2 && speed < 2) {
            offX = 0;
            offY = 0;
            off[slot + 2] = 0;
            off[slot + 3] = 0;
          } else if (speed > 3) {
            restless = true;
          }
          off[slot] = offX;
          off[slot + 1] = offY;
        }
        // Landed, in its place, and under the solid text by now: nothing to draw
        if (share >= 1 && shown >= data[at + 4] && offX === 0 && offY === 0) continue;

        const waits = 1 - gone;
        const near = data[at + 6];
        const fromX = data[at] * wide - leanX * (near - 1) * waits;
        const fromY = data[at + 1] * tall - leanY * (near - 1) * waits;
        const swerve = Math.sin(gone * Math.PI) * data[at + 5];
        above.globalAlpha = Math.min(1, gone * 5) * (0.4 + 0.6 * gone);
        above.fillRect(
          Math.round(fromX + (toX - fromX) * gone - (toY - fromY) / 4 * swerve + offX),
          Math.round(fromY + (toY - fromY) * gone + (toX - fromX) / 9 * swerve + offY), size, size,
        );
      }
      build.flying = flying;
      build.restless = restless;
      drawnAbove = true;

      return restless || flying > 0 || moving;
    };

    const makeBuilds = () => {
      builds = [];
      if (!motionOn || !onCv) return;

      const atTop = element => element.getBoundingClientRect().top + window.scrollY;
      // A heading fills with the share of its section that has passed a reading line 55% down the window
      for (const heading of root.querySelectorAll('.heading')) {
        const section = heading.closest('section');
        builds.push(buildOf({
          anchor: heading,
          fills: [ heading.querySelector('.heading-fill') ],
          letters: [ ...heading.querySelectorAll('.heading-fill .rise') ],
          // How far that share is at the very top of the page, before any scroll: on a tall
          // window the reading line is inside the first section from the start
          base: Math.max(0, (tall * 0.55 - atTop(section)) / section.offsetHeight),
          read: () => (tall * 0.55 - section.getBoundingClientRect().top) / section.offsetHeight,
        }));
      }

      // The sentence fills while the last screen stands still: over the scroll its track is taller
      // than the window by. Where the screen is not held, it fills while it crosses the window,
      // from where its first line comes in at the bottom to where that line is near the top.
      // Either way it is whole a few pixels before the page ends
      const track = root.querySelector('.finale');
      const line = root.querySelector('.closing-line');
      if (!track || !line) return;
      const before = tall * 0.15;
      const from = atTop(line) - tall * 0.85;
      const crossing = Math.min(tall * 0.63, document.documentElement.scrollHeight - tall - 4 - from);
      builds.push(buildOf({
        anchor: line,
        fills: [ ...line.querySelectorAll('.closing-fill') ],
        most: 6000,
        seed: 20,
        // The dust is some 150px of scrolling ahead of the solid text
        lead: 0.12,
        base: 0,
        colour: accent,
        read: holds ?
          () => (before - track.getBoundingClientRect().top) / Math.max(1, before + track.offsetHeight - tall - 4) :
          () => (window.scrollY - from) / Math.max(1, crossing),
      }));
      if (holds) sentence = builds.at(-1);
    };

    // The page as dust: places in the ink that is in the window right now, [ x, y, lime ] each
    const sampleWindow = () => {
      const roots = [ ...root.querySelectorAll(onCv ? '.bar, .main' : '.hero, .corner-tools') ];
      const image = drawInk({ left: 0, top: 0, width: wide, height: tall }, roots, page, { scale: 3, cull: true });
      const accents = darkTheme ? [ ...root.querySelectorAll(ACCENTS) ].map(lime => lime.getBoundingClientRect()) : [];
      const found = scattered(image, 7000 * 3, 2, (list, x, y) => {
        const atX = x * 3;
        const atY = y * 3;
        const lime = accents.some(box => atX >= box.left && atX <= box.right && atY >= box.top && atY <= box.bottom);
        list.push(atX, atY, lime ? 1 : 0);
      });

      return Float32Array.from(found);
    };

    // Which grain of the page that was left goes to which place on this one: both in the order of
    // rows from the top, so the dust of a line of text mostly goes to a line of text near it
    const pairUp = (from, to) => {
      const rank = (points, index) => Math.floor(points[index * 3 + 1] / 56) * 4096 + points[index * 3];
      const ordered = points => Array.from({ length: points.length / 3 }, (_, index) => index)
        .sort((a, b) => rank(points, a) - rank(points, b));
      const sources = ordered(from);
      const targets = ordered(to);
      const count = Math.max(sources.length, targets.length);
      const data = new Float32Array(count * PAIRS);
      for (let index = 0; index < count; index += 1) {
        // Where one page has more ink than the other, grains part or come together
        const source = sources.length > 0 ? sources[Math.floor(index * sources.length / count)] * 3 : -1;
        const target = targets.length > 0 ? targets[Math.floor(index * targets.length / count)] * 3 : -1;
        const fromX = source < 0 ? wide * grain(index, 32) : from[source];
        const fromY = source < 0 ? tall * grain(index, 33) : from[source + 1];
        data.set([
          fromX,
          fromY,
          target < 0 ? wide * grain(index, 34) : to[target],
          target < 0 ? tall * grain(index, 35) : to[target + 1],
          // It leaves from the left first
          0.24 * fromX / wide + 0.14 * grain(index, 31),
          (grain(index, 36) - 0.5) * 2,
          (source >= 0 && from[source + 2] ? 1 : 0) + (target >= 0 && to[target + 2] ? 2 : 0),
        ], index * PAIRS);
      }

      return data;
    };

    // The background on a passage. A grain both pages have room for flies from its place on the
    // one to a place on the other. What the page that was left has too many of is collected: those
    // fly into the content of this page and are gone as they land. What it has too few of is
    // spread: those come out of the content that was left
    const pairAir = (from, to, fromInk, toInk) => {
      const rank = (grains, index) => Math.floor(grains[index * 5 + 1] / 56) * 4096 + grains[index * 5];
      const ordered = grains => Array.from({ length: grains.length / 5 }, (_, index) => index)
        .sort((a, b) => rank(grains, a) - rank(grains, b));
      const sources = ordered(from);
      const targets = ordered(to);
      const count = Math.max(sources.length, targets.length);
      const fewer = Math.min(sources.length, targets.length);
      // Of the page with more grains, the ones that get a partner are spread evenly over all of them
      const partner = new Int32Array(count).fill(-1);
      for (let index = 0; index < fewer; index += 1) partner[Math.floor(index * count / fewer)] = index;

      const data = new Float32Array(count * FLOWN);
      for (let index = 0; index < count; index += 1) {
        const mate = partner[index];
        let source = -1;
        let target = -1;
        if (sources.length >= targets.length) {
          source = sources[index] * 5;
          if (mate >= 0) target = targets[mate] * 5;
        } else {
          target = targets[index] * 5;
          if (mate >= 0) source = sources[mate] * 5;
        }
        // Where a grain without a partner comes from or goes to: somewhere in the content
        const content = source < 0 ? fromInk : toInk;
        const spot = content.length > 0 ? Math.floor(grain(index, 42) * content.length / 3) * 3 : -1;
        const spotX = spot < 0 ? wide * grain(index, 43) : content[spot];
        const spotY = spot < 0 ? tall * grain(index, 44) : content[spot + 1];
        const spotLime = spot < 0 ? 0 : content[spot + 2];
        const fromX = source < 0 ? spotX : from[source];
        data.set([
          fromX,
          source < 0 ? spotY : from[source + 1],
          target < 0 ? spotX : to[target],
          target < 0 ? spotY : to[target + 1],
          0.24 * fromX / wide + 0.14 * grain(index, 37),
          (grain(index, 38) - 0.5) * 2,
          source < 0 ? to[target + 2] : from[source + 2],
          target < 0 ? from[source + 2] : to[target + 2],
          source < 0 ? 0 : from[source + 3],
          target < 0 ? 0 : to[target + 3],
          source < 0 ? spotLime : from[source + 4],
          target < 0 ? spotLime : to[target + 4],
        ], index * FLOWN);
      }

      return data;
    };

    // The background while this page arrives: its grains on their way, drawn on the canvas of the
    // air itself, so that where they end they are, to the pixel, the dust that stands there afterwards
    const drawAirArriving = () => {
      const share = arriving.clock / LOOK.passage;
      const { air: data } = arriving;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, wide, tall);
      for (const lime of [ 0, 1 ]) {
        context.fillStyle = lime ? LIME : ink;
        for (let at = 0; at < data.length; at += FLOWN) {
          const gone = eased(clamp((share - data[at + 4]) / 0.56));
          if ((gone < 0.5 ? data[at + 10] : data[at + 11]) !== lime) continue;
          const before = data[at + 8];
          const after = data[at + 9];
          // A collected grain is gone as it lands, a spread one shows soon after it has set out
          let alpha = before + (after - before) * gone;
          if (after === 0) {
            alpha = before * (1 - smooth(0.6, 1, gone));
          } else if (before === 0) {
            alpha = after * smooth(0, 0.4, gone);
          }
          if (alpha < 0.02) continue;
          const dx = data[at + 2] - data[at];
          const dy = data[at + 3] - data[at + 1];
          const swerve = Math.sin(gone * Math.PI) * data[at + 5];
          const size = data[at + 6] + (data[at + 7] - data[at + 6]) * gone;
          context.globalAlpha = alpha;
          context.fillRect(
            data[at] + dx * gone - dy / 5 * swerve,
            data[at + 1] + dy * gone + dx / 7 * swerve, size, size,
          );
        }
      }
    };

    const drawPoints = (points, alpha) => {
      above.globalAlpha = alpha;
      for (const lime of [ 0, 1 ]) {
        above.fillStyle = lime ? LIME : ink;
        for (let at = 0; at < points.length; at += 3) {
          if (points[at + 2] === lime) above.fillRect(points[at], points[at + 1], 2, 2);
        }
      }
    };

    // Leaving: the page fades while its dust shows in its place, then the next page is called
    const drawLeaving = elapsed => {
      leaving.clock += elapsed;
      drawPoints(leaving.points, clamp(leaving.clock / 0.16));
      drawnAbove = true;
      if (leaving.clock >= 0.2 && !leaving.sent) {
        leaving.sent = true;
        passage.grains = leaving.points;
        passage.air = catchAir();
        passage.to = pathOf(leaving.to.pathname);
        passage.at = performance.now();
        navigate(`${leaving.to.pathname}${leaving.to.search}${leaving.to.hash}`);
      }
    };

    // Arriving: the dust flies to where this page has its content, then the content shows
    const drawArriving = () => {
      const share = arriving.clock / LOOK.passage;
      const fade = 1 - smooth(0.74, 1, share);
      const { data } = arriving;
      for (const lime of [ 0, 1 ]) {
        above.fillStyle = lime ? LIME : ink;
        for (let at = 0; at < data.length; at += PAIRS) {
          const gone = eased(clamp((share - data[at + 4]) / 0.56));
          const flags = data[at + 6];
          const limeNow = gone < 0.5 ? flags % 2 : Math.floor(flags / 2);
          if (limeNow !== lime) continue;
          const dx = data[at + 2] - data[at];
          const dy = data[at + 3] - data[at + 1];
          const swerve = Math.sin(gone * Math.PI) * data[at + 5];
          above.globalAlpha = fade * (0.55 + 0.45 * Math.abs(gone - 0.5) * 2);
          above.fillRect(
            Math.round(data[at] + dx * gone - dy / 5 * swerve),
            Math.round(data[at + 1] + dy * gone + dx / 7 * swerve), 2, 2,
          );
        }
      }
      drawnAbove = true;
      if (share >= 0.6 && !arriving.shown) {
        arriving.shown = true;
        delete page.dataset.passage;
        if (page.dataset.intro) unveil();
      }
      if (share >= 1) arriving = null;
    };

    // ---------- the opening ----------
    // Timing, in seconds from when the fonts are in. The grains set out by where they land in the
    // name (the left first) and fly GATHER_FLIGHT each; the solid name grows over them from the
    // left from WIPE_AT; at RELEASE the name breaks into its grains, and the passage carries them
    // into the page
    const GATHER_SPREAD = 0.3;
    const GATHER_FLIGHT = 0.6;
    const WIPE_AT = 0.72;
    const WIPE_TIME = 0.42;
    const RELEASE = 1.25;

    const unveil = () => {
      if (page.dataset.intro === 'reveal') return;
      page.dataset.intro = 'reveal';
      revealing = setTimeout(() => {
        if (page.dataset.intro === 'reveal') delete page.dataset.intro;
        nameLabel?.remove();
        nameLabel = null;
      }, 500);
    };

    // The page's own name, which the opening's name turns into: the large name on the welcome page,
    // the name at the top of the CV. Only while it is in the window (a CV opened at a section has it
    // above), and as the lines it is set in, so that the opening's name can be set alike
    const nameOnPage = () => {
      const target = root.querySelector(onCv ? '.intro .name' : '.hero-name');
      if (!target) return null;
      const box = target.getBoundingClientRect();
      if (box.bottom < 0 || box.top > tall) return null;
      const words = target.querySelectorAll('.name-line').length > 0 ?
        [ ...target.querySelectorAll('.name-line') ].map(line => ({ text: line.textContent, top: line.offsetTop })) :
        target.textContent.trim().split(/\s+/).map((text, index, all) => {
          const range = document.createRange();
          const node = target.firstChild;
          const at = all.slice(0, index).join(' ').length + (index > 0 ? 1 : 0);
          range.setStart(node, at);
          range.setEnd(node, at + text.length);

          return { text, top: Math.round(range.getBoundingClientRect().top) };
        });
      const lines = [];
      for (const word of words) {
        if (lines.length > 0 && lines.at(-1).top === word.top) lines.at(-1).text += ` ${word.text}`;
        else lines.push({ ...word });
      }
      const style = getComputedStyle(target);
      const size = parseFloat(style.fontSize);

      return {
        box,
        size,
        lines: lines.map(line => line.text),
        letterSpacing: parseFloat(style.letterSpacing) / size || 0,
        lineHeight: parseFloat(style.lineHeight) / size || 0.92,
        // Letters in boxes of their own (the welcome page's name) are not kerned against each other
        kerning: target.querySelector('.name-letter') ? 'none' : 'auto',
      };
    };

    // The name in the middle of the window, set in the lines and spacing of the page's own name, as
    // large as fits
    const placeName = target => {
      const name = (root.querySelector('.hero-name')?.getAttribute('aria-label') ??
        root.querySelector('.intro .name')?.textContent ?? '').trim();
      const label = document.createElement('p');
      label.className = 'opening-name';
      label.setAttribute('aria-hidden', 'true');
      for (const [ index, line ] of (target?.lines ?? [ name ]).entries()) {
        if (index > 0) label.append(document.createElement('br'));
        label.append(line);
      }
      if (target) {
        label.style.letterSpacing = `${target.letterSpacing}em`;
        label.style.lineHeight = String(target.lineHeight);
        label.style.fontKerning = target.kerning;
        label.style.textAlign = 'left';
      }
      label.style.fontSize = '100px';
      page.appendChild(label);
      const size = Math.min(100 * wide * 0.86 / label.offsetWidth, 100 * tall * 0.34 / label.offsetHeight, 160);
      label.style.fontSize = `${size}px`;
      label.style.left = `${Math.round((wide - label.offsetWidth) / 2)}px`;
      label.style.top = `${Math.round((tall - label.offsetHeight) / 2)}px`;
      label.style.setProperty('--wipe', '0');

      return label;
    };

    // The name moves and grows into the page's own name (First, Last, Invert, Play): it is set where
    // and as large as that name, drawn back where it stood with a transform, and the transform eases
    // away. It ends untransformed, so the text is sharp when it lands
    const MORPH = 0.62;
    const morphName = target => {
      const first = nameLabel.getBoundingClientRect();
      nameLabel.style.fontSize = `${target.size}px`;
      nameLabel.style.left = `${target.box.left}px`;
      nameLabel.style.top = `${target.box.top}px`;
      const last = nameLabel.getBoundingClientRect();
      nameLabel.style.transformOrigin = '0 0';
      nameLabel.style.transform =
        `translate(${first.left - last.left}px, ${first.top - last.top}px) scale(${first.width / last.width})`;
      nameLabel.getBoundingClientRect();
      nameLabel.style.transition = `transform ${MORPH}s cubic-bezier(0.7, 0, 0.2, 1)`;
      nameLabel.style.transform = 'none';
    };

    const startOpening = () => {
      const here = sampleWindow();
      const target = nameOnPage();
      nameLabel = placeName(target);
      const box = nameLabel.getBoundingClientRect();
      const view = { left: 0, top: 0, width: wide, height: tall };
      const image = drawInk(view, [ nameLabel ], page, { scale: 1, glyphsFrom: 0 });
      const step = Math.min(5, Math.max(2, Math.round(parseFloat(nameLabel.style.fontSize) / 34)));
      const points = scattered(image, 5000, step, (list, x, y) => list.push(x, y));
      const count = points.length / 2;
      const grains = new Float32Array(count * 7);
      for (let index = 0; index < count; index += 1) {
        const x = points[index * 2];
        const y = points[index * 2 + 1];
        grains.set([
          wide * (grain(index, 95) * 1.3 - 0.15),
          tall * (grain(index, 96) * 1.3 - 0.15),
          x,
          y,
          // It sets out by where it lands: the left of the name first
          GATHER_SPREAD * (x - box.left) / Math.max(1, box.width) + 0.12 * grain(index, 97),
          (grain(index, 98) - 0.5) * 2,
          darkTheme && grain(index, 99) < 0.2 ? 1 : 0,
        ], index * 7);
      }
      opening = { clock: 0, grains, box, here, target, size: parseFloat(nameLabel.style.fontSize) };
    };

    const drawOpening = elapsed => {
      opening.clock += elapsed;
      const { clock, grains, box } = opening;
      if (opening.moving) {
        // The name is on its way into the page; the dust bursts out of it once it has nearly landed
        if (clock < RELEASE + MORPH * 0.8) return;
        burst();
        return;
      }
      const wipe = eased(clamp((clock - WIPE_AT) / WIPE_TIME));
      const front = box.left + wipe * box.width;
      nameLabel.style.setProperty('--wipe', wipe.toFixed(4));
      for (const lime of [ 0, 1 ]) {
        above.fillStyle = lime ? LIME : ink;
        for (let at = 0; at < grains.length; at += 7) {
          if (grains[at + 6] !== lime) continue;
          const share = clamp((clock - grains[at + 4]) / GATHER_FLIGHT);
          if (share <= 0) continue;
          const toX = grains[at + 2];
          // Under the solid name by now: nothing to draw
          if (toX < front - 1) continue;
          const gone = eased(share);
          const fromX = grains[at];
          const fromY = grains[at + 1];
          const toY = grains[at + 3];
          const swerve = Math.sin(gone * Math.PI) * grains[at + 5];
          above.globalAlpha = Math.min(1, share * 4) * (0.5 + 0.5 * gone);
          above.fillRect(
            Math.round(fromX + (toX - fromX) * gone - (toY - fromY) / 4 * swerve),
            Math.round(fromY + (toY - fromY) * gone + (toX - fromX) / 9 * swerve), 2, 2,
          );
        }
      }
      drawnAbove = true;
      if (clock < RELEASE) return;

      // The name moves into its place on the page, and the dust bursts out of it there. Where the
      // page's name is not in the window, the name breaks into the dust where it stands
      if (opening.target) {
        morphName(opening.target);
        opening.moving = true;
        return;
      }
      burst();
    };

    // The grains of the name, from where the name stands now, fly into the page
    const burst = () => {
      const { grains, box, target, size } = opening;
      // Set in the same lines and spacing, the name at the page's size is the same shape scaled
      const scale = target ? target.size / size : 1;
      const left = target ? target.box.left : box.left;
      const topEdge = target ? target.box.top : box.top;
      const from = new Float32Array(grains.length / 7 * 3);
      for (let at = 0, to = 0; at < grains.length; at += 7, to += 3) {
        from[to] = left + (grains[at + 2] - box.left) * scale;
        from[to + 1] = topEdge + (grains[at + 3] - box.top) * scale;
        from[to + 2] = grains[at + 6];
      }
      if (!target) {
        nameLabel.remove();
        nameLabel = null;
      }
      arriving = {
        data: pairUp(from, opening.here),
        air: pairAir(new Float32Array(0), catchAir(), from, opening.here),
        clock: 0,
      };
      opening = null;
    };

    // A press, a key or a scroll ends the opening at once: the page shows and the dust settles
    const skipOpening = () => {
      if (!page.dataset.intro || page.dataset.intro === 'reveal') return;
      opening = null;
      arriving = null;
      nameLabel?.remove();
      nameLabel = null;
      above.clearRect(0, 0, wide, tall);
      drawnAbove = false;
      unveil();
      wake();
    };

    const frame = elapsed => {
      if (arriving) {
        arriving.clock += elapsed;
        drawAirArriving();
      } else if (opening) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, air.width, air.height);
      } else {
        drawAir();
      }
      if (drawnAbove) above.clearRect(0, 0, wide, tall);
      drawnAbove = false;
      let restless = false;
      for (const build of builds) {
        if (drawBuild(build, elapsed, Boolean(leaving || arriving || opening))) restless = true;
      }
      if (leaving) drawLeaving(elapsed);
      if (opening) drawOpening(elapsed);
      if (arriving) drawArriving();
      flush();

      return restless;
    };

    const layout = () => {
      if (root.offsetWidth === 0) return;
      wide = root.offsetWidth;
      tall = heightOf(air);
      ratio = ratioFor(wide, tall);
      air.width = Math.round(wide * ratio);
      air.height = Math.round(tall * ratio);
      top.width = wide;
      top.height = tall;
      drawnAbove = false;

      // The last screen is held only where all of it fits in the window. Where it does not (a
      // phone on its side, very large type) the page simply ends, or its end could not be reached.
      // This comes before anything is measured: it changes how tall the page is
      const track = root.querySelector('.finale');
      holds = false;
      sentence = null;
      whole = false;
      track?.removeAttribute('data-whole');
      if (track && motionOn) {
        delete page.dataset.finale;
        track.style.setProperty('--virtual', `${Math.round(tall * LOOK.virtual)}px`);
        const stage = track.firstElementChild;
        holds = stage.scrollHeight <= stage.clientHeight + 1;
        if (!holds) page.dataset.finale = 'free';
      }
      heldFrom = holds ? track.getBoundingClientRect().top + window.scrollY : Infinity;
      trail = scrolled();
      lastTrail = trail;
      stretch = onCv ? stretchOf(root) : { from: 0, to: 1 };

      const content = root.querySelector(onCv ? '.main' : '.hero');
      const contentBox = content.getBoundingClientRect();
      const pad = onCv ? parseFloat(getComputedStyle(content).paddingLeft) : 0;
      column = [ contentBox.left + pad, contentBox.right - pad ];
      held = [ ...root.querySelectorAll('.heading') ];
      lastScreen = track;
      lastThings = holds ? [ ...root.querySelectorAll('.finale .button, .finale .foot > :not(.foot-cue)') ] : [];
      cue = holds ? root.querySelector('.foot-cue') : null;

      // The ink of the page, without what stands still in the window
      const skip = [ '.section-side', holds ? '.finale' : null ].filter(Boolean).join(', ');
      const roots = [ content, root.querySelector('.corner-tools') ].filter(Boolean);
      map = distancesTo(drawInk(root.getBoundingClientRect(), roots, page, { skip }));
      kept = new Map();
      makeBuilds();
      laid = layoutKey();
    };

    const loop = frameLoop(elapsed => {
      // Where the dust is: with the page, or sliding after the scroll if LOOK.glide says so.
      // After a jump it does not rush the whole way past: it starts at most a good window behind
      const scroll = scrolled();
      if (Math.abs(scroll - trail) > tall * 1.2) trail = scroll - Math.sign(scroll - trail) * tall * 1.2;
      trail = settleTo(trail, scroll, elapsed, LOOK.glide, 60);
      const moved = trail - lastTrail;
      lastTrail = trail;
      drift += (moved / Math.max(0.5, elapsed * 60) - drift) * Math.min(1, elapsed * 14);
      if (Math.abs(drift) < 0.05) drift = 0;

      // The dust's sense of the pointer closes in on the pointer and, once near enough, is there:
      // left a little short, the dust would creep the rest of the way at the next scroll
      const pull = watch.input.inside ? 1 : 0;
      // While this page arrives the dust does not answer the pointer yet: its grains are on their
      // way to where they stand without it. And a pointer that is felt for the first time is
      // felt where it is, not on its way there from the corner
      if (!arriving) {
        if (feel.pull === 0) {
          feel.x = watch.input.x;
          feel.y = watch.input.y;
        }
        feel.pull += (pull - feel.pull) * Math.min(1, elapsed * 9);
        feel.x += (watch.input.x - feel.x) * Math.min(1, elapsed * 16);
        feel.y += (watch.input.y - feel.y) * Math.min(1, elapsed * 16);
      }
      const settled = Math.abs(pull - feel.pull) < 0.004 &&
        Math.abs(watch.input.x - feel.x) < 0.1 && Math.abs(watch.input.y - feel.y) < 0.1;
      if (settled) {
        feel.pull = pull;
        feel.x = watch.input.x;
        feel.y = watch.input.y;
      }

      const end = whole ? 1 : 0;
      ended = settleTo(ended, end, elapsed, 0.12, 1.5);

      const restless = frame(elapsed);
      const busy = restless || leaving || arriving || opening || ended !== end || whole !== Boolean(end);
      quiet = trail === scroll && drift === 0 && settled && !busy ? quiet + 1 : 0;

      return quiet < 4;
    });
    const wake = () => {
      quiet = 0;
      loop.wake();
    };
    watch = watchInput(motionOn, wake);

    // A link to the other page: the page turns to dust first, and the dust goes along
    const onClick = event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const to = new URL(link.href, window.location.href);
      const there = pathOf(to.pathname);
      const here = pathOf(window.location.pathname);
      if (to.origin !== window.location.origin || there === here || ![ '', '/cv' ].includes(there)) return;
      // Before the fonts are in there is no dust to go along: the link simply goes
      if (wide === 0) return;
      event.preventDefault();
      if (leaving) return;
      leaving = { points: sampleWindow(), clock: 0, to, sent: false };
      page.dataset.passage = 'out';
      wake();
    };

    const contentOf = () => root.querySelector(onCv ? '.main' : '.hero');
    const layoutKey = () => {
      const content = contentOf();

      const page = `${root.offsetWidth}x${root.offsetHeight}x${heightOf(air)}`;

      return `${page}:${content?.offsetWidth}x${content?.offsetHeight}`;
    };
    const relayout = () => {
      if (!mounted || laid === layoutKey()) return;
      layout();
      frame(0);
      if (motionOn) wake();
    };
    // A frame later: laying out changes the height of the page, and a size change made while the
    // sizes are being reported is an error to the browser ("ResizeObserver loop")
    let resized = 0;
    const sizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resized);
      resized = requestAnimationFrame(relayout);
    });
    window.addEventListener('resize', relayout);
    if (motionOn) document.addEventListener('click', onClick, true);

    // The opening waits for the fonts: the name is set in the display font, and the page's ink, which
    // the dust flies into, is where its letters will be. If the fonts never come, the page shows.
    // A change of theme runs all of this again, also while the page fades in after its opening and
    // while the dust of a passage lands: neither is to play a second time
    const intro = page.dataset.intro === 'full' ? 'full' : undefined;
    const throughDust = page.dataset.passage === 'in' && comesThroughDust();
    let fallback = 0;
    const open = () => {
      if (!mounted || page.dataset.intro !== intro) return;
      clearTimeout(fallback);
      layout();
      startOpening();
      frame(0);
      wake();
    };
    // A click as well: a screen reader's press on the skip button sends no pointer or key events
    const skipEvents = [ 'pointerdown', 'keydown', 'wheel', 'touchstart', 'click' ];

    // Measuring waits for the end of this commit, still before the first paint: the welcome page
    // fits itself to the window in its own layout effect, which runs after this one (a parent's runs
    // after its children's), and the dust is to land where the fitted page has its letters
    queueMicrotask(() => {
      if (!mounted) return;
      // The letters have their shapes only once the display font is there. Coming from the other
      // page it is, and then everything is in place before this page is painted for the first time
      if (document.fonts.status === 'loaded') {
        layout();
        if (throughDust && motionOn) {
          const here = sampleWindow();
          arriving = {
            data: pairUp(passage.grains, here),
            air: pairAir(passage.air ?? new Float32Array(0), catchAir(), passage.grains, here),
            clock: 0,
            shown: false,
          };
        }
        frame(0);
        if (motionOn) wake();
      }
      if (!arriving) delete page.dataset.passage;
      document.fonts.ready.then(() => {
        if (!mounted) return;
        sizeObserver.observe(root);
        if (contentOf()) sizeObserver.observe(contentOf());
      });

      if (intro && motionOn) {
        if (document.fonts.status === 'loaded') open();
        else document.fonts.ready.then(open);
        fallback = setTimeout(() => {
          if (page.dataset.intro === intro) unveil();
        }, 4000);
        skipEvents.forEach(type => window.addEventListener(type, skipOpening, { capture: true, passive: true }));
      }
    });

    return () => {
      mounted = false;
      clearTimeout(fallback);
      // A page that goes, or turns its theme, while it fades in is shown whole at once: the run
      // after a change of theme does not play the opening again, so nothing else would end it
      clearTimeout(revealing);
      if (page.dataset.intro === 'reveal') delete page.dataset.intro;
      skipEvents.forEach(type => window.removeEventListener(type, skipOpening, { capture: true }));
      nameLabel?.remove();
      loop.stop();
      watch.stop();
      sizeObserver.disconnect();
      cancelAnimationFrame(resized);
      window.removeEventListener('resize', relayout);
      document.removeEventListener('click', onClick, true);
    };
  }, [ darkTheme, motionOn, onCv, navigate ]);

  return (
    <>
      <canvas ref={airRef} className="dust-air" aria-hidden="true" />
      <canvas ref={topRef} className="dust-fills" aria-hidden="true" />
    </>
  );
};

export default DustField;
