// How the dust looks and moves. These values were found by hand, with sliders on a prototype of
// the pages, and then fixed. A change here is a change of the design: look at both pages after it.
export const LOOK = {
  // How much dust there is (grains per hundred grid cells at an average place) and a grain's size in pixels
  amount: 57.4,
  size: 0.92,
  // How much of the dust is lime, where the page allows any (it grows down the CV)
  lime: 36,
  // Dust per grid cell at the top of the CV and at its end, and how late the growth between them
  // comes (1 is a straight line, less is earlier). The welcome page has the average of the two
  low: 1.82,
  high: 3.58,
  shape: 0.9,
  // How strongly the dust answers the reader: how far near and far grains part with the scroll
  // (percent), how far they lean with the pointer, and from how far they step aside for it (pixels)
  depth: 100,
  tilt: 2,
  reach: 200,
  // How much of the dust shows inside the column of content (percent of what the margins have),
  // how far it keeps from text (pixels, on top of a fixed 6), and how much shows right behind text
  content: 45,
  text: 14,
  under: 0,
  // How long the last screen stands still while its sentence fills, in heights of the window
  virtual: 1.3,
  // Seconds: one page turning into the other, how long the dust slides on after the scroll stops,
  // how softly a filling text comes to rest, and a grain's flight into its letter
  passage: 1.1,
  glide: 0.022,
  settle: 0.044,
  flight: 0.68,
  // The share of the last sentence's dust that flies in at all: all of it would drown the text
  fly: 0.4,
};
