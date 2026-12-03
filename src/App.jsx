import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import resumeData from '../data/resume.json';
import Cv from './site/Cv.jsx';
import Site from './site/Site.jsx';
import Welcome from './site/Welcome.jsx';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/open-sans/600.css';
import '@fontsource/open-sans';

// Pages that load on their own: the CV on paper (the PDF is printed from it) and its cover letter,
// the card the link-preview images are made from, and 100 tehtävää
const Paper = lazy(() => import('./site/paper/Paper.jsx'));
const ProfileCard = lazy(() => import('./site/card/ProfileCard.jsx'));
const Tasks = lazy(() => import('./site/tasks/Tasks.jsx'));

// Following a link keeps the scroll offset of the page it came from. Reload, back and
// forward (all POP) are left alone: there the browser restores the reader's place itself
const ScrollToTop = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [ pathname, navigationType ]);

  return null;
};

const App = () => (
  <Router>
    <ScrollToTop />
    <Routes>
      <Route element={<Site />}>
        <Route path="" element={<Welcome resume={resumeData} />} />
        <Route path="/cv" element={<Cv resume={resumeData} />} />
      </Route>
      <Route path="/print" element={<Suspense fallback={null}><Paper /></Suspense>} />
      <Route path="/print-cover" element={<Suspense fallback={null}><Paper cover /></Suspense>} />
      <Route path="/profile-card" element={<Suspense fallback={null}><ProfileCard /></Suspense>} />
      <Route path="/100-tehtavaa" element={<Suspense fallback={null}><Tasks /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Router>
);

export default App;
