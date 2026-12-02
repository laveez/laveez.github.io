import { useLocation } from 'react-router-dom';
import resumeData from '../../../data/resume.json';
import { BANNER_SIZE, CARD_SIZE } from '../../components/common/cardSize.js';
import Icon from '../Icon.jsx';
import './card.css';

const SitePill = ({ url }) => (
  <span className="card-pill">
    {new URL(url).host}
    <Icon name="arrow-forward" />
  </span>
);

// For link previews, where nothing else shows who this is
const Card = ({ basics }) => (
  <>
    <img className="card-photo" src={basics.image} alt="" />
    <div className="card-text">
      <h1 className="card-name">{basics.name.split(' ').map(part => <span key={part}>{part}</span>)}</h1>
      <p className="card-label">{basics.label}</p>
      <p className="card-tagline">{basics.tagline}</p>
      <SitePill url={basics.url} />
    </div>
  </>
);

// For a README: no photo, since the profile page around it already shows one
const Banner = ({ basics }) => (
  <>
    <h1 className="card-name">{basics.name}</h1>
    <p className="card-label">{basics.label}</p>
    <div className="card-row">
      <p className="card-tagline">{basics.tagline}</p>
      <SitePill url={basics.url} />
    </div>
  </>
);

// Never linked from the site: card.js screenshots this route into the link-preview and README
// images (`?shape=banner`, `?theme=light`), so every size here is in fixed pixels
const ProfileCard = () => {
  const params = new URLSearchParams(useLocation().search);
  const shape = params.get('shape') === 'banner' ? 'banner' : 'card';
  const Shape = shape === 'banner' ? Banner : Card;

  return (
    <div
      className={`profile-card profile-card-${shape}`}
      data-profile-card={shape}
      data-theme={params.get('theme') === 'light' ? 'light' : 'dark'}
      style={shape === 'banner' ? BANNER_SIZE : CARD_SIZE}
    >
      <Shape basics={resumeData.basics} />
    </div>
  );
};

export default ProfileCard;
