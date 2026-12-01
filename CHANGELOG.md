# Changelog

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

## 1.10.88 — 4 November 2026

### Interface
- Removed the top-right User Guide question-mark button and its menu/command-palette entry. Contextual help links inside forms remain available.
- Improved responsive layouts for desktop, tablet and mobile: safer content sizing, touch-friendly navigation, stacked forms, responsive cards, scrollable data tables and viewport-fitted dialogs.
- Updated the service-worker cache key so deployed devices fetch the revised interface.

## 1.10.87 — 4 November 2026

### Branding
- Updated the application name to **GST Billing Software** across the browser title, welcome flow, settings, generated reports and PDF exports.
- Removed the previous product-name prefix from user-facing copy and newly downloaded backup filenames.

### Application
- Kept the static HTML, CSS and browser-native JavaScript architecture.
- Kept local IndexedDB storage and existing backup compatibility.
- Preserved invoice, quotation, inventory, GST returns, tax reports and export workflows.

### Compatibility
- Existing browser storage identifiers and backup markers are intentionally unchanged so data created by earlier releases remains accessible.
