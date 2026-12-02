// Shared document-template catalogue for invoice, purchase and quotation PDFs.
// Templates control presentation only; all amounts and GST calculations remain
// in the document's existing business-logic path.

export const DOCUMENT_TEMPLATE_CATEGORIES = [
  { id: 'invoice', label: 'Invoices', hint: 'Sales invoices and tax invoices' },
  { id: 'purchase', label: 'Purchases', hint: 'Purchase records and purchase orders' },
  { id: 'quotation', label: 'Quotations', hint: 'Quotations sent to customers' },
];

export const DOCUMENT_TEMPLATES = [
  { id: 'modern', name: 'Modern', baseStyle: 'modern', accent: '#20242b', text: '#20242b', muted: '#626a73', header: '#ffffff', divider: '#d9dde3', vibe: 'Clean white layout with neutral rules', tag: 'Clean' },
  { id: 'vintage', name: 'Vintage', baseStyle: 'classic', accent: '#475569', text: '#252525', muted: '#666666', header: '#f8f7f3', divider: '#c8c5bc', vibe: 'Traditional ruled layout', tag: 'Traditional' },
  { id: 'mrp-discount', name: 'MRP + Discount', baseStyle: 'classic', accent: '#008b63', text: '#17231f', muted: '#61736c', header: '#f1faf6', divider: '#b7d9ca', vibe: 'Retail pricing with MRP', tag: 'Retail' },
  { id: 'elegant', name: 'Elegant', baseStyle: 'minimal', accent: '#111111', text: '#171717', muted: '#666666', header: '#ffffff', divider: '#d8d8d8', vibe: 'Minimal black and white', tag: 'Minimal' },
  { id: 'service-template', name: 'Service Template', baseStyle: 'minimal', accent: '#df16aa', text: '#26212b', muted: '#766a78', header: '#fff7fd', divider: '#f0b9e2', vibe: 'Pink service-led layout', tag: 'Services' },
  { id: 'landscape-template', name: 'Landscape Template', baseStyle: 'classic', accent: '#e45b36', text: '#222222', muted: '#656565', header: '#fff8f5', divider: '#e8b6a7', vibe: 'Wide landscape sheet', tag: 'Landscape' },
  { id: 'evergreen', name: 'Evergreen', baseStyle: 'boxed', accent: '#243c9d', text: '#172033', muted: '#5b6479', header: '#f4f6ff', divider: '#aab5e3', vibe: 'Blue boxed accounting layout', tag: 'Boxed' },
  { id: 'elegant-with-images', name: 'Elegant with Images', baseStyle: 'minimal', accent: '#111111', text: '#171717', muted: '#686868', header: '#ffffff', divider: '#d6d6d6', vibe: 'Editorial layout with optional item photos', tag: 'Images' },
  { id: 'classic', name: 'Classic', baseStyle: 'classic', accent: '#1e438d', text: '#172033', muted: '#596579', header: '#f8faff', divider: '#bdcbe5', vibe: 'Blue traditional invoice', tag: 'Business' },
  { id: 'compact', name: 'Compact', baseStyle: 'classic', accent: '#df6338', text: '#202020', muted: '#686868', header: '#fffaf7', divider: '#e5b5a4', vibe: 'Dense rows, less whitespace', tag: 'Compact' },
  { id: 'bill-to-ship-to', name: 'Bill To - Ship To', baseStyle: 'classic', accent: '#d6a900', text: '#202020', muted: '#686868', header: '#fffdf0', divider: '#e6d68b', vibe: 'Prominent billing and delivery blocks', tag: 'Shipping' },
  { id: 'legend', name: 'Legend', baseStyle: 'tally', accent: '#1c334d', text: '#172033', muted: '#596579', header: '#f6f8fa', divider: '#8997a5', vibe: 'Detailed ruled ledger format', tag: 'Ledger' },
  { id: 'service-template-2', name: 'Service Template 2', baseStyle: 'minimal', accent: '#238a8a', text: '#182c30', muted: '#60777a', header: '#f3fbfb', divider: '#b8d8d8', vibe: 'Teal service invoice', tag: 'Services' },
  { id: 'genz', name: 'genZ', baseStyle: 'modern', accent: '#3157f6', text: '#172033', muted: '#64748b', header: '#f3f6ff', divider: '#c5d2ff', vibe: 'Bold blue blocks and product tiles', tag: 'Bold' },
  { id: 'professional', name: 'Professional', baseStyle: 'minimal', accent: '#2d8b55', text: '#1a2b22', muted: '#60756a', header: '#f6fbf7', divider: '#c2ddcc', vibe: 'Quiet green professional layout', tag: 'Professional' },
];

// No gallery design is preselected. The renderer falls back to a neutral
// black/white layout until the user explicitly chooses a template.
export const DEFAULT_DOCUMENT_TEMPLATES = {};

const TEMPLATE_BY_ID = new Map(DOCUMENT_TEMPLATES.map((template) => [template.id, template]));
const LEGACY_TEMPLATE_ALIASES = {
  minimalist: 'elegant',
  minimal: 'elegant',
  corporate: 'professional',
  boxed: 'evergreen',
  tally: 'legend',
};

export function normalizeDocumentTemplateId(templateId) {
  const id = String(templateId || '').trim();
  if (TEMPLATE_BY_ID.has(id)) return id;
  const legacy = LEGACY_TEMPLATE_ALIASES[id];
  return legacy && TEMPLATE_BY_ID.has(legacy) ? legacy : '';
}

export function getDocumentTemplate(templateId) {
  return TEMPLATE_BY_ID.get(normalizeDocumentTemplateId(templateId) || 'modern');
}

export function getDocumentTemplateId(category, settings = {}, options = {}) {
  // The Print & PDF gallery is the source of truth for all documents unless
  // the user explicitly chooses a one-off style in that document's Customize
  // panel. Legacy `pdfStyle` values from older releases were often copied from
  // global defaults, so treating an unflagged value as an override prevented
  // newly selected gallery templates from ever taking effect on old invoices.
  const explicitAllowed = options?.pdfStyleOverrideEnabled === true;
  const explicit = explicitAllowed ? normalizeDocumentTemplateId(options?.pdfStyle) : '';
  if (explicit) return explicit;

  const saved = normalizeDocumentTemplateId(settings?.documentTemplates?.[category]);
  if (saved) return saved;

  // Preserve an explicitly saved legacy style (for example, a user who chose
  // a design preset before the gallery existed). Fresh defaults leave this
  // empty, so no gallery colour theme is active until the user chooses one.
  if (category === 'invoice') {
    const legacy = normalizeDocumentTemplateId(settings?.pdfTemplate);
    if (legacy) return legacy;
  }
  return DEFAULT_DOCUMENT_TEMPLATES[category] || '';
}

export function getDocumentTemplateBaseStyle(templateId) {
  return getDocumentTemplate(templateId).baseStyle;
}

export function getDocumentPaperSize(category, templateId, requestedPaperSize) {
  const requested = requestedPaperSize || 'a4';
  if (normalizeDocumentTemplateId(templateId) !== 'landscape-template') return requested;
  if (requested === 'a4') return 'a4Landscape';
  if (requested === 'a5') return 'a5Landscape';
  // Do not reinterpret a custom or thermal printer size.
  return requested;
}
