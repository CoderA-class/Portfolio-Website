import Icon, { TechnologyIcon } from './Icon';

export default function YPathTimeline({ items, variant = 'experience' }) {
  return (
    <ol className={`timeline timeline-${variant}`}>
      {items.map((item) => <li className="timeline-entry" key={`${item.title || item.qualification}-${item.period}`}><article className="timeline-node">
          <p className="timeline-period"><Icon name="calendar" size={16} />{item.period}</p>
          <h3>{item.title || item.qualification}</h3>
          <p className="timeline-organization">{variant === 'experience' && item.icon_path ? <TechnologyIcon name={item.organization} iconPath={item.icon_path} size={16} /> : <Icon name={variant === 'experience' ? 'briefcase' : 'graduationCap'} size={16} />}{item.organization || item.institution}{item.department ? ` · ${item.department}` : ''}</p>
          {(item.badge || item.status) && <p className="timeline-status"><Icon name="badgeCheck" size={16} />{item.badge || item.status}</p>}
          {item.description && (variant === 'experience' ? (
            <ul className="timeline-bullets">{item.description.split(/(?<=[.!?])\s+/).filter(Boolean).map((detail) => <li key={detail}>{detail}</li>)}</ul>
          ) : <p className="timeline-description">{item.description}</p>)}
      </article></li>)}
    </ol>
  );
}