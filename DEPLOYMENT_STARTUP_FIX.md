# GST Billing v1.12.28 — Sidebar navigation rebuild

This update replaces the old sidebar markup and overlapping menu CSS with an isolated navigation layout. Each category now has one full-width row containing its icon, visible label and expand arrow. Its child pages appear immediately below it in the same column. Direct destinations such as Purchases, Expenses, Products & Services and Customers remain direct links.

## Deploy
1. Extract the ZIP.
2. Upload all extracted contents to the **root** of the GitHub Pages repository. `index.html`, `src/`, `sw.js` and the other project folders must be at the same level.
3. Commit and push the complete update.
4. After GitHub Pages finishes deploying, open the app and press `Ctrl + Shift + R`.
5. The service-worker cache key changes to `1.12.28-sidebar-menu-rebuild-20261204`, and a one-time display-preference migration clears the old collapsed-sidebar preference. It does not clear IndexedDB, invoices, customers, products or business profiles.

## Files changed
- `src/components/SidebarMenu.js` — rebuilds the navigation structure while preserving menu routes, saved order, hidden items, group expand/collapse and notification markers.
- `src/index.css` — adds isolated full-width parent rows and vertically stacked child links, with responsive and optional icon-rail behavior.
- `src/main.js` — resets only the obsolete sidebar display preference once.
- `sw.js`, `index.html`, `boot-guard.js` — bump the cache/build version so the new files are requested.

# GST Billing v1.12.6 — Dashboard syntax correction

This release fixes the browser parser error reported at `Dashboard.js:2324` and prevents the same missing-parenthesis pattern from blocking the invoice editor or print preview.

## What changed
- Added the missing closing parenthesis to the Dashboard component return tree.
- Corrected the corresponding component return closures in `InvoiceGenerator.js` and `PrintPreviewModal.js`.
- Updated the service-worker cache key to `1.12.6-dashboard-syntax-fix`.
- No IndexedDB, localStorage, invoice, customer or business data is cleared or migrated.

## Deploy
1. Extract the ZIP.
2. Upload all extracted contents to the **root** of the GitHub Pages repository. `index.html`, `src/`, `sw.js` and the other folders must be at the same level.
3. Commit and push the complete update.
4. Wait for GitHub Pages deployment to finish, then open the site and press `Ctrl + Shift + R`.

## Validation
- 171 JavaScript modules passed a Chromium-compatible syntax parse.
- Node syntax checks passed for every JavaScript file.
- Relative JavaScript import paths were verified.
- PHP gateway lint and ZIP integrity were checked.
- Live GitHub Pages browser deployment was not available for testing in this environment.


## v1.12.7 sidebar restoration

This update forces the desktop navigation back to the full labelled sidebar (228px). It resets only the old `freegstbill_sidebarAutoHide` preference to `0` and does not clear IndexedDB or browser business records. The service worker cache key is bumped to `1.12.7-sidebar-restored`. Upload the complete ZIP contents to the repository root.
