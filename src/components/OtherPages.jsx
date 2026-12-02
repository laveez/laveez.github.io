import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import resumeData from '../../data/resume.json';
import createAppTheme from '../theme.js';
import Footer from './common/Footer.jsx';
import SataTehtavaa from './other/SataTehtavaa.jsx';
import ProfileCard from './ProfileCard.jsx';
import './OtherPages.css';

const theme = createAppTheme(true);

const WithFooter = () => (
  <>
    <Outlet />
    <Footer profiles={resumeData.basics.profiles} />
  </>
);

// The view the card images are made from, and 100-tehtavaa. Any other address leads to the
// welcome page
const OtherPages = () => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Routes>
      <Route element={<WithFooter />}>
        <Route path="100-tehtavaa" element={<SataTehtavaa />} />
        <Route path="profile-card" element={<ProfileCard basics={resumeData.basics} />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </ThemeProvider>
);

export default OtherPages;
