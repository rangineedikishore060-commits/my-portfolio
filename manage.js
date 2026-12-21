const REPOSITORY = "rangineedikishore060-commits/my-portfolio";
const BRANCH = "main";
const API_ROOT = `https://api.github.com/repos/${REPOSITORY}`;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const pendingUploads = new Map();
let portfolio;
let currentCertificateId = "";
let currentProjectId = "";
let hasChanges = false;
let autoCommitToken = "";
let commitInProgress = false;

const byId = (id) => document.getElementById(id);
const status = byId("editor-status");

function showStatus(message, kind) {
  status.textContent = message;
  status.className = `editor-status ${kind === "error" ? "editor-status-error" : "editor-status-success"}`;
}

function markChanged(message = "Unsaved changes are ready to commit.") {
  hasChanges = true;
  showStatus(message, "success");
  void autoCommitPending();
}

function makeId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function fillForm(form, record) {
  Array.from(form.elements).forEach((input) => {
    if (input.name && input.type !== "file" && record[input.name] !== undefined) {
      input.value = record[input.name];
    }
  });
}

function updateSelect(select, records, selectedId) {
  select.replaceChildren();
  records.forEach((record) => {
    const option = document.createElement("option");
    option.value = record.id;
    option.textContent = record.title;
    select.append(option);
  });
  if (selectedId) select.value = selectedId;
}

function displayCertificate(id) {
  const certificate = portfolio.certificates.find((entry) => entry.id === id);
  if (!certificate) return;
  currentCertificateId = id;
  fillForm(byId("certificate-form"), certificate);
}

function displayProject(id) {
  const project = portfolio.projects.find((entry) => entry.id === id);
  if (!project) return;
  currentProjectId = id;
  fillForm(byId("project-form"), project);
}

function stageImage(form, field, record, recordType) {
  const input = form.elements.namedItem(`${field}File`);
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > MAX_IMAGE_SIZE) throw new Error("Images must be 8 MB or smaller.");

  const key = `${recordType}-${record.id}-${field}`;
  pendingUploads.set(key, file);
  record[field] = `upload://${key}`;
  input.value = "";
}

function validateImageInputs(form, fields) {
  fields.forEach((field) => {
    const input = form.elements.namedItem(`${field}File`);
    const file = input && input.files ? input.files[0] : null;
    if (!file) return;
    if (!file.type.startsWith("image/")) throw new Error("Please choose image files only.");
    if (file.size > MAX_IMAGE_SIZE) throw new Error("Images must be 8 MB or smaller.");
  });
}

function formValues(form, names) {
  const formData = new FormData(form);
  return Object.fromEntries(names.map((name) => [name, String(formData.get(name) || "").trim()]));
}

function saveProfile(event) {
  event.preventDefault();
  const values = formValues(event.currentTarget, [
    "name", "badge", "headline", "introduction", "objective", "location", "email", "phone", "photo",
  ]);
  if (!values.name || !values.headline || !values.email) {
    showStatus("Name, headline, and email are required.", "error");
    return;
  }
  Object.assign(portfolio.profile, values);
  try {
    stageImage(event.currentTarget, "photo", portfolio.profile, "profile");
  } catch (error) {
    showStatus(error.message, "error");
    return;
  }
  markChanged("Profile changes are ready to commit.");
}

function saveCertificate(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = formValues(form, [
    "title", "issuer", "date", "credentialId", "description", "verifyUrl", "image", "badge",
  ]);
  if (!values.title || !values.issuer || !values.date || !values.description) {
    showStatus("Certificate name, issuer, date, and description are required.", "error");
    return;
  }

  const existingIndex = portfolio.certificates.findIndex((entry) => entry.id === currentCertificateId);
  const certificate = existingIndex >= 0
    ? { ...portfolio.certificates[existingIndex], ...values }
    : { id: currentCertificateId || makeId("certificate"), ...values };
  try {
    validateImageInputs(form, ["image", "badge"]);
    stageImage(form, "image", certificate, "certificate");
    stageImage(form, "badge", certificate, "certificate");
  } catch (error) {
    showStatus(error.message, "error");
    return;
  }
  if (!certificate.image) {
    showStatus("Choose a certificate image or enter its URL.", "error");
    return;
  }
  if (existingIndex >= 0) portfolio.certificates[existingIndex] = certificate;
  else portfolio.certificates.push(certificate);

  currentCertificateId = certificate.id;
  updateSelect(byId("certificate-select"), portfolio.certificates, certificate.id);
  fillForm(form, certificate);
  markChanged("Certificate changes are ready to commit.");
}

function saveProject(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = formValues(form, [
    "title", "subtitle", "description", "role", "category", "image", "liveUrl", "repositoryUrl", "downloadUrl",
  ]);
  if (!values.title || !values.description) {
    showStatus("Project name and description are required.", "error");
    return;
  }

  const existingIndex = portfolio.projects.findIndex((entry) => entry.id === currentProjectId);
  const project = existingIndex >= 0
    ? { ...portfolio.projects[existingIndex], ...values }
    : { id: currentProjectId || makeId("project"), ...values };
  try {
    validateImageInputs(form, ["image"]);
    stageImage(form, "image", project, "project");
  } catch (error) {
    showStatus(error.message, "error");
    return;
  }
  if (existingIndex >= 0) portfolio.projects[existingIndex] = project;
  else portfolio.projects.push(project);

  currentProjectId = project.id;
  updateSelect(byId("project-select"), portfolio.projects, project.id);
  fillForm(form, project);
  markChanged("Project changes are ready to commit.");
}

async function githubRequest(path, token, options = {}) {
  const response = await fetch(`${API_ROOT}/${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body.message || `GitHub returned HTTP ${response.status}.`;
    if (response.status === 401 || response.status === 403) {
      throw new Error("GitHub rejected the token. Check that it is active and has Contents read/write permission for this repository.");
    }
    if (response.status === 404) {
      throw new Error("Repository or branch not found. Confirm the token has access to this repository.");
    }
    if (response.status === 422) {
      throw new Error("GitHub could not create the commit, often because the branch changed. Reload this editor and try again.");
    }
    throw new Error(message);
  }
  return body;
}

function fileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.readAsDataURL(file);
  });
}

function extensionFor(file) {
  const extension = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (extension && extension.length <= 5) return extension;
  const mimeType = file.type.toLowerCase();
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/gif") return "gif";
  return "img";
}

async function commitPortfolio(token) {
  if (!hasChanges) throw new Error("There are no changes to commit.");
  const ref = await githubRequest(`git/ref/heads/${BRANCH}`, token);
  const parentSha = ref.object.sha;
  const parent = await githubRequest(`git/commits/${parentSha}`, token);
  const treeItems = [];
  const committedData = structuredClone(portfolio);

  for (const [key, file] of pendingUploads) {
    const blob = await githubRequest("git/blobs", token, {
      method: "POST",
      body: JSON.stringify({ content: await fileAsBase64(file), encoding: "base64" }),
    });
    const imagePath = `assets/uploads/${Date.now()}-${crypto.randomUUID()}.${extensionFor(file)}`;
    treeItems.push({ path: imagePath, mode: "100644", type: "blob", sha: blob.sha });
    replaceUploadReference(committedData, `upload://${key}`, imagePath);
  }

  const contentBlob = await githubRequest("git/blobs", token, {
    method: "POST",
    body: JSON.stringify({ content: `${JSON.stringify(committedData, null, 2)}\n`, encoding: "utf-8" }),
  });
  treeItems.push({ path: "portfolio-data.json", mode: "100644", type: "blob", sha: contentBlob.sha });

  const tree = await githubRequest("git/trees", token, {
    method: "POST",
    body: JSON.stringify({ base_tree: parent.tree.sha, tree: treeItems }),
  });
  const commit = await githubRequest("git/commits", token, {
    method: "POST",
    body: JSON.stringify({
      message: "Update portfolio profile, projects, and certificates",
      tree: tree.sha,
      parents: [parentSha],
    }),
  });
  await githubRequest(`git/refs/heads/${BRANCH}`, token, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });

  portfolio = committedData;
  updateCommittedUploadFields();
  pendingUploads.clear();
  hasChanges = false;
  return commit.html_url;
}

function updateCommittedUploadFields() {
  const profilePhoto = byId("profile-form").elements.namedItem("photo");
  if (profilePhoto.value.startsWith("upload://")) profilePhoto.value = portfolio.profile.photo;

  const certificate = portfolio.certificates.find((entry) => entry.id === currentCertificateId);
  if (certificate) {
    ["image", "badge"].forEach((field) => {
      const input = byId("certificate-form").elements.namedItem(field);
      if (input.value.startsWith("upload://")) input.value = certificate[field];
    });
  }

  const project = portfolio.projects.find((entry) => entry.id === currentProjectId);
  if (project) {
    const imageInput = byId("project-form").elements.namedItem("image");
    if (imageInput.value.startsWith("upload://")) imageInput.value = project.image;
  }
}

function setEditorLocked(locked) {
  document.querySelectorAll("#editor input, #editor textarea, #editor select, #editor button").forEach((control) => {
    control.disabled = locked;
  });
}

function showCommitSuccess(commitUrl) {
  showStatus("Changes committed to GitHub. GitHub Pages will update after deployment finishes.", "success");
  if (!commitUrl) return;
  const link = document.createElement("a");
  link.href = commitUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = " View commit";
  link.className = "commit-link";
  status.append(link);
}

async function autoCommitPending() {
  if (!autoCommitToken || !hasChanges || commitInProgress) return;
  commitInProgress = true;
  setEditorLocked(true);
  showStatus("Auto-committing your saved changes to GitHub…", "success");
  try {
    showCommitSuccess(await commitPortfolio(autoCommitToken));
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    commitInProgress = false;
    setEditorLocked(false);
  }
}

function replaceUploadReference(value, reference, path) {
  if (Array.isArray(value)) {
    value.forEach((entry) => replaceUploadReference(entry, reference, path));
    return;
  }
  if (!value || typeof value !== "object") return;
  Object.keys(value).forEach((key) => {
    if (value[key] === reference) value[key] = path;
    else replaceUploadReference(value[key], reference, path);
  });
}

function startNewCertificate() {
  currentCertificateId = makeId("certificate");
  updateSelect(byId("certificate-select"), portfolio.certificates, "");
  const option = document.createElement("option");
  option.value = currentCertificateId;
  option.textContent = "New certificate";
  option.selected = true;
  byId("certificate-select").append(option);
  byId("certificate-form").reset();
  showStatus("New certificate form ready. Fill it in and save the certificate.", "success");
}

function startNewProject() {
  currentProjectId = makeId("project");
  updateSelect(byId("project-select"), portfolio.projects, "");
  const option = document.createElement("option");
  option.value = currentProjectId;
  option.textContent = "New project";
  option.selected = true;
  byId("project-select").append(option);
  byId("project-form").reset();
  showStatus("New project form ready. Fill it in and save the project.", "success");
}

function deleteSelectedCertificate() {
  if (!currentCertificateId) return;
  if (!portfolio.certificates.some((entry) => entry.id === currentCertificateId)) {
    currentCertificateId = portfolio.certificates[0]?.id || "";
    updateSelect(byId("certificate-select"), portfolio.certificates, currentCertificateId);
    byId("certificate-form").reset();
    if (currentCertificateId) displayCertificate(currentCertificateId);
    return;
  }
  if (!window.confirm("Delete this certificate? The deletion takes effect after you commit.")) return;
  portfolio.certificates = portfolio.certificates.filter((entry) => entry.id !== currentCertificateId);
  pendingUploads.delete(`certificate-${currentCertificateId}-image`);
  pendingUploads.delete(`certificate-${currentCertificateId}-badge`);
  currentCertificateId = portfolio.certificates[0]?.id || "";
  updateSelect(byId("certificate-select"), portfolio.certificates, currentCertificateId);
  byId("certificate-form").reset();
  if (currentCertificateId) displayCertificate(currentCertificateId);
  markChanged("Certificate deleted. Commit to publish the change.");
}

function deleteSelectedProject() {
  if (!currentProjectId) return;
  if (!portfolio.projects.some((entry) => entry.id === currentProjectId)) {
    currentProjectId = portfolio.projects[0]?.id || "";
    updateSelect(byId("project-select"), portfolio.projects, currentProjectId);
    byId("project-form").reset();
    if (currentProjectId) displayProject(currentProjectId);
    return;
  }
  if (!window.confirm("Delete this project? The deletion takes effect after you commit.")) return;
  portfolio.projects = portfolio.projects.filter((entry) => entry.id !== currentProjectId);
  pendingUploads.delete(`project-${currentProjectId}-image`);
  currentProjectId = portfolio.projects[0]?.id || "";
  updateSelect(byId("project-select"), portfolio.projects, currentProjectId);
  byId("project-form").reset();
  if (currentProjectId) displayProject(currentProjectId);
  markChanged("Project deleted. Commit to publish the change.");
}

async function loadEditor() {
  try {
    const response = await fetch("portfolio-data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Could not load portfolio data (HTTP ${response.status}).`);
    portfolio = await response.json();
    if (!portfolio.profile || !Array.isArray(portfolio.projects) || !Array.isArray(portfolio.certificates)) {
      throw new Error("Portfolio data has an invalid format.");
    }

    fillForm(byId("profile-form"), portfolio.profile);
    updateSelect(byId("certificate-select"), portfolio.certificates, portfolio.certificates[0]?.id);
    updateSelect(byId("project-select"), portfolio.projects, portfolio.projects[0]?.id);
    if (portfolio.certificates.length) displayCertificate(portfolio.certificates[0].id);
    if (portfolio.projects.length) displayProject(portfolio.projects[0].id);

    byId("editor-loading").classList.add("hidden");
    byId("editor").classList.remove("hidden");
  } catch (error) {
    byId("editor-loading").textContent = error.message;
    showStatus(error.message, "error");
  }
}

byId("profile-form").addEventListener("submit", saveProfile);
byId("certificate-form").addEventListener("submit", saveCertificate);
byId("project-form").addEventListener("submit", saveProject);
byId("certificate-select").addEventListener("change", (event) => {
  if (!portfolio.certificates.some((entry) => entry.id === event.target.value)) return;
  updateSelect(event.currentTarget, portfolio.certificates, event.target.value);
  displayCertificate(event.target.value);
});
byId("project-select").addEventListener("change", (event) => {
  if (!portfolio.projects.some((entry) => entry.id === event.target.value)) return;
  updateSelect(event.currentTarget, portfolio.projects, event.target.value);
  displayProject(event.target.value);
});
byId("new-certificate").addEventListener("click", startNewCertificate);
byId("new-project").addEventListener("click", startNewProject);
byId("delete-certificate").addEventListener("click", deleteSelectedCertificate);
byId("delete-project").addEventListener("click", deleteSelectedProject);
byId("enable-auto-commit").addEventListener("click", async () => {
  const tokenInput = byId("github-token");
  const button = byId("enable-auto-commit");
  const token = tokenInput.value.trim();
  if (!token) {
    showStatus("Paste your fine-grained GitHub token first.", "error");
    return;
  }
  button.disabled = true;
  button.textContent = "Checking access…";
  let commitPendingAfterEnable = false;
  try {
    await githubRequest(`git/ref/heads/${BRANCH}`, token);
    autoCommitToken = token;
    tokenInput.value = "";
    commitPendingAfterEnable = hasChanges;
    showStatus("Auto-commit is enabled for this tab. Saving profile, certificate, or project changes now creates a GitHub commit.", "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = autoCommitToken ? "Auto-commit enabled" : "Enable auto-commit";
    if (commitPendingAfterEnable) void autoCommitPending();
  }
});
byId("commit-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const tokenInput = byId("github-token");
  const button = byId("commit-button");
  const enteredToken = tokenInput.value.trim();
  const token = enteredToken || autoCommitToken;
  if (!token) {
    showStatus("Enter a GitHub token or enable auto-commit first.", "error");
    return;
  }

  button.disabled = true;
  button.textContent = "Committing…";
  commitInProgress = true;
  setEditorLocked(true);
  try {
    showCommitSuccess(await commitPortfolio(token));
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    if (enteredToken) tokenInput.value = "";
    commitInProgress = false;
    setEditorLocked(false);
    byId("enable-auto-commit").textContent = autoCommitToken ? "Auto-commit enabled" : "Enable auto-commit";
    button.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-2"></i>Commit pending changes';
  }
});

loadEditor();
