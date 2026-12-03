// How the site opens when it is reached from outside (a link, the address bar, a reload) rather
// than through the dust from its other page: the dust gathers into the name and the name breaks
// into the page. With motion off there is no opening: the page is simply there.

// Only the page the site was opened on gets it: not the other page reached from there, and not the
// same page again after the pause switch or the browser's back button. React's development mode
// asks twice in a row for the same page, so an answer given a moment ago is given again
let taken = null;

export const takeOpening = motionOn => {
  const now = performance.now();
  if (taken) return now - taken.at < 200 ? taken.kind : undefined;
  taken = { at: now, kind: motionOn ? 'full' : undefined };

  return taken.kind;
};
