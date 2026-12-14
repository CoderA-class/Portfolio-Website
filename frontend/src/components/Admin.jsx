import { Fragment, useEffect, useRef, useState } from 'react';
import {
  createAdminRecord,
  deleteAdminRecord,
  getAdminSession,
  loadAdminContent,
  loginAdmin,
  logoutAdmin,
  saveAdminProfile,
  saveAdminSections,
  updateAdminMessage,
  updateAdminRecord,
  uploadAdminCv,
  uploadAdminProjectImage,
} from '../lib/api';
import Icon, { TechnologyIcon } from './Icon';
import '../styles/admin.css';

const profileFields = [
  { name: 'name', label: 'Name', group: 'Profile', required: true },
  { name: 'role_line', label: 'Role line', group: 'Profile', required: true },
  { name: 'location', label: 'Location', group: 'Profile', required: true },
  { name: 'email', label: 'Public email', group: 'Profile', type: 'email' },
  { name: 'linkedin_url', label: 'LinkedIn URL', group: 'Profile', type: 'url', required: true, help: 'Enter the complete profile link, starting with https://.' },
  { name: 'github_url', label: 'GitHub URL', group: 'Profile', type: 'url', required: true, help: 'Enter the complete profile link, starting with https://.' },
  { name: 'about', label: 'About', group: 'Profile', type: 'textarea', required: true },
  { name: 'hero_kicker', label: 'Hero eyebrow', group: 'Hero & availability' },
  { name: 'hero_image_path', label: 'Hero image path or URL', group: 'Hero & availability', type: 'image' },
  { name: 'availability_text', label: 'Availability text', group: 'Hero & availability' },
  { name: 'current_focus', label: 'Current focus (About fact)', group: 'Hero & availability' },
  { name: 'hero_projects_label', label: 'Projects button text', group: 'Hero & availability' },
  { name: 'hero_contact_label', label: 'Contact button text', group: 'Hero & availability' },
  { name: 'technical_skills_title', label: 'Technical skills heading', group: 'Contact & footer' },
  { name: 'professional_skills_title', label: 'Professional skills heading', group: 'Contact & footer' },
  { name: 'contact_intro', label: 'Contact introduction', group: 'Contact & footer', type: 'textarea' },
  { name: 'contact_modal_title', label: 'Contact modal heading', group: 'Contact & footer' },
  { name: 'contact_modal_intro', label: 'Contact modal introduction', group: 'Contact & footer', type: 'textarea' },
  { name: 'contact_form_title', label: 'Contact form heading', group: 'Contact & footer' },
  { name: 'footer_text', label: 'Footer text', group: 'Contact & footer', type: 'textarea' },
];

const collectionFields = {
  skills: [
    { name: 'category', label: 'Category', type: 'select', options: [['technical', 'Technical'], ['professional', 'Professional']], required: true, defaultValue: 'technical' },
    { name: 'subgroup', label: 'Tech stack group', type: 'select', options: [['', 'Choose a group'], ['frontend', 'Frontend'], ['backend', 'Backend'], ['databases', 'Databases'], ['frameworks', 'Frameworks']], help: 'Required for technical skills; professional skills do not use a group.' },
    { name: 'name', label: 'Skill', required: true },
    { name: 'icon_path', label: 'Icon SVG URL or site path', type: 'icon' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 1 },
  ],
  experience: [
    { name: 'title', label: 'Role', required: true },
    { name: 'organization', label: 'Organization', required: true },
    { name: 'icon_path', label: 'Company icon SVG URL or site path', type: 'icon' },
    { name: 'department', label: 'Department' },
    { name: 'period', label: 'Period', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'badge', label: 'Badge' },
    { name: 'node_label', label: 'Timeline label' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 1 },
  ],
  education: [
    { name: 'qualification', label: 'Qualification', required: true },
    { name: 'institution', label: 'Institution', required: true },
    { name: 'period', label: 'Period', required: true },
    { name: 'status', label: 'Status or badge' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 1 },
  ],
  projects: [
    { name: 'slug', label: 'URL slug', required: true, placeholder: 'hvr-maintenance', help: 'Use a short identifier, not the full web address. Lowercase letters, numbers, and hyphens only.' },
    { name: 'title', label: 'Project title', required: true },
    { name: 'summary', label: 'Summary', type: 'textarea', required: true },
    { name: 'problem', label: 'Problem', type: 'textarea', help: 'Optional: describe the problem this project addresses.' },
    { name: 'role', label: 'My role', type: 'textarea', help: 'Optional: describe your contribution.' },
    { name: 'outcome', label: 'Outcome', type: 'textarea', help: 'Optional: describe the result.' },
    { name: 'tech', label: 'Technologies (comma separated)', type: 'textarea', help: 'Optional: separate technologies with commas.' },
    { name: 'github_url', label: 'GitHub URL', type: 'url', help: 'Optional: enter the complete link, starting with https://.' },
    { name: 'live_url', label: 'Live URL', type: 'url', help: 'Optional: enter the complete deployed-site link, starting with https://.' },
    { name: 'image_path', label: 'Project image path or URL', type: 'image' },
    { name: 'featured', label: 'Featured project', type: 'checkbox' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 1 },
  ],
};

const tabs = [
  { key: 'dashboard', title: 'Dashboard', icon: 'layoutDashboard' },
  { key: 'profile', title: 'Profile', icon: 'user' },
  { key: 'skills', title: 'Skills', icon: 'code' },
  { key: 'experience', title: 'Experience', icon: 'briefcase' },
  { key: 'education', title: 'Education', icon: 'graduationCap' },
  { key: 'projects', title: 'Projects', icon: 'layers' },
  { key: 'messages', title: 'Messages', icon: 'mail' },
  { key: 'sections', title: 'Sections', icon: 'settings' },
];

const emptyContent = {
  profile: {}, skills: [], experience: [], education: [], projects: [], sections: [], messages: [],
};

function makeDraft(fields, record = {}) {
  const draft = Object.fromEntries(fields.map((field) => {
    let value = record[field.name];
    if (field.name === 'tech' && Array.isArray(value)) value = value.join(', ');
    if (field.type === 'checkbox') value = Boolean(value);
    if (value === null || value === undefined) value = field.defaultValue ?? (field.type === 'number' ? 0 : '');
    if (['category', 'subgroup'].includes(field.name) && typeof value === 'string') value = value.trim().toLowerCase();
    return [field.name, value];
  }));
  if (draft.category === 'professional') draft.subgroup = '';
  return draft;
}

function moveItem(items, fromIndex, toIndex) {
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= items.length || toIndex >= items.length || fromIndex === toIndex) {
    return items;
  }
  const reordered = items.slice();
  const [item] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, item);
  return reordered.map((entry, index) => ({ ...entry, sort_order: index + 1 }));
}

function displayName(resource, record) {
  if (resource === 'skills') return record.name;
  if (resource === 'experience') return record.title;
  if (resource === 'education') return record.qualification;
  return record.title;
}

function recordSummary(resource, record) {
  if (resource === 'skills') {
    const subgroup = record.subgroup ? ` · ${record.subgroup.replaceAll('_', ' ')}` : '';
    return `${record.category === 'technical' ? 'Technical' : 'Professional'} skill${subgroup}`;
  }
  if (resource === 'experience') return [record.organization, record.period].filter(Boolean).join(' · ');
  if (resource === 'education') return [record.institution, record.period, record.status].filter(Boolean).join(' · ');
  return record.type?.replaceAll('_', ' ') || 'Project';
}

function getProjectImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/')) return path;
  return null;
}

export default function Admin() {
  const editorDialogRef = useRef(null);
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [csrfToken, setCsrfToken] = useState('');
  const [password, setPassword] = useState('');
  const [content, setContent] = useState(emptyContent);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [editingId, setEditingId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [orderDirty, setOrderDirty] = useState({});
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    let active = true;
    getAdminSession().then(async (result) => {
      if (!active) return;
      if (result.authenticated && result.csrf_token) {
        setCsrfToken(result.csrf_token);
        setAuthenticated(true);
        try {
          const loadedContent = await loadAdminContent();
          setContent(loadedContent);
          setDraft(makeDraft(profileFields, loadedContent.profile));
          setOrderDirty({});
        } catch (error) {
          setNotice({ message: error.message, type: 'error' });
        }
      }
    }).catch(() => {
      if (active) setNotice({ message: 'Could not reach the admin service. Check the backend connection.', type: 'error' });
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const dialog = editorDialogRef.current;
    if (editorOpen && dialog && !dialog.open) dialog.showModal();
  }, [editorOpen]);

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const session = await loginAdmin(password);
      setCsrfToken(session.csrf_token);
      setAuthenticated(true);
      setPassword('');
      const loadedContent = await loadAdminContent();
      setContent(loadedContent);
      setDraft(makeDraft(profileFields, loadedContent.profile));
      setOrderDirty({});
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await logoutAdmin(csrfToken);
    } catch {
      // The local editor is still cleared if the network is unavailable.
    }
    setAuthenticated(false);
    setCsrfToken('');
    setContent(emptyContent);
    setOrderDirty({});
    setBusy(false);
  }

  function startNewRecord() {
    setEditingId(null);
    const newDraft = makeDraft(collectionFields[activeTab]);
    newDraft.sort_order = (content[activeTab] || []).length + 1;
    setDraft(newDraft);
    setNotice(null);
    setEditorOpen(true);
  }

  function editRecord(record) {
    setEditingId(record.id);
    setDraft(makeDraft(collectionFields[activeTab], record));
    setNotice(null);
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditingId(null);
    setDraft({});
    setEditorOpen(false);
  }

  function selectTab(tabKey) {
    setActiveTab(tabKey);
    closeEditor();
    setDraft(tabKey === 'profile' ? makeDraft(profileFields, content.profile) : {});
    setNotice(null);
  }

  async function refreshContent() {
    setContent(await loadAdminContent());
  }

  async function handleImageUpload(event, fieldName) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await uploadAdminProjectImage(file, csrfToken);
      setDraft((current) => ({ ...current, [fieldName]: result.image_path }));
      setNotice({ message: 'Image uploaded. Save your changes to publish it.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleCvUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setNotice(null);
    try {
      await uploadAdminCv(file, csrfToken);
      setNotice({ message: 'CV uploaded to private storage. The download button is ready to use.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function changeMessageStatus(message, status) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await updateAdminMessage(message.id, status, csrfToken);
      setContent((current) => ({
        ...current,
        messages: current.messages.map((entry) => entry.id === message.id ? { ...entry, ...updated } : entry),
      }));
      setNotice({ message: 'Message updated.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const profile = Object.fromEntries(profileFields.map((field) => [field.name, draft[field.name] || '']));
      await saveAdminProfile(profile, csrfToken);
      await refreshContent();
      setNotice({ message: 'Profile saved.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function saveSections(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const saved = await saveAdminSections(content.sections, csrfToken);
      setContent((current) => ({ ...current, sections: saved.slice().sort((left, right) => left.sort_order - right.sort_order) }));
      setNotice({ message: 'Section settings saved.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function saveRecord(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const fields = collectionFields[activeTab];
    const record = Object.fromEntries(fields.map((field) => {
      let value = draft[field.name];
      if (field.type === 'number') value = Number(value);
      if (field.name === 'tech') value = value.split(',').map((item) => item.trim()).filter(Boolean);
      return [field.name, value];
    }));
    if (activeTab === 'projects' && editingId === null) record.type = 'group_project';
    try {
      if (editingId !== null) await updateAdminRecord(activeTab, editingId, record, csrfToken);
      else await createAdminRecord(activeTab, record, csrfToken);
      await refreshContent();
      closeEditor();
      setNotice({ message: 'Changes saved.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function reorderRecords(fromId, toId) {
    const records = content[activeTab] || [];
    const reordered = moveItem(
      records,
      records.findIndex((record) => String(record.id) === String(fromId)),
      records.findIndex((record) => String(record.id) === String(toId)),
    );
    if (reordered === records) return;
    setContent((current) => ({ ...current, [activeTab]: reordered }));
    setOrderDirty((current) => ({ ...current, [activeTab]: true }));
  }

  function reorderSections(fromKey, toKey) {
    const sections = content.sections || [];
    const reordered = moveItem(
      sections,
      sections.findIndex((section) => section.key === fromKey),
      sections.findIndex((section) => section.key === toKey),
    );
    if (reordered === sections) return;
    setContent((current) => ({ ...current, sections: reordered }));
  }

  function startDragging(event, id) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(id));
    setDraggingId(String(id));
  }

  async function saveRecordOrder() {
    const resource = activeTab;
    const records = content[resource] || [];
    setBusy(true);
    setNotice(null);
    try {
      await Promise.all(records.map((record, index) => (
        Number(record.sort_order) === index + 1
          ? Promise.resolve()
          : updateAdminRecord(resource, record.id, { sort_order: index + 1 }, csrfToken)
      )));
      await refreshContent();
      const editedIndex = records.findIndex((record) => String(record.id) === String(editingId));
      if (editedIndex !== -1) {
        setDraft((current) => ({ ...current, sort_order: editedIndex + 1 }));
      }
      setOrderDirty((current) => ({ ...current, [resource]: false }));
      setNotice({ message: 'List order saved.', type: 'success' });
    } catch (error) {
      try { await refreshContent(); } catch { /* Keep the order visible so it can be retried. */ }
      setOrderDirty((current) => ({ ...current, [resource]: true }));
      setNotice({ message: error.message || 'The order could not be saved. Review the list and try again.', type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function removeRecord(record) {
    if (!window.confirm(`Delete “${displayName(activeTab, record)}”? This cannot be undone.`)) return;
    setBusy(true);
    setNotice(null);
    try {
      await deleteAdminRecord(activeTab, record.id, csrfToken);
      await refreshContent();
      if (editingId === record.id) closeEditor();
      setNotice({ message: 'Content deleted.', type: 'success' });
    } catch (error) {
      setNotice({ message: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function updateSection(key, field, value) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section) => section.key === key ? { ...section, [field]: value } : section),
    }));
  }

  function renderField(field) {
    const id = `admin-${activeTab}-${field.name}`;
    const required = field.required || (activeTab === 'skills' && field.name === 'subgroup' && draft.category === 'technical');
    const fieldHeading = (label) => <span className="admin-field-label-row"><span>{label}</span><span className={`admin-field-requirement${required ? ' is-required' : ''}`}>{required ? 'Required' : 'Optional'}</span></span>;
    if (field.type === 'checkbox') {
      return <label className="admin-check" htmlFor={id} key={field.name}>
        <input id={id} type="checkbox" checked={Boolean(draft[field.name])} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.checked }))} />
        <span>{field.label} <span className="admin-field-requirement">Optional</span></span>
      </label>;
    }
    if (field.type === 'image') {
      const previewUrl = getProjectImageUrl(draft[field.name]);
      return <div className="admin-field admin-field-wide admin-image-field" key={field.name}>
        {fieldHeading(<label htmlFor={id}>{field.label}</label>)}
        <input id={id} name={field.name} type="text" placeholder={field.placeholder} value={draft[field.name] ?? ''} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))} />
        <label className="admin-upload-control" htmlFor={`${id}-upload`}>
          <Icon name="upload" size={17} />
          <span>{busy ? 'Uploading…' : field.name === 'hero_image_path' ? 'Upload hero image' : 'Choose image to upload'}</span>
          <input id={`${id}-upload`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={(event) => handleImageUpload(event, field.name)} />
        </label>
        <p className="admin-help">Optional. PNG, JPEG, WebP or GIF · max 5 MB. Uploading fills in the public image URL; save to publish it.</p>
        {previewUrl && <img className="admin-image-preview" src={previewUrl} alt={`Current ${field.name === 'hero_image_path' ? 'hero' : 'project'} image preview`} />}
      </div>;
    }
    if (field.type === 'icon') {
      const iconPreview = activeTab === 'experience'
        ? draft.icon_path
          ? <TechnologyIcon name={draft.organization} iconPath={draft.icon_path} size={24} />
          : <Icon name="briefcase" size={20} />
        : <TechnologyIcon name={draft.name} iconPath={draft[field.name]} size={24} />;
      return <div className="admin-field admin-skill-icon-field" key={field.name}>
        {fieldHeading(<label htmlFor={id}>{field.label}</label>)}
        <div className="admin-skill-icon-input">
          <input id={id} name={field.name} type="text" maxLength="500" placeholder="/technology-icons/company.svg" value={draft[field.name] ?? ''} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))} />
          <span className="admin-skill-icon-preview">{iconPreview}</span>
        </div>
        <p className="admin-help">{activeTab === 'experience' ? 'Optional SVG URL or site path. Leave blank to use the briefcase icon.' : 'Optional SVG URL or site path. Leave blank to use the matching built-in icon.'}</p>
      </div>;
    }
    return <label className={`admin-field${field.type === 'textarea' ? ' admin-field-wide' : ''}`} htmlFor={id} key={field.name}>
      {fieldHeading(field.label)}
      {field.type === 'textarea' ? (
        <textarea id={id} name={field.name} rows={field.name === 'about' || field.name === 'summary' ? 4 : 3} required={required} value={draft[field.name] ?? ''} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))} />
      ) : field.type === 'select' ? (
        <select id={id} name={field.name} required={required} value={draft[field.name] ?? ''} onChange={(event) => setDraft((current) => ({
          ...current,
          [field.name]: event.target.value,
          ...(field.name === 'category' && event.target.value === 'professional' ? { subgroup: '' } : {}),
        }))}>
          {!field.options.some(([value]) => value === '') && <option value="">Choose {field.label.toLowerCase()}</option>}
          {field.options.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      ) : (
        <input id={id} name={field.name} type={field.type || 'text'} min={field.type === 'number' ? 0 : undefined} placeholder={field.placeholder} required={required} value={draft[field.name] ?? ''} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))} />
      )}
      {field.help && <small className="admin-help admin-field-help">{field.help}</small>}
    </label>;
  }

  const activeTitle = tabs.find((tab) => tab.key === activeTab)?.title || 'Content';
  const currentFields = activeTab === 'profile' ? profileFields : collectionFields[activeTab];

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">Adriaan <span>/</span> Admin</a>
        <div className="admin-top-actions">
          <a href="/"><Icon name="external" size={15} />View portfolio</a>
          {authenticated && <button type="button" className="admin-quiet-button" onClick={signOut} disabled={busy}><Icon name="logOut" size={16} />Sign out</button>}
        </div>
      </header>
      <main className={`admin-main${authenticated ? ' admin-main-authenticated' : ''}`}>
        {checking ? <p className="admin-loading" role="status">Checking admin access…</p> : !authenticated ? (
          <section className="admin-login" aria-labelledby="admin-login-title">
            <p className="admin-eyebrow">PRIVATE AREA / CAPE TOWN</p>
            <h1 id="admin-login-title">Content administration</h1>
            <p>Sign in to update the portfolio profile, work history, projects, and page sections.</p>
            {notice && <p className="admin-notice admin-notice-error" role="alert">{notice.message}</p>}
            <form onSubmit={signIn}>
              <label className="admin-field" htmlFor="admin-password"><span>Admin password</span><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <button className="admin-primary-button" type="submit" disabled={busy}><Icon name="logIn" size={16} />{busy ? 'Signing in…' : 'Sign in'}</button>
            </form>
          </section>
        ) : (
          <div className="admin-workspace">
              <nav className="admin-tabs" aria-label="Content categories">
                <p className="admin-sidebar-label">Manage content</p>
                {tabs.map((tab) => <button key={tab.key} type="button" className={activeTab === tab.key ? 'is-active' : ''} aria-current={activeTab === tab.key ? 'page' : undefined} disabled={busy} onClick={() => selectTab(tab.key)}>
                  <Icon name={tab.icon} size={18} /><span>{tab.title}</span>
                  {tab.key === 'messages' && content.messages.some((message) => message.status === 'new') && <span className="admin-unread-count">{content.messages.filter((message) => message.status === 'new').length}</span>}
                </button>)}
              </nav>
              <div className="admin-content">
                <div className="admin-heading-row">
                  <div><p className="admin-eyebrow">PORTFOLIO CONTROL / CONTENT</p><h1>Manage your site</h1><p>Edit published content and control which sections appear.</p></div>
                  <span className="admin-session-badge">Signed in</span>
                </div>
                {notice && !editorOpen && <p className={`admin-notice admin-notice-${notice.type}`} role="status">{notice.message}</p>}
              <section className="admin-panel" aria-labelledby="admin-panel-title">
                <div className="admin-panel-heading"><div><p className="admin-eyebrow">EDIT / {activeTab.toUpperCase()}</p><h2 id="admin-panel-title">{activeTitle}</h2></div>
                  {collectionFields[activeTab] && <button className="admin-primary-button" type="button" onClick={startNewRecord} disabled={busy || orderDirty[activeTab]}><Icon name="plus" size={17} />Add {activeTitle.toLowerCase().replace(/s$/, '')}</button>}
                </div>
                {activeTab === 'dashboard' && <div className="admin-dashboard">
                  <p className="admin-help">A quick overview of your portfolio content. Choose a section to review or make changes.</p>
                  <div className="admin-stat-grid">
                    {[
                      { label: 'Projects', value: content.projects.length, tab: 'projects', icon: 'layers' },
                      { label: 'Skills', value: content.skills.length, tab: 'skills', icon: 'code' },
                      { label: 'Experience', value: content.experience.length, tab: 'experience', icon: 'briefcase' },
                      { label: 'Unread messages', value: content.messages.filter((message) => message.status === 'new').length, tab: 'messages', icon: 'mail' },
                    ].map((stat) => <button className="admin-stat-card" type="button" key={stat.label} onClick={() => selectTab(stat.tab)}>
                      <span className="admin-stat-icon"><Icon name={stat.icon} size={19} /></span>
                      <span className="admin-stat-value">{stat.value}</span>
                      <span className="admin-stat-label">{stat.label}</span>
                    </button>)}
                  </div>
                  <div className="admin-dashboard-links">
                    <h3>Quick access</h3>
                    {[['profile', 'Profile', 'user'], ['education', 'Education', 'graduationCap'], ['sections', 'Page sections', 'settings']].map(([key, title, icon]) => <button type="button" key={key} onClick={() => selectTab(key)}><Icon name={icon} size={18} /><span>{title}</span><Icon name="arrowUpRight" size={16} /></button>)}
                  </div>
                </div>}
                {activeTab === 'profile' && <>
                  <form className="admin-editor-form" onSubmit={saveProfile}>
                    <p className="admin-help admin-field-wide">Fields marked Required must be completed. Fields marked Optional can be left blank.</p>
                    {profileFields.map((field, index) => <Fragment key={field.name}>
                      {(index === 0 || profileFields[index - 1].group !== field.group) && <div className="admin-editor-title admin-field-wide"><h3>{field.group}</h3></div>}
                      {renderField(field)}
                    </Fragment>)}
                    <div className="admin-form-actions"><button className="admin-primary-button" type="submit" disabled={busy}><Icon name="save" size={16} />{busy ? 'Saving…' : 'Save profile'}</button></div>
                  </form>
                  <section className="admin-asset-card" aria-labelledby="admin-cv-title">
                    <div><p className="admin-eyebrow">PRIVATE STORAGE</p><h3 id="admin-cv-title">Downloadable CV</h3><p className="admin-help">Upload a PDF to replace the current CV in the private documents bucket. Downloads remain available only through a short-lived signed URL.</p></div>
                    <label className="admin-upload-control" htmlFor="admin-cv-upload"><Icon name="upload" size={17} /><span>{busy ? 'Uploading…' : 'Upload CV (PDF)'}</span><input id="admin-cv-upload" type="file" accept="application/pdf,.pdf" disabled={busy} onChange={handleCvUpload} /></label>
                  </section>
                </>}
                {activeTab === 'sections' && <form className="admin-sections-form" onSubmit={saveSections}>
                  <p className="admin-help">Section headings are required. Order and visibility are optional. Drag a section, or use the arrow controls, to reorder it; save to publish your changes.</p>
                  {content.sections.map((section, index) => <div className={`admin-section-row${draggingId === `section:${section.key}` ? ' is-dragging' : ''}`} key={section.key} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const sourceKey = event.dataTransfer.getData('text/plain').replace(/^section:/, ''); reorderSections(sourceKey, section.key); setDraggingId(null); }}>
                    <button className="admin-drag-handle" type="button" draggable="true" disabled={busy} aria-label={`Drag to reorder ${section.key}`} onDragStart={(event) => startDragging(event, `section:${section.key}`)} onDragEnd={() => setDraggingId(null)}><Icon name="gripVertical" size={18} /></button>
                    <label className="admin-field" htmlFor={`section-${section.key}-title`}><span className="admin-field-label-row"><span>{section.key}</span><span className="admin-field-requirement is-required">Required</span></span><input id={`section-${section.key}-title`} value={section.title} maxLength="70" required onChange={(event) => updateSection(section.key, 'title', event.target.value)} /></label>
                    <label className="admin-field admin-order-field" htmlFor={`section-${section.key}-order`}><span className="admin-field-label-row"><span>Order</span><span className="admin-field-requirement">Optional</span></span><input id={`section-${section.key}-order`} type="number" min="0" value={section.sort_order} onChange={(event) => updateSection(section.key, 'sort_order', Number(event.target.value))} /></label>
                    <label className="admin-check" htmlFor={`section-${section.key}-visible`}><input id={`section-${section.key}-visible`} type="checkbox" checked={section.visible} onChange={(event) => updateSection(section.key, 'visible', event.target.checked)} /><span>Visible <span className="admin-field-requirement">Optional</span></span></label>
                    <div className="admin-order-controls"><button className="admin-order-button" type="button" aria-label={`Move ${section.key} up`} disabled={busy || index === 0} onClick={() => reorderSections(section.key, content.sections[index - 1].key)}><Icon name="arrowUp" size={16} /></button><button className="admin-order-button" type="button" aria-label={`Move ${section.key} down`} disabled={busy || index === content.sections.length - 1} onClick={() => reorderSections(section.key, content.sections[index + 1].key)}><Icon name="arrowDown" size={16} /></button></div>
                  </div>)}
                  <div className="admin-form-actions"><button className="admin-primary-button" type="submit" disabled={busy}><Icon name="save" size={16} />{busy ? 'Saving…' : 'Save sections'}</button></div>
                </form>}
                {activeTab === 'messages' && <div className="admin-message-list">
                  <p className="admin-help">Messages submitted through the portfolio contact form. Contact details are visible only in this signed-in admin area.</p>
                  {content.messages.map((message) => <article className={`admin-message-card admin-message-${message.status || 'new'}`} key={message.id}>
                    <div className="admin-message-heading">
                      <div><h3>{message.name}</h3><a href={`mailto:${message.email}`}>{message.email}</a></div>
                      <time dateTime={message.created_at}>{message.created_at ? new Date(message.created_at).toLocaleString() : 'Date unavailable'}</time>
                    </div>
                    <p className="admin-message-body">{message.message}</p>
                    <div className="admin-message-actions">
                      <span className="admin-message-status">{message.status || 'new'}</span>
                      {message.status !== 'read' && message.status !== 'archived' && <button className="admin-quiet-button" type="button" disabled={busy} onClick={() => changeMessageStatus(message, 'read')}><Icon name="check" size={15} />Mark as read</button>}
                      {message.status === 'archived'
                        ? <button className="admin-quiet-button" type="button" disabled={busy} onClick={() => changeMessageStatus(message, 'new')}><Icon name="rotateCcw" size={15} />Restore to inbox</button>
                        : <button className="admin-quiet-button" type="button" disabled={busy} onClick={() => changeMessageStatus(message, 'archived')}><Icon name="archive" size={15} />Archive</button>}
                    </div>
                  </article>)}
                  {!content.messages.length && <p className="admin-empty">No messages yet. New contact form submissions will appear here.</p>}
                </div>}
                {collectionFields[activeTab] && <>
                  {orderDirty[activeTab] && <p className="admin-help" role="status">Save this list order before adding, editing, or deleting items.</p>}
                  <div className="admin-record-list">
                    <p className="admin-help">Drag an item or use the arrows to reorder this list. Save the order to publish it.</p>
                    {(content[activeTab] || []).map((record, index) => {
                      const title = displayName(activeTab, record);
                      const imageUrl = activeTab === 'projects' ? getProjectImageUrl(record.image_path) : null;
                      return <article className={`admin-record${draggingId === String(record.id) ? ' is-dragging' : ''}`} key={record.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderRecords(event.dataTransfer.getData('text/plain'), record.id); setDraggingId(null); }}>
                        <div className="admin-record-position"><span>{String(index + 1).padStart(2, '0')}</span><button className="admin-drag-handle" type="button" draggable="true" disabled={busy} aria-label={`Drag to reorder ${title}`} onDragStart={(event) => startDragging(event, record.id)} onDragEnd={() => setDraggingId(null)}><Icon name="gripVertical" size={17} /></button></div>
                        <div className="admin-record-mark">
                          {imageUrl ? <img className="admin-record-thumbnail" src={imageUrl} alt="" /> : activeTab === 'skills' ? <span><TechnologyIcon name={record.name} iconPath={record.icon_path} size={24} /></span> : <span><Icon name={activeTab === 'experience' ? 'briefcase' : activeTab === 'education' ? 'graduationCap' : 'layers'} size={21} /></span>}
                        </div>
                        <div className="admin-record-copy">
                          <div className="admin-record-title-row"><h3>{title}</h3><span className="admin-record-kind">{recordSummary(activeTab, record)}</span>{record.featured && <span className="admin-record-featured">Featured</span>}</div>
                          <p>{activeTab === 'projects' ? record.summary || 'Project summary not added yet.' : recordSummary(activeTab, record) || 'Portfolio content'}</p>
                          {activeTab === 'projects' && Array.isArray(record.tech) && record.tech.length > 0 && <div className="admin-record-tags">{record.tech.slice(0, 5).map((technology) => <span key={technology}>{technology}</span>)}{record.tech.length > 5 && <span>+{record.tech.length - 5}</span>}</div>}
                        </div>
                        <div className="admin-record-actions">
                          <div className="admin-order-controls"><button className="admin-order-button" type="button" aria-label={`Move ${title} up`} disabled={busy || index === 0} onClick={() => reorderRecords(record.id, content[activeTab][index - 1].id)}><Icon name="arrowUp" size={16} /></button><button className="admin-order-button" type="button" aria-label={`Move ${title} down`} disabled={busy || index === content[activeTab].length - 1} onClick={() => reorderRecords(record.id, content[activeTab][index + 1].id)}><Icon name="arrowDown" size={16} /></button></div>
                          <button className="admin-quiet-button" type="button" onClick={() => editRecord(record)} disabled={busy || orderDirty[activeTab]}><Icon name="pencil" size={15} />Edit</button>
                          <button className="admin-delete-button" type="button" onClick={() => removeRecord(record)} disabled={busy || orderDirty[activeTab]}><Icon name="trash" size={15} />Delete</button>
                        </div>
                      </article>;
                    })}
                    {!content[activeTab]?.length && <p className="admin-empty">No entries yet. Add one to get started.</p>}
                  </div>
                  {orderDirty[activeTab] && <div className="admin-form-actions"><button className="admin-primary-button" type="button" onClick={saveRecordOrder} disabled={busy}><Icon name="save" size={16} />{busy ? 'Saving…' : 'Save order'}</button></div>}
                </>}
              </section>
              </div>
          </div>
        )}
      </main>
      {editorOpen && currentFields && <dialog
        className="admin-editor-dialog"
        ref={editorDialogRef}
        aria-labelledby="admin-editor-dialog-title"
        onCancel={(event) => { event.preventDefault(); if (!busy) closeEditor(); }}
        onClose={closeEditor}
        onClick={(event) => { if (event.target === event.currentTarget && !busy) closeEditor(); }}
      >
        <div className="admin-modal-heading">
          <div>
            <p className="admin-eyebrow">{editingId !== null ? 'EDIT' : 'NEW'} / {activeTab.toUpperCase()}</p>
            <h2 id="admin-editor-dialog-title">{editingId !== null ? `Edit ${activeTitle.toLowerCase().replace(/s$/, '')}` : `Add ${activeTitle.toLowerCase().replace(/s$/, '')}`}</h2>
            <p>{activeTab === 'projects' ? 'Add the details, image, and links that bring this project to life.' : `Update the ${activeTitle.toLowerCase()} details shown on your portfolio.`}</p>
          </div>
          <button className="admin-icon-button" type="button" aria-label="Close editor" onClick={closeEditor} disabled={busy}><Icon name="x" size={19} /></button>
        </div>
        {notice && <p className={`admin-notice admin-notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.message}</p>}
        <form className="admin-editor-form admin-modal-form" onSubmit={saveRecord}>
          <p className="admin-help admin-field-wide">Fields marked Required must be completed. Fields marked Optional can be left blank. {activeTab === 'projects' && 'For the URL slug, enter a short identifier like hvr-maintenance; put the full website address in Live URL.'}</p>
          {currentFields.map((field) => (
            activeTab === 'skills' && field.name === 'subgroup' && draft.category === 'professional'
              ? null
              : renderField(field)
          ))}
          <div className="admin-form-actions admin-modal-actions">
            <button className="admin-quiet-button" type="button" onClick={closeEditor} disabled={busy}><Icon name="x" size={15} />Cancel</button>
            <button className="admin-primary-button" type="submit" disabled={busy || orderDirty[activeTab]}><Icon name="save" size={16} />{busy ? 'Saving…' : editingId !== null ? 'Save changes' : 'Add item'}</button>
          </div>
        </form>
      </dialog>}
    </div>
  );
}