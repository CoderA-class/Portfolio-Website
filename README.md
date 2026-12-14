# Adriaan van der Westhuizen — portfolio

A responsive, single-page portfolio with a clean light layout, blue accent, and the supplied portrait cutout over a soft, dark hero background. The React client can render its bundled content when the API is offline; the Flask API serves editable Supabase content, private CV signed URLs, and contact submissions.

## Project layout

```text
frontend/                 React + Vite + Tailwind application
  src/components/         Hero, navigation, public sections, admin editor, contact
  src/data/fallback.json  Content used when the API cannot be reached
  src/styles/             Light design tokens and responsive portfolio/admin styles
backend/                  Flask application factory, API routes, and Supabase service
supabase/                 RLS schema and personal-content seed SQL
app.py                    Local Flask entry point
Dockerfile                Builds the frontend and serves it with Flask
render.yaml               Single-origin Render web service configuration
requirements.txt          Root dependencies for the Vercel Python function
pyproject.toml             Vercel Flask entrypoint and frontend build hook
vercel.json                Vercel project configuration
```

## Run locally

Use Python 3.12+ and Node.js 20+.

### Start the complete site

Build the React site once, then Flask serves the portfolio, `/admin`, and the API from the same address. In PowerShell, from the project root:

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
.\.venv\Scripts\python.exe app.py
```

Edit `backend\.env` with your local settings; the guarded copy above keeps an existing file intact. Open `http://localhost:7899` for the website and `http://localhost:7899/admin` for the admin editor. The API health check is `http://localhost:7899/api/v1/health`. After changing frontend code, run the build command again before refreshing.

## Supabase setup

1. Create a Supabase project and open its SQL Editor.
2. Run `supabase/schema.sql`, then run `supabase/seed.sql` on a fresh project. If you already have a populated project, re-run the schema to apply idempotent migrations for fields used across the profile, skills, experience, education, projects, sections, messages, and storage. Schema migrations preserve existing content; do not rerun the full seed on a live edited site because seed values replace matching content. To add the grouped tech stack without replacing profile or project edits, run only the `insert into public.skills ...` block from `seed.sql`; run the `site_sections` insert at the end only if those defaults are missing.
3. In the backend environment, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is server-only; never add it to `frontend/` or a `VITE_` variable.
4. The schema creates a public `project-images` bucket and a private `documents` bucket. In `/admin` → Profile, upload the hero image; in Projects, upload a project image. PNG, JPEG, WebP, and GIF images up to 5 MB are stored in the public images bucket and served through the Flask API, so the Supabase project URL stays server-side.
5. The CV upload uses `CV_STORAGE_PATH` (default `adriaan-van-der-westhuizen-cv.pdf`) in the private `documents` bucket. You can upload it in `/admin` → Profile or manually in Supabase Storage; `/api/v1/cv` returns a short-lived signed URL.
6. This setup serves the frontend and API from one origin, so `FRONTEND_ORIGINS` can remain empty. Same-origin admin requests are allowed; any separately hosted frontend must be explicitly added to that setting. Set `TRUST_PROXY=true` on Vercel or Render so client IP rate limits work behind their proxies. Set `RATELIMIT_STORAGE_URI` to a shared Redis URL for multi-instance production deployments; the default in-memory limiter is for local development.

Content tables, including `site_sections`, are public read-only under RLS. Admin edits go through authenticated Flask routes using the server-side service role; contact messages have no public RLS policies. SMTP notifications are optional; populate the `SMTP_*`, `CONTACT_NOTIFY_EMAIL`, and `CONTACT_FROM_EMAIL` variables to enable them.

## Admin editor

1. Set a strong, private `ADMIN_PASSWORD` and a long random `FLASK_SECRET_KEY` in `backend/.env` locally, or in Vercel's Environment Variables for Preview and Production. Admin sign-in stays disabled while the password is empty. Never commit either value or put them in frontend variables.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend environment (or Vercel Environment Variables), and apply `supabase/schema.sql` plus `supabase/seed.sql`. Admin edits require this database; the service-role key remains server-only.
3. Open `/admin` on the same host as the portfolio and sign in with `ADMIN_PASSWORD`. The sidebar opens Profile, Skills, Experience, Education, Projects, Messages, and Sections. Profile manages identity, hero copy/image, availability, contact copy, footer text, and CV uploads; Skills lets you add/edit/remove/reorder the skills shown on the portfolio, assign technical skills to Frontend, Backend, Databases, or Frameworks, and manage professional skills. Each skill can use a built-in icon or an optional SVG URL/site path such as `/technology-icons/react-svgrepo-com.svg`. Newly added technical skills require a group; ungrouped legacy entries appear in an `Other` group until assigned. Re-run `supabase/schema.sql` on existing databases to add the `icon_path` field. The other content tabs allow adding, editing, removing, and reordering their records. Use Messages to read, mark as read, or archive contact-form submissions. Add your public email if you want the direct mail link to appear, and add accurate personal-role and outcome text before sharing a project case study.
4. Admin uses an HTTP-only, eight-hour session cookie and CSRF token. On Vercel, keep `ADMIN_COOKIE_SECURE=true` so the cookie is sent only over HTTPS; the single-origin deployment uses `SameSite=Lax`.

## Environment variables

Backend variables are listed in `backend/.env.example`: Flask and admin secrets, optional allowed frontend origins, Supabase URL and service-role key, rate-limit storage, CV bucket/path/TTL, IP-hash secret, and optional SMTP values. `VITE_API_BASE_URL` should remain empty for this single-origin setup. The frontend does not need a Supabase URL or key; project images are served through Flask, and privileged credentials stay server-side.

## Deployment

- **One URL — Vercel:** the Vercel project is connected to `CoderA-class/Portfolio-Website` on GitHub, with the repository root as its project root and `main` as its production branch. Pushing to `main` triggers a production deployment; pull requests and other branches can create preview deployments. Vercel uses `requirements.txt` and `pyproject.toml` to detect the Flask entrypoint and run the Vite build hook; the Flask app serves the built frontend, API, and `/admin` from the same origin.
- `.vercelignore` excludes local environment files from CLI uploads; keep production credentials in Vercel's encrypted Environment Variables only.
- Set `FLASK_SECRET_KEY`, `IP_HASH_SECRET`, `ADMIN_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` as Vercel server-side Environment Variables. For the HTTPS, same-origin deployment, set `TRUST_PROXY=true` and `ADMIN_COOKIE_SECURE=true`, and leave `FRONTEND_ORIGINS` empty. Rotate any credentials that may have been exposed. Apply `supabase/schema.sql` and, on a fresh database only, `supabase/seed.sql`.
- The site can display bundled fallback content without Supabase, but contact submissions, CV downloads, admin sign-in/content editing, and live database content require the server-side Vercel variables and configured Supabase project. Never add the service-role key to frontend environment variables.
- Use the Vercel Production URL for the site and append `/admin` for the editor. Environment-variable changes apply to new deployments, so redeploy after changing them. Check `/api/v1/health`, `/api/v1/profile`, and `/api/v1/projects` after deploying; health should return `200`, and content endpoints should return `200` once the Supabase credentials and schema are valid. If content endpoints return `503`, verify the Supabase project URL/key and that `supabase/schema.sql` has been applied.
- Vercel Functions have a 4.5 MB request-body limit by default, while the admin upload endpoints accept 5 MB files. Keep uploads below about 4 MB or switch to authenticated, signed direct uploads to Supabase Storage for larger files.
- The assigned public URL is `https://adriaan-van-der-westhuizen-portfoli.vercel.app/`; the canonical metadata, robots file, and sitemap use this domain. The existing Render Blueprint and Dockerfile remain available as an alternative deployment.

## How to customise

- **Hero image:** `frontend/public/portrait-cutout.svg` is the supplied 776×1903 portrait cutout, loaded through the `HERO_BANNER` constant in `frontend/src/components/Hero.jsx`. The portrait is enlarged and top-aligned to frame the head and shoulders over the soft dark background. Replace the SVG or update the constant to change it; applying `supabase/schema.sql` migrates the previous default hero paths to this asset.
- **Social preview:** `frontend/public/og-image.png` is a 1200×630 PNG made from the supplied hero image. Update it if you replace the portrait, and set the final site URL in the Open Graph tags, robots file, and sitemap.
- **Portfolio content:** edit rows in Supabase or use `/admin`. Profile copy, hero and project images, skills, experience, education, projects, section visibility/order, contact details, and the private CV are manageable in the admin. `frontend/src/data/fallback.json` mirrors the supplied content for offline use. Project screenshots, verified GitHub/live links, personal role/outcome details, and your public email were not provided; add those before publishing the relevant links or case-study copy.
- **Palette and layout:** adjust the CSS variables in `frontend/src/styles/tokens.css` and the responsive rules in `frontend/src/styles/portfolio.css` and `frontend/src/styles/admin.css`. The current theme is light with one blue accent.

## Privacy and safety

The UI and seed data contain no phone number or referee details. Contact messages are validated, sanitized, rate-limited to five per hour per IP, protected by a honeypot, and stored with a keyed-purpose IP hash. The service-role key stays on the server; the CV remains in private storage and is served only through an expiring signed URL.

If any live Supabase service-role key, admin password, or Flask secret has been shared or committed, assume it is compromised and rotate it immediately. Create a replacement server-only key in Supabase **Project Settings → API Keys**, update `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` and your backend host, verify the app, then revoke the old key. Generate separate values for `ADMIN_PASSWORD` and `FLASK_SECRET_KEY` by running `py -c "import secrets; print(secrets.token_urlsafe(48))"` twice locally; update both backend settings and redeploy. Changing `.gitignore` does not remove a secret from Git history. Never paste credentials into chat or source files.