import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { takeOpening } from './dust/opening.js';
import { comesThroughDust } from './dust/passage.js';
import { useHashOnArrival } from './hooks.js';
import { CameThroughDustContext, MotionContext, prefersReducedMotion, ThemeContext } from './state.js';
import './site.css';
import './welcome.css';
import './cv.css';

const GROUND = { dark: '#141414', light: '#FFFFFF' };

// One page of the site. `data-passage` hides it while the dust of the page before it is still on
// its way here; `data-intro` lays a veil over it while the site opens (DustField.jsx plays both);
// and `data-came` tells its own entrances not to play on top of either
const Page = ({ darkTheme, motionOn, children }) => {
  const [ throughDust ] = useState(comesThroughDust);
  const [ intro ] = useState(() => throughDust ? undefined : takeOpening(motionOn));
  const came = Boolean(throughDust || intro);

  return (
    <div
      className="site"
      data-theme={darkTheme ? 'dark' : 'light'}
      data-motion={motionOn ? 'on' : 'off'}
      data-passage={throughDust ? 'in' : undefined}
      data-intro={intro}
      data-came={came ? 'dust' : undefined}
    >
      {intro && <button type="button" className="intro-skip">Skip intro</button>}
      <CameThroughDustContext.Provider value={came}>{children}</CameThroughDustContext.Provider>
    </div>
  );
};

// The welcome page and the CV share the theme and the pause switch, which therefore survive the
// way from one to the other
const Site = () => {
  const { pathname } = useLocation();
  const [ darkTheme, setDarkTheme ] = useState(true);
  const [ motionOn, setMotionOn ] = useState(() => !prefersReducedMotion());
  // The pause switch builds the page anew (see below), the switch itself with it: the new switch
  // gets the focus the old one had, or the menu button where the switch is inside the menu
  const switchHadFocus = useRef(false);
  const theme = useMemo(() => ({ darkTheme, toggleTheme: () => setDarkTheme(dark => !dark) }), [ darkTheme ]);
  const motion = useMemo(() => ({
    motionOn,
    toggleMotion: () => {
      switchHadFocus.current = document.activeElement?.matches('[data-motion-switch]') ?? false;
      setMotionOn(on => !on);
    },
  }), [ motionOn ]);
  useHashOnArrival();

  useEffect(() => {
    if (!switchHadFocus.current) return;
    switchHadFocus.current = false;
    [ ...document.querySelectorAll('[data-motion-switch], .menu-button') ]
      .find(element => element.getClientRects().length > 0)
      ?.focus();
  }, [ motionOn ]);

  // What lies behind the page (it shows when a touch screen is pulled past the end) and the
  // browser's own bars and scrollbars take the theme too. index.html holds the rule for it
  useEffect(() => {
    const name = darkTheme ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.content;
    document.documentElement.dataset.ground = name;
    meta?.setAttribute('content', GROUND[name]);

    return () => {
      delete document.documentElement.dataset.ground;
      if (before) meta.setAttribute('content', before);
    };
  }, [ darkTheme ]);

  return (
    <ThemeContext.Provider value={theme}>
      <MotionContext.Provider value={motion}>
        {/* A fresh page element for every page and every change of the pause switch, so each
            entrance plays from its start */}
        <Page key={`${pathname}-${motionOn}`} darkTheme={darkTheme} motionOn={motionOn}>
          <Outlet />
        </Page>
      </MotionContext.Provider>
    </ThemeContext.Provider>
  );
};

export default Site;
