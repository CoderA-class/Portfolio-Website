import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getProject } from '../lib/api';
import Icon, { TechnologyIcon } from './Icon';

function getImageUrl(path) {
  if (typeof path !== 'string') return null;
  if (path.startsWith('/') && !path.startsWith('//')) return path;
  try {
    const url = new URL(path);
    return ['http:', 'https:'].includes(url.protocol) ? path : null;
  } catch {
    return null;
  }
}

export default function ProjectModal({ project, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const [details, setDetails] = useState(project);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!project) return undefined;
    let active = true;
    setDetails(project);
    const previousFocus = document.activeElement;
    document.body.classList.add('modal-open');
    closeRef.current?.focus();
    getProject(project.slug).then((record) => { if (active) setDetails({ ...project, ...record }); }).catch(() => null);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('button, a[href]')].filter((element) => !element.disabled);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [project, onClose]);

  const record = details?.slug === project?.slug ? details : project;
  const technologies = Array.isArray(record?.tech)
    ? record.tech
    : typeof record?.tech === 'string'
      ? record.tech.split(',').map((technology) => technology.trim()).filter(Boolean)
      : [];
  const problem = record?.problem?.trim();
  const role = record?.role?.trim();
  const outcome = record?.outcome?.trim();
  const imageUrl = getImageUrl(record?.image_path);

  return (
    <AnimatePresence>
      {project && <motion.div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} initial={prefersReducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}>
        <motion.section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef} initial={prefersReducedMotion ? false : { opacity: 0, y: 28, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }} transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}>
          <div className="modal-topline"><button ref={closeRef} type="button" className="icon-close" aria-label="Close case study" onClick={onClose}><Icon name="x" size={20} /></button></div>
          {imageUrl && <img className="project-modal-image" src={imageUrl} alt={`${record.title} project preview`} onError={(event) => { event.currentTarget.remove(); }} />}
          <span className="project-type">{record.type === 'machine_learning' ? 'Machine learning' : 'Group project'}</span>
          <h2 id="modal-title">{record.title}</h2>
          <p className="modal-summary">{record.summary}</p>
          <div className="case-study-grid">
            {problem && <div><span className="micro-label">THE PROBLEM</span><p>{problem}</p></div>}
            {role && <div><span className="micro-label">MY ROLE</span><p>{role}</p></div>}
            {technologies.length > 0 && <div><span className="micro-label">STACK</span><ul className="tech-tags">{technologies.map((tag) => <li key={tag}><TechnologyIcon name={tag} size={16} />{tag}</li>)}</ul></div>}
            {outcome && <div><span className="micro-label">OUTCOME</span><p>{outcome}</p></div>}
          </div>
          <div className="modal-actions">
            {record.github_url && <a className="button button-secondary" href={record.github_url} target="_blank" rel="noopener noreferrer"><Icon name="github" size={17} />GitHub</a>}
            {record.live_url && <a className="button button-gold" href={record.live_url} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={17} />Live project</a>}
          </div>
        </motion.section>
      </motion.div>}
    </AnimatePresence>
  );
}