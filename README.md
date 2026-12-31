# Personal portfolio

The public site remains a Vite multi-page static website. Portfolio content is
loaded from Supabase at runtime; Supabase Auth protects the administrator
dashboard, PostgreSQL stores content, and Supabase Storage stores uploaded
images, certificates, and resumes. No server-side credential or service-role
key is included in the browser.

## Architecture

The existing public pages are standalone HTML styled with Tailwind's CDN and
`style.css`, with shared browser behavior in `script.js`. Vite builds the
multi-page site; `src/App.tsx` is an unused empty React shell, and although
Express is a dependency there was no running Express backend. The original
site stored editable portfolio content in a JSON file and published updates
by committing them to GitHub. GitHub Pages is the current static host.

The new CMS keeps that frontend and host while moving editable content,
authentication, and uploads to Supabase. The included Pages workflow builds
the site and requires the Supabase project URL and public anon/publishable key
as repository variables. No custom server is needed.

## One-time Supabase setup (free tier)

1. Create a Supabase project on the free plan. In **Project Settings → API**,
   copy the project URL and the publishable/anon key. Do not use a
   `service_role` or secret key in this website.
2. Open **SQL Editor**, paste and run [`supabase/setup.sql`](./supabase/setup.sql).
   This creates the portfolio tables and policies, provisions the public
   portfolio-assets bucket with a 15 MB size limit, and imports the existing
   profile, projects, certificates, skills, education, and achievements.
   Existing certificate/profile images and the resume continue to use their
   current site paths until replaced in the dashboard.
3. In **Authentication → Settings**, turn off public sign-ups. Add your
   administrator account in **Authentication → Users** and set a strong
   password. Sign-ups are not exposed by the website.
4. In SQL Editor, authorize only that account, replacing the email below:

   ```sql
   insert into public.portfolio_admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict (user_id) do nothing;
   ```

   Confirm exactly one row was added. The dashboard checks this allowlist on
   every visit; database row-level security independently enforces the same
   admin-only write access for content and uploaded files.

Supabase Auth handles password hashing, session tokens, and login throttling.
The site keeps the signed-in session in the current browser tab's
`sessionStorage`; portfolio content itself is stored in PostgreSQL, not browser
storage. Public reads are limited to published entries. Uploaded portfolio
assets are publicly readable by design and can only be changed by an
allowlisted administrator.

## Local development

```sh
npm ci
```

In PowerShell, copy the example environment file with
`Copy-Item .env.example .env`, then set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in `.env`.

Open the URL printed by Vite. The administrator pages are
`/admin/login` and `/admin/dashboard` (trailing-slash URLs also work). If Supabase variables are unset, the
public pages show the existing static portfolio as a development fallback;
dashboard sign-in and database edits stay unavailable until Supabase is
configured.

## GitHub Pages deployment

The included [GitHub Actions workflow](./.github/workflows/deploy.yml) builds
and deploys `dist/` to GitHub Pages. In the repository settings, set **Pages →
Build and deployment → Source** to **GitHub Actions**. Add these repository
Actions variables (Settings → Secrets and variables → Actions → Variables):

- `VITE_SUPABASE_URL`: the Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: the Supabase publishable/anon key. This browser key
  is public by design; row-level security, not key secrecy, protects writes.

Push to `main` (or run the workflow manually) to deploy. This initial code and
configuration deployment is required once. Afterwards, adding or editing
content in `/admin/dashboard/` writes directly to Supabase and appears on the
public site without a code change or redeployment.

For Vercel or another static host, set the same two `VITE_` environment
variables for the production build and deploy the generated `dist/` directory.
No paid services are required for this setup; the free tiers have provider
quotas and may pause inactive projects.

## Dashboard

The dashboard supports profile and website settings, project and skill
management, certificates, education, experience, and achievements. Entries
can be searched, reordered, published or hidden, edited, and deleted. Images
and PDFs are checked for supported file type and size before upload; uploads
are stored in the persistent Supabase Storage bucket. Publishing and deleting
content changes the database immediately.

The contact form opens the visitor's configured email application with the
message filled in; it does not claim to send email through an unconfigured
third-party mail service.

## Checks

```sh
npm run lint
npm run build
```
