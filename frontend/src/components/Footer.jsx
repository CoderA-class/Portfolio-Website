import Icon from './Icon';

export default function Footer({ profile = {} }) {
  return (
    <footer className="site-footer">
      <div className="page-shell footer-content"><p>{profile.footer_text || '---Adriaan---'}</p><div className="footer-links"><a href="#top">Back to top <Icon name="arrowUp" size={16} /></a></div></div>
    </footer>
  );
}