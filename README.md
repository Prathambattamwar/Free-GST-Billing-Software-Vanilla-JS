## v1.12.23 — Recurring template Edit UI

- The Recurring Templates table now has a labelled Edit action instead of a pencil-only button.
- The editor opens in a document-level modal portal so the scrollable app pane cannot clip it.
- Existing template values are loaded into the editor and saved to the same record ID.
- Existing browser data is preserved; no storage reset is required.

> Current build: **1.12.29** — Sidebar category renamed to Quotations. Existing browser database and saved invoices are preserved.

# Optenix GST Billing Software

Static HTML, CSS and Vanilla JavaScript application. No React, npm, Node.js backend, Express or Google sign-in is required.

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

## Document template gallery

Open **Settings → Print & PDF → Document templates** to choose a design from the 15-template gallery. The gallery has separate **Invoices**, **Purchases** and **Quotations** tabs. The selected template updates the invoice preview and is used by the matching PDF generation path.

- Invoice and quotation templates use the shared document preview and PDF renderer, so existing GST calculations and invoice totals are unchanged.
- Purchase templates apply to supplier purchase-bill PDFs and purchase-order PDFs.
- **Landscape Template** switches A4/A5 sheets to landscape while leaving thermal and custom paper sizes unchanged.
- **MRP + Discount** adds the item's MRP column. **Elegant with Images** lets you attach an optional compressed photo to each invoice/quotation line item from the editor.
- An explicitly selected per-invoice style remains available as an override. Otherwise new invoices and restored drafts follow the template selected in Print & PDF. Older saved invoices keep their historical per-invoice style. Business-type presets configure operational print defaults; they do not automatically select a coloured document gallery theme.


### Business Type profiles (v1.12.26)

The Business Type chooser now includes 33 searchable profiles across retail, trading, manufacturing, services, hospitality, healthcare, education, construction, logistics, professional services and non-profit organisations. Choosing a profile configures feature visibility and operational defaults; it does not silently apply a coloured document-template theme.
