# Startup deployment check

This build uses native browser ES modules. GitHub Pages must publish the **contents** of this folder at the configured Pages source root. The root must contain `index.html`, `boot-guard.js`, `sw.js`, `sw-reload.js`, `manifest.webmanifest`, and the `src/` and `icons/` directories. Do not upload the ZIP itself or place the contents inside an extra nested project folder.

The startup diagnostic screen now reports the entry URL, key local module URLs, and the import-map CDN URLs. A local file returning HTTP 404 indicates an incomplete or incorrectly rooted deployment. A CDN check returning `FAILED` indicates a network, DNS, firewall, or content-blocker issue.

Do not clear browser site data or IndexedDB as a troubleshooting step; invoices are stored in the local browser database. Replace the deployed project files with the extracted ZIP contents, commit all changes, wait for the GitHub Pages deployment to finish, then hard-refresh the site.


## v1.12.11 repair note
The `src/components/InvoicePreview.js` module had one extra closing parenthesis in the Modern header renderer. Because that module is part of the main app's static import graph, the browser rejected the graph before `src/main.js` could execute. This release fixes that parse error and changes the visible startup build label to `1.12.11-module-syntax-fix`. After deployment, the diagnostic screen (if any) should show that new build label.
