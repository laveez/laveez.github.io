// What one page hands to the next when the dust turns the welcome page into the CV, or back: the
// dust the page has become, as [ x, y, lime ] per grain in window coordinates (`grains`), and its
// background dust as it stood, [ x, y, size, strength, lime ] per grain (`air`). `to` is the page
// it is meant for and `at` the moment it was handed over.
export const passage = { grains: null, air: null, to: null, at: 0 };

export const pathOf = pathname => pathname.replace(/\/$/, '');

// Is the dust of the page before this one on its way here? Only on the page it was sent to, and
// only right after: a page reached with the browser's own back button, or later, simply opens.
// Nothing is taken out by asking, so a second look (React mounts twice in development) still finds it
export const comesThroughDust = () => passage.grains !== null &&
  passage.to === pathOf(window.location.pathname) &&
  performance.now() - passage.at < 2000;
