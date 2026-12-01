// The dust never draws under ink. This draws what is really on the page (the glyphs of display
// type, the lines of running text, photos, logos and buttons) into a small map, and measures from
// every point of that map how far it is to the nearest ink.

// The ink map is a quarter of the page's size
export const INK_SCALE = 4;
// From this font size up the glyphs themselves are ink; below it, the line of text is
const DISPLAY_SIZE = 40;
const WHOLE_BOXES = '.photo, .logo, .button, .corner-tools button';

// A stable 0..1 per whole number and purpose
export const grain = (index, salt = 0) => {
  let mixed = Math.imul(index + 1 + salt * 7919, 2654435761);
  mixed = Math.imul(mixed ^ mixed >>> 15, 2246822519);
  mixed ^= mixed >>> 13;

  return (mixed >>> 0) / 4294967295;
};

// How far the entrances have an element moved right now: the map is of where things end up
const driftOf = (element, page) => {
  let x = 0;
  let y = 0;
  for (let node = element; node && node !== page; node = node.parentElement) {
    const { transform } = getComputedStyle(node);
    if (transform !== 'none') {
      const matrix = new DOMMatrixReadOnly(transform);
      x += matrix.m41;
      y += matrix.m42;
    }
  }

  return { x, y };
};

// Where a box ends up, in window coordinates: an entrance that is still running may have it
// moved, and grown or shrunk about its middle (the photo grows in)
const restingBox = (element, page) => {
  const rect = element.getBoundingClientRect();
  const drift = driftOf(element, page);
  const { transform } = getComputedStyle(element);
  const matrix = transform === 'none' ? null : new DOMMatrixReadOnly(transform);
  const width = rect.width / (matrix?.a || 1);
  const height = rect.height / (matrix?.d || 1);

  return {
    left: rect.left + rect.width / 2 - drift.x - width / 2,
    top: rect.top + rect.height / 2 - drift.y - height / 2,
    width,
    height,
  };
};

// `box` is the area the map covers, in window coordinates; `roots` are the parts of the page whose
// ink counts; `page` is where the entrances are looked up from. The options: `skip` names what
// does not count (what stands still in the window while the page moves cannot be on a map of the
// page), `scale` is how many page pixels a map pixel covers, `glyphsFrom` the font size from which
// the letters themselves are drawn instead of their lines, and with `cull` what lies above or
// below the box is not measured at all (for a map of the window only)
export const drawInk = (box, roots, page, options = {}) => {
  const { skip = null, scale = INK_SCALE, glyphsFrom = DISPLAY_SIZE, cull = false } = options;
  const map = document.createElement('canvas');
  // At least one pixel: an element that has no size yet (a page on its way out) is an empty map
  map.width = Math.max(1, Math.ceil(box.width / scale));
  map.height = Math.max(1, Math.ceil(box.height / scale));
  const ink = map.getContext('2d', { willReadFrequently: true });
  ink.scale(1 / scale, 1 / scale);
  ink.translate(-box.left, -box.top);
  const skipped = element => skip && element.closest(skip);
  const outside = element => {
    if (!cull) return false;
    const rect = element.getBoundingClientRect();

    return rect.bottom < box.top || rect.top > box.top + box.height;
  };

  for (const element of roots.flatMap(root => [ ...root.querySelectorAll(WHOLE_BOXES) ])) {
    if (skipped(element) || outside(element)) continue;
    const rect = restingBox(element, page);
    const style = getComputedStyle(element);
    const corner = parseFloat(style.borderRadius) || 0;
    // A ring drawn around the box with a spread shadow belongs to it (the photo's halo)
    const ring = parseFloat(style.getPropertyValue('--ring')) || 0;
    const radius = Math.min(style.borderRadius.endsWith('%') ? rect.width * corner / 100 : corner, rect.height / 2);
    ink.beginPath();
    ink.roundRect(rect.left - ring, rect.top - ring, rect.width + ring * 2, rect.height + ring * 2, radius + ring);
    ink.fill();
  }

  const range = document.createRange();
  const texts = roots.flatMap(root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) found.push(node);

    return found;
  });
  for (const node of texts) {
    if (!node.data.trim() || skipped(node.parentElement) || outside(node.parentElement)) continue;
    const style = getComputedStyle(node.parentElement);
    const size = parseFloat(style.fontSize);
    const drift = driftOf(node.parentElement, page);

    if (size < glyphsFrom) {
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        ink.fillRect(rect.left - drift.x, rect.top - drift.y, rect.width, rect.height);
      }
      continue;
    }
    ink.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
    for (let at = 0; at < node.data.length; at += 1) {
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      const rect = range.getBoundingClientRect();
      const glyph = style.textTransform === 'uppercase' ? node.data[at].toUpperCase() : node.data[at];
      // A text box starts one font ascent above its baseline, whatever the line height is
      const baseline = rect.top - drift.y + ink.measureText(glyph).fontBoundingBoxAscent;
      ink.fillText(glyph, rect.left - drift.x, baseline);
    }
  }

  return ink.getImageData(0, 0, map.width, map.height);
};

// For every point of the ink map, how far it is to the nearest ink, in map pixels. Two sweeps
// that pass the distance on from neighbour to neighbour (a chamfer transform): within a few
// percent of the true distance, and one pass over the map instead of a search around every cell
export const distancesTo = ({ data, width, height }) => {
  const distance = new Float32Array(width * height);
  for (let at = 0; at < distance.length; at += 1) distance[at] = data[at * 4 + 3] > 96 ? 0 : 1e6;
  const relax = (at, x, y, side) => {
    let nearest = distance[at];
    if (x - side >= 0 && x - side < width) nearest = Math.min(nearest, distance[at - side] + 1);
    if (y - side >= 0 && y - side < height) {
      const row = at - side * width;
      nearest = Math.min(nearest, distance[row] + 1);
      if (x > 0) nearest = Math.min(nearest, distance[row - 1] + 1.414);
      if (x < width - 1) nearest = Math.min(nearest, distance[row + 1] + 1.414);
    }
    distance[at] = nearest;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) relax(y * width + x, x, y, 1);
  }
  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = width - 1; x >= 0; x -= 1) relax(y * width + x, x, y, -1);
  }

  return { distance, width, height };
};
