import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import resumeData from '../../data/resume.json';
import createAppTheme from '../theme.js';
import { PRINT_TYPE } from './common/enums.js';
import Footer from './common/Footer.jsx';
import SataTehtavaa from './other/SataTehtavaa.jsx';
import PrintView from './PrintView.jsx';
import ProfileCard from './ProfileCard.jsx';
import '../print.css';

const theme = createAppTheme(true);

const WithFooter = () => (
  <>
    <Outlet />
    <Footer profiles={resumeData.basics.profiles} />
  </>
);

// Everything but the welcome page and the CV: the views the PDF and the card images are made
// from, and 100-tehtavaa. Any other address leads to the welcome page
const OtherPages = () => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Routes>
      <Route element={<WithFooter />}>
        <Route path="print" element={<PrintView resumeData={resumeData} />} />
        <Route path="print-cover" element={<PrintView resumeData={resumeData} type={PRINT_TYPE.COVER_LETTER} />} />
        <Route path="100-tehtavaa" element={<SataTehtavaa />} />
        <Route path="profile-card" element={<ProfileCard basics={resumeData.basics} />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </ThemeProvider>
);

export default OtherPages;
