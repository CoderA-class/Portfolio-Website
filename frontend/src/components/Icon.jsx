import {
  Archive,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Atom,
  Brain,
  Braces,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Check,
  CheckCheck,
  Code2,
  Coffee,
  Database,
  Download,
  ExternalLink,
  FileCode,
  FileCode2,
  FlaskConical,
  GripVertical,
  GitBranch,
  Globe,
  Github,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Linkedin,
  Leaf,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Paintbrush,
  Plus,
  RotateCcw,
  Save,
  Server,
  Settings,
  Send,
  Trash2,
  UserRound,
  Upload,
  Users,
  Workflow,
  Wrench,
  X,
} from 'lucide-react';

const icons = {
  archive: Archive,
  arrowDown: ArrowDown,
  arrowRight: ArrowRight,
  arrowUp: ArrowUp,
  atom: Atom,
  brain: Brain,
  braces: Braces,
  badgeCheck: BadgeCheck,
  briefcase: Briefcase,
  calendar: CalendarDays,
  check: Check,
  checkCheck: CheckCheck,
  code: Code2,
  coffee: Coffee,
  database: Database,
  download: Download,
  external: ExternalLink,
  fileCode: FileCode,
  fileCode2: FileCode2,
  flaskConical: FlaskConical,
  gripVertical: GripVertical,
  gitBranch: GitBranch,
  globe: Globe,
  github: Github,
  graduationCap: GraduationCap,
  layers: Layers,
  layoutDashboard: LayoutDashboard,
  lightbulb: Lightbulb,
  linkedin: Linkedin,
  leaf: Leaf,
  logIn: LogIn,
  logOut: LogOut,
  mail: Mail,
  mapPin: MapPin,
  pencil: Pencil,
  paintbrush: Paintbrush,
  plus: Plus,
  rotateCcw: RotateCcw,
  save: Save,
  server: Server,
  settings: Settings,
  send: Send,
  trash: Trash2,
  user: UserRound,
  upload: Upload,
  users: Users,
  workflow: Workflow,
  wrench: Wrench,
  x: X,
};

const technologyAssets = [
  [/^html\b/, '/technology-icons/html-svgrepo-com.svg'],
  [/supabase/, '/technology-icons/supabase-icon-green-transparent.svg'],
  [/spring[\s-]?boot/, '/technology-icons/spring-boot-svgrepo-com.svg'],
  [/react/, '/technology-icons/react-svgrepo-com.svg'],
  [/^java(?:\s|\(|$)/, '/technology-icons/java-svgrepo-com.svg'],
  [/^css\b/, '/technology-icons/css-svgrepo-com.svg'],
  [/javascript/, '/technology-icons/javascript-svgrepo-com.svg'],
  [/python/, '/technology-icons/python-svgrepo-com.svg'],
  [/sql|mysql|database/, '/technology-icons/database-svgrepo-com.svg'],
];

function safeSvgSource(source) {
  const value = String(source || '').trim();
  if (!value) return null;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && /\.svg(?:[?#].*)?$/i.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.pathname.toLowerCase().endsWith('.svg') ? value : null;
  } catch {
    return null;
  }
}

export function TechnologyIcon({ name, iconPath, size = 16, className = '' }) {
  const label = String(name || '').trim().toLowerCase();
  const asset = safeSvgSource(iconPath) || technologyAssets.find(([pattern]) => pattern.test(label))?.[1];
  if (asset) {
    return <img aria-hidden="true" alt="" className={`technology-icon ${className}`} draggable="false" height={size} src={asset} width={size} />;
  }

  let icon = 'code';
  if (/flask/.test(label)) icon = 'flaskConical';
  else if (/^html\b/.test(label)) icon = 'fileCode2';
  else if (/^css\b/.test(label)) icon = 'paintbrush';
  else if (/javascript/.test(label)) icon = 'braces';
  else if (/^java(?:\s|\(|$)/.test(label)) icon = 'coffee';
  else if (/python/.test(label)) icon = 'fileCode';
  else if (/react/.test(label)) icon = 'atom';
  else if (/spring[\s-]?boot/.test(label)) icon = 'leaf';
  else if (/sql|mysql|database|supabase/.test(label)) icon = 'database';
  else if (/frontend|web development/.test(label)) icon = 'layers';
  else if (/backend/.test(label)) icon = 'server';
  else if (/machine learning|gaussian|customer segmentation/.test(label)) icon = 'brain';
  else if (/project management|workflow/.test(label)) icon = 'workflow';
  else if (/business analysis/.test(label)) icon = 'lightbulb';
  else if (/problem solving/.test(label)) icon = 'wrench';
  else if (/collaboration/.test(label)) icon = 'users';
  else if (/oop/.test(label)) icon = 'fileCode';
  else if (/git|version control/.test(label)) icon = 'gitBranch';
  else if (/professional|team/.test(label)) icon = 'briefcase';
  else if (/application|software/.test(label)) icon = 'code';
  const IconComponent = icons[icon] || Layers;
  return <IconComponent aria-hidden="true" className={className} size={size} strokeWidth={1.7} focusable="false" />;
}

export default function Icon({ name, size = 16, className = '' }) {
  const IconComponent = icons[name] || Layers;
  return <IconComponent aria-hidden="true" className={className} size={size} strokeWidth={1.7} focusable="false" />;
}