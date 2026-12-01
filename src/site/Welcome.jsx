import { Link } from 'react-router-dom';
import { RESUME_PDF } from '../components/common/enums.js';
import DustField from './dust/DustField.jsx';
import { headline, placeOf } from './content.js';
import Icon from './Icon.jsx';
import { MotionToggle, ProfileLinks, RiseName, ThemeToggle, WordsIn } from './parts.jsx';

// The front page: one full screen with the name, who that is, and the two ways on
const Welcome = ({ resume }) => {
  const { basics } = resume;

  return (
    <main className="welcome">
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
            <p className="hero-lead"><WordsIn text={headline(basics)} /></p>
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
