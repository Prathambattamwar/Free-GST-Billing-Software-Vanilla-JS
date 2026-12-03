# Startup deployment check — build 1.12.21

This build uses native browser ES modules. GitHub Pages must publish the **contents** of this folder at the configured Pages source root. The repository root must contain `index.html`, `boot-guard.js`, `sw.js`, `sw-reload.js`, `manifest.webmanifest`, and the `src/` and `icons/` directories. Do not upload the ZIP itself or place its contents inside an extra nested project folder.

The Dashboard module had a syntax error that stopped the browser from instantiating the app's static ES-module graph. This release fixes that error. The startup diagnostic label is `1.12.21-dashboard-module-syntax-fix`.

If a startup screen still appears, check the reported JavaScript error and source line. HTTP 200 responses for module URLs only confirm that files are reachable; they do not prove those files parse or that their named imports exist.

Do not clear browser site data or IndexedDB as a troubleshooting step; invoices are stored in the local browser database. Replace the deployed project files with the extracted ZIP contents, commit all changes, wait for the GitHub Pages deployment to finish, then hard-refresh the site.
