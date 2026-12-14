import Icon from './Icon';

export default function Navbar({ profile, onOpenContact }) {
  const name = profile?.name || 'Adriaan van der Westhuizen';

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <a className="nav-brand" href="#top" aria-label={`${name}, back to top`}>Adriaan</a>
        <nav className="nav-socials" aria-label="Social profiles">
          <a className="nav-social" href={profile?.github_url || 'https://github.com/CoderA-class'} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile"><Icon name="github" size={18} /><span>GitHub</span></a>
          <a className="nav-social" href={profile?.linkedin_url || 'https://linkedin.com/in/adriaan-van-der-westhuizen-bb076b33a'} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile"><Icon name="linkedin" size={18} /><span>LinkedIn</span></a>
        </nav>
        <button className="button button-gold nav-contact" type="button" onClick={onOpenContact}>Let’s talk <Icon name="arrowRight" size={17} /></button>
      </div>
    </header>
  );
}