import { useCallback, useState } from 'react';
import SectionHeading from './SectionHeading';
import Icon, { TechnologyIcon } from './Icon';
import ProjectModal from './ProjectModal';

function getImageUrl(path) {
  if (!path) return null;
  return /^https?:\/\//i.test(path) || path.startsWith('/') ? path : null;
}

export default function Projects({ projects, profile, title = 'Selected projects', number }) {
  const [activeProject, setActiveProject] = useState(null);
  const closeProject = useCallback(() => setActiveProject(null), []);

  return (
    <section className="section section-projects" id="projects">
      <div className="page-shell">
        <SectionHeading title={title} number={number} />
        <div className="project-grid">
          {projects.map((project) => {
            const imageUrl = getImageUrl(project.image_path);
            const typeLabel = project.type === 'machine_learning' ? 'Machine learning' : 'Group project';
            return (
              <article className="project-card" key={project.slug}>
                <button className="project-preview" type="button" onClick={() => setActiveProject(project)} aria-label={`View case study for ${project.title}`}>
                  <span className="project-artwork">
                    {imageUrl && <img className="project-image" src={imageUrl} alt={`${project.title} screenshot`} loading="lazy" onError={(event) => { event.currentTarget.remove(); }} />}
                    <span className="project-overlay"><span className="project-type">{typeLabel}</span><span className="project-overlay-title">{project.title}</span></span>
                  </span>
                  <span className="project-card-content"><span className="project-summary">{project.summary}</span></span>
                </button>
                <ul className="tech-tags">{(project.tech || []).map((tag) => <li key={tag}><TechnologyIcon name={tag} size={16} />{tag}</li>)}</ul>
                <div className="project-links">
                  <button className="project-link project-link-button" type="button" onClick={() => setActiveProject(project)}><Icon name="fileCode2" size={16} />Case study</button>
                  {project.github_url && <a className="project-link" href={project.github_url} target="_blank" rel="noopener noreferrer"><Icon name="github" size={16} />GitHub</a>}
                  {project.live_url && <a className="project-link" href={project.live_url} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={16} />Live project</a>}
                </div>
              </article>
            );
          })}
        </div>
        <p className="projects-more"><a href={profile.github_url} target="_blank" rel="noopener noreferrer"><Icon name="github" size={16} />More on GitHub <Icon name="external" size={15} /></a></p>
      </div>
      <ProjectModal project={activeProject} onClose={closeProject} />
    </section>
  );
}