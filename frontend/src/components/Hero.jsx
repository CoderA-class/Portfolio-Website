import { useState } from 'react';
import Icon from './Icon';

const HERO_BANNER = '/portrait-cutout.svg';
const LEGACY_HERO_IMAGES = ['/hero-banner.svg', '/hero-portrait.png', '/landing-background.svg'];

export default function Hero({ profile, onOpenContact }) {
  const [imageAvailable, setImageAvailable] = useState(true);
  const intro = profile.about?.split(/(?<=\.)\s+/)[0];
  const imagePath = profile.hero_image_path && !LEGACY_HERO_IMAGES.includes(profile.hero_image_path)
    ? profile.hero_image_path
    : HERO_BANNER;
  const imageUrl = /^https?:\/\//i.test(imagePath) || imagePath.startsWith('/')
    ? imagePath
    : HERO_BANNER;

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      {imageAvailable && (
        <img
          className="hero-background"
          src={imageUrl}
          alt={`Portrait of ${profile.name || 'Adriaan van der Westhuizen'}`}
          onError={() => setImageAvailable(false)}
          fetchPriority="high"
          width="776"
          height="1903"
        />
      )}
      <div className="hero-inner page-shell">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-name">{profile.name || 'Adriaan van der Westhuizen'}</h1>
          <p className="hero-role">{profile.role_line}</p>
          {intro && <p className="hero-intro">{intro}</p>}
          <div className="hero-actions">
            <a className="button button-gold" href="#projects">{profile.hero_projects_label || 'View projects'} <Icon name="arrowRight" size={17} /></a>
            <button className="button button-secondary" type="button" onClick={onOpenContact}>{profile.hero_contact_label || 'Get in touch'} <Icon name="arrowRight" size={17} /></button>
          </div>
          <div className="hero-trust">
            <span><Icon name="mapPin" size={16} />{profile.location || 'Cape Town, South Africa'}</span>
            <span className="open-to-work"><Icon name="badgeCheck" size={16} />{profile.availability_text || 'Open to work'}</span>
          </div>
        </div>
      </div>
    </section>
  );
}