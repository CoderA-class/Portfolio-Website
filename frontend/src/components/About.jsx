import SectionHeading from './SectionHeading';
import Icon from './Icon';

export default function About({ profile, education = [], title = 'About', number }) {
  const facts = [
    ['Location', profile.location, 'mapPin'],
    ['Education', education[0]?.qualification, 'graduationCap'],
    ['Availability', profile.availability_text || 'Open to work', 'badgeCheck'],
    ...(profile.current_focus ? [['Current focus', profile.current_focus, 'lightbulb']] : []),
  ].filter(([, value]) => value);

  return (
    <section className="section section-about" id="about">
      <div className="page-shell">
        <SectionHeading title={title} number={number} />
        <div className="about-grid">
          <div className="about-copy">
            <p>{profile.about}</p>
          </div>
          <dl className="about-facts">
            {facts.map(([label, value, icon]) => <div key={label}><dt><Icon name={icon} size={16} />{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </div>
      </div>
    </section>
  );
}