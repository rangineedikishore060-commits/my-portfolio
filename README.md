# Personal portfolio

## Run locally

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite.

## Manage profile, projects, and certificates

1. Open `manage.html` on the deployed portfolio (or on the local Vite server).
2. Edit the profile, add or update certificates, and add or update projects. Use the delete buttons to remove entries.
3. Paste your token and select **Enable auto-commit** once for that editing session. Each saved profile, certificate, or project change then creates a commit on `main`; GitHub Pages publishes it after deployment finishes. You can also use **Commit pending changes** to commit edits without enabling auto-commit.

The editor uses the GitHub API because GitHub Pages is static hosting. Create a fine-grained personal access token limited to `rangineedikishore060-commits/my-portfolio` with **Contents: Read and write** permission. The token stays in memory only for the open editor tab and is never stored in browser storage or the repository. It is cleared when the page is reloaded or closed. Revoke the token in GitHub settings when it is no longer needed.

The token is not included in the website source. Do not paste it into source files, browser storage, or a public issue. If branch protection prevents direct commits to `main`, the commit will fail and the repository's rules must be adjusted or the editor changed to create a pull request instead.

## Build and check

```sh
npm run lint
npm run build
```
