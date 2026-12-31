create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_profile (
  id integer primary key default 1 check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_settings (
  id integer primary key default 1 check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_entries (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in (
    'projects', 'skills', 'certificates', 'education', 'experience', 'achievements'
  )),
  content jsonb not null default '{}'::jsonb,
  published boolean not null default true,
  featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_entries_section_order_idx
  on public.portfolio_entries (section, display_order, created_at);

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

alter table public.portfolio_admins enable row level security;
alter table public.portfolio_profile enable row level security;
alter table public.portfolio_settings enable row level security;
alter table public.portfolio_entries enable row level security;

drop policy if exists "Admins can read their own admin record" on public.portfolio_admins;
create policy "Admins can read their own admin record"
  on public.portfolio_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Public can read portfolio profile" on public.portfolio_profile;
create policy "Public can read portfolio profile"
  on public.portfolio_profile for select to anon, authenticated using (true);
drop policy if exists "Admins can manage portfolio profile" on public.portfolio_profile;
create policy "Admins can manage portfolio profile"
  on public.portfolio_profile for all to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));

drop policy if exists "Public can read portfolio settings" on public.portfolio_settings;
create policy "Public can read portfolio settings"
  on public.portfolio_settings for select to anon, authenticated using (true);
drop policy if exists "Admins can manage portfolio settings" on public.portfolio_settings;
create policy "Admins can manage portfolio settings"
  on public.portfolio_settings for all to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));

drop policy if exists "Public can read published portfolio entries" on public.portfolio_entries;
create policy "Public can read published portfolio entries"
  on public.portfolio_entries for select to anon, authenticated
  using (published or (select public.is_portfolio_admin()));
drop policy if exists "Admins can create portfolio entries" on public.portfolio_entries;
create policy "Admins can create portfolio entries"
  on public.portfolio_entries for insert to authenticated
  with check ((select public.is_portfolio_admin()));
drop policy if exists "Admins can update portfolio entries" on public.portfolio_entries;
create policy "Admins can update portfolio entries" on public.portfolio_entries for update to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));
drop policy if exists "Admins can delete portfolio entries" on public.portfolio_entries;
create policy "Admins can delete portfolio entries" on public.portfolio_entries for delete to authenticated
  using ((select public.is_portfolio_admin()));

grant select on public.portfolio_profile, public.portfolio_settings, public.portfolio_entries
  to anon, authenticated;
grant select on public.portfolio_admins to authenticated;
grant insert, update, delete on public.portfolio_profile, public.portfolio_settings,
  public.portfolio_entries to authenticated;

insert into public.portfolio_profile (id, content)
values (1, '{
  "name": "Rangineedi Ratna Kishore",
  "badge": "Computer Science & Data Science Aspirant",
  "headline": "B.Tech CSE — Data Science Student",
  "introduction": "Aspiring Data Science enthusiast with a strong foundation in analytical skills. Eager to solve real-world problems and contribute to innovative solutions.",
  "objective": "Aspiring Data Science enthusiast with a strong foundation in programming and analytical skills. Eager to apply knowledge to solve real-world problems and contribute to innovative solutions at Flipkart while continuously learning and growing.",
  "biography": "Aspiring Data Science enthusiast with a strong foundation in analytical skills. Eager to solve real-world problems and contribute to innovative solutions.",
  "location": "Tadepalligudem, AP, India",
  "email": "rangineedikishore060@gmail.com",
  "phone": "+91 98664 45895",
  "photo": "assets/images/profile-photo.jpg"
}'::jsonb)
on conflict (id) do nothing;

insert into public.portfolio_settings (id, content)
values (1, '{
  "siteTitle": "Rangineedi Ratna Kishore | B.Tech CSE Data Science Portfolio",
  "siteDescription": "Personal portfolio of Rangineedi Ratna Kishore, B.Tech Computer Science and Engineering student specializing in Data Science.",
  "resumeUrl": "resume.pdf",
  "languages": [
    {"name":"English","level":"Fluent","proficiency":85},
    {"name":"Telugu","level":"Native","proficiency":100}
  ],
  "interests": ["Data Science","Artificial Intelligence","Problem Solving","Reading Technical Blogs"],
  "strengthIntro": "Key internal drivers that guide my teamwork, self-discipline, adaptiveness, and technical approach to corporate environments:",
  "strengthAnalytical": "Approaching raw metrics with structural filtering to pinpoint actual drivers of change.",
  "strengthCorporate": "Capable of syncing analytical datasets to provide business managers actionable dashboard reports.",
  "linkedinUrl": "https://linkedin.com/in/ratna-kishore-rangineedi-878484386",
  "githubUrl": "https://github.com/rangineedikishore060-commits",
  "leetcodeUrl": "https://leetcode.com/u/Hq6ZiaORUH/",
  "codechefUrl": "https://www.codechef.com/users/good_pet_06",
  "hackerrankUrl": "https://www.hackerrank.com/profile/rangineedikisho1",
  "sectionVisibility": {
    "home": true, "about": true, "skills": true, "projects": true, "certifications": true,
    "coding-profiles": true, "achievements": true, "contact": true
  },
  "heroCta": "View My Work",
  "codingStats": {
    "leetcode": {"easy": 52, "medium": 31, "hard": 8},
    "codechef": {"problemsSolved": 74, "starRating": 2},
    "hackerrank": {"problemsSolved": 110, "badgesEarned": 4}
  }
}'::jsonb)
on conflict (id) do nothing;

insert into public.portfolio_entries (section, content, published, featured, display_order)
select seed.section, seed.content, true, seed.featured, seed.display_order
from (values
  ('projects', '{
    "title":"WorkConnect","subtitle":"Multilingual job platform",
    "description":"A web platform that connects local skilled workers with employers across India, available in English, Telugu and Hindi.",
    "role":"Full-Stack Developer, Designer and Data Analysis","category":"Capstone Project","image":"",
    "liveUrl":"https://work-connect-9xv3.vercel.app/","repositoryUrl":"","downloadUrl":"",
    "technologies":[]
  }'::jsonb, false, 1),
  ('projects', '{
    "title":"Sales Data Analysis Dashboard","subtitle":"Interactive sales analytics",
    "description":"Designed and built comprehensive interactive pivot tables and pivot charts to dissect multi-dimensional sales data. Identified underlying retail trends, isolated core seasonal spikes, and structured dynamic visualization KPIs across product categories, timespans, and geographies.",
    "role":"","category":"Data Science","image":"","liveUrl":"","repositoryUrl":"",
    "downloadUrl":"","technologies":[]
  }'::jsonb, false, 2),
  ('certificates', '{
    "title":"C Essentials 2","issuer":"Cisco Networking Academy","date":"28 Jun 2026",
    "credentialId":"208e9375-99f6-49bb-9ca7-91ca0b67bb61",
    "description":"Advanced C++ system capabilities. Specialized in object-oriented programming (OOP), standard template library (STL) containers, exception handling systems, template declarations, and memory management structures.",
    "image":"src/assets/images/cisco-c-essentials-2.png",
    "badge":"src/assets/images/c_essentials_2_badge_1783578320224.jpg","verifyUrl":"https://www.netacad.com"
  }'::jsonb, true, 1),
  ('certificates', '{
    "title":"C Essentials 1","issuer":"Cisco Networking Academy","date":"18 Jan 2026",
    "credentialId":"Issued via Aditya University",
    "description":"Foundational C++ development competencies. Covers basic computer science theory, compilation processes, variables, logical control flow, iteration systems, functions, and structured arrays.",
    "image":"src/assets/images/cisco-c-essentials-1.png",
    "badge":"src/assets/images/c_essentials_1_badge_1783578298368.jpg","verifyUrl":"https://www.netacad.com"
  }'::jsonb, true, 2),
  ('certificates', '{
    "title":"Python Essentials 1","issuer":"Cisco NetAcad / Python Institute","date":"13 Jun 2026",
    "credentialId":"eaf65a06-49cc-4476-a3f5-aa42cbab58fe",
    "description":"Python programming fundamentals and engineering patterns. Covers data structures (lists, tuples, dicts), data processing libraries, modules, packages, exception handling, and core algorithmic procedures.",
    "image":"src/assets/images/cisco-python-essentials-1.png",
    "badge":"src/assets/images/python_essentials_badge_1783578345390.jpg","verifyUrl":"https://www.netacad.com"
  }'::jsonb, true, 3),
  ('certificates', '{
    "title":"Office Specialist: Excel 2019","issuer":"Microsoft (Certiport)","date":"29 Nov 2025",
    "credentialId":"FuRW-XM8H",
    "description":"Advanced business intelligence, modeling, and analytical spreadsheets. Demonstrates expert proficiency in data structure management, pivot tables, complex functions (logical operators, multi-criteria nested formulas), dynamic charting, and metric auditing.",
    "image":"src/assets/images/microsoft-excel-specialist.png",
    "badge":"src/assets/images/excel_2019_badge_1783578383568.jpg","verifyUrl":"https://verify.certiport.com"
  }'::jsonb, true, 4),
  ('certificates', '{
    "title":"Power Platform Fundamentals","issuer":"Microsoft (Certiport)","date":"29 Jan 2026",
    "credentialId":"c7Dq-uSSJ",
    "description":"Enterprise-grade cloud business applications and automated workflows (PL-900 framework). Validated skills in Power BI visual dashboards, custom Power Apps UI builds, Power Automate cloud flow pipelines, and Dataverse relational storage.",
    "image":"src/assets/images/microsoft-power-platform-fundamentals.png",
    "badge":"src/assets/images/power_platform_badge_1783578363386.jpg","verifyUrl":"https://verify.certiport.com"
  }'::jsonb, true, 5),
  ('certificates', '{
    "title":"Information Technology Specialist: Python","issuer":"Pearson / Certiport","date":"24 Sep 2026",
    "credentialId":"n4K9-DwWe",
    "description":"Demonstrates Python knowledge and practical programming skills, including core syntax, data types, control flow, functions, and software problem-solving concepts.",
    "image":"src/assets/images/information-technology-python-specialist.png",
    "badge":"","verifyUrl":"https://verify.certiport.com"
  }'::jsonb, true, 6),
  ('certificates', '{
    "title":"Cambridge English Empower B2 Level Course","issuer":"Cambridge University Press & Assessment",
    "date":"Academic Year 2025-2026","credentialId":"Not displayed",
    "description":"Participation and completion of the Cambridge English Empower B2 Level Course, delivered at Aditya University.",
    "image":"src/assets/images/cambridge-b2-participation.png","badge":"",
    "verifyUrl":"https://www.cambridgeenglish.org/"
  }'::jsonb, true, 7),
  ('skills', '{"name":"Python","category":"Programming","proficiency":"Intermediate","level":75,"description":"Extensively used for algorithm design, data structures, scripting, and analytic modules.","icon":"fa-brands fa-python","kind":"skill"}'::jsonb, true, 1),
  ('skills', '{"name":"C Programming","category":"Programming","proficiency":"Proficient","level":80,"description":"Strong foundational base in pointers, data allocation, and optimized procedural coding.","icon":"fa-solid fa-code","kind":"skill"}'::jsonb, true, 2),
  ('skills', '{"name":"SQL (Basic)","category":"Databases","proficiency":"Basic","level":45,"description":"Understanding of relational tables, select operators, joins, and database structure queries.","icon":"fa-solid fa-database","kind":"skill"}'::jsonb, true, 3),
  ('skills', '{"name":"Microsoft Excel","category":"Tools","proficiency":"Advanced","level":85,"description":"Pivot tables, complex formula auditing, multi-criteria lookup (VLOOKUP, XLOOKUP), and visual charts.","icon":"fa-regular fa-file-excel","kind":"skill"}'::jsonb, true, 4),
  ('skills', '{"name":"Power BI","category":"Data Science","proficiency":"Intermediate","level":70,"description":"Building interactive report models, charts, DAX metric styling, and workspace sharing datasets.","icon":"fa-solid fa-chart-pie","kind":"skill"}'::jsonb, true, 5),
  ('skills', '{"name":"IDE Environments","category":"Tools","proficiency":"Proficient","level":80,"description":"VS Code and Jupyter Notebook configurations. Expert debugging, virtual environments, code structures.","icon":"fa-solid fa-terminal","kind":"skill"}'::jsonb, true, 6),
  ('skills', '{"name":"Python Programming","category":"Programming","proficiency":"","level":0,"description":"","icon":"fa-brands fa-python","kind":"tag"}'::jsonb, true, 7),
  ('skills', '{"name":"C Language","category":"Programming","proficiency":"","level":0,"description":"","icon":"fa-solid fa-code","kind":"tag"}'::jsonb, true, 8),
  ('skills', '{"name":"SQL Querying","category":"Databases","proficiency":"","level":0,"description":"","icon":"fa-solid fa-database","kind":"tag"}'::jsonb, true, 9),
  ('skills', '{"name":"Microsoft Excel Data Analysis","category":"Data Science","proficiency":"","level":0,"description":"","icon":"fa-regular fa-file-excel","kind":"tag"}'::jsonb, true, 10),
  ('skills', '{"name":"Power BI Dashboards","category":"Data Science","proficiency":"","level":0,"description":"","icon":"fa-solid fa-chart-pie","kind":"tag"}'::jsonb, true, 11),
  ('skills', '{"name":"VS Code","category":"Tools","proficiency":"","level":0,"description":"","icon":"fa-solid fa-code-branch","kind":"tag"}'::jsonb, true, 12),
  ('skills', '{"name":"Jupyter Notebooks","category":"Tools","proficiency":"","level":0,"description":"","icon":"fa-solid fa-book-open","kind":"tag"}'::jsonb, true, 13),
  ('skills', '{"name":"Analytical Modeling","category":"Data Science","proficiency":"","level":0,"description":"","icon":"fa-solid fa-calculator","kind":"tag"}'::jsonb, true, 14),
  ('skills', '{"name":"Pivot Table Analytics","category":"Data Science","proficiency":"","level":0,"description":"","icon":"fa-solid fa-chart-line","kind":"tag"}'::jsonb, true, 15),
  ('education', '{"school":"Aditya University","degree":"B.Tech in Computer Science and Engineering","specialization":"Data Science","location":"Surampalem, Andhra Pradesh","startYear":"2023","graduationYear":"2029","cgpa":"8.7 / 10","description":"CGPA (1st Semester): 8.7 / 10"}'::jsonb, true, 1),
  ('education', '{"school":"Ongoing Development","degree":"Advanced Analytics & Machine Learning Models","specialization":"","location":"","startYear":"","graduationYear":"","cgpa":"","description":"Expanding skills in predictive data, statistics, and automation algorithms."}'::jsonb, true, 2),
  ('achievements', '{"title":"Milestone Academic Standard","subtitle":"8.7 CGPA in 1st Semester","description":"Secured an outstanding GPA score of 8.7 out of 10 in the first semester at Aditya University, demonstrating strong capability in foundational computing concepts and advanced engineering mathematics.","icon":"fa-solid fa-star","kind":"achievement"}'::jsonb, true, 1),
  ('achievements', '{"title":"Competitive Problem Solving","subtitle":"Earned C Badge in HackerRank","description":"Successfully finished extensive functional testing structures and problem solving domains to earn the official Gold-equivalent C Badge at HackerRank.","icon":"fa-solid fa-award","kind":"achievement"}'::jsonb, true, 2),
  ('achievements', '{"title":"Quick Learner","subtitle":"","description":"","icon":"fa-solid fa-bolt","kind":"strength"}'::jsonb, true, 3),
  ('achievements', '{"title":"Problem Solver","subtitle":"","description":"","icon":"fa-solid fa-puzzle-piece","kind":"strength"}'::jsonb, true, 4),
  ('achievements', '{"title":"Good Communication","subtitle":"","description":"","icon":"fa-regular fa-comments","kind":"strength"}'::jsonb, true, 5),
  ('achievements', '{"title":"Leadership Capability","subtitle":"","description":"","icon":"fa-solid fa-users","kind":"strength"}'::jsonb, true, 6),
  ('achievements', '{"title":"Highly Adaptable","subtitle":"","description":"","icon":"fa-solid fa-shuffle","kind":"strength"}'::jsonb, true, 7)
) as seed(section, content, featured, display_order)
where not exists (select 1 from public.portfolio_entries);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-assets',
  'portfolio-assets',
  true,
  15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read portfolio assets" on storage.objects;
create policy "Public can read portfolio assets"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'portfolio-assets');
drop policy if exists "Admins can upload portfolio assets" on storage.objects;
create policy "Admins can upload portfolio assets"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-assets' and (select public.is_portfolio_admin()));
drop policy if exists "Admins can update portfolio assets" on storage.objects;
create policy "Admins can update portfolio assets"
  on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-assets' and (select public.is_portfolio_admin()))
  with check (bucket_id = 'portfolio-assets' and (select public.is_portfolio_admin()));
drop policy if exists "Admins can delete portfolio assets" on storage.objects;
create policy "Admins can delete portfolio assets"
  on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-assets' and (select public.is_portfolio_admin()));
