## v1.12.7 — Restore the full sidebar navigation
- Removed the persisted icon-only auto-hide mode from the main desktop shell.
- Restored the labelled 228px sidebar and removed the old 64px content offset that could clip the left side of the dashboard.
- The old `freegstbill_sidebarAutoHide` display preference is reset to `0`; invoice/customer records and other saved data are not touched.
- Hid the obsolete sidebar auto-hide toggle so the menu cannot unexpectedly collapse again.
- Bumped the service-worker cache key to `1.12.7-sidebar-restored`.

# Changelog

## v1.12.6 — Browser syntax correction
- Fixed missing closing parentheses in the Dashboard, Invoice Generator and Print Preview component return trees. Chromium was rejecting these files with `SyntaxError: Unexpected token ';'`, which prevented the app module from starting.
- Incremented the service-worker cache key to `1.12.6-dashboard-syntax-fix` so GitHub Pages clients fetch the corrected modules.
- Verified all 171 JavaScript modules with a Chromium-compatible parser; no syntax errors remain.
- Preserved IndexedDB, localStorage and business records; no data-clearing migration was added.

## v1.12.3 — Startup recovery fix
- Replaced the 5-second automatic boot retry with a 30-second startup window to avoid false failures on cold GitHub Pages loads.
- Added diagnostics for missing modules, IndexedDB startup and blocked browser resources.
- Added safe cached-file recovery that unregisters service workers and clears only the app cache; it does not delete IndexedDB business data.
- Added main-module startup phase markers and aligned navy RGB theme tokens.


## v1.12.2 — Compact accounting UI refresh

- Refined the shared app shell, sidebar, sticky page header, compact controls and restrained navy palette.
- Standardised underline tabs, KPI strips, export dropdowns, table toolbars, receipt spacing and Cash Book quick-add layout.
- Streamlined document editor actions and added responsive fit-to-width live preview using ResizeObserver.
- Preserved the Vanilla JS architecture, existing form bindings, E-Way Bill connector and print/PDF templates.


## v1.12.1 — Ship-to aware E-Way Bill payloads

- Live GSP generation and manual NIC JSON export now use the invoice's separate Ship To address, city/place, PIN and state whenever Bill To and Ship To differ.
- Bill-to / Ship-to documents are sent with transaction type 2 while retaining the billed customer's consignee GSTIN and legal name.
- Missing or invalid Ship To address details are blocked before a government request is sent, preventing silent fallback to the billing address.
- Bumped the app and service-worker cache versions.

## v1.12.0 — E-Way Bill GSP gateway foundation

- Added a dedicated E-Way Bills register for saved Tax Invoices and Delivery Challans.
- Added live actions through a separately hosted PHP 8+ gateway: generate, fetch details, update vehicle / Part B, update transporter, extend validity, and cancel.
- Added a Masters India GSP adapter. The provider API key stays in PHP server configuration; it is not embedded in browser JavaScript.
- Retained the NIC JSON export as a manual fallback.
- Added gateway installation instructions in `SETUP_EWAY_BILL.md` and `ewb-gateway/README.md`.
- Live government transactions remain disabled until a valid GSP account/API key, approved sandbox/production access, and HTTPS PHP gateway are configured.


## v1.11.1 — Visible quotation and pro forma conversion actions

### Document conversion
- Added a labelled **Convert to Pro Forma / Estimate** button on each unconverted quotation row in the Quotations register.
- Added a labelled **Convert to Tax Invoice** button on each unconverted pro forma row in the Pro Forma register.
- Dedicated document registers always show their Actions column, even when the Actions column is hidden in the main invoice dashboard preferences.
- Conversion actions use the document type at the record root or in its saved data payload for compatibility with older records.
- Conversion opens a new destination document with the source customer, line items, rates, tax settings, terms and notes prefilled. The destination gets its own number; the source is marked converted only after destination save succeeds.
- Bumped the app and service-worker cache versions so the browser loads the new actions after deployment.

## v1.11.0 — Quotation → Pro Forma → Tax Invoice conversion flow

### Document conversion
- Added a **Convert to Pro Forma / Estimate** action to quotation records in the Quotations register.
- Added a **Convert to Tax Invoice** action to Pro Forma / Estimate records in the Pro Forma register.
- Conversions create a new document in the destination register with the source customer, items, quantities, prices, tax settings, terms and notes carried forward; the destination receives its own document number and date.
- After the new document is saved successfully, the source record is marked as converted, its conversion action is removed, and the original is read-only to prevent duplicate conversion.
- Delivery Challans retain their existing direct **Convert to Tax Invoice** action; explicit conversions such as Sales Order and dispatch workflows remain unchanged.
- Updated the app version and service-worker cache key so GitHub Pages clients fetch the new actions and conversion routing.

## v1.10.99 — Move quotations, proformas and delivery challans out of Invoices

### Document workflow
- The main **Invoices** register now contains only Tax Invoices, Bills of Supply, Composition Bills of Supply and Credit Notes.
- Quotations, Pro Forma / Estimates, Delivery Challans and Sales Orders are excluded from the Invoices, Cancelled and Trash lists and managed in their own sidebar registers.
- The Invoices type filter now offers only invoice-register document types; older saved filters that pointed to a standalone document are safely reset to All Types.
- Dedicated Quotation, Pro Forma / Estimate, Delivery Challan and Sales Order editors no longer show a redundant **Document Type** selector. The selected register determines the document type.
- The Invoices editor no longer offers Quotation, Sales Order, Pro Forma / Estimate or Delivery Challan as document-type choices.
- Goods / Services / Mixed selection and document layout customisation remain available in the standalone document editors.
- Recurring billing templates no longer offer standalone quotation, proforma or delivery-challan document types.
- Existing records, numbering, PDF templates and conversion actions remain stored and handled by their original document types.
- Updated the service-worker cache and app version so deployed clients load the new workflow.

## v1.10.98 — Separate document registers

### Navigation
- Renamed the expandable **Quotations+** category to **Quotations** (removed the plus sign).
- Added explicit, independent register routes for Quotations, Sales Orders, Pro Forma Invoices and Delivery Challans.
- Clicking **Quotations** opens the quotation register (the list), never the invoice dashboard or the new-document editor.
- The quotation register shows quotation records only, with its own heading, count, search, cancelled and trash views.
- **New Quotation** opens the editor with Quotation selected; Back returns to the quotation register.
- Pro Forma Invoices and Delivery Challans follow the same separate-register pattern and open their matching editor types.
- Gave each document register its own sort preference and refreshed the service-worker cache.

## v1.10.97 — Keep Quotations separate from Invoices
- The Quotations menu opens a dedicated quotation list, not the general invoice list.
- The dedicated list always remains visible even when the Dashboard list block is hidden in customisation.
- The list is locked to quotation records, and its Trash tab only shows deleted quotations.
- New Quotation opens the editor with Quotation preselected; Back returns to the Quotations section.
- Quotation screens hide invoice-only payment and e-invoice bulk actions and use quotation-specific cancellation, delete and Trash labels.
- Updated the app and service-worker cache versions to force the corrected section UI to load.

## v1.10.96 — Separate quotation workspace
- Quotations opens its own document workspace rather than behaving like an invoice-dashboard shortcut.
- The quotation workspace shows only quotation records and uses quotation-specific headings, numbering labels, search text and empty states.
- The primary action is **New Quotation** and opens the editor with the document type already set to Quotation.
- Leaving or editing a quotation returns to the Quotations section instead of the Invoices dashboard.
- Dedicated Sales Orders, Pro Forma Invoices and Delivery Challans screens also receive their matching create action and return destination.
- Bumped the app and service-worker versions so deployed clients retrieve the updated files.

## v1.10.95 — Quotations+ sidebar menu
- Added a dedicated **Quotations+** sidebar category directly below Sales.
- Added shortcuts to Quotations, Sales Orders (when enabled), Pro Forma Invoices, and Delivery Challans.
- Migrated older saved menu-group preferences and refreshed the service-worker cache so deployed PWAs receive the new navigation.

## Navigation update — Quotations+

- Added a Swipe-style expandable **Quotations+** sidebar group.
- Added live shortcuts for Quotations, Sales Orders, Pro Forma Invoices and Delivery Challans.
- Each shortcut opens the existing Dashboard list with the matching document filter; Sales Orders appears only when its feature is enabled.
- Packing Lists was not added because this project does not currently include a packing-list document feature.

## 1.10.90 — 4 November 2026

### Interface
- Removed all contextual question-mark help icons and their external-guide tooltips/links across the entire application.
- Kept normal information text, form descriptions, keyboard shortcuts and core application actions unchanged.
- Replaced the generic confirmation fallback question icon with a neutral information icon.
- Updated the service-worker cache key so GitHub Pages clients fetch the updated interface.

## 1.10.89 — 4 November 2026

### Interface
- Removed all contextual help buttons that opened the external `invoices.html` documentation page, including invoice form, currency and compliance help links.
- Kept unrelated contextual help links for settings, reports, GST returns and other screens.
- Updated the service-worker cache key so GitHub Pages users receive the change.

# GST Billing Software — Changelog



## v1.12.4 — Startup module isolation
- Lazily load the Invoice Generator behind the existing Suspense fallback instead of importing its PDF/CDN dependency graph during initial app startup.
- Dashboard and local data startup no longer wait for PDF/HTML canvas libraries.
- Updated service-worker cache version so browsers fetch the corrected module graph.


## v1.12.5 — Defer optional CDN modules
- Lazy-load the Invoice Generator and invoice preview so PDF and QR-code libraries cannot block initial dashboard startup.
- Load the XLSX ZIP helper only when exporting or importing .xlsx files.
- Preserve the same PDF, print, QR, and spreadsheet actions; these dependencies are loaded at the point of use.
- Bump the service-worker cache version to prevent mixing old and new modules.
