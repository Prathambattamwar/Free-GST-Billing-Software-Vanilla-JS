# Changelog

## v1.12.29 — Rename Sales documents menu to Quotations (4 December 2026)
- Renamed the sidebar category label from **Sales documents** to **Quotations**.
- Kept the existing quotation, pro forma invoice and delivery challan destinations and navigation behavior unchanged.
- Bumped the static asset cache/build identifiers so deployed clients request the updated menu label.

## v1.12.29 — Sidebar navigation rebuild (4 December 2026)
- Rebuilt the sidebar navigation with isolated styles so category labels, icons, chevrons and child links stay aligned.
- Preserved existing menu order, hidden-item settings, group expand/collapse behavior, notification dots and navigation destinations.
- Updated the static cache version so GitHub Pages clients request the corrected sidebar assets.


## v1.12.26 — Expanded Business Type options

- Expanded the Business Type picker from 7 to 33 industry profiles, including supermarket, pharmacy, fashion, electronics, bakery, distributor, e-commerce, hardware, automotive, agriculture, IT services, professional practice, salon, clinic, education, construction, transport, real estate, hospitality, events, import/export, travel, NGO, home services and fitness.
- Preserved all existing business type IDs so current saved settings remain compatible.
- Each new profile maps to a suitable existing operational print baseline and starter Terms preset where available. The neutral document-template default remains unchanged; selecting a business type does not apply a gallery colour theme.
- Added search to Settings → Business type, Setup Wizard and the first-run Welcome Guide so the larger list stays easy to navigate.
- Updated startup/build metadata and service-worker cache key. No IndexedDB schema or stored business records were changed.

## v1.12.25 — Add Expense delegated action reliability (2026-12-03)

- Routed Add Expense actions through a document-level capture-phase click handler keyed by `data-expense-action="add"`. This ensures the top-bar button rendered through the `PageHeader` portal and the empty-state action both reach the same form-opening function even if a portal/component listener is refreshed during navigation.
- Removed reliance on an individual button listener for opening the expense form; buttons remain semantic `type="button"` controls with accessible labels.
- Listener is installed when the Expenses screen mounts and removed when it unmounts. Existing expense validation, save logic, active-business ownership and IndexedDB schema are unchanged.
- Verified desktop and mobile click → modal open → save → expense row appears using Chromium with the app's native DOM renderer and complete app stylesheet.
- Bumped the startup build identifier and service-worker cache to `1.12.25-expense-add-delegated-click`.

## v1.12.24 — Expense Add form interaction fix (2026-12-03)

- Moved the Add/Edit Expense dialog to a document-level DOM portal. The previous dialog was rendered inside the scrollable main-content pane, where overflow and mobile layout constraints could clip or obscure it and make the Add Expense action appear unresponsive.
- Added explicit `type="button"` to the Add Expense actions, empty-state action, Cancel and Save controls so they never trigger an unintended parent form submission.
- Added a saving guard and disabled state to prevent double submission; successful saves now await a refresh before the form is considered complete.
- Added accessible dialog semantics and a stable heading reference for the expense editor.
- Preserved the existing expense API, payment validation, business ownership fields and IndexedDB data. No database reset or migration is performed.
- Verified the click → dialog open → enter expense → save → row appears flow in Chromium at desktop and mobile viewport sizes using the app's native DOM renderer and full application CSS.

## v1.12.23 — Recurring template Edit UI fix (2026-12-03)

- Replaced the icon-only Edit action with a visible, accessible Edit button.
- Added explicit button type and event handling to recurring row actions.
- Moved the recurring-template editor to a document-level portal to avoid clipping by the scrollable main-content pane and mobile zoom layout.
- Added modal dialog semantics and a guard for legacy templates without a stable record ID.
- Preserved the existing ID-specific update API and saved template fields.

## v1.12.22 — Recurring invoice template edit fix (2026-12-03)

- Added an id-specific PUT update for existing recurring templates. Editing now updates the original template, verifies it can be read back, and cannot silently create a duplicate row.
- Existing template values are merged server-side so schedule counters, invoice options, terms, tax settings, ownership, client country/city/PIN/contact details and SEZ data are preserved when they are not exposed in the edit form.
- The edit form restores the stored client snapshot and preserves existing business ownership if the active profile does not expose a GSTIN/name value.
- New recurring templates still use collection POST. Invoice Generator's first-time "Make this recurring" option may assign a stable ID before the template exists, so that flow explicitly retains upsert behavior.
- Added save-in-progress protection, clearer validation, and read-after-write confirmation for edits. IndexedDB database name/version and existing browser data are unchanged.

## v1.12.21 — fix application startup module parse error (2026-12-03)

- Fixed a missing closing parenthesis in `src/components/Dashboard.js` inside the linked-receipt reversal filter. The syntax error prevented the browser from instantiating the static ES-module graph, so `src/main.js` never began execution even though all files returned HTTP 200.
- Updated the startup diagnostic build identifier to `1.12.21-dashboard-module-syntax-fix`; the diagnostic now preserves JavaScript error text, source filename, line and column when available.
- Bumped the service-worker cache name so the repaired Dashboard module and startup guard are fetched together.
- Validated every source file as a native ES module and checked all 97 local modules reachable from `src/main.js` for relative-path and named-export mismatches.
- No IndexedDB database name/version, saved invoices, or browser data are changed or cleared.

## v1.12.20 — Recurring, expenses, payment follow-up and invoice payment corrections (2026-12-03)

- Fixed Dashboard's full-invoice Unpaid action so it removes all linked receipt vouchers, including legacy receipts without matching payment-entry IDs; this prevents receipt reconciliation from restoring a stale Paid state.
- Deleting a linked receipt recalculates the linked invoice for both modern payment-history records and legacy `paidAmount`-only invoices.
- Payment Follow-up provides direct Invoice, Record payment (prefilled receipt linked to that invoice), and WhatsApp Remind actions.
- Receipt creation/editing now surfaces invoice-payment synchronization failures instead of silently reporting a fully successful save.
- Recurring templates and expenses use the currently selected business profile, refresh on saved-data events, report actionable load/save errors, and support their payment/status actions without rewriting unrelated records.
- Payment-only invoice updates remain available in closed accounting periods. Existing IndexedDB database name/version are unchanged; existing business data is preserved.

## v1.12.19 — Recurring, expenses and payment state reliability (2026-12-03)

- Added payment-only invoice updates so payment history/status can be changed without resubmitting invoice tax and commercial fields.
- Deleting a linked receipt now removes its linked invoice payment and recalculates the invoice balance/status; this also works for invoices inside a closed accounting period.
- Dashboard payment status, record-payment, payment edit/delete, overdue reconciliation and receipt-to-invoice propagation now use the payment-only update path.
- Selecting Partly paid with no payment recorded opens the Record Payment dialog instead of storing an inconsistent zero-paid partial status.
- Receipt deletion now explains that its linked invoice payment is also reversed, and receipt-to-invoice sync failures are shown instead of silently hidden.
- Expenses and recurring templates retain the selected business profile, surface the actual save/load error, and refresh after data changes.
- Recurring due-date generation uses the user's local calendar date. IndexedDB database name/version remain unchanged; existing browser data is preserved.

## v1.12.17 — Purchase payment status save fix


- Added a payment-only save endpoint for purchase bills, so changing Paid/Partly paid/Unpaid updates only payment history and status without rewriting the entire bill.
- The endpoint validates payment data, preserves all other purchase fields, and allows payment updates when the accounting period is closed.
- Improved failure reporting to show the actual validation/storage error and HTTP status instead of a generic message.


## v1.12.16 — Purchase payment status fix (2026-12-02)

- Fixed purchase payment validation: the API now validates supplier payments against the same purchase balance calculation used by the Purchases screen (line totals, TDS, reverse charge and recorded returns).
- The previous check looked for `grandTotal`, `total` or `amount`, while purchase bills save their total as `totalAmount`; it rejected valid supplier payments as if the bill total were zero.
- Purchase status changes now surface meaningful save errors (including closed-period errors) instead of hiding them behind a generic message.
- Existing purchase records and IndexedDB data are preserved.
## v1.12.15 — reference-specific invoice layouts and neutral presentation

- Rebuilt Landscape Template, Evergreen, Compact, Bill To - Ship To, Legend, Service Template 2, and Professional as seven separate invoice document structures, rather than reusing the previous generic layout families.
- Matched each design's information hierarchy, seller/customer/meta placement, item-table columns, totals, tax summaries, payment blocks, QR placement, and footer arrangement to the supplied reference images.
- Removed unrelated blanket colour themes. Restored only the restrained accents visible in the supplied references: blue titles on Landscape, Evergreen and Legend; a dark blue-teal title/total rule on Service Template 2; and Professional's pale blue-grey details strip. Compact and Bill To - Ship To remain black/white apart from the user's own logo. Uploaded business logos keep their original artwork and colours.
- Bill To - Ship To now uses a paired two-column, two-row Bill From / Bill To / Ship From / Ship To structure. Ship From details can be entered in the existing Order / Dispatch Details section. Added an optional E-Way Bill No. field for Legend's dispatch metadata.
- Removed the remaining blue accent border from Service Template 2 totals.
- Kept the gallery unselected by default; no template or colour theme is applied until the user selects a card.
- Updated the startup build identifier and service-worker cache. No IndexedDB data or saved invoices are cleared.

## v1.12.13 — neutral default; template themes are opt-in

- Removed preselected gallery templates from the fresh defaults for Invoices, Purchases and Quotations. The neutral black-and-white layout is used until a user explicitly selects a template card.
- Added an explicit **Default · Neutral** choice in the gallery so users can clear a previously selected theme at any time.
- Added per-category explicit selection tracking. Existing installs migrate old auto-seeded Modern / Professional / Elegant defaults to neutral, while non-default previously chosen designs are retained.
- Updated the legacy PDF template dropdown so **Default (neutral)** clears the gallery design and any explicit design choice applies only after selection.
- Business-type presets no longer silently select a gallery theme. User-selected gallery designs remain intact when business presets are applied.
- The live preview label and helper note now clearly show when no template theme is active. Invoice/PDF rendering uses a neutral white, charcoal and grey palette in that state.
- Existing invoices, IndexedDB data and other local browser storage are not cleared.

# Changelog

## v1.12.12 — Modern neutral theme, gallery palette priority and template field guide

- Removed the unwanted blue frame from the Modern template. Modern now matches the supplied white/neutral reference; the strong blue hero remains exclusive to genZ.
- Made template-gallery selection use the selected template's own palette by default. Existing custom colour values are preserved, but the global custom-colour override is disabled when a gallery design is selected; users can explicitly re-enable it.
- Updated the legacy PDF-template dropdown to follow the same palette behaviour.
- Normalized template-specific title, table, party-panel, divider, and total colours to the selected template palette across all 15 designs, reducing theme mismatches caused by hard-coded CSS colours.
- Added a collapsible content guide beneath the gallery describing core invoice data, recommended optional fields, and template-specific data needs (MRP/discount, Ship To address, item photos, and service details).
- Bumped the app and service-worker cache version. No browser storage or saved invoice data is cleared.

## v1.12.11 — Fix invoice preview module parse error
- Fixed an extra closing parenthesis in the Modern invoice header renderer in `src/components/InvoicePreview.js`. The syntax error prevented the browser from evaluating the statically imported invoice preview module, so `src/main.js` could not begin execution and the startup guard timed out.
- Revalidated JavaScript syntax across the full source tree and checked all relative module imports reachable from `src/main.js`.
- Bumped the startup diagnostic build identifier and service-worker cache to ensure GitHub Pages clients receive the repaired module.
- No browser storage, IndexedDB data, invoices, or existing service-worker registrations are cleared by this repair.

## v1.12.9 — Startup guard fix
- Fixed a false startup-failure screen that could appear when IndexedDB initialization took longer than the old 5-second guard timeout.
- The application entry module now explicitly signals when its full JavaScript module graph has loaded.
- Startup recovery now waits longer for slow GitHub Pages/CDN module loading and does not automatically reload while the app is initializing local browser data.
- Added a specific slow-startup message that does not clear browser data.

## v1.12.8 — Prevent empty extra pages in WhatsApp/PDF sharing

- Separate Terms pages are only rendered when Terms or Notes are enabled and contain printable text. This prevents hidden/disabled T&C settings from creating a blank page.
- Empty rich-text sections (for example, whitespace-only `<p><br></p>` placeholders) no longer create standalone PDF pages. Title-only and image/SVG-only sections remain supported.
- The shared PDF exporter now filters legacy `[data-pdf-page]` nodes for actual visible text or media before appending pages, protecting Download, WhatsApp, Saved Invoices and Google Drive exports from blank trailing sheets.
- Bumped the service-worker cache version so deployed clients fetch the fix.

## v1.12.7 — Template-faithful live preview

- Modern now uses a white split header with seller details left and logo/title/metadata right, matching the supplied Modern reference rather than the GenZ blue hero.
- Settings live preview now varies its sample fixture by selected template: MRP + Discount alone shows percentage line discounts; product images appear only in GenZ and Elegant with Images.
- Sample invoice totals are internally consistent when discounts are not active.
- Cache version bumped so GitHub Pages deployments load the updated preview renderer and styles.


## v1.12.6 — Template-specific live preview layouts
- Refined classic-family templates to place the business logo and seller identity on the left with invoice title/metadata on the right, matching the provided reference sheets.
- Changed Compact to a ruled, condensed classic layout rather than sharing the airy minimal header family.
- Added a dedicated GenZ live-preview structure: blue brand banner, separate seller/contact panel, invoice metadata tiles, customer/billing panels, HSN inline within item details, and a clean rate/quantity table.
- GenZ keeps GST calculations and totals intact while hiding the narrow per-line tax columns to match its reference layout.
- MRP + Discount always shows the MRP and discount columns; preview sample data now demonstrates realistic MRP, discounts and matching totals.
- Added sample product photos sourced from the supplied GenZ reference for the Settings preview only. Actual invoices continue to use the user's own item images and do not get sample photos.
- Added template-specific DOM classes/data attributes for live preview, print and PDF output; refreshed app/service-worker version.


## v1.12.5 — Live preview renders the selected template

- Bound the Print & PDF live preview directly to the selected gallery template ID, instead of relying only on a second localStorage read. The main invoice editor preview now receives the same resolved template ID.
- Added template-specific document styling for all 15 gallery layouts, including distinct header hierarchy, billing panels, table treatments, totals and footer spacing.
- Made the Modern and genZ layouts visually distinct; genZ and Elegant with Images now show item image tiles (with an unobtrusive placeholder where no image is attached).
- MRP + Discount now keeps its MRP and discount columns visible in the layout even when sample line items have no discount value.
- The live preview header identifies the selected template by name and explains that gallery thumbnails are reference examples while the preview uses the current business data.
- Bumped the app and service-worker cache versions so deployed clients load the latest preview renderer and styles.

## v1.12.4 — Template selection and legacy controls stay in sync

- Fixed the template priority: the selected Print & PDF gallery layout now applies to old and new invoices by default. Only a template explicitly selected in that invoice's Customize panel can override the gallery.
- Removed the legacy migration that treated any historical `pdfStyle` string as a per-invoice override; older releases often copied the global style into saved invoices, which masked later gallery selections.
- Synchronized the older **PDF template style** dropdown with the new Invoices gallery so either control changes the actual rendered layout.
- Corrected the per-invoice template chips so **Use Settings template** visibly remains selected unless a per-invoice override is explicitly enabled.
- Bumped the app and service-worker cache versions to force deployed clients to load the corrected renderer.

## v1.12.3 — Template selection reaches the invoice renderer

- Fixed missing header hooks: the Modern and Minimal invoice header renderers now expose template target classes, so the gallery's header/layout rules actually apply to the invoice body and generated PDFs.
- Separated the Print & PDF gallery default from per-invoice style overrides. New invoices and restored drafts follow the currently selected gallery template; an explicitly selected per-invoice template still wins, and legacy saved invoices retain their historical override.
- The same resolved template is now used for the visible preview, PDF paper orientation, Save & Download, WhatsApp and Drive flows.
- Print-settings changes dispatch a same-tab update event, refreshing mounted invoice previews without requiring a reload.
- Added a `data-document-template` attribute to sheet invoice previews for reliable template diagnostics and bumped the service-worker cache version.

## v1.12.2 — Single-copy invoice downloads and fit-to-page PDF layout

- Save & Download, Saved Invoices archive PDFs, WhatsApp PDFs and Google Drive invoice PDFs now contain one canonical invoice copy. The Original / Duplicate / Triplicate option remains active for explicit printing and auto-printing.
- Improved sheet-PDF fit-to-page handling: normal invoices that need up to a 22% proportional reduction are fitted so all invoice content remains on one page instead of unexpectedly spilling onto a second page.
- Longer invoices still use safe row-aware page breaks, keeping item rows, totals, footer blocks and signatures together rather than clipping them.
- Bumped the app version and service-worker cache so deployed browser clients load the corrected PDF renderer.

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



## 2026-12-02 — Template selection and full-width PDF export follow-up

- Kept per-invoice template overrides out of local/server global display preferences, so the Settings gallery selection applies to new invoices while saved invoices retain their own template.
- Applied table-fit fallback to grid-layout item tables and HSN summaries, and made the final fit level explicitly constrain each table to the paper content width.
- Kept PDF shrink scale at or below 100% and corrected the Print Settings helper text. This prevents the common over-100% export setting from pushing invoice edges outside the PDF page.
- InvoiceGenerator and Saved Invoices PDF renderer continue to use the same template resolver and paper-size geometry for download, WhatsApp and Google Drive.

## v1.12.10 — Startup diagnostics and deployment guard

- Replaced the generic startup failure screen with explicit local-file and CDN dependency diagnostics.
- Removed automatic service-worker unregister/cache deletion from startup failure handling.
- Added the startup guard to the service-worker shell and bumped the cache version.
- Preserved IndexedDB and all browser-stored invoices.


## v1.12.14 — Reference-faithful invoice layouts

- Added dedicated document markup for Landscape Template, Evergreen, Compact, Bill To - Ship To, Legend, Service Template 2, and Professional.
- Replaced generic shared Classic/Minimal/Boxed/Tally renderers for those seven designs with distinct layout structures.
- Removed arbitrary coloured accent palettes from those seven templates; their document surfaces use the monochrome ruled treatment shown in the supplied reference images. Professional retains only the subtle blue-grey recipient panel present in its reference.
- User-supplied business logos remain unchanged and can retain their own brand colours.
- Explicit custom PDF colour overrides remain available only when user colours are enabled.
