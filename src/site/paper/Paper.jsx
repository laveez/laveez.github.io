import resumeData from '../../../data/resume.json';
import Duration from '../../components/common/Duration.jsx';
import { DATE_FORMAT } from '../../components/common/enums.js';
import FormattedDate from '../../components/common/FormattedDate.jsx';
import FormattedDateRange from '../../components/common/FormattedDateRange.jsx';
import { educationTitle, placeOf, PROJECT_GROUPS, shortenUrl } from '../content.js';
import { Lead, Paragraphs, Terms } from '../parts.jsx';
import './paper.css';

// The CV on paper: what `npm run pdf` prints into the PDF behind every Download button. Same
// content as the page at /cv, set for A4. `cover` gives the head of a cover letter instead

const PaperLink = ({ href, children }) =>
  <a className="paper-link" href={href}>{children ?? shortenUrl(href)}</a>
;

const Range = ({ start, end, format }) => (
  <>
    <span className="paper-range"><FormattedDateRange startDate={start} endDate={end} format={format} /></span>
    {!format && <span className="paper-length"><Duration startDate={start} endDate={end} /></span>}
  </>
);

// An entry with ranges of its own (two stints at one employer) brings them as one text: each range
// on a line of its own, and the length in brackets on the last
const Override = ({ text }) => {
  const [ , ranges, length ] = text.match(/^(.*?)\s*(\([^)]*\))?$/);

  return (
    <>
      {ranges.split(', ').map(range => <span key={range} className="paper-range">{range}</span>)}
      {length && <span className="paper-length">{length}</span>}
    </>
  );
};

const WhenOf = ({ item }) => item.dateStringOverride ?
  <Override text={item.dateStringOverride} /> :
  <Range start={item.startDate} end={item.endDate} />;

// One row: when on the left, then the logo if there is one, then what. A row under a subheading
// (Education, Projects) is a level below it
const Row = ({ when, logo, title, org, url, level = 3, children }) => {
  const Title = `h${level}`;

  return (
    <article className="paper-row">
      <p className="paper-when">{when}</p>
      {logo && <img className="paper-logo" src={logo} alt="" />}
      <div className="paper-body">
        <Title className="paper-title">{title}</Title>
        {org && <p className="paper-org">{url ? <PaperLink href={url}>{org}</PaperLink> : org}</p>}
        {children}
      </div>
    </article>
  );
};

const Section = ({ title, children }) => (
  <section className="paper-section">
    <h2 className="paper-heading"><span>{title}</span></h2>
    {children}
  </section>
);

const Defs = ({ items, term, children }) => (
  <dl className="paper-list">
    {items.map(item => (
      <div className="paper-def" key={term(item)}>
        <dt>{term(item)}</dt>
        <dd>{children(item)}</dd>
      </div>
    ))}
  </dl>
);

const Head = ({ basics }) => (
  <header>
    <div className="paper-head">
      <img className="paper-photo" src={basics.image} alt="" />
      <div>
        <h1 className="paper-name">{basics.name}</h1>
        <p className="paper-label"><span>{basics.label}</span></p>
      </div>
      <ul className="paper-contacts">
        <li>{placeOf(basics)}</li>
        <li><PaperLink href={basics.url} /></li>
        {basics.profiles.map(profile => <li key={profile.network}><PaperLink href={profile.url} /></li>)}
      </ul>
    </div>
    <p className="paper-lead"><Lead basics={basics} /></p>
    <ul className="paper-keys">
      {basics.keySkills.map(skill => <li key={skill.text}>{skill.text}</li>)}
    </ul>
  </header>
);

// The name in the foot of every page. A page margin box cannot read the page, so its text is
// written into the stylesheet
const FootName = ({ basics }) =>
  <style>{`@page paper { @bottom-left { content: ${JSON.stringify(basics.name)}; } }`}</style>
;

const Cover = ({ basics }) => (
  <main className="paper">
    <FootName basics={basics} />
    <Head basics={basics} />
    <section className="paper-letter">
      <h2 className="paper-letter-title">Heading</h2>
      <p className="paper-letter-text">Paragraph</p>
    </section>
  </main>
);

const Paper = ({ cover = false }) => {
  const { basics, work, volunteer, education, publications, certificates, skills, languages, interests } = resumeData;
  if (cover) return <Cover basics={basics} />;

  return (
    <main className="paper">
      <FootName basics={basics} />
      <Head basics={basics} />

      <Section title="Work Experience">
        <div className="paper-list">
          {work.map(item => (
            <Row
              key={`${item.name}-${item.position}`}
              when={<WhenOf item={item} />}
              logo={item.logoUrl}
              title={item.position}
              org={item.name}
              url={item.url}
            >
              <Paragraphs text={item.summary} />
            </Row>
          ))}
        </div>
      </Section>

      <Section title="Education & Certificates">
        <h3 className="paper-sub">Education</h3>
        <div className="paper-list">
          {education.map(item => (
            <Row
              key={item.institution}
              when={<Range start={item.startDate} end={item.endDate} format={DATE_FORMAT.YEAR} />}
              logo={item.logoUrl}
              title={educationTitle(item)}
              org={item.institution}
              url={item.url}
              level={4}
            >
              <Paragraphs text={item.summary} />
            </Row>
          ))}
        </div>
        <h3 className="paper-sub">Publications</h3>
        <div className="paper-list">
          {publications.map(item => (
            <Row
              key={item.name}
              when={<FormattedDate date={item.releaseDate} />}
              logo={item.logoUrl}
              title={item.name}
              org={item.publisher}
              url={item.url}
              level={4}
            >
              <p className="copy">{item.summary}</p>
              <p className="paper-urls"><PaperLink href={item.urn} /></p>
            </Row>
          ))}
        </div>
        <h3 className="paper-sub">Certificates</h3>
        <div className="paper-list paper-pairs">
          {certificates.map(item => (
            <Row
              key={item.name}
              when={<FormattedDate date={item.issueDate} />}
              logo={item.logoUrl}
              title={item.name}
              org={item.issuer}
              url={item.url}
              level={4}
            >
              <p className="paper-tech">{item.category}</p>
            </Row>
          ))}
        </div>
      </Section>

      <Section title="Volunteering">
        <div className="paper-list">
          {volunteer.map(item => (
            <Row
              key={`${item.organization}-${item.position}`}
              when={<WhenOf item={item} />}
              logo={item.logoUrl}
              title={item.position}
              org={item.organization}
              url={item.url}
            >
              <Paragraphs text={item.summary} />
            </Row>
          ))}
        </div>
      </Section>

      <Section title="Skills & Interests">
        <h3 className="paper-sub">Languages</h3>
        <Defs items={languages} term={item => item.language}>{item => item.fluency}</Defs>
        <h3 className="paper-sub">Skills</h3>
        <Defs items={skills} term={item => item.name}>{item => <Terms keywords={item.keywords} />}</Defs>
        <h3 className="paper-sub">Interests</h3>
        <Defs items={interests} term={item => item.name}>{item => item.keywords.join(', ')}</Defs>
      </Section>

      <Section title="Projects">
        {PROJECT_GROUPS.map(group => (
          <div key={group.key}>
            <h3 className="paper-sub">{group.title}</h3>
            <div className="paper-list">
              {resumeData.projects.filter(project => project.category === group.key).map(project => (
                <Row
                  key={project.name}
                  when={<Range start={project.startDate} end={project.endDate} />}
                  title={project.name}
                  org={project.roles.join(', ')}
                  level={4}
                >
                  <p className="copy">{project.description}</p>
                  <p className="paper-tech">{project.keywords.join(', ')}</p>
                  {project.urls?.length > 0 &&
                    <p className="paper-urls">{project.urls.map(url => <PaperLink key={url} href={url} />)}</p>
                  }
                </Row>
              ))}
            </div>
            {resumeData.projectNotes?.[group.key] && (
              <p className="paper-note">
                {resumeData.projectNotes[group.key].text}
                {' '}
                <PaperLink href={resumeData.projectNotes[group.key].url} />
              </p>
            )}
          </div>
        ))}
      </Section>
    </main>
  );
};

export default Paper;
