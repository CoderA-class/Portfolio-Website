create extension if not exists pgcrypto;

create table if not exists public.profile (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    role_line text not null,
    location text not null,
    email text,
    linkedin_url text not null,
    github_url text not null,
    about text not null,
    hero_kicker text not null default 'Application Development Graduate',
    hero_image_path text not null default '/portrait-cutout.svg',
    availability_text text not null default 'Open to work',
    current_focus text not null default '',
    hero_projects_label text not null default 'View projects',
    hero_contact_label text not null default 'Get in touch',
    technical_skills_title text not null default 'Tech stack',
    professional_skills_title text not null default 'Professional',
    contact_intro text not null default 'For opportunities, questions, or a conversation about a project, send me a message.',
    contact_modal_title text not null default 'Let’s talk.',
    contact_modal_intro text not null default 'Send a note about an opportunity, a question, or a project.',
    contact_form_title text not null default 'Send a message',
    footer_text text not null default 'Made in Cape Town with React, Flask & Supabase',
    updated_at timestamptz not null default now()
);

alter table public.profile add column if not exists email text;
alter table public.profile add column if not exists hero_kicker text not null default 'Application Development Graduate';
alter table public.profile add column if not exists hero_image_path text not null default '/portrait-cutout.svg';
alter table public.profile add column if not exists availability_text text not null default 'Open to work';
alter table public.profile add column if not exists current_focus text not null default '';
alter table public.profile add column if not exists hero_projects_label text not null default 'View projects';
alter table public.profile add column if not exists hero_contact_label text not null default 'Get in touch';
alter table public.profile add column if not exists technical_skills_title text not null default 'Tech stack';
alter table public.profile add column if not exists professional_skills_title text not null default 'Professional';
alter table public.profile add column if not exists contact_intro text not null default 'For opportunities, questions, or a conversation about a project, send me a message.';
alter table public.profile add column if not exists contact_modal_title text not null default 'Let’s talk.';
alter table public.profile add column if not exists contact_modal_intro text not null default 'Send a note about an opportunity, a question, or a project.';
alter table public.profile add column if not exists contact_form_title text not null default 'Send a message';
alter table public.profile add column if not exists footer_text text not null default 'Made in Cape Town with React, Flask & Supabase';

alter table public.profile add column if not exists id uuid default gen_random_uuid();
alter table public.profile add column if not exists name text default '';
alter table public.profile add column if not exists role_line text default '';
alter table public.profile add column if not exists location text default '';
alter table public.profile add column if not exists linkedin_url text default '';
alter table public.profile add column if not exists github_url text default '';
alter table public.profile add column if not exists about text default '';
alter table public.profile add column if not exists updated_at timestamptz default now();

update public.profile set
    id = coalesce(id, gen_random_uuid()),
    name = coalesce(name, ''),
    role_line = coalesce(role_line, ''),
    location = coalesce(location, ''),
    linkedin_url = coalesce(linkedin_url, ''),
    github_url = coalesce(github_url, ''),
    about = coalesce(about, ''),
    hero_kicker = coalesce(hero_kicker, 'Application Development Graduate'),
    hero_image_path = coalesce(hero_image_path, '/portrait-cutout.svg'),
    availability_text = coalesce(availability_text, 'Open to work'),
    current_focus = coalesce(current_focus, ''),
    hero_projects_label = coalesce(hero_projects_label, 'View projects'),
    hero_contact_label = coalesce(hero_contact_label, 'Get in touch'),
    technical_skills_title = coalesce(technical_skills_title, 'Tech stack'),
    professional_skills_title = coalesce(professional_skills_title, 'Professional'),
    contact_intro = coalesce(contact_intro, 'For opportunities, questions, or a conversation about a project, send me a message.'),
    contact_modal_title = coalesce(contact_modal_title, 'Let’s talk.'),
    contact_modal_intro = coalesce(contact_modal_intro, 'Send a note about an opportunity, a question, or a project.'),
    contact_form_title = coalesce(contact_form_title, 'Send a message'),
    footer_text = coalesce(footer_text, 'Made in Cape Town with React, Flask & Supabase'),
    updated_at = coalesce(updated_at, now());

update public.profile set hero_image_path = '/portrait-cutout.svg'
where hero_image_path in ('/hero-banner.svg', '/hero-portrait.png', '/landing-background.svg');

alter table public.profile
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column name set default '', alter column name set not null,
    alter column role_line set default '', alter column role_line set not null,
    alter column location set default '', alter column location set not null,
    alter column linkedin_url set default '', alter column linkedin_url set not null,
    alter column github_url set default '', alter column github_url set not null,
    alter column about set default '', alter column about set not null,
    alter column hero_kicker set default 'Application Development Graduate', alter column hero_kicker set not null,
    alter column hero_image_path set default '/portrait-cutout.svg', alter column hero_image_path set not null,
    alter column availability_text set default 'Open to work', alter column availability_text set not null,
    alter column current_focus set default '', alter column current_focus set not null,
    alter column hero_projects_label set default 'View projects', alter column hero_projects_label set not null,
    alter column hero_contact_label set default 'Get in touch', alter column hero_contact_label set not null,
    alter column technical_skills_title set default 'Tech stack', alter column technical_skills_title set not null,
    alter column professional_skills_title set default 'Professional', alter column professional_skills_title set not null,
    alter column contact_intro set default 'For opportunities, questions, or a conversation about a project, send me a message.', alter column contact_intro set not null,
    alter column contact_modal_title set default 'Let’s talk.', alter column contact_modal_title set not null,
    alter column contact_modal_intro set default 'Send a note about an opportunity, a question, or a project.', alter column contact_modal_intro set not null,
    alter column contact_form_title set default 'Send a message', alter column contact_form_title set not null,
    alter column footer_text set default 'Made in Cape Town with React, Flask & Supabase', alter column footer_text set not null,
    alter column updated_at set default now(), alter column updated_at set not null;
create unique index if not exists profile_id_uidx on public.profile (id);

create table if not exists public.skills (
    id uuid primary key default gen_random_uuid(),
    category text not null check (category in ('technical', 'professional')),
    subgroup text,
    name text not null,
    icon_path text,
    sort_order integer not null default 0,
    unique (category, name)
);

alter table public.skills add column if not exists subgroup text;
alter table public.skills add column if not exists icon_path text;
alter table public.skills add column if not exists id uuid default gen_random_uuid();
alter table public.skills add column if not exists category text default 'technical';
alter table public.skills add column if not exists name text default '';
alter table public.skills add column if not exists sort_order integer default 0;
update public.skills set
    id = coalesce(id, gen_random_uuid()),
    category = lower(btrim(coalesce(category, 'technical'))),
    subgroup = nullif(lower(btrim(subgroup)), ''),
    name = coalesce(name, ''),
    sort_order = coalesce(sort_order, 0);
update public.skills set subgroup = null
where subgroup is not null and subgroup not in ('frontend', 'backend', 'databases', 'frameworks');
alter table public.skills
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column category set default 'technical', alter column category set not null,
    alter column name set default '', alter column name set not null,
    alter column sort_order set default 0, alter column sort_order set not null;
create unique index if not exists skills_id_uidx on public.skills (id);
alter table public.skills drop constraint if exists skills_category_check;
alter table public.skills add constraint skills_category_check
    check (category in ('technical', 'professional')) not valid;
alter table public.skills drop constraint if exists skills_subgroup_check;
alter table public.skills add constraint skills_subgroup_check
    check (subgroup is null or subgroup in ('frontend', 'backend', 'databases', 'frameworks')) not valid;

create table if not exists public.experience (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    organization text not null,
    department text,
    period text not null,
    description text not null,
    badge text,
    node_label text,
    sort_order integer not null default 0,
    unique (title, organization, period)
);

alter table public.experience add column if not exists id uuid default gen_random_uuid();
alter table public.experience add column if not exists title text default '';
alter table public.experience add column if not exists organization text default '';
alter table public.experience add column if not exists icon_path text;
alter table public.experience add column if not exists department text;
alter table public.experience add column if not exists period text default '';
alter table public.experience add column if not exists description text default '';
alter table public.experience add column if not exists badge text;
alter table public.experience add column if not exists node_label text;
alter table public.experience add column if not exists sort_order integer default 0;
update public.experience set
    id = coalesce(id, gen_random_uuid()), title = coalesce(title, ''),
    organization = coalesce(organization, ''), period = coalesce(period, ''),
    description = coalesce(description, ''), sort_order = coalesce(sort_order, 0);
alter table public.experience
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column title set default '', alter column title set not null,
    alter column organization set default '', alter column organization set not null,
    alter column period set default '', alter column period set not null,
    alter column description set default '', alter column description set not null,
    alter column sort_order set default 0, alter column sort_order set not null;
create unique index if not exists experience_id_uidx on public.experience (id);

create table if not exists public.education (
    id uuid primary key default gen_random_uuid(),
    qualification text not null,
    institution text not null,
    period text not null,
    status text,
    sort_order integer not null default 0,
    unique (qualification, institution, period)
);

alter table public.education add column if not exists id uuid default gen_random_uuid();
alter table public.education add column if not exists qualification text default '';
alter table public.education add column if not exists institution text default '';
alter table public.education add column if not exists period text default '';
alter table public.education add column if not exists status text;
alter table public.education add column if not exists sort_order integer default 0;
update public.education set
    id = coalesce(id, gen_random_uuid()), qualification = coalesce(qualification, ''),
    institution = coalesce(institution, ''), period = coalesce(period, ''),
    sort_order = coalesce(sort_order, 0);
alter table public.education
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column qualification set default '', alter column qualification set not null,
    alter column institution set default '', alter column institution set not null,
    alter column period set default '', alter column period set not null,
    alter column sort_order set default 0, alter column sort_order set not null;
create unique index if not exists education_id_uidx on public.education (id);

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    slug text unique not null,
    title text not null,
    type text not null check (type in ('group_project', 'machine_learning')),
    summary text not null,
    problem text not null default '',
    role text not null default '',
    outcome text not null default '',
    tech text[] not null default '{}',
    github_url text,
    live_url text,
    image_path text,
    featured boolean not null default false,
    sort_order integer not null default 0
);

alter table public.projects add column if not exists id uuid default gen_random_uuid();
alter table public.projects add column if not exists slug text default '';
alter table public.projects add column if not exists title text default '';
alter table public.projects add column if not exists type text default 'group_project';
alter table public.projects add column if not exists summary text default '';
alter table public.projects add column if not exists problem text default '';
alter table public.projects add column if not exists role text default '';
alter table public.projects add column if not exists outcome text default '';
alter table public.projects add column if not exists tech text[] default '{}';
alter table public.projects add column if not exists github_url text;
alter table public.projects add column if not exists live_url text;
alter table public.projects add column if not exists image_path text;
alter table public.projects add column if not exists featured boolean default false;
alter table public.projects add column if not exists sort_order integer default 0;
update public.projects set
    id = coalesce(id, gen_random_uuid()),
    slug = coalesce(nullif(btrim(slug), ''), 'project-' || id::text),
    title = coalesce(title, ''),
    type = case lower(replace(btrim(coalesce(type, 'group_project')), ' ', '_'))
        when 'group' then 'group_project'
        when 'group_project' then 'group_project'
        when 'machine_learning' then 'machine_learning'
        else lower(replace(btrim(type), ' ', '_'))
    end,
    summary = coalesce(summary, ''), problem = coalesce(problem, ''),
    role = coalesce(role, ''), outcome = coalesce(outcome, ''),
    tech = coalesce(tech, '{}'), featured = coalesce(featured, false),
    sort_order = coalesce(sort_order, 0);
alter table public.projects
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column slug set default '', alter column slug set not null,
    alter column title set default '', alter column title set not null,
    alter column type set default 'group_project', alter column type set not null,
    alter column summary set default '', alter column summary set not null,
    alter column problem set default '', alter column problem set not null,
    alter column role set default '', alter column role set not null,
    alter column outcome set default '', alter column outcome set not null,
    alter column tech set default '{}', alter column tech set not null,
    alter column featured set default false, alter column featured set not null,
    alter column sort_order set default 0, alter column sort_order set not null;
create unique index if not exists projects_id_uidx on public.projects (id);
create unique index if not exists projects_slug_uidx on public.projects (slug);
alter table public.projects drop constraint if exists projects_type_check;
alter table public.projects add constraint projects_type_check
    check (type in ('group_project', 'machine_learning')) not valid;

create table if not exists public.site_sections (
    key text primary key check (key in ('about', 'skills', 'experience', 'education', 'projects', 'contact')),
    title text not null,
    visible boolean not null default true,
    sort_order integer not null default 0
);

alter table public.site_sections add column if not exists key text;
alter table public.site_sections add column if not exists title text default '';
alter table public.site_sections add column if not exists visible boolean default true;
alter table public.site_sections add column if not exists sort_order integer default 0;
update public.site_sections set
    title = coalesce(nullif(btrim(title), ''), key),
    visible = coalesce(visible, true), sort_order = coalesce(sort_order, 0);
alter table public.site_sections
    alter column title set default '', alter column title set not null,
    alter column visible set default true, alter column visible set not null,
    alter column sort_order set default 0, alter column sort_order set not null;

create table if not exists public.contact_messages (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    email text not null,
    message text not null,
    created_at timestamptz not null default now(),
    ip_hash text not null,
    status text not null default 'new'
);

alter table public.contact_messages add column if not exists id uuid default gen_random_uuid();
alter table public.contact_messages add column if not exists name text default '';
alter table public.contact_messages add column if not exists email text default '';
alter table public.contact_messages add column if not exists message text default '';
alter table public.contact_messages add column if not exists created_at timestamptz default now();
alter table public.contact_messages add column if not exists ip_hash text default '';
alter table public.contact_messages add column if not exists status text default 'new';
update public.contact_messages set
    id = coalesce(id, gen_random_uuid()), name = coalesce(name, ''),
    email = coalesce(email, ''), message = coalesce(message, ''),
    created_at = coalesce(created_at, now()), ip_hash = coalesce(ip_hash, ''),
    status = case when status in ('new', 'read', 'archived') then status else 'new' end;
alter table public.contact_messages
    alter column id set default gen_random_uuid(), alter column id set not null,
    alter column name set default '', alter column name set not null,
    alter column email set default '', alter column email set not null,
    alter column message set default '', alter column message set not null,
    alter column created_at set default now(), alter column created_at set not null,
    alter column ip_hash set default '', alter column ip_hash set not null,
    alter column status set default 'new', alter column status set not null;
create unique index if not exists contact_messages_id_uidx on public.contact_messages (id);
alter table public.contact_messages drop constraint if exists contact_messages_status_check;
alter table public.contact_messages add constraint contact_messages_status_check
    check (status in ('new', 'read', 'archived')) not valid;

alter table public.profile enable row level security;
alter table public.skills enable row level security;
alter table public.experience enable row level security;
alter table public.education enable row level security;
alter table public.projects enable row level security;
alter table public.site_sections enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "Public can read profile" on public.profile;
create policy "Public can read profile" on public.profile for select to anon, authenticated using (true);
drop policy if exists "Public can read skills" on public.skills;
create policy "Public can read skills" on public.skills for select to anon, authenticated using (true);
drop policy if exists "Public can read experience" on public.experience;
create policy "Public can read experience" on public.experience for select to anon, authenticated using (true);
drop policy if exists "Public can read education" on public.education;
create policy "Public can read education" on public.education for select to anon, authenticated using (true);
drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects" on public.projects for select to anon, authenticated using (true);
drop policy if exists "Public can read site sections" on public.site_sections;
create policy "Public can read site sections" on public.site_sections for select to anon, authenticated using (true);

-- No public policies are granted on contact_messages. The backend service-role key bypasses RLS.
revoke all on public.contact_messages from anon, authenticated;
revoke insert, update, delete on public.profile, public.skills, public.experience,
    public.education, public.projects, public.site_sections from anon, authenticated;
grant select on public.profile, public.skills, public.experience, public.education,
    public.projects, public.site_sections to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true), ('documents', 'documents', false)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public can view project images" on storage.objects;
create policy "Public can view project images" on storage.objects
for select to anon, authenticated using (bucket_id = 'project-images');

drop policy if exists "Documents are private to the server" on storage.objects;
create policy "Documents are private to the server" on storage.objects
as restrictive for all to anon, authenticated
using (bucket_id <> 'documents') with check (bucket_id <> 'documents');

-- documents intentionally has no public policy; private CV access uses a short-lived signed URL.