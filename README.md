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
by committing them to GitHub. The existing production site is hosted on Vercel.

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

Install dependencies with `npm ci`. In PowerShell, copy the example
environment file to the repository root with
`Copy-Item .env.example .env.local`, then set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in that root `.env.local` file. Vite does not load
`src/.env.local` by default.

Open the URL printed by Vite. The administrator pages are
`/admin/login` and `/admin/dashboard` (trailing-slash URLs also work). If Supabase variables are unset, the
public pages show the existing static portfolio as a development fallback;
dashboard sign-in and database edits stay unavailable until Supabase is
configured.

## Vercel deployment

The included [`vercel.json`](./vercel.json) builds this existing Vite
multi-page site to `dist/`, redirects slashless admin URLs to their
trailing-slash forms, and rewrites those routes to the existing login and
dashboard HTML entries. It does not add a React SPA fallback that could mask
missing public pages.

In the **existing Vercel project** (do not create a second project), verify
that its Git repository is this repository, its production branch is `main`,
its root directory is the repository root, and its build/output settings are
`npm run build` and `dist`. Add these environment variables to the existing
project for the Production environment (and Preview/Development if needed):

- `VITE_SUPABASE_URL`: the URL shown in Supabase Project Settings → API.
- `VITE_SUPABASE_ANON_KEY`: the public anon/publishable key from the same page.

The anon/publishable key is intended for browser use; never configure a
service-role/secret key as a `VITE_` variable. Save the variables and redeploy
the existing Vercel project so Vite embeds them in the build. Pushes to `main`
will deploy automatically when the existing Git integration is connected.
Do not change the existing production domain.

After deployment, test `/admin/login`, `/admin/login/`,
`/admin/dashboard`, and `/admin/dashboard/` by direct navigation and refresh.
The admin pages use Supabase Auth and the database allowlist; Vercel does not
need a second login system. The public portfolio should remain publicly
accessible; if Vercel Deployment Protection redirects the production domain
to a Vercel sign-in page, review that setting in the existing project's
deployment protection settings. Preview deployments may remain protected.

No paid services are required by this setup; free tiers have provider quotas
and may pause inactive projects.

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
