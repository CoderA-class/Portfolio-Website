import SectionHeading from './SectionHeading';
import { TechnologyIcon } from './Icon';

const techStackGroups = [
  { key: 'frontend', title: 'Frontend' },
  { key: 'backend', title: 'Backend' },
  { key: 'databases', title: 'Databases' },
  { key: 'frameworks', title: 'Frameworks' },
];

function skillGroup(skill) {
  const subgroup = String(skill.subgroup || '').trim().toLowerCase();
  return techStackGroups.some((group) => group.key === subgroup) ? subgroup : 'other';
}

function SkillGroup({ title, skills }) {
  return (
    <div className="skill-group">
      <h3>{title}</h3>
      <ul className="skill-list">{skills.map((skill, index) => <li key={skill.id || `${skill.name}-${index}`}><TechnologyIcon name={skill.name} iconPath={skill.icon_path} size={20} /><span>{skill.name}</span></li>)}</ul>
    </div>
  );
}

export default function Skills({ skills = [], profile = {}, title = 'Skills', number }) {
  const technical = skills.filter((skill) => String(skill.category || '').trim().toLowerCase() === 'technical');
  const professional = skills.filter((skill) => String(skill.category || '').trim().toLowerCase() === 'professional');
  const groups = technical.some((skill) => skillGroup(skill) === 'other')
    ? [...techStackGroups, { key: 'other', title: 'Other' }]
    : techStackGroups;
  const technicalTitle = profile.technical_skills_title && profile.technical_skills_title !== 'Technical'
    ? profile.technical_skills_title
    : 'Tech stack';
  return (
    <section className="section section-skills" id="skills">
      <div className="page-shell">
        <SectionHeading title={title} number={number} />
        <div className="skills-groups">
          <div className="skill-group skill-group-tech">
            <h3>{technicalTitle}</h3>
            <div className="tech-stack-groups">
              {groups.map((group) => (
                <SkillGroup key={group.key} title={group.title} skills={technical.filter((skill) => skillGroup(skill) === group.key)} />
              ))}
            </div>
          </div>
          <SkillGroup title={profile.professional_skills_title || 'Professional'} skills={professional} />
        </div>
      </div>
    </section>
  );
}