import Duration from '../components/common/Duration.jsx';
import FormattedDate from '../components/common/FormattedDate.jsx';
import FormattedDateRange from '../components/common/FormattedDateRange.jsx';
import { educationTitle, PROJECT_GROUPS, shortenUrl } from './content.js';
import { Dates, ExternalLink, Letters, Paragraphs, Terms } from './parts.jsx';

// A section's heading stands as an outline, and a lime copy of it lies on top, letter by letter:
// the letters rise in while the section is read (the dust engine says which ones are up). Both
// copies are built from the same cells, so they break into lines at the same places whatever the
// width; the heading's name for a screen reader is given once, on the heading itself
const Heading = ({ title }) => (
  <h2 className="heading" aria-label={title} tabIndex={-1}>
    <span className="heading-outline" aria-hidden="true">
      <span className="ink"><Letters text={title} /></span>
    </span>
    <span className="heading-fill" aria-hidden="true">
      <span className="ink"><Letters text={title} /></span>
    </span>
  </h2>
);

const Section = ({ id, title, children }) => (
  <section id={id} className="section">
    <div className="section-side">
      <Heading title={title} />
    </div>
    <div className="section-body">{children}</div>
  </section>
);

// An entry under a subheading (Education, Certificates) is a level below it
const Entry = ({ when, logo, title, org, url, level = 3, children }) => {
  const Title = `h${level}`;

  return (
    <article className="entry">
      {logo && <img className="logo" src={logo} alt="" />}
      <div>
        <Title className="title">{title}</Title>
        {org && <p className="org">{url ? <ExternalLink href={url}>{org}</ExternalLink> : org}</p>}
        <p className="when">{when}</p>
        {children}
      </div>
    </article>
  );
};

const ProjectEntry = ({ project }) => (
  <article className="project-entry">
    <h4 className="title">{project.name}</h4>
    <p className="when">
      <FormattedDateRange startDate={project.startDate} endDate={project.endDate} />
      {' '}
      <Duration startDate={project.startDate} endDate={project.endDate} />
    </p>
    {project.roles.length > 0 && <p className="role">{project.roles.join(', ')}</p>}
    <p className="copy">{project.description}</p>
    <p className="tech">{project.keywords.join(', ')}</p>
    {project.urls?.length > 0 && (
      <p className="urls">
        {project.urls.map(url => <ExternalLink key={url} href={url}>{shortenUrl(url)}</ExternalLink>)}
      </p>
    )}
  </article>
);

const Sections = ({ resume }) => {
  const { work, volunteer, education, publications, certificates, skills, languages, interests } = resume;

  return (
    <>
      <Section id="work" title="Work Experience">
        <div className="list">
          {work.map(item => (
            <Entry
              key={`${item.name}-${item.position}`}
              when={<Dates item={item} />}
              logo={item.logoUrl}
              title={item.position}
              org={item.name}
              url={item.url}
            >
              <Paragraphs text={item.summary} />
            </Entry>
          ))}
        </div>
      </Section>

      <Section id="education" title="Education & Certificates">
        <h3 className="subheading">Education</h3>
        <div className="list">
          {education.map(item => (
            <Entry
              key={item.institution}
              when={<Dates item={item} />}
              logo={item.logoUrl}
              title={educationTitle(item)}
              org={item.institution}
              url={item.url}
              level={4}
            >
              <Paragraphs text={item.summary} />
            </Entry>
          ))}
        </div>
        <h3 className="subheading">Publications</h3>
        <div className="list">
          {publications.map(item => (
            <Entry
              key={item.name}
              when={<FormattedDate date={item.releaseDate} />}
              logo={item.logoUrl}
              title={item.name}
              org={item.publisher}
              url={item.url}
              level={4}
            >
              <p className="copy">{item.summary}</p>
              <p className="urls"><ExternalLink href={item.urn}>{shortenUrl(item.urn)}</ExternalLink></p>
            </Entry>
          ))}
        </div>
        <h3 className="subheading">Certificates</h3>
        <div className="list list-pairs">
          {certificates.map(item => (
            <Entry
              key={item.name}
              when={<><FormattedDate date={item.issueDate} />, {item.category}</>}
              logo={item.logoUrl}
              title={item.name}
              org={item.issuer}
              url={item.url}
              level={4}
            />
          ))}
        </div>
      </Section>

      <Section id="volunteering" title="Volunteering">
        <div className="list">
          {volunteer.map(item => (
            <Entry
              key={`${item.organization}-${item.position}`}
              when={<Dates item={item} />}
              logo={item.logoUrl}
              title={item.position}
              org={item.organization}
              url={item.url}
            >
              <Paragraphs text={item.summary} />
            </Entry>
          ))}
        </div>
      </Section>

      <Section id="skills" title="Skills & Interests">
        <h3 className="subheading">Languages</h3>
        <dl className="defs">
          {languages.map(item => (
            <div key={item.language}>
              <dt>{item.language}</dt>
              <dd>{item.fluency}</dd>
            </div>
          ))}
        </dl>
        <h3 className="subheading">Skills</h3>
        <dl className="defs">
          {skills.map(item => (
            <div key={item.name}>
              <dt>{item.name}</dt>
              <dd><Terms keywords={item.keywords} /></dd>
            </div>
          ))}
        </dl>
        <h3 className="subheading">Interests</h3>
        <dl className="defs">
          {interests.map(item => (
            <div key={item.name}>
              <dt>{item.name}</dt>
              <dd>{item.keywords.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="projects" title="Projects">
        {PROJECT_GROUPS.map(group => (
          <div key={group.key}>
            <h3 className="subheading">{group.title}</h3>
            <div className="projects">
              {resume.projects.filter(project => project.category === group.key).map(project =>
                <ProjectEntry key={project.name} project={project} />)}
            </div>
            {resume.projectNotes?.[group.key] && (
              <p className="note">
                {resume.projectNotes[group.key].text}
                {' '}
                <ExternalLink href={resume.projectNotes[group.key].url}>
                  {shortenUrl(resume.projectNotes[group.key].url)}
                </ExternalLink>
              </p>
            )}
          </div>
        ))}
      </Section>
    </>
  );
};

export default Sections;
