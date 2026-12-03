import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { RESUME_PDF } from '../components/common/enums.js';
import DustField from './dust/DustField.jsx';
import { placeOf } from './content.js';
import Icon from './Icon.jsx';
import { Lead, MotionToggle, ProfileLinks, RiseName, ThemeToggle } from './parts.jsx';

// The page fills the screen and never scrolls: --fit scales the type, the photo and the spacing,
// and this finds the largest scale at which everything still fits (halving the range eight times).
// Measured before the page is painted, again once the fonts are in, and on every resize
const SMALLEST = 0.6;
const LARGEST = 2.4;
const useFitsOneScreen = ref => {
  useLayoutEffect(() => {
    const page = ref.current;
    // The page's own height, which the entrances' transforms (the buttons rising 18px into place)
    // leave alone, where the scroll height would count them
    const overflows = () => page.offsetHeight > window.innerHeight;
    // A button label wider than its button. Measured on the device itself, since the same font
    // comes out a few pixels wider on some phones than in a desktop browser
    const cut = () => [ ...page.querySelectorAll('.hero .button') ]
      .some(button => button.scrollWidth > button.clientWidth + 1);
    const scale = () => {
      page.style.setProperty('--fit', String(LARGEST));
      if (!overflows()) return;
      let low = SMALLEST;
      let high = LARGEST;
      for (let step = 0; step < 8; step += 1) {
        const middle = (low + high) / 2;
        page.style.setProperty('--fit', middle.toFixed(3));
        if (overflows()) high = middle;
        else low = middle;
      }
      page.style.setProperty('--fit', low.toFixed(3));
    };
    // The two buttons share a row where their labels fit; where one would be cut, they stack and
    // the scale is found again
    const fit = () => {
      delete page.dataset.stack;
      scale();
      if (!cut()) return;
      page.dataset.stack = '';
      scale();
    };
    fit();
    window.addEventListener('resize', fit);
    document.fonts.ready.then(fit);

    return () => window.removeEventListener('resize', fit);
  }, [ ref ]);
};

// The front page: one full screen with the name, who that is, and the two ways on
const Welcome = ({ resume }) => {
  const { basics } = resume;
  const pageRef = useRef(null);
  useFitsOneScreen(pageRef);

  return (
    <main className="welcome" ref={pageRef}>
      <DustField />
      <div className="corner-tools">
        <MotionToggle />
        <ThemeToggle />
      </div>
      <div className="hero">
        <RiseName name={basics.name} className="hero-name" />
        <div className="hero-grid">
          <div className="hero-photo photo">
            <img src={basics.image} alt={`${basics.name}'s profile`} />
          </div>
          <div className="hero-copy">
            <p className="label"><span>{basics.label}</span></p>
            <p className="hero-lead"><Lead basics={basics} wordByWord /></p>
          </div>
          <div className="hero-side">
            <div className="actions">
              <Link className="button button-primary" to="/cv">
                View CV
                <Icon name="arrow-forward" className="button-arrow" />
              </Link>
              <a
                className="button"
                href={RESUME_PDF}
                download
              >
                <Icon name="download" />
                Download PDF
              </a>
            </div>
            <ProfileLinks profiles={basics.profiles} />
            <p className="place">{placeOf(basics)}</p>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Welcome;
