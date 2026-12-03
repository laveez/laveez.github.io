// What the pages say besides the resume data itself, and small readings of that data.

export const SECTIONS = [
  { id: 'work', label: 'Work Experience' },
  { id: 'education', label: 'Education & Certificates' },
  { id: 'volunteering', label: 'Volunteering' },
  { id: 'skills', label: 'Skills & Interests' },
  { id: 'projects', label: 'Projects' },
];

export const PROJECT_GROUPS = [
  { key: 'work', title: 'Work Projects' },
  { key: 'volunteer', title: 'Volunteer Projects' },
  { key: 'personal', title: 'Personal Projects' },
];

// The skills set in bold in the long lists
export const CORE_SKILLS = new Set([
  'React', 'TypeScript', 'Kotlin', 'Android', 'Java', 'Spring Boot', 'Node.js', 'C# / .NET Core', 'PHP',
  'PostgreSQL', 'AWS', 'Kubernetes', 'Docker', 'GitHub Actions', 'Claude (Code, Skills, MCP)', 'GitHub Copilot',
  'Agentic AI', 'Software Development', 'Agile Methodologies', 'Scrum', 'Kanban', 'Consulting', 'Aerospace',
  'Media & In-Flight Entertainment (IFE)', 'Leadership', 'Mentoring', 'Community Development',
]);

export const placeOf = basics =>
  `${basics.location.city}, ${basics.location.region}, ${basics.location.countryCode}`;

export const shortenUrl = url => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export const educationTitle = item =>
  `${item.studyType}${item.area && item.studyType ? ' in ' : ''}${item.area}`;
