import { Fragment, useCallback, useEffect, useState } from 'react';
import fallback from './data/fallback.json';
import { loadPortfolio } from './lib/api';
import Admin from './components/Admin';
import About from './components/About';
import Contact, { ContactModal } from './components/Contact';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Navbar from './components/Navbar';
import NotFound from './components/NotFound';
import Projects from './components/Projects';
import SectionHeading from './components/SectionHeading';
import Skills from './components/Skills';
import YPathTimeline from './components/YPathTimeline';
import './styles/tokens.css';
import './styles/portfolio.css';

const ADMIN_PATH = '/avdw-control-7f3c9a2d';

function isAdminPath(pathname) {
  return pathname === ADMIN_PATH || pathname === `${ADMIN_PATH}/`;
}

export default function App() {
  const [content, setContent] = useState(fallback);
  const [toast, setToast] = useState(null);
  const [contactOpen, setContactOpen] = useState(false);

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4200);
  }, []);
  useEffect(() => {
    if (isAdminPath(window.location.pathname)) return undefined;
    let active = true;
    loadPortfolio().then((data) => { if (active) setContent(data); });
    return () => { active = false; };
  }, []);

  if (isAdminPath(window.location.pathname)) return <Admin />;
  if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') return <NotFound />;

  const profile = { ...fallback.profile, ...(content.profile || {}) };
  const education = content.education || fallback.education;
  const sections = (content.sections?.length ? content.sections : fallback.sections)
    .slice()
    .sort((left, right) => left.sort_order - right.sort_order);
  const sectionViews = {
    about: (section, number) => <About profile={profile} education={education} title={section.title} number={number} />,
    skills: (section, number) => <Skills skills={content.skills || []} profile={profile} title={section.title} number={number} />,
    experience: (section, number) => <section className="section" id="experience"><div className="page-shell"><SectionHeading title={section.title} number={number} /><YPathTimeline items={content.experience || []} variant="experience" /></div></section>,
    education: (section, number) => <section className="section section-subtle" id="education"><div className="page-shell"><SectionHeading title={section.title} number={number} /><YPathTimeline items={content.education || []} variant="education" /></div></section>,
    projects: (section, number) => <Projects projects={content.projects || []} profile={profile} title={section.title} number={number} />,
    contact: (section, number) => <Contact profile={profile} onToast={notify} title={section.title} number={number} />,
  };

  return (
    <div className="portfolio">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar profile={profile} onOpenContact={() => setContactOpen(true)} />
      <main id="main-content">
        <Hero profile={profile} onOpenContact={() => setContactOpen(true)} />
        {sections.filter((section) => section.visible && sectionViews[section.key]).map((section, index) => (
          <Fragment key={section.key}>{sectionViews[section.key](section, String(index + 1).padStart(2, '0'))}</Fragment>
        ))}
      </main>
      <Footer profile={profile} />
      {contactOpen && <ContactModal profile={profile} onClose={() => setContactOpen(false)} onToast={notify} />}
      {toast && <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">{toast.message}<button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}