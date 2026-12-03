import { Fragment, useContext, useState } from 'react';
import Duration from '../components/common/Duration.jsx';
import { DATE_FORMAT } from '../components/common/enums.js';
import FormattedDateRange from '../components/common/FormattedDateRange.jsx';
import { CORE_SKILLS, SECTIONS } from './content.js';
import { jumpTo, useMarker } from './hooks.js';
import Icon from './Icon.jsx';
import { CameThroughDustContext, MotionContext, ThemeContext, useMotionOn } from './state.js';

// A switch as a round icon button, or with its name written out (in the menu of a narrow window)
const Switch = ({ icon, label, labelled, onClick, ...rest }) => (
  <button
    {...rest}
    type="button"
    className={labelled ? 'button button-small' : 'icon-button'}
    onClick={onClick}
    aria-label={labelled ? undefined : label}
  >
    <Icon name={icon} />
    {labelled && label}
  </button>
);

export const ThemeToggle = ({ labelled = false }) => {
  const { darkTheme, toggleTheme } = useContext(ThemeContext);

  return (
    <Switch
      icon={darkTheme ? 'light-mode' : 'dark-mode'}
      label={darkTheme ? 'Light mode' : 'Dark mode'}
      labelled={labelled}
      onClick={toggleTheme}
    />
  );
};

// Anything that moves by itself for more than five seconds needs a way to stop it
export const MotionToggle = ({ labelled = false }) => {
  const { motionOn, toggleMotion } = useContext(MotionContext);

  return (
    <Switch
      icon={motionOn ? 'pause' : 'play'}
      label={motionOn ? 'Pause motion' : 'Play motion'}
      labelled={labelled}
      onClick={toggleMotion}
      data-motion-switch=""
    />
  );
};

export const ExternalLink = ({ href, children }) => (
  <a
    className="link"
    href={href}
    target="_blank"
    rel="noopener noreferrer"
  >
    {children}
    <Icon name="arrow-outward" className="link-arrow" />
  </a>
);

// A study shows its years; anything else its months and how long it lasted. An entry with ranges
// of its own (two stints at one employer) brings them as text
export const Dates = ({ item }) => {
  if (item.dateStringOverride) return item.dateStringOverride;

  if (item.institution) {
    return (
      <FormattedDateRange
        startDate={item.startDate}
        endDate={item.endDate}
        format={DATE_FORMAT.YEAR}
      />
    );
  }

  return (
    <>
      <FormattedDateRange startDate={item.startDate} endDate={item.endDate} />
      {' '}
      <Duration startDate={item.startDate} endDate={item.endDate} />
    </>
  );
};

export const Paragraphs = ({ text }) => text?.split('\n').map(paragraph =>
  <p className="copy" key={paragraph}>{paragraph}</p>);

export const Terms = ({ keywords }) => keywords.map((keyword, index) => (
  <Fragment key={keyword}>
    <span className={CORE_SKILLS.has(keyword) ? 'term term-core' : 'term'}>{keyword}</span>
    {index < keywords.length - 1 && ', '}
  </Fragment>
));

export const ProfileLinks = ({ profiles }) => (
  <ul className="profiles">
    {profiles.map(profile => (
      <li key={profile.network}>
        <ExternalLink href={profile.url}>{profile.network}</ExternalLink>
      </li>
    ))}
  </ul>
);

// The section links, with a lime marker that slides to the section being read
export const SectionNav = ({ current, lead = null }) => {
  const [ navRef, box ] = useMarker(current);
  const markerStyle = box ?
    { transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h, opacity: 1 } :
    { opacity: 0 };

  return (
    <nav ref={navRef} className="nav" aria-label="Resume sections">
      <span className="nav-marker" style={markerStyle} />
      {lead}
      {SECTIONS.map(section => (
        <a
          key={section.id}
          href={`#${section.id}`}
          data-section={section.id}
          aria-current={section.id === current ? 'true' : undefined}
          onClick={event => jumpTo(event, section.id)}
        >
          {section.label}
        </a>
      ))}
    </nav>
  );
};

// The name, one word to a line, its letters rising from behind their line. The line clips its
// letters while they rise; once they stand it lets go, so a hovered letter can lift
export const RiseName = ({ name, className }) => {
  const motionOn = useMotionOn();
  const cameThroughDust = useContext(CameThroughDustContext);
  const [ settled, setSettled ] = useState(!motionOn || cameThroughDust);
  const words = name.split(' ');
  const last = words.join('').length - 1;

  return (
    <h1 className={`name ${className} ${settled ? 'is-settled' : ''}`} aria-label={name}>
      {words.map((word, wordIndex) => {
        const before = words.slice(0, wordIndex).join('').length;

        return (
          <span key={word} className="name-line" aria-hidden="true">
            {[ ...word ].map((char, index) => (
              <span
                key={index}
                className="name-letter"
                style={{ '--i': before + index }}
                onAnimationEnd={before + index === last ? () => setSettled(true) : undefined}
              >
                <span className="name-glyph">{char}</span>
              </span>
            ))}
          </span>
        );
      })}
    </h1>
  );
};

// Running text that arrives word by word; `from` is how many words came before it
const WordsIn = ({ text, from = 0 }) => text.split(' ').map((word, index) => (
  <Fragment key={index}>
    <span className="word" style={{ '--i': from + index }}>{word}</span>
    {' '}
  </Fragment>
));

// The intro under the name: the summary, and its closing line a shade stronger. On the welcome
// page it arrives word by word
export const Lead = ({ basics, wordByWord = false }) => {
  if (!wordByWord) return <>{basics.summary} <strong className="lead-close">{basics.tagline}</strong></>;

  return (
    <>
      <WordsIn text={basics.summary} />
      <strong className="lead-close">
        <WordsIn text={basics.tagline} from={basics.summary.split(' ').length} />
      </strong>
    </>
  );
};

// Every letter in a cell of its own, to rise in from below it. Words stay whole
export const Letters = ({ text }) => text.split(' ').map((word, index) => (
  <Fragment key={index}>
    {index > 0 && ' '}
    <span className="rise-word">
      {[ ...word ].map((char, at) => <span key={at} className="rise"><span>{char}</span></span>)}
    </span>
  </Fragment>
));
