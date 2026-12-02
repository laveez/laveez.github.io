import { Fragment, useRef } from 'react';
import { RESUME_PDF } from '../components/common/enums.js';
import DustField from './dust/DustField.jsx';
import Bar from './Bar.jsx';
import { useArrivals, useCurrentSection, useHashOnLoad, useInView } from './hooks.js';
import Icon from './Icon.jsx';
import { Lead, ProfileLinks } from './parts.jsx';
import Sections from './Sections.jsx';
import { useMotionOn } from './state.js';

// The page ends on the tagline, large. Each word stands as an outline with a lime copy on top,
// which the dust builds from the left while the last screen stands still
const ClosingLine = ({ basics }) => (
  <section className="closing">
    <p className="closing-line">
      {basics.tagline.split(' ').map((word, index) => (
        <Fragment key={index}>
          <span className="closing-word">
            <span className="closing-outline">{word}</span>
            <span className="closing-fill" aria-hidden="true">{word}</span>
          </span>
          {' '}
        </Fragment>
      ))}
    </p>
    <div className="actions">
      <a
        className="button button-primary"
        href={RESUME_PDF}
        download
      >
        <Icon name="download" />
        Download PDF
      </a>
    </div>
  </section>
);

// The line that stands in the footer's place while the last screen is held and its sentence is
// not whole yet. It is for the eye only: the footer itself is there for a screen reader all along
const Foot = ({ basics }) => (
  <footer className="foot">
    <span>© {new Date().getFullYear()} Niko Muukkonen / Laveez</span>
    <ProfileLinks profiles={basics.profiles} />
    <p className="foot-cue" aria-hidden="true">
      <Icon name="arrow-downward" />
      Keep scrolling
    </p>
  </footer>
);

// The CV: one scrolling page under a slim bar with the section links
const Cv = ({ resume }) => {
  const { basics } = resume;
  const current = useCurrentSection();
  const mainRef = useRef(null);
  const finaleRef = useRef(null);
  useHashOnLoad();
  useArrivals(mainRef, useMotionOn());
  useInView(finaleRef);

  return (
    <div className="cv">
      <DustField onCv />
      <Bar basics={basics} current={current} />
      <main className="main" ref={mainRef}>
        <section className="section intro">
          <div className="intro-photo photo"><img src={basics.image} alt="" /></div>
          <div className="section-body">
            <h1 className="name intro-name">{basics.name}</h1>
            <p className="label"><span>{basics.label}</span></p>
            <p className="intro-lead"><Lead basics={basics} /></p>
            <ul className="key-skills">
              {basics.keySkills.map(skill => <li key={skill.text}>{skill.text}</li>)}
            </ul>
          </div>
        </section>
        <Sections resume={resume} />
        {/* The last screen stands still while the scroll goes on: a tall track, and a stage pinned in it */}
        <section className="finale" ref={finaleRef}>
          <div className="finale-pin">
            <ClosingLine basics={basics} />
            <Foot basics={basics} />
          </div>
        </section>
      </main>
    </div>
  );
};

export default Cv;
