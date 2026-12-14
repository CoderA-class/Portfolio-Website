insert into public.profile (
    id, name, role_line, location, linkedin_url, github_url, about, hero_kicker,
    hero_image_path, availability_text, current_focus, hero_projects_label, hero_contact_label,
    technical_skills_title, professional_skills_title, contact_intro, contact_modal_title,
    contact_modal_intro, contact_form_title, footer_text
)
values (
    '00000000-0000-0000-0000-000000000001',
    'Adriaan van der Westhuizen',
    'Application Development Graduate | Software Developer',
    'Cape Town, South Africa',
    'https://linkedin.com/in/adriaan-van-der-westhuizen-bb076b33a',
    'https://github.com/CoderA-class',
    'Application Development graduate bridging software engineering and project management. Strong foundation in Python, HTML, CSS, JS and SQL. Disciplined approach to problem solving and collaboration. Passionate about combining technical expertise and project coordination to deliver efficient, user-focused software.',
    'Application Development Graduate', '/portrait-cutout.svg', 'Open to work', '',
    'View projects', 'Get in touch', 'Tech stack', 'Professional',
    'For opportunities, questions, or a conversation about a project, send me a message.',
    'Let’s talk.', 'Send a note about an opportunity, a question, or a project.',
    'Send a message', 'Made in Cape Town with React, Flask & Supabase'
)
on conflict (id) do update set
    name = excluded.name,
    role_line = excluded.role_line,
    location = excluded.location,
    linkedin_url = excluded.linkedin_url,
    github_url = excluded.github_url,
    about = excluded.about,
    hero_kicker = excluded.hero_kicker,
    hero_image_path = excluded.hero_image_path,
    availability_text = excluded.availability_text,
    current_focus = excluded.current_focus,
    hero_projects_label = excluded.hero_projects_label,
    hero_contact_label = excluded.hero_contact_label,
    technical_skills_title = excluded.technical_skills_title,
    professional_skills_title = excluded.professional_skills_title,
    contact_intro = excluded.contact_intro,
    contact_modal_title = excluded.contact_modal_title,
    contact_modal_intro = excluded.contact_modal_intro,
    contact_form_title = excluded.contact_form_title,
    footer_text = excluded.footer_text;

insert into public.skills (category, subgroup, name, sort_order) values
('technical', 'frontend', 'HTML', 1),
('technical', 'frontend', 'CSS', 2),
('technical', 'frontend', 'JavaScript', 3),
('technical', 'backend', 'Java', 1),
('technical', 'backend', 'Python', 2),
('technical', 'databases', 'MS SQL Server', 1),
('technical', 'databases', 'Supabase', 2),
('technical', 'frameworks', 'Python Flask', 1),
('technical', 'frameworks', 'React', 2),
('technical', 'frameworks', 'Spring Boot', 3),
('professional', null, 'Business analysis', 1),
('professional', null, 'Project management', 2),
('professional', null, 'Problem solving', 3),
('professional', null, 'Collaboration', 4)
on conflict (category, name) do update set subgroup = excluded.subgroup, sort_order = excluded.sort_order;

insert into public.experience (title, organization, department, period, description, badge, node_label, sort_order) values
('Vacation Student, Software Developer', 'Rheinmetall Denel Munition (RDM)', 'IT Department', '01 Jul to 27 Nov 2026', 'Completed Work-Integrated Learning as part of my diploma. Contributed to improving business operations. Gained experience in project management and business analysis.', 'Work-Integrated Learning', '01', 1),
('Sales Assistant', 'Volver Antiques and Collectables (business closed)', null, 'Jan to Feb 2024', '', null, '02', 2)
on conflict (title, organization, period) do update set
    department = excluded.department,
    description = excluded.description,
    badge = excluded.badge,
    node_label = excluded.node_label,
    sort_order = excluded.sort_order;

insert into public.education (qualification, institution, period, status, sort_order) values
('Diploma in ICT for Application Development', 'Cape Peninsula University of Technology (CPUT)', '2024 to 2026', 'Completed 2026', 1),
('High School', 'Hugenote High School', '2019 to 2023', null, 2)
on conflict (qualification, institution, period) do update set
    status = excluded.status,
    sort_order = excluded.sort_order;

insert into public.projects (slug, title, type, summary, problem, role, outcome, tech, github_url, live_url, image_path, featured, sort_order) values
('nexus-wholesale-manager', 'Nexus, Wholesale Manager', 'group_project', 'Resource management system for a small wholesaler: products and stock, point-of-sale sales, customers, suppliers, employees (leave and clock in/out), with notifications.', '', '', '', array['Spring Boot', 'MySQL', 'React (Vite)'], null, null, null, true, 1),
('forge-fitness-gym-website', 'Forge Fitness Gym Website', 'group_project', 'Web app for a gym with access levels for the public, registered users, trainers and admins.', '', '', '', array['React', 'Supabase'], null, null, null, true, 2),
('gaussian-mixture-model', 'Gaussian Mixture Model', 'machine_learning', 'Predicts mall customers’ spending scores and segments them into categories.', '', '', '', array['Machine learning', 'Customer segmentation'], null, null, null, false, 3)
on conflict (slug) do update set
    title = excluded.title,
    type = excluded.type,
    summary = excluded.summary,
    problem = excluded.problem,
    role = excluded.role,
    outcome = excluded.outcome,
    tech = excluded.tech,
    github_url = excluded.github_url,
    live_url = excluded.live_url,
    image_path = excluded.image_path,
    featured = excluded.featured,
    sort_order = excluded.sort_order;

insert into public.site_sections (key, title, visible, sort_order) values
('about', 'About', true, 1),
('skills', 'Skills', true, 2),
('experience', 'Experience', true, 3),
('education', 'Education', true, 4),
('projects', 'Selected projects', true, 5),
('contact', 'Get in touch', true, 6)
on conflict (key) do nothing;