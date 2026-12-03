import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { takeOpening } from './dust/opening.js';
import { comesThroughDust } from './dust/passage.js';
import { MotionContext, prefersReducedMotion, ThemeContext } from './state.js';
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

  return (
    <div
      className="site"
      data-theme={darkTheme ? 'dark' : 'light'}
      data-motion={motionOn ? 'on' : 'off'}
      data-passage={throughDust ? 'in' : undefined}
      data-intro={intro}
      data-came={throughDust || intro ? 'dust' : undefined}
    >
      {intro && <button type="button" className="intro-skip">Skip intro</button>}
      {children}
    </div>
  );
};

// The welcome page and the CV share the theme and the pause switch, which therefore survive the
// way from one to the other
const Site = () => {
  const { pathname } = useLocation();
  const [ darkTheme, setDarkTheme ] = useState(true);
  const [ motionOn, setMotionOn ] = useState(() => !prefersReducedMotion());
  const theme = useMemo(() => ({ darkTheme, toggleTheme: () => setDarkTheme(dark => !dark) }), [ darkTheme ]);
  const motion = useMemo(() => ({ motionOn, toggleMotion: () => setMotionOn(on => !on) }), [ motionOn ]);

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
