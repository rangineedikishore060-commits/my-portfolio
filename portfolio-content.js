import { getPublishedPortfolio, supabase } from "./portfolio-db.js";

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function safeUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value, window.location.href);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : "";
  } catch {
    return "";
  }
}

function applyProfile(profile) {
  document.querySelectorAll(".profile-nav-name").forEach((element) => {
    element.textContent = profile.name;
  });
  document.querySelectorAll(".profile-footer-copy").forEach((element) => {
    element.textContent = `© ${new Date().getFullYear()} ${profile.name}. All rights reserved.`;
  });
  document.querySelectorAll(".profile-footer-headline").forEach((element) => {
    element.textContent = profile.headline;
  });

  const name = document.getElementById("profile-name");
  if (name) {
    const parts = profile.name.trim().split(/\s+/);
    const firstName = parts.shift() || "";
    const remainingName = parts.join(" ");
    name.replaceChildren(document.createTextNode(firstName));
    if (remainingName) {
      name.append(document.createElement("br"));
      name.append(createElement("span", "text-electric-600 dark:text-electric-400", remainingName));
    }
  }

  const values = {
    "profile-badge": profile.badge,
    "profile-headline": profile.headline,
    "profile-introduction": profile.introduction,
    "profile-objective": profile.objective,
    "profile-biography": profile.biography,
    "profile-full-name": profile.name,
    "profile-location": profile.location,
    "profile-email": profile.email,
    "profile-phone": profile.phone,
  };
  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element && value !== undefined) element.textContent = value ?? "";
  });

  const email = document.getElementById("profile-email");
  if (email) email.href = `mailto:${profile.email}`;
  const contactEmail = document.getElementById("contact-email");
  if (contactEmail) {
    contactEmail.href = `mailto:${profile.email}`;
    const text = contactEmail.querySelector("strong");
    if (text) text.textContent = profile.email;
  }
  const phone = document.getElementById("profile-phone");
  if (phone) phone.href = `tel:${(profile.phone || "").replace(/[^\d+]/g, "")}`;
  const contactPhone = document.getElementById("contact-phone");
  if (contactPhone) {
    contactPhone.href = `tel:${(profile.phone || "").replace(/[^\d+]/g, "")}`;
    const text = contactPhone.querySelector("strong");
    if (text) text.textContent = profile.phone;
  }
  const contactLocation = document.getElementById("contact-location");
  if (contactLocation) {
    const text = contactLocation.querySelector("strong");
    if (text) text.textContent = profile.location;
  }
  const photo = document.getElementById("profile-photo");
  if (photo) {
    photo.hidden = !profile.photo;
    if (profile.photo) photo.src = safeUrl(profile.photo);
  }
}

const socialNetworks = [
  ["linkedinUrl", "LinkedIn", "fa-brands fa-linkedin-in", "text-blue-600"],
  ["githubUrl", "GitHub", "fa-brands fa-github", "text-slate-800 dark:text-white"],
  ["leetcodeUrl", "LeetCode", "fa-solid fa-code", "text-amber-500"],
  ["codechefUrl", "CodeChef", "fa-solid fa-utensils", "text-amber-700"],
  ["hackerrankUrl", "HackerRank", "fa-brands fa-hackerrank", "text-emerald-500"],
  ["otherSocialUrl", "Other profile", "fa-solid fa-link", "text-electric-500"],
];

function renderSocialLinks(settings, profile) {
  const destinations = [
    ...socialNetworks.map(([key, label, icon, color]) => ({
      url: settings[key],
      label,
      icon,
      color,
    })),
    { url: profile.email ? `mailto:${profile.email}` : "", label: "Email Me", icon: "fa-solid fa-envelope", color: "text-red-500" },
    { url: profile.phone ? `tel:${profile.phone.replace(/[^\d+]/g, "")}` : "", label: "Call Me", icon: "fa-solid fa-phone", color: "text-electric-500" },
  ].filter((item) => safeUrl(item.url));

  for (const container of document.querySelectorAll("[data-social-links]")) {
    container.replaceChildren();
    for (const destination of destinations) {
      const compact = container.dataset.socialLinks === "compact";
      const link = createElement(
        "a",
        compact
          ? `w-full aspect-square bg-slate-50 dark:bg-navy-950 rounded-xl flex items-center justify-center ${destination.color} border border-slate-100 dark:border-navy-900 hover:border-electric-500 hover:scale-110 transition-all shadow-sm`
          : `w-12 h-12 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-full flex items-center justify-center ${destination.color} hover:border-electric-500 shadow-sm hover:scale-110 transition-all`,
      );
      link.href = safeUrl(destination.url);
      link.title = destination.label;
      link.setAttribute("aria-label", destination.label);
      if (/^https?:/i.test(destination.url)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      link.append(createElement("i", `${destination.icon}${compact ? " text-xl" : " text-lg"}`));
      container.append(link);
    }

    const existingProfileLinks = {
      "linkedin.com": settings.linkedinUrl,
      "github.com": settings.githubUrl,
      "leetcode.com": settings.leetcodeUrl,
      "codechef.com": settings.codechefUrl,
      "hackerrank.com": settings.hackerrankUrl,
    };
    for (const link of document.querySelectorAll("a[href]")) {
      const current = link.getAttribute("href");
      const network = Object.keys(existingProfileLinks).find((host) => current.includes(host));
      if (network) {
        const destination = safeUrl(existingProfileLinks[network]);
        link.hidden = !destination;
        if (destination) link.href = destination;
      }
    }
  }
}

function applySettings(settings, profile) {
  const currentPage = document.body.dataset.portfolioSection || "home";
  const heading = document.querySelector("main h1")?.textContent.trim().replace(/\s+/g, " ");
  document.title = currentPage === "home"
    ? settings.siteTitle || document.title
    : `${heading || "Portfolio"} | ${profile.name}`;

  let description = document.querySelector('meta[name="description"]');
  if (!description) {
    description = document.createElement("meta");
    description.name = "description";
    document.head.append(description);
  }
  description.content = settings.siteDescription || "";

  const languageList = document.getElementById("languages-list");
  if (languageList && Array.isArray(settings.languages)) {
    languageList.replaceChildren();
    settings.languages.forEach((language, index) => {
      const item = createElement("div");
      const heading = createElement("div", "flex justify-between text-sm font-medium mb-1");
      heading.append(
        createElement("span", "", language.name),
        createElement("span", "text-slate-400 dark:text-slate-500 text-xs", language.level),
      );
      const bar = createElement("div", "w-full h-2 bg-slate-100 dark:bg-navy-800 rounded-full overflow-hidden");
      const fill = createElement("div", index === 0
        ? "h-full bg-electric-600 rounded-full"
        : "h-full bg-slate-400 dark:bg-slate-500 rounded-full");
      fill.style.width = `${Math.max(0, Math.min(100, Number(language.proficiency) || 0))}%`;
      bar.append(fill);
      item.append(heading, bar);
      languageList.append(item);
    });
  }

  const interestsList = document.getElementById("interests-list");
  if (interestsList && Array.isArray(settings.interests)) {
    interestsList.replaceChildren();
    settings.interests.forEach((interest) => interestsList.append(
      createElement("span", "px-3 py-1.5 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-lg hover:bg-electric-500/10 hover:text-electric-500 transition-colors cursor-default", interest),
    ));
  }
  for (const [id, key] of [
    ["strength-intro", "strengthIntro"],
    ["strength-analytical", "strengthAnalytical"],
    ["strength-corporate", "strengthCorporate"],
  ]) {
    const element = document.getElementById(id);
    if (element && settings[key] !== undefined) element.textContent = settings[key];
  }

  const visibility = settings.sectionVisibility || {};
  const pageVisible = visibility[currentPage] !== false;
  const main = document.querySelector("main");
  if (main && !pageVisible) {
    main.replaceChildren(createElement("p", "mx-auto max-w-2xl px-4 py-16 text-center text-slate-500", "This section is currently unavailable."));
  }
  const routes = {
    "index.html": "home",
    "about.html": "about",
    "skills.html": "skills",
    "projects.html": "projects",
    "certifications.html": "certifications",
    "coding-profiles.html": "coding-profiles",
    "achievements.html": "achievements",
    "contact.html": "contact",
  };
  for (const link of document.querySelectorAll("a[href]")) {
    const section = routes[link.getAttribute("href")];
    if (section) link.hidden = visibility[section] === false;
  }

  const resumeUrl = safeUrl(settings.resumeUrl);
  document.querySelectorAll("[data-resume-link]").forEach((link) => {
    if (resumeUrl) {
      if (/^https?:/i.test(resumeUrl)) {
        const downloadUrl = new URL(resumeUrl, window.location.href);
        if (downloadUrl.pathname.includes("/storage/v1/object/public/portfolio-assets/")) {
          downloadUrl.searchParams.set("download", "resume.pdf");
        }
        link.href = downloadUrl.href;
        link.removeAttribute("download");
      } else {
        link.href = resumeUrl;
        link.setAttribute("download", "");
      }
    } else {
      link.hidden = true;
    }
  });
  document.querySelectorAll("[data-resume-view]").forEach((link) => {
    if (resumeUrl) link.href = resumeUrl;
    else link.hidden = true;
  });
  const cta = document.querySelector("[data-hero-cta] span");
  if (cta && settings.heroCta) cta.textContent = settings.heroCta;
  renderSocialLinks(settings, profile);
}

function renderProjects(projects) {
  const grid = document.getElementById("projects-grid");
  if (!grid) return;
  grid.replaceChildren();
  if (!projects.length) {
    grid.append(createElement("p", "text-center text-slate-500 dark:text-slate-400", "Projects will be added soon."));
    return;
  }

  projects.forEach((project) => {
    const card = createElement("article", "bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 reveal reveal-visible");
    const layout = createElement("div", "grid grid-cols-1 lg:grid-cols-12");
    const preview = createElement("div", "lg:col-span-5 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-navy-950 dark:to-navy-900 p-6 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-navy-800");
    const projectImage = safeUrl(project.image);
    if (projectImage) {
      const image = createElement("img", "w-full max-w-sm max-h-72 object-cover rounded-xl shadow-md");
      image.src = projectImage;
      image.alt = `${project.title} project preview`;
      image.loading = "lazy";
      preview.append(image);
    } else {
      const initials = project.title.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
      preview.append(createElement("div", "w-full max-w-sm min-h-56 rounded-xl bg-gradient-to-br from-electric-600 to-teal-500 flex items-center justify-center text-white text-5xl font-bold shadow-md", initials));
    }

    const details = createElement("div", "lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between");
    const content = createElement("div");
    if (project.category) content.append(createElement("span", "inline-flex px-2.5 py-1 mb-4 bg-electric-500/10 border border-electric-500/15 text-electric-700 dark:text-electric-300 rounded-md text-xs font-semibold uppercase", project.category));
    if (project.featured) content.append(createElement("span", "inline-flex px-2.5 py-1 mb-4 ml-2 bg-amber-500/10 border border-amber-500/15 text-amber-700 dark:text-amber-300 rounded-md text-xs font-semibold uppercase", "Featured"));
    content.append(createElement("h3", "text-2xl font-heading font-bold text-slate-800 dark:text-white mb-2", project.title));
    if (project.subtitle) content.append(createElement("p", "text-electric-600 dark:text-electric-400 text-sm font-semibold mb-4", project.subtitle));
    content.append(createElement("p", "text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base", project.description));
    if (project.role) {
      const role = createElement("p", "text-sm text-slate-600 dark:text-slate-300 mt-5");
      role.append(createElement("strong", "text-slate-800 dark:text-slate-100", "Role: "), document.createTextNode(project.role));
      content.append(role);
    }
    if (Array.isArray(project.technologies) && project.technologies.length) {
      const tags = createElement("div", "flex flex-wrap gap-2 mt-4");
      project.technologies.forEach((technology) => tags.append(createElement("span", "rounded-md bg-electric-500/10 px-2.5 py-1 text-xs font-medium text-electric-700 dark:text-electric-300", technology)));
      content.append(tags);
    }

    const actions = createElement("div", "flex flex-col sm:flex-row flex-wrap gap-3 pt-5 mt-5 border-t border-slate-100 dark:border-navy-800");
    [
      [project.liveUrl, "Live Demo", "fa-solid fa-arrow-up-right-from-square"],
      [project.repositoryUrl, "Source Code", "fa-brands fa-github"],
      [project.downloadUrl, "Download Project", "fa-solid fa-file-arrow-down"],
    ].forEach(([url, label, icon]) => {
      const href = safeUrl(url);
      if (!href) return;
      const link = createElement("a", "px-5 py-3 bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-navy-700 text-sm font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-navy-700 transition-all flex items-center justify-center gap-2");
      link.href = href;
      link.append(createElement("i", icon), document.createTextNode(label));
      if (/^https?:/i.test(href)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      if (url === project.downloadUrl) link.download = "";
      actions.append(link);
    });

    details.append(content);
    if (actions.childElementCount) details.append(actions);
    layout.append(preview, details);
    card.append(layout);
    grid.append(card);
  });
}

function renderCertificates(certificates) {
  const grid = document.getElementById("certificates-grid");
  if (!grid) return;
  grid.replaceChildren();
  if (!certificates.length) {
    grid.append(createElement("p", "text-center text-slate-500 dark:text-slate-400", "Certificates will be added soon."));
    return;
  }

  certificates.forEach((certificate) => {
    const card = createElement("article", "cert-card cursor-pointer bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group reveal reveal-visible");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View ${certificate.title} certificate`);
    for (const [key, value] of Object.entries({
      certTitle: certificate.title,
      certIssuer: certificate.issuer,
      certDate: certificate.date,
      certId: certificate.credentialId,
      certDesc: certificate.description,
      certImage: certificate.image,
      certBadge: certificate.badge,
      certVerify: safeUrl(certificate.verifyUrl),
      certDocument: safeUrl(certificate.documentUrl),
    })) card.dataset[key] = value || "";

    const imageWrap = createElement("div", "relative aspect-[4/3] rounded-xl overflow-hidden mb-5 border border-slate-200 dark:border-navy-800 bg-slate-50 dark:bg-navy-950/40 flex items-center justify-center");
    if (safeUrl(certificate.image)) {
      const image = createElement("img", "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105");
      image.src = safeUrl(certificate.image);
      image.alt = `${certificate.title} Certificate`;
      image.loading = "lazy";
      imageWrap.append(image);
    } else {
      imageWrap.append(createElement("span", "text-5xl text-electric-500", "PDF"));
    }
    if (safeUrl(certificate.badge)) {
      const badgeWrap = createElement("div", "absolute bottom-2 right-2 w-12 h-12 rounded-full border border-slate-200/50 dark:border-navy-700/50 bg-white dark:bg-navy-900 p-0.5 shadow-md flex items-center justify-center overflow-hidden");
      const badge = createElement("img", "w-full h-full object-contain rounded-full");
      badge.src = safeUrl(certificate.badge);
      badge.alt = `${certificate.title} badge`;
      badgeWrap.append(badge);
      imageWrap.append(badgeWrap);
    }

    const details = createElement("div");
    details.append(imageWrap);
    details.append(createElement("h3", "text-lg font-heading font-bold text-slate-800 dark:text-white group-hover:text-electric-500 transition-colors leading-snug", certificate.title));
    details.append(createElement("p", "text-sm font-medium text-slate-500 dark:text-slate-400 mt-1", certificate.issuer));
    if (certificate.date) details.append(createElement("p", "text-xs text-slate-400 dark:text-slate-500 mt-1.5", `Completed: ${certificate.date}`));

    const footer = createElement("div", "mt-6 pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between gap-3");
    footer.append(createElement("span", "text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate", certificate.credentialId ? `ID: ${certificate.credentialId}` : ""));
    footer.append(createElement("span", "text-xs font-bold text-electric-600 dark:text-electric-400 flex items-center gap-1 shrink-0", "Show Certificate"));
    if (safeUrl(certificate.documentUrl)) {
      const documentLink = createElement("a", "mt-3 text-sm font-semibold text-electric-600 dark:text-electric-400 hover:underline", "Open certificate document");
      documentLink.href = safeUrl(certificate.documentUrl);
      documentLink.target = "_blank";
      documentLink.rel = "noopener noreferrer";
      documentLink.addEventListener("click", (event) => event.stopPropagation());
      card.append(details, documentLink, footer);
    } else {
      card.append(details, footer);
    }
    grid.append(card);
  });
}

function renderSkills(skills) {
  const grid = document.getElementById("skills-content");
  const tags = document.getElementById("skill-tags");
  if (!grid || !tags) return;
  const proficiencies = skills.filter((skill) => skill.kind !== "tag");
  const groups = new Map();
  for (const skill of proficiencies) {
    const entries = groups.get(skill.category) || [];
    entries.push(skill);
    groups.set(skill.category, entries);
  }
  grid.replaceChildren();
  if (!groups.size) grid.append(createElement("p", "text-center text-slate-500", "Skills will be added soon."));
  for (const [category, entries] of groups) {
    const card = createElement("section", "bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 sm:p-8 shadow-sm reveal reveal-visible space-y-6");
    card.append(createElement("h2", "text-2xl font-heading font-semibold text-slate-800 dark:text-slate-100 pb-3 border-b border-slate-100 dark:border-navy-800/80", category));
    const list = createElement("div", "space-y-6 pt-2");
    for (const skill of entries) {
      const row = createElement("div");
      const heading = createElement("div", "flex justify-between items-center gap-3 mb-2");
      const name = createElement("div", "flex items-center gap-2.5");
      if (safeUrl(skill.iconImage)) {
        const iconImage = createElement("img", "w-6 h-6 object-contain");
        iconImage.src = safeUrl(skill.iconImage);
        iconImage.alt = "";
        name.append(iconImage);
      } else if (skill.icon) {
        name.append(createElement("i", `${skill.icon} text-xl text-electric-500`));
      }
      name.append(createElement("span", "font-semibold text-slate-700 dark:text-slate-200", skill.name));
      heading.append(name, createElement("span", "text-sm font-mono font-medium text-electric-500 dark:text-electric-400", skill.proficiency));
      row.append(heading);
      const bar = createElement("div", "w-full h-3 bg-slate-100 dark:bg-navy-800 rounded-full overflow-hidden");
      const level = createElement("div", "h-full bg-electric-600 rounded-full transition-all duration-1000 ease-out");
      level.style.width = `${Math.max(0, Math.min(100, Number(skill.level) || 0))}%`;
      bar.append(level);
      row.append(bar);
      if (skill.description) row.append(createElement("p", "text-xs text-slate-400 dark:text-slate-500 mt-1.5", skill.description));
      list.append(row);
    }
    card.append(list);
    grid.append(card);
  }

  tags.replaceChildren();
  for (const skill of skills.filter((item) => item.kind === "tag")) {
    const tag = createElement("span", "skill-tag px-4 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 font-medium rounded-lg text-sm flex items-center gap-2 cursor-default");
    if (skill.icon) tag.append(createElement("i", skill.icon));
    tag.append(document.createTextNode(skill.name));
    tags.append(tag);
  }
}

function renderEducation(education, experience) {
  const list = document.getElementById("education-list");
  if (list) {
    list.replaceChildren();
    for (const item of education) {
      const card = createElement("div", "timeline-item relative");
      const years = [item.startYear, item.graduationYear].filter(Boolean).join(" - ");
      if (years) card.append(createElement("span", "inline-block px-2.5 py-1 bg-electric-100 dark:bg-navy-800 text-electric-600 dark:text-electric-300 text-xs font-semibold rounded-md mb-2", years));
      const degree = `${item.degree || ""}${item.specialization ? ` (${item.specialization})` : ""}`.trim();
      card.append(createElement("h3", "text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight", degree));
      card.append(createElement("p", "text-sm font-medium text-slate-500 dark:text-slate-400 mt-1", [item.school, item.location].filter(Boolean).join(", ")));
      if (item.cgpa) card.append(createElement("p", "mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400", `CGPA: ${item.cgpa}`));
      if (item.description && !item.cgpa) card.append(createElement("p", "mt-2 text-xs text-slate-500 dark:text-slate-400", item.description));
      list.append(card);
    }
    if (!education.length) list.append(createElement("p", "text-sm text-slate-500", "Education details will be added soon."));
  }

  const panel = document.getElementById("experience-panel");
  if (!panel) return;
  panel.hidden = !experience.length;
  const experienceList = document.getElementById("experience-list");
  experienceList.replaceChildren();
  for (const item of experience) {
    const card = createElement("article", "timeline-item relative");
    const dates = [item.startDate, item.currentlyWorking ? "Present" : item.endDate].filter(Boolean).join(" - ");
    if (dates) card.append(createElement("span", "inline-block px-2.5 py-1 bg-electric-100 dark:bg-navy-800 text-electric-600 dark:text-electric-300 text-xs font-semibold rounded-md mb-2", dates));
    card.append(createElement("h3", "font-bold text-slate-800 dark:text-slate-100", item.role));
    card.append(createElement("p", "text-sm text-slate-500 dark:text-slate-400", [item.company, item.location].filter(Boolean).join(", ")));
    if (item.description) card.append(createElement("p", "mt-2 text-sm text-slate-500 dark:text-slate-400", item.description));
    experienceList.append(card);
  }
}

function renderAchievements(achievements) {
  const list = document.getElementById("achievement-items");
  const strengths = document.getElementById("strength-items");
  if (!list || !strengths) return;
  list.replaceChildren();
  strengths.replaceChildren();
  for (const achievement of achievements) {
    if (achievement.kind === "strength") {
      const tag = createElement("span", "skill-tag px-4 py-2 bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold rounded-lg text-sm flex items-center gap-2 cursor-default");
      if (achievement.icon) tag.append(createElement("i", achievement.icon));
      tag.append(document.createTextNode(achievement.title));
      strengths.append(tag);
      continue;
    }
    const card = createElement("article", "bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm flex items-start gap-4 hover-lift");
    card.append(createElement("div", "w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 flex-shrink-0 border border-amber-500/15", achievement.icon ? "" : "★"));
    if (achievement.icon) card.firstChild.append(createElement("i", `${achievement.icon} text-xl`));
    const text = createElement("div");
    text.append(createElement("h3", "text-lg font-heading font-bold text-slate-850 dark:text-white", achievement.title));
    if (achievement.subtitle) text.append(createElement("p", "text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5", achievement.subtitle));
    if (achievement.description) text.append(createElement("p", "text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed", achievement.description));
    card.append(text);
    list.append(card);
  }
  if (!list.childElementCount) list.append(createElement("p", "text-sm text-slate-500", "Achievements will be added soon."));
}

export async function loadAndRenderPortfolio() {
  let data;
  if (supabase) {
    data = await getPublishedPortfolio();
  } else {
    const response = await fetch("portfolio-data.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Could not load portfolio content (${response.status}).`);
    data = await response.json();
  }
  if (!data.profile || !Array.isArray(data.projects) || !Array.isArray(data.certificates)) {
    throw new Error("Portfolio content has an invalid format.");
  }
  applyProfile(data.profile);
  if (data.settings) applySettings(data.settings, data.profile);
  renderProjects(data.projects);
  renderCertificates(data.certificates);
  if (supabase) {
    renderSkills(data.skills);
    renderEducation(data.education, data.experience);
    renderAchievements(data.achievements);
  }
  return data;
}
