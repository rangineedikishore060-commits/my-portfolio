import {
  deleteAdminEntry,
  getAdminEntries,
  requireSupabase,
  saveAdminDocument,
  saveAdminEntry,
  supabase,
  uploadPortfolioFile,
} from "../../portfolio-db.js";

const sections = [
  ["overview", "Overview"],
  ["profile", "Personal information"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["certificates", "Certificates"],
  ["education", "Education"],
  ["experience", "Experience"],
  ["achievements", "Achievements"],
  ["settings", "Website settings"],
];

const schemas = {
  projects: {
    label: "Projects",
    fields: [
      { name: "title", label: "Project title", required: true },
      { name: "subtitle", label: "Subtitle" },
      { name: "category", label: "Category" },
      { name: "role", label: "Your role" },
      { name: "description", label: "Description", type: "textarea", required: true },
      { name: "technologies", label: "Technologies (comma separated)", type: "textarea", list: true },
      { name: "image", label: "Project image URL" },
      { name: "imageFile", label: "Upload project image", type: "file", target: "image", accept: "image/*" },
      { name: "liveUrl", label: "Live website URL", type: "url" },
      { name: "repositoryUrl", label: "GitHub repository URL", type: "url" },
      { name: "downloadUrl", label: "Project download URL", type: "url" },
    ],
  },
  skills: {
    label: "Skills",
    fields: [
      { name: "name", label: "Skill name", required: true },
      { name: "category", label: "Category", required: true },
      { name: "kind", label: "Display style", type: "select", options: [["skill", "Proficiency card"], ["tag", "Competency tag"]] },
      { name: "proficiency", label: "Proficiency level" },
      { name: "level", label: "Proficiency percentage", type: "number", min: 0, max: 100 },
      { name: "description", label: "Description", type: "textarea" },
      { name: "icon", label: "Icon class (Font Awesome)" },
      { name: "iconImage", label: "Skill icon image URL" },
      { name: "iconFile", label: "Upload skill icon", type: "file", target: "iconImage", accept: "image/*" },
    ],
  },
  certificates: {
    label: "Certificates",
    fields: [
      { name: "title", label: "Certificate name", required: true },
      { name: "issuer", label: "Issuing organization", required: true },
      { name: "date", label: "Issue date" },
      { name: "credentialId", label: "Credential ID" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "verifyUrl", label: "Verification URL", type: "url" },
      { name: "image", label: "Certificate image URL" },
      { name: "imageFile", label: "Upload certificate image", type: "file", target: "image", accept: "image/*" },
      { name: "badge", label: "Badge image URL" },
      { name: "badgeFile", label: "Upload badge image", type: "file", target: "badge", accept: "image/*" },
      { name: "documentUrl", label: "Certificate PDF URL", type: "url" },
      { name: "documentFile", label: "Upload certificate PDF", type: "file", target: "documentUrl", accept: "application/pdf,.pdf" },
    ],
  },
  education: {
    label: "Education",
    fields: [
      { name: "school", label: "University or college", required: true },
      { name: "degree", label: "Degree", required: true },
      { name: "specialization", label: "Specialization" },
      { name: "location", label: "Location" },
      { name: "startYear", label: "Start year" },
      { name: "graduationYear", label: "Graduation year" },
      { name: "cgpa", label: "CGPA" },
      { name: "description", label: "Additional details", type: "textarea" },
    ],
  },
  experience: {
    label: "Experience",
    fields: [
      { name: "role", label: "Job title", required: true },
      { name: "company", label: "Company or organization", required: true },
      { name: "employmentType", label: "Employment type" },
      { name: "location", label: "Location" },
      { name: "startDate", label: "Start date" },
      { name: "endDate", label: "End date" },
      { name: "currentlyWorking", label: "Currently working here", type: "checkbox" },
      { name: "description", label: "Responsibilities and achievements", type: "textarea" },
    ],
  },
  achievements: {
    label: "Achievements",
    fields: [
      { name: "title", label: "Title", required: true },
      { name: "subtitle", label: "Achievement or award" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "icon", label: "Icon class (Font Awesome)" },
      { name: "kind", label: "Type", type: "select", options: [["achievement", "Achievement"], ["strength", "Strength"]] },
    ],
  },
};

const settingFields = [
  { name: "siteTitle", label: "Website title", required: true },
  { name: "siteDescription", label: "SEO description", type: "textarea", required: true },
  { name: "heroCta", label: "Hero button label" },
  { name: "interests", label: "Interests (comma separated)", type: "textarea", list: true },
  { name: "languageLines", label: "Languages (one per line: name | level | 0-100)", type: "textarea" },
  { name: "strengthIntro", label: "Strengths introduction", type: "textarea" },
  { name: "strengthAnalytical", label: "Analytical rigor description", type: "textarea" },
  { name: "strengthCorporate", label: "Corporate readiness description", type: "textarea" },
  { name: "leetcodeEasy", label: "LeetCode easy solved", type: "number", min: 0 },
  { name: "leetcodeMedium", label: "LeetCode medium solved", type: "number", min: 0 },
  { name: "leetcodeHard", label: "LeetCode hard solved", type: "number", min: 0 },
  { name: "codechefProblems", label: "CodeChef problems solved", type: "number", min: 0 },
  { name: "codechefStars", label: "CodeChef star rating", type: "number", min: 0 },
  { name: "hackerrankProblems", label: "HackerRank problems solved", type: "number", min: 0 },
  { name: "hackerrankBadges", label: "HackerRank badges earned", type: "number", min: 0 },
  { name: "resumeUrl", label: "Resume PDF URL" },
  { name: "resumeFile", label: "Upload or replace resume PDF", type: "file", target: "resumeUrl", accept: "application/pdf,.pdf" },
  { name: "linkedinUrl", label: "LinkedIn URL", type: "url" },
  { name: "githubUrl", label: "GitHub URL", type: "url" },
  { name: "leetcodeUrl", label: "LeetCode URL", type: "url" },
  { name: "codechefUrl", label: "CodeChef URL", type: "url" },
  { name: "hackerrankUrl", label: "HackerRank URL", type: "url" },
  { name: "otherSocialUrl", label: "Other social profile URL", type: "url" },
  { name: "show_home", label: "Show Home section", type: "checkbox" },
  { name: "show_about", label: "Show About section", type: "checkbox" },
  { name: "show_skills", label: "Show Skills section", type: "checkbox" },
  { name: "show_projects", label: "Show Projects section", type: "checkbox" },
  { name: "show_certifications", label: "Show Certifications section", type: "checkbox" },
  { name: "show_coding_profiles", label: "Show Coding Profiles section", type: "checkbox" },
  { name: "show_achievements", label: "Show Achievements section", type: "checkbox" },
  { name: "show_contact", label: "Show Contact section", type: "checkbox" },
];

const profileFields = [
  { name: "name", label: "Full name", required: true },
  { name: "badge", label: "Profile badge" },
  { name: "headline", label: "Professional title", required: true },
  { name: "location", label: "Location" },
  { name: "introduction", label: "Hero introduction", type: "textarea" },
  { name: "objective", label: "Career objective", type: "textarea" },
  { name: "biography", label: "Biography", type: "textarea" },
  { name: "email", label: "Email address", type: "email", required: true },
  { name: "phone", label: "Phone number" },
  { name: "photo", label: "Profile photo URL" },
  { name: "photoFile", label: "Upload profile photo", type: "file", target: "photo", accept: "image/*" },
];

const form = document.getElementById("editor-form");
const status = document.getElementById("dashboard-status");
const dashboardContent = document.getElementById("dashboard-content");
const listPanel = document.getElementById("record-list").parentElement;
const recordList = document.getElementById("record-list");
const search = document.getElementById("search");
const sidebar = document.getElementById("sidebar");
const cachedEntries = Object.fromEntries(Object.keys(schemas).map((key) => [key, []]));

let activeSection = "overview";
let selectedId = "";
let profile = {};
let settings = {};

function setStatus(message, kind = "") {
  status.textContent = message;
  status.className = kind ? `status ${kind}` : "status";
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function assetUrl(value) {
  try {
    const siteRoot = new URL("../../", window.location.href);
    const url = new URL(value, siteRoot);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function addField(container, definition, value, source = {}) {
  const label = element("label", `field${definition.full ? " full" : ""}`, definition.label);
  const type = definition.type || "text";
  let input;
  if (type === "textarea") {
    input = element("textarea", "control");
    input.rows = 3;
  } else if (type === "select") {
    input = element("select", "control");
    for (const [optionValue, optionLabel] of definition.options) {
      const option = element("option", "", optionLabel);
      option.value = optionValue;
      input.append(option);
    }
  } else {
    input = element("input", "control");
    input.type = type === "file" ? "file" : type;
  }

  input.name = definition.name;
  if (definition.required) input.required = true;
  if (definition.min !== undefined) input.min = String(definition.min);
  if (definition.max !== undefined) input.max = String(definition.max);
  if (type === "checkbox") {
    input.checked = Boolean(value);
    input.className = "";
    label.className = "check-row";
    label.prepend(input);
  } else {
    if (type !== "file") {
      input.value = definition.list && Array.isArray(value) ? value.join(", ") : value ?? "";
      if (type === "number" && !input.value && definition.min !== undefined) input.value = String(definition.min);
    }
    label.append(input);
  }

  if (type === "file") {
    input.accept = definition.accept || "image/*";
    const preview = element("div", "file-preview");
    const currentUrl = source[definition.target] || "";
    if (currentUrl && definition.accept !== "application/pdf,.pdf") {
      const previewUrl = assetUrl(currentUrl);
      if (previewUrl) {
        const image = element("img");
        image.src = previewUrl;
        image.alt = `Current ${definition.label.toLowerCase()}`;
        preview.append(image);
      }
    } else if (currentUrl) {
      preview.append(element("span", "", "Current file attached"));
    }
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      preview.replaceChildren();
      if (!file) return;
      if (file.type.startsWith("image/")) {
        const image = element("img");
        image.src = URL.createObjectURL(file);
        image.alt = "Selected image preview";
        preview.append(image);
      } else {
        preview.textContent = file.name;
      }
    });
    label.append(preview);
  }
  container.append(label);
}

function makeEditor(fields, values, options = {}) {
  form.replaceChildren();
  form.noValidate = false;
  const grid = element("div", "editor-grid");
  fields.forEach((field) => addField(grid, field, values[field.name], values));
  form.append(grid);

  if (options.entry) {
    const flags = element("div", "editor-grid");
    addField(flags, { name: "published", label: "Published on the public portfolio", type: "checkbox" }, values.published ?? true);
    if (activeSection === "projects") {
      addField(flags, { name: "featured", label: "Featured project", type: "checkbox" }, values.featured ?? false);
    }
    addField(flags, { name: "display_order", label: "Display order", type: "number", min: 0 }, values.display_order ?? cachedEntries[activeSection].length + 1);
    form.append(flags);
  }

  const actions = element("div", "editor-actions");
  const save = element("button", "primary-button", "Save changes");
  save.type = "submit";
  actions.append(save);
  if (options.deletable) {
    const remove = element("button", "danger-button", "Delete");
    remove.type = "button";
    remove.addEventListener("click", deleteSelected);
    actions.append(remove);
  }
  const cancel = element("button", "secondary-button", "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => {
    if (activeSection === "profile") makeEditor(profileFields, profile);
    else if (activeSection === "settings") makeEditor(settingFields, settingsView());
    else if (selectedId) selectEntry(selectedId);
    else makeEditor(schemas[activeSection].fields, {});
    setStatus("");
  });
  actions.append(cancel);
  form.append(actions);
}

function settingsView() {
  const visibility = settings.sectionVisibility || {};
  const codingStats = settings.codingStats || {};
  return {
    ...settings,
    languageLines: (settings.languages || [])
      .map((language) => `${language.name} | ${language.level} | ${language.proficiency}`)
      .join("\n"),
    show_home: visibility.home !== false,
    leetcodeEasy: codingStats.leetcode?.easy ?? 52,
    leetcodeMedium: codingStats.leetcode?.medium ?? 31,
    leetcodeHard: codingStats.leetcode?.hard ?? 8,
    codechefProblems: codingStats.codechef?.problemsSolved ?? 74,
    codechefStars: codingStats.codechef?.starRating ?? 2,
    hackerrankProblems: codingStats.hackerrank?.problemsSolved ?? 110,
    hackerrankBadges: codingStats.hackerrank?.badgesEarned ?? 4,
    show_about: visibility.about !== false,
    show_skills: visibility.skills !== false,
    show_projects: visibility.projects !== false,
    show_certifications: visibility.certifications !== false,
    show_coding_profiles: visibility["coding-profiles"] !== false,
    show_achievements: visibility.achievements !== false,
    show_contact: visibility.contact !== false,
  };
}

function setActive(section) {
  activeSection = section;
  selectedId = "";
  document.getElementById("page-title").textContent = sections.find(([id]) => id === section)?.[1] || "Dashboard";
  document.getElementById("add-button").hidden = !schemas[section];
  document.getElementById("add-button").textContent = `+ Add ${schemas[section]?.label.slice(0, -1).toLowerCase() || "new"}`;
  document.getElementById("list-heading").textContent = schemas[section]?.label || "Content";
  document.getElementById("editor-heading").textContent = "Select content";
  search.value = "";
  sidebar.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.section === section);
  });

  if (section === "overview") {
    listPanel.hidden = true;
    form.replaceChildren(element("p", "muted", "Choose a section from the navigation to manage your portfolio."));
    return;
  }
  if (section === "profile") {
    listPanel.hidden = true;
    document.getElementById("editor-heading").textContent = "Personal information";
    makeEditor(profileFields, profile);
    return;
  }
  if (section === "settings") {
    listPanel.hidden = true;
    document.getElementById("editor-heading").textContent = "Website settings and SEO";
    makeEditor(settingFields, settingsView());
    return;
  }

  listPanel.hidden = false;
  document.getElementById("editor-heading").textContent = `Edit ${schemas[section].label.toLowerCase()}`;
  makeEditor(schemas[section].fields, {}, { entry: true });
  renderList();
}

function renderList() {
  recordList.replaceChildren();
  const query = search.value.trim().toLowerCase();
  const records = cachedEntries[activeSection].filter((entry) =>
    JSON.stringify(entry).toLowerCase().includes(query));
  if (!records.length) {
    recordList.append(element("p", "empty-state", query ? "No matching items." : "No items yet. Add the first one."));
    return;
  }
  for (const entry of records) {
    const button = element("button", "record-button");
    button.type = "button";
    button.classList.toggle("active", selectedId === entry.id);
    const title = entry.title || entry.name || entry.school || entry.role || "Untitled";
    button.append(element("span", "", title));
    button.append(element("small", "", entry.published ? "Published" : "Draft"));
    button.addEventListener("click", () => selectEntry(entry.id));
    recordList.append(button);
  }
}

function selectEntry(id) {
  const entry = cachedEntries[activeSection].find((item) => item.id === id);
  if (!entry) return;
  selectedId = id;
  document.getElementById("editor-heading").textContent = entry.title || entry.name || entry.school || entry.role || "Edit item";
  makeEditor(schemas[activeSection].fields, entry, { entry: true, deletable: true });
  renderList();
}

function readFormFields(fields, previous = {}) {
  const values = { ...previous };
  for (const field of fields) {
    if (field.type === "file") continue;
    const input = form.elements.namedItem(field.name);
    if (field.type === "checkbox") values[field.name] = input.checked;
    else if (field.type === "number") values[field.name] = input.value ? Number(input.value) : 0;
    else if (field.list) values[field.name] = input.value.split(",").map((item) => item.trim()).filter(Boolean);
    else values[field.name] = input.value.trim();
  }
  return values;
}

async function uploadSelectedFiles(fields, values) {
  for (const field of fields.filter((item) => item.type === "file")) {
    const file = form.elements.namedItem(field.name).files?.[0];
    if (file) values[field.target] = await uploadPortfolioFile(file, activeSection === "settings" ? "resume" : activeSection);
  }
  return values;
}

async function saveProfile() {
  if (!form.reportValidity()) return;
  const values = await uploadSelectedFiles(profileFields, readFormFields(profileFields, profile));
  profile = await saveAdminDocument("portfolio_profile", values);
}

async function saveSettings() {
  if (!form.reportValidity()) return;
  const values = await uploadSelectedFiles(settingFields, readFormFields(settingFields, settings));
  values.languages = values.languageLines.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name, level, proficiencyText] = line.split("|").map((part) => part.trim());
    const proficiency = Number(proficiencyText);
    if (!name || !level || !Number.isInteger(proficiency) || proficiency < 0 || proficiency > 100) {
      throw new Error(`Invalid language entry "${line}". Use: name | level | 0-100.`);
    }
    return { name, level, proficiency };
  });
  delete values.languageLines;
  values.sectionVisibility = {
    home: values.show_home,
    about: values.show_about,
    skills: values.show_skills,
    projects: values.show_projects,
    certifications: values.show_certifications,
    "coding-profiles": values.show_coding_profiles,
    achievements: values.show_achievements,
    contact: values.show_contact,
  };
  for (const field of settingFields.filter((item) => item.name.startsWith("show_"))) delete values[field.name];
  values.codingStats = {
    leetcode: { easy: values.leetcodeEasy, medium: values.leetcodeMedium, hard: values.leetcodeHard },
    codechef: { problemsSolved: values.codechefProblems, starRating: values.codechefStars },
    hackerrank: { problemsSolved: values.hackerrankProblems, badgesEarned: values.hackerrankBadges },
  };
  for (const field of settingFields.filter((item) => item.name.startsWith("leetcode") || item.name.startsWith("codechef") || item.name.startsWith("hackerrank"))) {
    delete values[field.name];
  }
  settings = await saveAdminDocument("portfolio_settings", values);
}

async function saveEntry() {
  if (!form.reportValidity()) return;
  const existing = cachedEntries[activeSection].find((item) => item.id === selectedId) || {};
  const fields = schemas[activeSection].fields;
  const values = await uploadSelectedFiles(fields, readFormFields(fields, existing));
  values.published = form.elements.namedItem("published").checked;
  values.featured = activeSection === "projects" && form.elements.namedItem("featured").checked;
  values.display_order = Number(form.elements.namedItem("display_order").value) || 0;
  const saved = await saveAdminEntry(activeSection, values);
  selectedId = saved.id;
  await refreshEntries(activeSection);
  setStatus("Changes saved and live on the public portfolio.", "success");
  selectEntry(selectedId);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  setStatus("Saving...");
  try {
    if (activeSection === "profile") {
      await saveProfile();
      makeEditor(profileFields, profile);
      setStatus("Personal information saved.", "success");
    } else if (activeSection === "settings") {
      await saveSettings();
      makeEditor(settingFields, settingsView());
      setStatus("Website settings saved.", "success");
    } else {
      await saveEntry();
    }
    await refreshStats();
  } catch (error) {
    setStatus(`Could not save changes: ${error.message}`);
  } finally {
    if (button.isConnected) button.disabled = false;
  }
});

async function deleteSelected() {
  const entry = cachedEntries[activeSection].find((item) => item.id === selectedId);
  if (!entry || !window.confirm(`Delete "${entry.title || entry.name || entry.school || entry.role || "this item"}"? This cannot be undone.`)) return;
  try {
    await deleteAdminEntry(selectedId);
    selectedId = "";
    await refreshEntries(activeSection);
    makeEditor(schemas[activeSection].fields, {}, { entry: true });
    document.getElementById("editor-heading").textContent = "Add a new item";
    setStatus("Item deleted.", "success");
    await refreshStats();
  } catch (error) {
    setStatus(`Could not delete this item: ${error.message}`);
  }
}

async function refreshEntries(section) {
  cachedEntries[section] = await getAdminEntries(section);
  if (activeSection === section) renderList();
}

async function refreshStats() {
  const counts = Object.fromEntries(Object.entries(cachedEntries).map(([key, entries]) => [key, entries.length]));
  const stats = document.getElementById("stats");
  stats.replaceChildren();
  for (const [label, value] of [
    ["Projects", counts.projects],
    ["Skills", counts.skills],
    ["Certificates", counts.certificates],
    ["Experience", counts.experience],
  ]) {
    const card = element("div", "stat-card");
    card.append(element("span", "", label), element("strong", "", String(value)));
    stats.append(card);
  }
}

async function initialize() {
  if (!supabase) {
    setStatus("Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and rebuild to connect the portfolio database.");
    return;
  }

  try {
    const { data, error } = await requireSupabase().auth.getSession();
    if (error) throw error;
    if (!data.session) {
      window.location.replace("../login/");
      return;
    }
    const { data: isAdmin, error: adminError } = await requireSupabase().rpc("is_portfolio_admin");
    if (adminError) throw adminError;
    if (isAdmin !== true) {
      const { error: signOutError } = await requireSupabase().auth.signOut();
      if (signOutError) throw signOutError;
      window.location.replace("../login/");
      return;
    }

    document.getElementById("welcome").textContent = `Signed in as ${data.session.user.email}`;
    const [profileResult, settingsResult] = await Promise.all([
      requireSupabase().from("portfolio_profile").select("content").eq("id", 1).single(),
      requireSupabase().from("portfolio_settings").select("content").eq("id", 1).single(),
    ]);
    if (profileResult.error) throw profileResult.error;
    if (settingsResult.error) throw settingsResult.error;
    profile = profileResult.data.content;
    settings = settingsResult.data.content;
    await Promise.all(Object.keys(schemas).map(refreshEntries));
    await refreshStats();

    for (const [id, label] of sections) {
      const button = element("button", "nav-button", label);
      button.type = "button";
      button.dataset.section = id;
      button.addEventListener("click", () => {
        setActive(id);
        sidebar.classList.remove("open");
      });
      document.getElementById("sidebar-nav").append(button);
    }

    dashboardContent.hidden = false;
    setActive("overview");
  } catch (error) {
    setStatus(`Could not open the dashboard: ${error.message}`);
  }
}

document.getElementById("add-button").addEventListener("click", () => {
  if (!schemas[activeSection]) return;
  selectedId = "";
  document.getElementById("editor-heading").textContent = `Add ${schemas[activeSection].label.toLowerCase().replace(/s$/, "")}`;
  makeEditor(schemas[activeSection].fields, {}, { entry: true });
  renderList();
});
search.addEventListener("input", renderList);
document.getElementById("menu-button").addEventListener("click", () => sidebar.classList.toggle("open"));
document.getElementById("logout-button").addEventListener("click", async () => {
  const button = document.getElementById("logout-button");
  button.disabled = true;
  const { error } = await requireSupabase().auth.signOut();
  if (error) {
    button.disabled = false;
    setStatus(`Could not sign out: ${error.message}`);
    return;
  }
  window.location.replace("../login/");
});

initialize();
