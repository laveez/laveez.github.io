import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SECTIONS } from './content.js';
import { prefersReducedMotion } from './state.js';

const SECTION_IDS = SECTIONS.map(section => section.id);

// The section whose top has passed a line 30% down the window; null above the first one
export const useCurrentSection = () => {
  const [ current, setCurrent ] = useState(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let active = null;
      for (const id of SECTION_IDS) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= line) active = id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent(atBottom ? SECTION_IDS[SECTION_IDS.length - 1] : active);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return current;
};

// Where the sliding marker sits: the box of the current link inside its nav
export const useMarker = current => {
  const navRef = useRef(null);
  const [ box, setBox ] = useState(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const link = nav.querySelector(`[data-section="${current}"]`);
    // ResizeObserver reports once on observe, so this also takes the first measurement
    const observer = new ResizeObserver(() => {
      setBox(link ? { x: link.offsetLeft, y: link.offsetTop, w: link.offsetWidth, h: link.offsetHeight } : null);
    });
    observer.observe(nav);

    if (link && nav.scrollWidth > nav.clientWidth) {
      // A control pinned to the start of the strip covers the strip up to its own right edge
      const pinned = [ ...nav.children ].find(child => getComputedStyle(child).position === 'sticky');
      const covered = pinned ? pinned.getBoundingClientRect().right - nav.getBoundingClientRect().left + 8 : 16;
      nav.scrollTo({ left: link.offsetLeft - covered, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    }

    return () => observer.disconnect();
  }, [ current ]);

  return [ navRef, box ];
};

// A smooth scroll across the whole CV takes Chrome 1.5 s with the page rushing by:
// go straight to one screen short of the section and glide only that last screen
export const jumpTo = (event, id) => {
  const section = document.getElementById(id);
  if (!section) return;

  event.preventDefault();
  history.replaceState(history.state, '', `#${id}`);

  const start = window.scrollY;
  section.scrollIntoView({ behavior: 'instant' });
  const end = window.scrollY;
  // The browser's own jump would have moved the keyboard's starting point there too
  section.querySelector('.heading')?.focus({ preventScroll: true });
  if (prefersReducedMotion()) return;

  const glide = Math.min(Math.abs(end - start), window.innerHeight);
  window.scrollTo({ top: end - Math.sign(end - start) * glide, behavior: 'instant' });
  section.scrollIntoView({ behavior: 'smooth' });
};

// To the very top with the same short glide as a section link, and the address loses its #section
export const toTop = event => {
  event.preventDefault();
  history.replaceState(history.state, '', window.location.pathname + window.location.search);
  if (prefersReducedMotion()) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  window.scrollTo({ top: Math.min(window.scrollY, window.innerHeight), behavior: 'instant' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// The browser's own jump to #section runs before React has rendered the section. Once per arrival
// at an address, so for the layout that stays (Site): the pause switch builds the page anew, and
// that is no reason to take the reader back to the section they last picked
export const useHashOnArrival = () => {
  const { key } = useLocation();
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [ key ]);
};

// Marks an element while any of it is in the window, for what should only move while it is seen
export const useInView = ref => {
  useEffect(() => {
    const element = ref.current;
    const observer = new IntersectionObserver(([ entry ]) => {
      element.toggleAttribute('data-in-view', entry.isIntersecting);
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [ ref ]);
};

// One shared observer marks rows as they come into the window; the stylesheet does the arriving.
// Every row before one that has arrived counts as seen too: after a jump to a later section
// nothing waits hidden above the window
export const useArrivals = (rootRef, motionOn) => {
  useLayoutEffect(() => {
    if (!motionOn) return undefined;
    const root = rootRef.current;
    const rows = [ ...root.querySelectorAll('.entry, .project-entry, .defs > div') ];
    let waiting = 0;
    const observer = new IntersectionObserver(changes => {
      const reached = Math.max(...changes.filter(change => change.isIntersecting)
        .map(change => rows.indexOf(change.target)));
      for (; waiting <= reached; waiting += 1) {
        rows[waiting].classList.add('is-in');
        observer.unobserve(rows[waiting]);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    rows.forEach(row => observer.observe(row));
    root.dataset.arrivals = 'on';

    return () => {
      observer.disconnect();
      delete root.dataset.arrivals;
    };
  }, [ rootRef, motionOn ]);
};
