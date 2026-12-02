import { h, Fragment } from '../vanilla/dom.js';
import { filledOrderDetails, printedSubtotal, roundQty } from '../utils.js';
import {
  HsnSummaryTable,
  BankLines,
  UpiQr,
  SellerBlock,
  PartyBlock,
  Signature,
  RichBlock,
  taxRows,
} from './InvoiceGridLayout.js';

const boundary = { 'data-pdf-page-boundary': '' };
const LINE = '#555';
const SOFT = '#888';
const cell = { border: `1px solid ${LINE}`, padding: '4px 5px', verticalAlign: 'top' };
const headingCell = { ...cell, background: '#f2f2f2', color: '#111', fontWeight: 700, textAlign: 'center' };

function docCopyLabel(ctx) {
  if (ctx.invoiceType !== 'invoice') return '';
  return ctx.multiCopyEnabled ? '' : 'ORIGINAL FOR RECIPIENT';
}

function Seller({ ctx, className = '' }) {
  return h('div', { className: `ref-seller ${className}`, ...boundary },
    h(SellerBlock, { ctx, tally: false }));
}

function BrandLogo({ ctx, className = '' }) {
  return h('div', { className: `ref-brand-logo ${className}` },
    ctx.t?.logo && ctx.profile?.logo && h('img', {
      src: ctx.profile.logo,
      alt: 'Business logo',
      style: { maxHeight: `${ctx.profile.logoHeight || 56}px`, maxWidth: 180, objectFit: 'contain', objectPosition: 'left center' },
    }));
}

function SellerPanel({ ctx, title = 'Bill From' }) {
  return h('section', { className: 'ref-party-panel ref-seller-panel', ...boundary },
    h('div', { className: 'ref-panel-heading' }, title),
    h(SellerDetails, { ctx }),
    ctx.placeOfSupply && h('div', { className: 'ref-small-line' }, h('strong', null, 'Place of Supply: '), ctx.placeOfSupply));
}

function SellerDetails({ ctx }) {
  const p = ctx.profile || {};
  const t = ctx.t || {};
  return h('div', { className: 'ref-seller-details' },
    t.businessName && h('strong', { className: 'ref-seller-name' }, p.businessName || 'Your Business'),
    t.businessAddress && p.address && h('div', null, p.address),
    t.businessAddress && (p.city || p.pin) && h('div', null, [p.city, p.pin].filter(Boolean).join(', ')),
    t.state && p.state && h('div', null, p.state),
    t.gstin && p.gstin && h('div', null, h('strong', null, 'GSTIN: '), p.gstin),
    t.businessPhone && p.phone && h('div', null, h('strong', null, 'Mobile: '), p.phone),
    t.businessEmail && p.email && h('div', null, h('strong', null, 'Email: '), p.email),
    p.website && h('div', null, h('strong', null, 'Website: '), p.website));
}

function MetaRows({ ctx, compact = false, includeSupply = true, extras = false }) {
  const d = ctx.details || {};
  const rows = [
    [ctx.docLabel === 'Invoice' ? 'Invoice #' : `${ctx.docLabel || 'Document'} #`, d.invoiceNumber],
    ['Invoice Date', d.invoiceDate ? ctx.shortDate(d.invoiceDate) : ''],
    ['Due Date', d.dueDate ? ctx.shortDate(d.dueDate) : ''],
    [includeSupply ? 'Place of Supply' : '', includeSupply ? ctx.placeOfSupply : ''],
    ['Reverse Charge', ctx.showReverseChargeLine ? ctx.reverseChargeText : ''],
  ].filter(([label, value]) => label && value);
  if (extras) {
    const extra = Object.fromEntries(filledOrderDetails(d).map((f) => [f.key, f.value]));
    const more = [
      ['Buyer Order No.', extra.buyerOrderNo],
      ['Order Date', extra.buyerOrderDate],
      ['E-Way Bill #', extra.ewayBillNo],
      ['Dispatch Doc #', extra.dispatchDocNo],
      ['Vehicle Number', extra.vehicleNo],
      ['Dispatched Through', extra.dispatchedThrough],
      ['Destination', extra.destination],
      ['Payment Terms', extra.paymentTerms],
      ['Service Period', [extra.periodFrom, extra.periodTo].filter(Boolean).join(' – ')],
    ].filter(([, value]) => value);
    rows.push(...more);
  }
  return h('div', { className: `ref-meta${compact ? ' ref-meta-compact' : ''}` },
    rows.map(([label, value]) => h('div', { key: label, className: 'ref-meta-row' },
      h('span', { className: 'ref-meta-label' }, label),
      h('strong', { className: 'ref-meta-value' }, value))));
}

function Header({ ctx, variant, showMeta = true, showCopy = true }) {
  return h('div', { className: `ref-header ref-header-${variant}`, ...boundary },
    h(Seller, { ctx, className: 'ref-header-seller' }),
    h('div', { className: 'ref-header-doc' },
      h('div', { className: 'ref-copy-label' }, showCopy ? docCopyLabel(ctx) : ''),
      h('div', { className: 'ref-document-title' }, ctx.invoiceTitle || ctx.docLabel || 'TAX INVOICE'),
      showMeta && h(MetaRows, { ctx, compact: variant === 'compact' || variant === 'service', extras: variant === 'compact' })),
    variant === 'legend' && ctx.irnQr && h('div', { className: 'ref-header-qr' }, h('img', { src: ctx.irnQr, alt: 'E-invoice QR code' })));
}

function PartyPanel({ ctx, title, party, contact = false, ship = false }) {
  const p = party || ctx.client || {};
  if (ship) {
    return h('section', { className: 'ref-party-panel', ...boundary },
      h('div', { className: 'ref-panel-heading' }, title),
      h('strong', null, p.name || '—'),
      p.address && h('div', { className: 'ref-address' }, p.address),
      (p.city || p.pin) && h('div', null, [p.city, p.pin].filter(Boolean).join(', ')),
      p.state && h('div', null, p.state),
      contact && p.phone && h('div', null, `Ph: ${p.phone}`));
  }
  return h('section', { className: 'ref-party-panel', ...boundary },
    h('div', { className: 'ref-panel-heading' }, title),
    h(PartyBlock, { ctx, heading: '', party: p, withContact: contact }));
}

function ShipFromPanel({ ctx, always = false }) {
  const d = ctx.details || {};
  const address = d.shipFromAddress || d.dispatchFrom || d.pickupAddress || '';
  const city = d.shipFromCity || d.dispatchCity || '';
  const state = d.shipFromState || '';
  const name = d.shipFromName || d.dispatchFromName || '';
  if (!(address || city || state || name) && !always) return null;
  return h('section', { className: 'ref-party-panel ref-ship-from-panel', ...boundary },
    h('div', { className: 'ref-panel-heading' }, 'Ship From'),
    name && h('strong', null, name),
    address && h('div', null, address),
    city && h('div', null, city),
    state && h('div', null, state));
}

function Totals({ ctx, compact = false, showWords = true }) {
  const rows = taxRows(ctx);
  const subtotal = printedSubtotal(ctx.totals);
  const taxBodyRows = rows.map(([label, value]) =>
    h('tr', { key: label },
      h('th', null, label),
      h('td', null, value < 0 ? `− ${ctx.fmt(-value)}` : ctx.fmt(value))));
  const bodyRows = [
    h('tr', null, h('th', null, 'Subtotal'), h('td', null, ctx.fmt(subtotal))),
    ctx.totals.totalDiscount > 0 && h('tr', null, h('th', null, 'Discount'), h('td', null, `− ${ctx.fmt(ctx.totals.totalDiscount)}`)),
    ...taxBodyRows,
    h('tr', { className: 'ref-grand-total' }, h('th', null, ctx.invoiceType === 'credit-note' ? 'Credit Amount' : 'Total'), h('td', null, ctx.fmt(ctx.totals.total))),
    ctx.totals.tdsAmount > 0 && h('tr', null, h('th', null, 'Less: TDS'), h('td', null, `− ${ctx.fmt(ctx.totals.tdsAmount)}`)),
    ctx.totals.tdsAmount > 0 && h('tr', { className: 'ref-grand-total' }, h('th', null, 'Net Receivable'), h('td', null, ctx.fmt(ctx.totals.netReceivable))),
  ].filter(Boolean);
  return h('div', { className: `ref-totals${compact ? ' ref-totals-compact' : ''}`, ...boundary },
    h('table', null, h('tbody', null, bodyRows)),
    showWords && ctx.showAmountWords && h('p', { className: 'ref-amount-words' }, h('strong', null, 'Amount in words: '), ctx.words(ctx.totals.total)),
    ctx.showTaxInWords && ctx.totalTax > 0 && h('p', { className: 'ref-amount-words' }, h('strong', null, 'Tax in words: '), ctx.words(ctx.totalTax)));
}

function ItemTable({ ctx, variant }) {
  const defs = {
    landscape: [['index', '#'], ['item', 'Item'], ['batch', 'Batch No.'], ['mfg', 'Mfg. Date'], ['expiry', 'Expiry Date'], ['rate', 'Rate / Item'], ['qty', 'Qty'], ['taxable', 'Taxable Value'], ['taxAmount', 'Tax Amount'], ['amount', 'Amount']],
    evergreen: [['index', '#'], ['item', 'Item'], ['hsn', 'HSN/SAC'], ['taxRate', 'Tax'], ['qty', 'Qty'], ['rate', 'Rate / Item'], ['unit', 'Per'], ['amount', 'Amount']],
    compact: [['index', '#'], ['item', 'Item'], ['hsn', 'HSN/SAC'], ['taxRate', 'Tax'], ['qty', 'Qty'], ['rate', 'Rate / Item'], ['amount', 'Amount']],
    shipping: [['index', '#'], ['item', 'Item'], ['hsn', 'HSN/SAC'], ['rate', 'Rate / Item'], ['qty', 'Qty'], ['taxable', 'Taxable Value'], ['taxAmount', 'Tax Amount'], ['amount', 'Amount']],
    legend: [['index', '#'], ['item', 'Item'], ['hsn', 'HSN/SAC'], ['rate', 'Rate / Item'], ['qty', 'Qty'], ['taxable', 'Taxable Value'], ['taxAmount', 'IGST'], ['amount', 'Amount']],
    service: [['index', '#'], ['item', 'Item'], ['rate', 'Rate / Item'], ['qty', 'Qty'], ['amount', 'Amount']],
    professional: [['item', 'Item'], ['description', 'Description'], ['qty', 'Qty'], ['rate', 'Rate'], ['taxAmount', 'Tax'], ['amount', 'Amount']],
  };
  const configured = (defs[variant] || defs.compact).filter(([key]) => {
    if (key === 'hsn') return ctx.t.hsn;
    if (key === 'qty') return ctx.t.itemQty;
    if (key === 'rate') return ctx.t.rate;
    if (key === 'unit') return ctx.t.itemUnit;
    if (key === 'taxRate' || key === 'taxAmount') return ctx.showGST;
    if (key === 'taxable') return ctx.showGST || variant === 'shipping' || variant === 'landscape' || variant === 'legend';
    if (key === 'batch' || key === 'mfg' || key === 'expiry') return true;
    return true;
  });
  const columns = ctx.hasAnyDiscount
    ? [...configured.filter(([key]) => key !== 'amount'), ['discount', 'Discount'], ...configured.filter(([key]) => key === 'amount')]
    : configured;
  const value = (key, item, index, calc) => {
    switch (key) {
      case 'index': return index + 1;
      case 'item': return h(Fragment, null,
        h('div', { className: 'ref-item-name' }, item.name || '-'),
        item.description && variant !== 'professional' && h('div', { className: 'ref-item-description' }, item.description));
      case 'description': return item.description || item.notes || '—';
      case 'hsn': return item.hsn || '—';
      case 'qty': return item.quantity ?? '—';
      case 'unit': return item.unit || '—';
      case 'rate': return ctx.fmt(item.rate);
      case 'taxRate': return calc.rate ? `${calc.rate}%` : '0%';
      case 'taxable': return ctx.fmt(calc.taxable);
      case 'taxAmount': return ctx.fmt(calc.tax);
      case 'batch': return item.batchNo || item.batchNumber || '—';
      case 'mfg': return item.mfgDate || item.manufactureDate || '—';
      case 'expiry': return item.expiryDate || item.expiry || '—';
      case 'discount': return calc.discount > 0 ? ctx.fmt(calc.discount) : '—';
      case 'amount': return ctx.fmt(calc.taxable + calc.tax);
      default: return '';
    }
  };
  return h('table', { className: `ref-items ref-items-${variant}`, ...boundary },
    h('thead', null, h('tr', null, columns.map(([key, label]) => h('th', { key }, label)))),
    h('tbody', null, ctx.items.map((item, index) => {
      const calc = ctx.lineCalc(item);
      return h('tr', { key: item.id || index, ...boundary }, columns.map(([key]) => h('td', {
        key,
        className: ['index', 'hsn', 'qty', 'unit', 'taxRate'].includes(key) ? 'ref-cell-center' : ['rate', 'taxable', 'taxAmount', 'discount', 'amount'].includes(key) ? 'ref-cell-right' : '',
      }, value(key, item, index, calc))));
    })));
}

function TaxSummary({ ctx }) {
  return ctx.showHsnSummary && ctx.hsnRows?.length
    ? h('div', { className: 'ref-hsn-summary', ...boundary }, h(HsnSummaryTable, { ctx }))
    : null;
}

function ItemSummary({ ctx }) {
  const units = [...new Set((ctx.items || []).map((i) => i.unit || '').filter(Boolean))];
  const qty = roundQty((ctx.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0));
  return h('div', { className: 'ref-item-summary', ...boundary },
    `Total Items / Qty: ${ctx.items.length} / ${qty.toFixed(3)}${units.length === 1 ? ` ${units[0]}` : ''}`,
    ctx.showAmountWords && h('div', null, `Total amount (in words): ${ctx.words(ctx.totals.total)}`));
}

function FooterTerms({ ctx, signature = true, receiver = false, columns = false }) {
  return h('div', { className: `ref-terms-footer${columns ? ' ref-terms-footer-columns' : ''}`, ...boundary },
    h('div', { className: 'ref-terms-content' },
      h(RichBlock, { title: 'Notes', html: ctx.notesHtml, className: ctx.termsClassMod }),
      h(RichBlock, { title: 'Terms and Conditions', html: ctx.termsHtml, className: ctx.termsClassMod }),
      ctx.showDeclaration && h('div', { className: 'ref-declaration' }, h('strong', null, 'Declaration: '), ctx.declarationText)),
    signature && h('div', { className: 'ref-terms-signature' },
      receiver && h('div', { className: 'ref-receiver-signature' }, 'Receiver\'s Signature', h('span', null)),
      h(Signature, { ctx })));
}

function PaymentBlock({ ctx, signature = false }) {
  return h('div', { className: 'ref-payment-block', ...boundary },
    h('div', { className: 'ref-payment-bank' }, h(BankLines, { ctx }), h(UpiQr, { ctx })),
    signature && h('div', { className: 'ref-payment-signature' }, h(Signature, { ctx })));
}

function LandscapeLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-landscape-template' },
    h('div', { className: 'ref-landscape-frame' },
      h('div', { className: 'ref-landscape-title' },
        h('strong', null, ctx.invoiceTitle || 'TAX INVOICE'),
        h('span', null, docCopyLabel(ctx))),
      h('div', { className: 'ref-landscape-header', ...boundary },
        h('div', { className: 'ref-landscape-seller' }, h(Seller, { ctx })),
        h('div', { className: 'ref-landscape-customer' }, h(PartyPanel, { ctx, title: 'Customer Details', party: ctx.client, contact: true }),
          ctx.placeOfSupply && h('div', { className: 'ref-small-line' }, h('strong', null, 'Place of Supply: '), ctx.placeOfSupply),
          h('div', { className: 'ref-small-line' }, h('strong', null, 'Bill To: '), ctx.client?.name || '—'),
          ctx.shipTo?.address && h('div', { className: 'ref-small-line' }, ctx.shipTo.address)),
        h('div', { className: 'ref-landscape-meta' }, h(MetaRows, { ctx, compact: true }))),
      h(ItemTable, { ctx, variant: 'landscape' }),
      h('div', { className: 'ref-landscape-total-row', ...boundary },
        h('div', null, h(ItemSummary, { ctx }), h(BankLines, { ctx })),
        h(Totals, { ctx, compact: true, showWords: false })),
      h(TaxSummary, { ctx }),
      h('div', { className: 'ref-landscape-bottom', ...boundary },
        h('div', { className: 'ref-receiver-signature' }, 'Receiver\'s Signature', h('span', null)),
        h('div', null, h(RichBlock, { title: 'Terms and Conditions', html: ctx.termsHtml, className: ctx.termsClassMod })),
        h('div', null, h(Signature, { ctx })))));
}

function EvergreenLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-evergreen' },
    h('div', { className: 'ref-evergreen-frame' },
      h('div', { className: 'ref-evergreen-title' }, h('strong', null, ctx.invoiceTitle || 'TAX INVOICE'), h('span', null, docCopyLabel(ctx))),
      h('div', { className: 'ref-evergreen-headgrid', ...boundary },
        h('div', { className: 'ref-evergreen-seller' }, h(Seller, { ctx })),
        h('div', { className: 'ref-evergreen-topmeta' }, h(MetaRows, { ctx, compact: true, extras: false })),
        h('div', { className: 'ref-evergreen-customer' }, h(PartyPanel, { ctx, title: 'Customer Details', party: ctx.client, contact: true })),
        h('div', { className: 'ref-evergreen-shipping' }, h(PartyPanel, { ctx, title: 'Shipping address', party: ctx.shipTo || ctx.client, ship: true }))),
      h(ItemTable, { ctx, variant: 'evergreen' }),
      h('div', { className: 'ref-evergreen-taxable', ...boundary }, h('span', null, 'Taxable Amount'), h('strong', null, ctx.fmt(printedSubtotal(ctx.totals)))),
      h(Totals, { ctx, compact: true }),
      h(TaxSummary, { ctx }),
      h('div', { className: 'ref-evergreen-payment', ...boundary },
        h('div', { className: 'ref-evergreen-bank' }, h(BankLines, { ctx })),
        h('div', { className: 'ref-evergreen-qr' }, h(UpiQr, { ctx })),
        h('div', { className: 'ref-evergreen-signature' }, h(Signature, { ctx }))),
      h(FooterTerms, { ctx, signature: false, columns: true })));
}

function CompactLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-compact' },
    h('div', { className: 'ref-compact-frame' },
      h('div', { className: 'ref-compact-title' }, h('strong', null, ctx.invoiceTitle || 'TAX INVOICE'), h('span', null, docCopyLabel(ctx))),
      h('div', { className: 'ref-compact-seller', ...boundary }, h(Seller, { ctx })),
      h('div', { className: 'ref-compact-parties', ...boundary },
        h(PartyPanel, { ctx, title: 'Customer Details', party: ctx.client, contact: true }),
        h('div', { className: 'ref-compact-details' }, h('div', { className: 'ref-panel-heading' }, 'Invoice Details'), h(MetaRows, { ctx, compact: true, extras: true }),
          ctx.details?.shippingAddress && h('div', { className: 'ref-extra-address' }, h('strong', null, 'Shipping Address: '), ctx.details.shippingAddress))),
      h(ItemTable, { ctx, variant: 'compact' }),
      h(Totals, { ctx, compact: true }),
      h(TaxSummary, { ctx }),
      h('div', { className: 'ref-compact-payment', ...boundary },
        h('div', null, h(BankLines, { ctx }), h(UpiQr, { ctx }), h(RichBlock, { title: 'Notes', html: ctx.notesHtml, className: ctx.termsClassMod })),
        h('div', null, h(Signature, { ctx }))),
      h(RichBlock, { title: 'Terms and Conditions', html: ctx.termsHtml, className: ctx.termsClassMod })));
}

function BillToShipToLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-bill-to-ship-to' },
    h('div', { className: 'ref-shipping-header', ...boundary },
      h(Seller, { ctx }),
      h('div', { className: 'ref-shipping-doc' },
        h('div', { className: 'ref-document-title' }, ctx.invoiceTitle || 'TAX INVOICE'),
        h('div', { className: 'ref-copy-label' }, docCopyLabel(ctx)),
        h(MetaRows, { ctx, compact: true, includeSupply: false }))),
    h('div', { className: 'ref-shipping-parties', ...boundary },
      h(SellerPanel, { ctx, title: 'Bill From' }),
      h(PartyPanel, { ctx, title: 'Bill To', party: ctx.client, contact: true }),
      h(ShipFromPanel, { ctx, always: true }),
      h(PartyPanel, { ctx, title: 'Ship To', party: ctx.shipTo || ctx.client, ship: true, contact: true })),
    h(ItemTable, { ctx, variant: 'shipping' }),
    h('div', { className: 'ref-shipping-payment', ...boundary },
      h('div', { className: 'ref-shipping-bank' }, h(BankLines, { ctx })),
      h('div', { className: 'ref-shipping-qr' }, h(UpiQr, { ctx })),
      h('div', { className: 'ref-shipping-totals' }, h(Totals, { ctx, compact: true, showWords: false }))),
    h('div', { className: 'ref-shipping-summaryline', ...boundary }, h(ItemSummary, { ctx })),
    h(FooterTerms, { ctx }));
}

function LegendLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-legend' },
    h('div', { className: 'ref-legend-header', ...boundary },
      h(Seller, { ctx }),
      h('div', { className: 'ref-legend-right' },
        h('div', { className: 'ref-document-title' }, ctx.invoiceTitle || 'TAX INVOICE'),
        h('div', { className: 'ref-copy-label' }, docCopyLabel(ctx)),
        ctx.irnQr && h('img', { className: 'ref-legend-qr', src: ctx.irnQr, alt: 'IRN QR code' }))),
    h('div', { className: 'ref-legend-customer-meta', ...boundary },
      h('div', null, h(PartyPanel, { ctx, title: 'Customer Details', party: ctx.client, contact: true }),
        ctx.shipTo?.address && h('div', { className: 'ref-small-line' }, h('strong', null, 'Shipping address: '), ctx.shipTo.address)),
      h('div', { className: 'ref-legend-meta' }, h(MetaRows, { ctx, compact: true, extras: true }),
        ctx.einv?.irn && h('div', { className: 'ref-small-line' }, h('strong', null, 'IRN: '), ctx.einv.irn),
        ctx.einv?.ackNo && h('div', { className: 'ref-small-line' }, h('strong', null, 'Acknowledgement Number: '), ctx.einv.ackNo),
        h(ShipFromPanel, { ctx }),
        ctx.details?.shippingAddress && h('div', { className: 'ref-small-line' }, h('strong', null, 'Shipping Address: '), ctx.details.shippingAddress))),
    h(ItemTable, { ctx, variant: 'legend' }),
    h('div', { className: 'ref-legend-main-bottom', ...boundary },
      h('div', { className: 'ref-legend-payment' }, h(ItemSummary, { ctx }), h(BankLines, { ctx }), h(UpiQr, { ctx })),
      h(Totals, { ctx, compact: true, showWords: false })),
    h(TaxSummary, { ctx }),
    h(FooterTerms, { ctx }));
}

function ServiceTemplate2Layout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-service-template-2' },
    h('div', { className: 'ref-service-header', ...boundary },
      h(BrandLogo, { ctx }),
      h('div', { className: 'ref-service-title' },
        h('div', { className: 'ref-document-title' }, ctx.invoiceTitle || 'TAX INVOICE'),
        h('strong', null, `Invoice #: ${ctx.details?.invoiceNumber || ''}`))),
    h('div', { className: 'ref-service-business', ...boundary }, h(SellerDetails, { ctx })),
    h('div', { className: 'ref-service-party-meta', ...boundary },
      h(PartyPanel, { ctx, title: 'Bill To', party: ctx.client, contact: true }),
      h('div', { className: 'ref-service-meta' }, h(MetaRows, { ctx, compact: true }))),
    h(ItemTable, { ctx, variant: 'service' }),
    h('div', { className: 'ref-service-summary', ...boundary },
      h('div', { className: 'ref-service-payment' }, h(BankLines, { ctx }), h(UpiQr, { ctx }), h(ItemSummary, { ctx })),
      h(Totals, { ctx, compact: true, showWords: false })),
    h(FooterTerms, { ctx, signature: false }),
    h('div', { className: 'ref-service-receiver-signature', ...boundary }, 'Receiver\'s Signature', h('span', null)));
}

function ProfessionalLayout({ ctx }) {
  return h('div', { className: 'reference-template reference-template-professional' },
    h('div', { className: 'ref-professional-header', ...boundary },
      h(BrandLogo, { ctx }),
      h('div', { className: 'ref-professional-title' },
        h('div', { className: 'ref-document-title' }, ctx.invoiceTitle || 'TAX INVOICE'),
        h('div', { className: 'ref-copy-label' }, docCopyLabel(ctx)))),
    h('div', { className: 'ref-professional-business-contact', ...boundary },
      h('div', { className: 'ref-professional-business' }, h(SellerDetails, { ctx })),
      h('div', { className: 'ref-professional-contact' },
        ctx.profile?.phone && h('div', null, h('strong', null, 'Phone '), ctx.profile.phone),
        ctx.profile?.email && h('div', null, h('strong', null, 'Email '), ctx.profile.email),
        ctx.profile?.website && h('div', null, h('strong', null, 'Website '), ctx.profile.website))),
    h('div', { className: 'ref-professional-party-meta', ...boundary },
      h(PartyPanel, { ctx, title: 'Bill To', party: ctx.client, contact: false }),
      h(PartyPanel, { ctx, title: 'Ship To', party: ctx.shipTo || ctx.client, ship: true }),
      h('div', { className: 'ref-professional-meta' }, h('div', { className: 'ref-panel-heading' }, 'Details'), h(MetaRows, { ctx, compact: true }))),
    h(ItemTable, { ctx, variant: 'professional' }),
    h('div', { className: 'ref-professional-summary', ...boundary }, h(ItemSummary, { ctx }), h(Totals, { ctx, compact: true, showWords: false })),
    h('div', { className: 'ref-professional-payment', ...boundary },
      h('div', null, h(UpiQr, { ctx })),
      h('div', null, h(BankLines, { ctx })),
      h('div', { className: 'ref-professional-signature' }, h(Signature, { ctx }))),
    h(FooterTerms, { ctx, signature: false }),
    h('div', { className: 'ref-professional-receiver', ...boundary }, 'Receiver\'s Signature: ', h('span', null)));
}

const LAYOUTS = {
  'landscape-template': LandscapeLayout,
  evergreen: EvergreenLayout,
  compact: CompactLayout,
  'bill-to-ship-to': BillToShipToLayout,
  legend: LegendLayout,
  'service-template-2': ServiceTemplate2Layout,
  professional: ProfessionalLayout,
};

export default function InvoiceReferenceLayouts({ ctx }) {
  const Layout = LAYOUTS[ctx.templateId];
  return Layout ? h(Layout, { ctx }) : null;
}
