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
  document.title = document.getElementById("profile-name")
    ? `${profile.name} | B.Tech CSE Data Science Portfolio`
    : document.title.replace(/\s\|\s.+$/, ` | ${profile.name}`);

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
    "profile-full-name": profile.name,
    "profile-location": profile.location,
    "profile-email": profile.email,
    "profile-phone": profile.phone,
  };

  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element && value) element.textContent = value;
  });

  const photo = document.getElementById("profile-photo");
  if (photo && profile.photo) photo.src = profile.photo;

  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.href = `mailto:${profile.email}`;
  });
  document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
    link.href = `tel:${profile.phone.replace(/[^\d+]/g, "")}`;
  });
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

    if (project.image) {
      const image = createElement("img", "w-full max-w-sm max-h-72 object-cover rounded-xl shadow-md");
      image.src = project.image;
      image.alt = `${project.title} project preview`;
      preview.append(image);
    } else {
      const initials = project.title.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
      const placeholder = createElement("div", "w-full max-w-sm min-h-56 rounded-xl bg-gradient-to-br from-electric-600 to-teal-500 flex items-center justify-center text-white text-5xl font-bold shadow-md", initials);
      preview.append(placeholder);
    }

    const details = createElement("div", "lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between");
    const content = createElement("div");
    if (project.category) {
      content.append(createElement("span", "inline-flex px-2.5 py-1 mb-4 bg-electric-500/10 border border-electric-500/15 text-electric-700 dark:text-electric-300 rounded-md text-xs font-semibold uppercase", project.category));
    }
    content.append(createElement("h3", "text-2xl font-heading font-bold text-slate-800 dark:text-white mb-2", project.title));
    if (project.subtitle) content.append(createElement("p", "text-electric-600 dark:text-electric-400 text-sm font-semibold mb-4", project.subtitle));
    content.append(createElement("p", "text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base", project.description));
    if (project.role) {
      const role = createElement("p", "text-sm text-slate-600 dark:text-slate-300 mt-5");
      role.append(createElement("strong", "text-slate-800 dark:text-slate-100", "Role: "), document.createTextNode(project.role));
      content.append(role);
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
    card.dataset.certTitle = certificate.title;
    card.dataset.certIssuer = certificate.issuer;
    card.dataset.certDate = certificate.date;
    card.dataset.certId = certificate.credentialId;
    card.dataset.certDesc = certificate.description;
    card.dataset.certImage = certificate.image;
    card.dataset.certBadge = certificate.badge;
    card.dataset.certVerify = safeUrl(certificate.verifyUrl);

    const imageWrap = createElement("div", "relative aspect-[4/3] rounded-xl overflow-hidden mb-5 border border-slate-200 dark:border-navy-800 bg-slate-50 dark:bg-navy-950/40 flex items-center justify-center");
    const image = createElement("img", "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105");
    image.src = certificate.image;
    image.alt = `${certificate.title} Certificate`;
    image.loading = "lazy";
    imageWrap.append(image);
    if (certificate.badge) {
      const badgeWrap = createElement("div", "absolute bottom-2 right-2 w-12 h-12 rounded-full border border-slate-200/50 dark:border-navy-700/50 bg-white dark:bg-navy-900 p-0.5 shadow-md flex items-center justify-center overflow-hidden");
      const badge = createElement("img", "w-full h-full object-contain rounded-full");
      badge.src = certificate.badge;
      badge.alt = `${certificate.title} badge`;
      badgeWrap.append(badge);
      imageWrap.append(badgeWrap);
    }

    const details = createElement("div");
    details.append(imageWrap);
    details.append(createElement("h3", "text-lg font-heading font-bold text-slate-800 dark:text-white group-hover:text-electric-500 transition-colors leading-snug", certificate.title));
    details.append(createElement("p", "text-sm font-medium text-slate-500 dark:text-slate-400 mt-1", certificate.issuer));
    details.append(createElement("p", "text-xs text-slate-400 dark:text-slate-500 mt-1.5", `Completed: ${certificate.date}`));

    const footer = createElement("div", "mt-6 pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between gap-3");
    footer.append(createElement("span", "text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate", certificate.credentialId ? `ID: ${certificate.credentialId}` : ""));
    footer.append(createElement("span", "text-xs font-bold text-electric-600 dark:text-electric-400 flex items-center gap-1 shrink-0", "Show Certificate"));
    card.append(details, footer);
    grid.append(card);
  });
}

export async function loadAndRenderPortfolio() {
  const response = await fetch("portfolio-data.json", { cache: "no-cache" });
  if (!response.ok) throw new Error(`Could not load portfolio content (${response.status}).`);
  const data = await response.json();
  if (!data.profile || !Array.isArray(data.projects) || !Array.isArray(data.certificates)) {
    throw new Error("Portfolio content has an invalid format.");
  }
  applyProfile(data.profile);
  renderProjects(data.projects);
  renderCertificates(data.certificates);
}
