import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RESUME_PDF } from '../components/common/enums.js';
import { SECTIONS } from './content.js';
import { jumpTo, toTop } from './hooks.js';
import Icon from './Icon.jsx';
import { MotionToggle, SectionNav, ThemeToggle } from './parts.jsx';

// From 900px to 1239px the row with the name scrolls away, so the strip of section links that
// stays gets a way to the top of its own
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

// How much of a section's name is filled in the menu: as much as its heading on the page, which
// fills while the section passes a reading line 55% down the window (DustField.jsx sets the pace)
const filledOf = id => {
  const section = document.getElementById(id);
  if (!section) return 0;
  const box = section.getBoundingClientRect();
  const read = (window.innerHeight * 0.55 - box.top) / box.height;

  return Math.min(1, Math.max(0, (read - 0.12) / 0.7));
};

// The menu of a narrow window: the sections as a map of the page, each name filled as far as its
// section has been read. It is measured once, as it opens: the page does not move while it is open
const Menu = ({ id, current, onPick }) => {
  const [ filled ] = useState(() => SECTIONS.map(section => filledOf(section.id)));

  return (
    <div id={id} className="menu">
      <nav aria-label="Resume sections">
        <ul className="menu-list">
          {SECTIONS.map((section, index) => (
            <li key={section.id} style={{ '--i': index }}>
              <a
                className="menu-link"
                href={`#${section.id}`}
                aria-current={section.id === current ? 'true' : undefined}
                onClick={event => {
                  onPick();
                  jumpTo(event, section.id);
                }}
              >
                <span className="menu-text" style={{ '--filled': filled[index] }}>
                  <span className="menu-outline">{section.label}</span>
                  <span className="menu-fill" aria-hidden="true">{section.label}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="menu-foot">
        <a
          className="button button-primary"
          href={RESUME_PDF}
          download
        >
          <Icon name="download" />
          Download PDF
        </a>
        {/* Under 375px the two switches do not fit in the bar beside the name */}
        <div className="menu-switches">
          <MotionToggle labelled />
          <ThemeToggle labelled />
        </div>
      </div>
    </div>
  );
};

// The bar of the CV: an arrow back to the welcome page, the name (which leads to the top of the
// CV, where the intro is), the section links, and the tools. Under 900px the section links move
// into a menu: there each heading is pinned right under the bar, and says which section this is
const Bar = ({ basics, current }) => {
  const [ open, setOpen ] = useState(false);
  const buttonRef = useRef(null);
  const menuId = useId();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;
    const from = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > 8) setOpen(false);
    };
    const onKey = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current.focus();
    };
    const wide = window.matchMedia('(min-width: 900px)');
    const onWide = () => {
      if (wide.matches) setOpen(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [ open ]);

  // The Tab key leaving the bar closes the menu. A press on something that takes no focus (the
  // space between two rows) also moves the focus away, to nothing: that leaves the menu open
  const onBlur = event => {
    if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
  };

  return (
    <header className="bar" onBlur={onBlur}>
      <div className="bar-inner">
        <Link className="icon-button back" to="/" aria-label="Back to the welcome page">
          <Icon name="arrow-back" />
        </Link>
        <a
          className="name brand"
          href="#top"
          onClick={event => {
            close();
            toTop(event);
          }}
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
          <button
            ref={buttonRef}
            type="button"
            className="icon-button menu-button"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={() => setOpen(was => !was)}
          >
            <span className="menu-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
      {open && (
        <>
          <div className="menu-backdrop" onClick={close} />
          <Menu id={menuId} current={current} onPick={close} />
        </>
      )}
    </header>
  );
};

export default Bar;
