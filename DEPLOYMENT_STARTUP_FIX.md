# GST Billing v1.12.5 — startup fix

This release prevents optional CDN libraries from being part of the initial dashboard module graph.

## What changed
- The Invoice Generator is loaded when the user opens an invoice editor, not during initial dashboard startup.
- The invoice preview is loaded only when a print preview is actually opened.
- The XLSX ZIP library is loaded only when the user imports or exports an `.xlsx` workbook.
- The service-worker cache version was incremented so old application modules are not mixed with this release.

## Deploy
1. Extract the ZIP.
2. Upload **all files and folders inside the extracted ZIP** to the root of the GitHub Pages repository (the same level as `index.html`). Do not upload the ZIP file itself or an extra enclosing folder.
3. Commit and push the complete set of files.
4. After GitHub Pages has deployed, open the app and use `Ctrl + Shift + R` once.

This update does not clear IndexedDB, localStorage, invoices, customers or other business records.

## Validation
All local JavaScript files pass `node --check`. The static import graph from `src/main.js` was checked for missing relative files and external bare-package imports; none remain in the initial startup graph. CDN libraries remain available to be loaded on demand for the feature that needs them.
