import { useState } from 'react';
import { Link } from 'react-router-dom';
import tasksData from '../../../data/100-tehtavaa.json';
import resumeData from '../../../data/resume.json';
import Icon from '../Icon.jsx';
import { ProfileLinks } from '../parts.jsx';
import './tasks.css';

const YEAR = new Date().getFullYear();

// A checklist of a hundred tasks for a student event, to tick on a phone or to print on both
// sides of one A4 sheet
const Tasks = () => {
  const [ done, setDone ] = useState(() => new Set());
  const toggle = index => setDone(was => {
    const next = new Set(was);
    if (!next.delete(index)) next.add(index);

    return next;
  });

  return (
    <div className="site tasks-page" data-theme="dark" data-motion="on">
      <main className="tasks">
        <header className="tasks-head">
          <Link className="icon-button back" to="/" aria-label="Back to the welcome page">
            <Icon name="arrow-back" />
          </Link>
          <h1 className="name tasks-title">100 Tehtävää</h1>
          <p className="tasks-sum" aria-live="polite">
            Summa <strong>{done.size}</strong>
          </p>
        </header>
        <ul className="tasks-list">
          {tasksData.tehtavat.map((task, index) => (
            <li key={index}>
              <label className="task">
                <input type="checkbox" checked={done.has(index)} onChange={() => toggle(index)} />
                <span className="task-box" aria-hidden="true" />
                <span className="task-text">{task}</span>
              </label>
            </li>
          ))}
        </ul>
        <footer className="tasks-foot">
          <span>© {YEAR} Niko Muukkonen / Laveez</span>
          <ProfileLinks profiles={resumeData.basics.profiles} />
          <span className="tasks-url">laveez.github.io</span>
        </footer>
      </main>
    </div>
  );
};

export default Tasks;
