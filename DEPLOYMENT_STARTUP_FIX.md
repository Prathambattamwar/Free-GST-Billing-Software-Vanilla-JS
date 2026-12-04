# GST Billing v1.12.27 — Sidebar menu layout correction

This update fixes the sidebar category layout: category labels are visible on full-width rows, and submenu links sit directly underneath their category instead of appearing detached in a second column. It also migrates the old icon-rail preference once. Only the menu preference is reset; IndexedDB, invoices, customers, products and business profiles are not cleared.

## Deploy
1. Extract the ZIP.
2. Upload all extracted contents to the **root** of the GitHub Pages repository. `index.html`, `src/`, `sw.js` and the other project folders must be at the same level.
3. Commit and push the complete update.
4. After GitHub Pages finishes deploying, open the app and press `Ctrl + Shift + R`. The service-worker cache key has been bumped to `1.12.27-sidebar-menu-layout-20261204`.

## What changed
- `src/index.css` — full-width group headers and vertically stacked submenu rows.
- `src/components/SidebarMenu.js` — clearer “Sales documents” group label.
- `src/main.js` — one-time reset of the old sidebar-collapse preference only.
- `sw.js` — new cache version so browsers fetch the updated layout.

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
