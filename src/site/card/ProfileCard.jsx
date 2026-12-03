import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import resumeData from '../../../data/resume.json';
import { BANNER_SIZE, CARD_SIZE } from '../../components/common/cardSize.js';
import { inkOf, LIME, limeShare, smooth } from '../dust/field.js';
import { distancesTo, drawInk, grain, INK_SCALE } from '../dust/inkmap.js';
import { LOOK } from '../dust/look.js';
import Icon from '../Icon.jsx';
import './card.css';

const CELL = 30;

// The site's dust, standing still: grains on the same grid with the same draws as the page's air,
// at the welcome page's density, fading out towards the text and the photo. Drawn a little larger
// than on the page, since a link preview shows the image at about half its size; on white a dark
// grain that size stands out far more than a light one on dark, so there it is fainter and smaller
const drawDust = (canvas, frame, darkTheme) => {
  const box = frame.getBoundingClientRect();
  const { width, height } = box;
  canvas.width = width;
  canvas.height = height;
  const map = distancesTo(drawInk(box, [ frame ], frame));
  const context = canvas.getContext('2d');
  const away = (x, y) => {
    const column = Math.min(map.width - 1, Math.max(0, Math.round(x / INK_SCALE)));
    const row = Math.min(map.height - 1, Math.max(0, Math.round(y / INK_SCALE)));

    return map.distance[row * map.width + column] * INK_SCALE;
  };
  const dense = (LOOK.low + LOOK.high) / 2;
  const limeHere = darkTheme ? Math.min(1, limeShare(0.5) * LOOK.lime / 60) : 0;
  for (let row = 0; row * CELL < height; row += 1) {
    for (let at = 0; at * CELL < width; at += 1) {
      const cell = row * 2048 + at;
      const many = Math.floor(grain(cell, 40) * dense * LOOK.amount / 100);
      for (let which = 0; which < many; which += 1) {
        const key = cell * 8 + which;
        const x = (at + grain(key, 60)) * CELL;
        const y = (row + grain(key, 70)) * CELL;
        const near = 0.55 + 0.9 * grain(key, 50);
        const begin = 6 + LOOK.text * grain(key, 1) ** 2;
        const strength = smooth(begin, begin + 26 * (0.5 + grain(key, 2)), away(x, y));
        if (strength < 0.03) continue;
        const isLime = grain(key, 80) < limeHere;
        const bright = isLime ? 0.55 + 0.45 * grain(key, 90) : 0.34 + (darkTheme ? 0.1 : 0.15) + 0.22 * near;
        context.globalAlpha = bright * strength * (darkTheme ? 1 : 0.4);
        context.fillStyle = isLime ? LIME : inkOf(darkTheme);
        const size = near > 1 && darkTheme ? 3 : 2;
        context.fillRect(Math.round(x), Math.round(y), size, size);
      }
    }
  }
};

const SitePill = ({ url }) => (
  <span className="card-pill button">
    {new URL(url).host}
    <Icon name="arrow-forward" />
  </span>
);

// For link previews, where nothing else shows who this is
const Card = ({ basics }) => (
  <>
    <img className="card-photo photo" src={basics.image} alt="" />
    <div className="card-text">
      <h1 className="card-name">{basics.name.split(' ').map(part => <span key={part}>{part}</span>)}</h1>
      <p className="card-label"><span>{basics.label}</span></p>
      <p className="card-tagline">{basics.tagline}</p>
      <SitePill url={basics.url} />
    </div>
  </>
);

// For a README: no photo, since the profile page around it already shows one
const Banner = ({ basics }) => (
  <>
    <h1 className="card-name">{basics.name}</h1>
    <p className="card-label"><span>{basics.label}</span></p>
    <div className="card-row">
      <p className="card-tagline">{basics.tagline}</p>
      <SitePill url={basics.url} />
    </div>
  </>
);

// Never linked from the site: card.js screenshots this route into the link-preview and README
// images (`?shape=banner`, `?theme=light`), so every size here is in fixed pixels. It marks the
// card ready once the fonts are in and the dust is drawn around the text
const ProfileCard = () => {
  const params = new URLSearchParams(useLocation().search);
  const shape = params.get('shape') === 'banner' ? 'banner' : 'card';
  const darkTheme = params.get('theme') !== 'light';
  const Shape = shape === 'banner' ? Banner : Card;
  const frameRef = useRef(null);
  const dustRef = useRef(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    let live = true;
    delete frame.dataset.ready;
    const images = [ ...frame.querySelectorAll('img') ].map(image => image.decode().catch(() => {}));
    Promise.all([ document.fonts.ready, ...images ])
      .then(() => {
        if (!live) return;
        drawDust(dustRef.current, frame, darkTheme);
        frame.dataset.ready = '';
      });

    return () => {
      live = false;
    };
  }, [ shape, darkTheme ]);

  return (
    <div
      ref={frameRef}
      className={`profile-card profile-card-${shape}`}
      data-profile-card={shape}
      data-theme={darkTheme ? 'dark' : 'light'}
      style={shape === 'banner' ? BANNER_SIZE : CARD_SIZE}
    >
      <canvas ref={dustRef} className="card-dust" aria-hidden="true" />
      <Shape basics={resumeData.basics} />
    </div>
  );
};

export default ProfileCard;
