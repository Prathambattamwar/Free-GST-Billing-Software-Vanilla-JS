# Optenix GST Billing Software

Static HTML, CSS and Vanilla JavaScript application. No React, npm, Node.js backend, Express or Google sign-in is required.

## Current release (v1.12.7)

The latest patch restores the full-width, labelled desktop sidebar, disables the old icon-only auto-hide preference, and removes the duplicate 64px content offset. The update resets only the sidebar display preference; it does not clear invoices, customers, IndexedDB records, or other business data. Browser module syntax and relative imports were rechecked. See [DEPLOYMENT_STARTUP_FIX.md](DEPLOYMENT_STARTUP_FIX.md) for deployment instructions.

## Interface refresh (v1.12.2)

The shared interface uses a compact accounting layout: restrained navy actions, a consistent sticky page header, compact controls, underline tabs, KPI strips, table export menus, and streamlined document-editor actions. The UI remains pure HTML, CSS and Vanilla JavaScript; no framework or build step was added. A4 invoice templates and print-media CSS are retained.

## Publish on GitHub Pages

1. Upload the contents of this folder to the root of a GitHub repository. Keep `index.html` at the repository root.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/(root)`, then save.
4. Open the GitHub Pages URL after deployment completes.

## Data and privacy

Business records are stored locally in the current browser profile using IndexedDB. Data is not uploaded to GitHub or a shared server. Use the app's backup export/import to move data to another browser or device.

## Notes

- Use the deployed HTTPS site; opening `index.html` directly as a `file://` URL does not support browser ES modules.
- An internet connection is needed to load the app's pinned third-party libraries on first use and for optional online features.
- Keep `CHANGELOG.md`: the in-app What's New screen reads it. Keep `manifest.webmanifest`, `sw.js`, `sw-reload.js`, `boot-guard.js`, `favicon.svg`, `.nojekyll` and the `icons/` folder; they support installability, updates, startup recovery and GitHub Pages hosting.

## Real-time E-Way Bill integration

The E-Way Bills register and PHP GSP gateway setup are documented in [SETUP_EWAY_BILL.md](SETUP_EWAY_BILL.md). GitHub Pages cannot execute PHP: deploy `ewb-gateway/` separately on an HTTPS PHP 8+ host and keep its private `config.php` off Git.


## v1.12.3 startup recovery

Upload the **contents** of this ZIP to the GitHub Pages repository root (the `index.html`, `src/`, `icons/`, `sw.js`, and related files should sit directly at the root). Do not upload the ZIP file itself or put all contents inside an extra nested folder. After GitHub Pages finishes deploying, open the site and perform a hard refresh.

The startup recovery screen now waits up to 30 seconds for a cold module load and displays startup diagnostics. Its cache-recovery button clears only the `fgsb-static-*` Cache Storage entries and service-worker registrations. It does **not** clear IndexedDB, invoices, customers, or other business data.


### Startup recovery (v1.12.4)
The invoice editor is loaded on demand so the dashboard can start without waiting for remote PDF-generation libraries. PDF tools are requested when the invoice editor is opened.


### Startup reliability (v1.12.5)
PDF, QR-code and XLSX dependencies are now requested only when the corresponding editor, preview or spreadsheet action is used. They no longer form part of the dashboard's initial static module graph.
