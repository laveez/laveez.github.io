import { Link } from 'react-router-dom';
import { RESUME_PDF } from '../components/common/enums.js';
import { toTop } from './hooks.js';
import Icon from './Icon.jsx';
import { MotionToggle, SectionNav, ThemeToggle } from './parts.jsx';

// Below 1240px the row with the name scrolls away, so the strip of section links that stays gets
// a way to the top of its own
const TopOfCv = () => (
  <a
    className="nav-top"
    href="#top"
    onClick={toTop}
    aria-label="Top of the CV"
  >
    <Icon name="arrow-upward" />
  </a>
);

// The bar of the CV: an arrow back to the welcome page, the name (which leads to the top of the
// CV, where the intro is), the section links, and the tools
const Bar = ({ basics, current }) => (
  <header className="bar">
    <div className="bar-inner">
      <Link className="icon-button back" to="/" aria-label="Back to the welcome page">
        <Icon name="arrow-back" />
      </Link>
      <a
        className="name brand"
        href="#top"
        onClick={toTop}
        aria-label={`${basics.name}, top of the CV`}
      >
        {basics.name}
      </a>
      <SectionNav current={current} lead={<TopOfCv />} />
      <div className="tools">
        <a
          className="button button-small"
          href={RESUME_PDF}
          download
        >
          <Icon name="download" />
          Download PDF
        </a>
        <MotionToggle />
        <ThemeToggle />
      </div>
    </div>
  </header>
);

export default Bar;
