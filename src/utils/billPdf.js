// v1.10.86 - one invoice as a PDF Blob, made from its saved data (moved out
// of Dashboard.jsx, where it was made for the WhatsApp button, so the Clients
// account's WhatsApp button sends the same PDF). The A4 page helpers moved
// with it; Dashboard's Bulk PDF imports them from here.
import { INVOICE_TYPES, getPaperSize } from '../utils.js';
import { getPrintSettings } from './printSettings.js';
import { getDocumentTemplateId, getDocumentPaperSize } from './documentTemplates.js';
import { fitItemTable } from './invoiceFit.js';

// v1.10.79 - put a captured invoice on A4 pages. It used to be drawn into one
// page whatever its height (`Math.min(h, 297)`), so a long invoice shared on
// WhatsApp or in Bulk PDF came out squashed into a single page. Now each
// 297 mm slice is its own page.
// `breaks` are canvas heights where a page may end (row and block bottoms,
// see safeBreaks): a page ends at the last one that fits, so rows and the
// signature are not cut in half.
export function addCanvasAsA4Pages(doc, canvas, startOnNewPage, breaks = [], paper = {}) {
  const pageW = Number(paper.pageWidthMm) > 0 ? Number(paper.pageWidthMm) : 210;
  const pageH = Number(paper.pageHeightMm) > 0 ? Number(paper.pageHeightMm) : 297;
  const slicePx = Math.floor((canvas.width * pageH) / pageW);
  for (let y = 0, page = 0; y < canvas.height; page++) {
    let h = Math.min(slicePx, canvas.height - y);
    if (y + h < canvas.height) {
      const cut = breaks.filter((b) => b > y + slicePx * 0.5 && b <= y + slicePx).pop();
      if (cut) h = cut - y;
    }
    if (page > 0 && h < 4) break; // a sliver of white margin is not worth a page
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = h;
    const ctx = slice.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    if (page > 0 || startOnNewPage) doc.addPage();
    doc.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pageW, (h * pageW) / canvas.width, undefined, 'FAST');
    y += h;
  }
}

// Heights (in canvas pixels) where a page may end: the bottom of each table
// row and of each block the editor's own PDF also keeps whole.
export function safeBreaks(el, canvas) {
  const top = el.getBoundingClientRect().top;
  const scale = canvas.height / Math.max(1, el.getBoundingClientRect().height);
  return [...el.querySelectorAll('tr, .inv-footer-block, [data-pdf-page-boundary], .inv-signature')]
    .map((n) => Math.round((n.getBoundingClientRect().bottom - top) * scale))
    .filter((b) => b > 0 && b < canvas.height)
    .sort((a, b) => a - b);
}

export async function billPdfBlob(bill) {
  const data = bill.data || {};
  const { jsPDF } = await import('jspdf');
  const html2canvas = (await import('html2canvas')).default;
  const InvoicePreviewMod = await import('../components/InvoicePreview.js');
  const settings = getPrintSettings();
  const category = data.invoiceType === 'quotation' ? 'quotation' : 'invoice';
  const templateId = getDocumentTemplateId(category, settings, data.invoiceOptions || {});
  const paperKey = getDocumentPaperSize(category, templateId, data.invoiceOptions?.paperSize);
  const paperCfg = getPaperSize(paperKey, data.invoiceOptions || {});
  const { createRoot } = await import('../vanilla/client.js');
  const { createElement } = await import('../vanilla/dom.js');
  const container = document.createElement('div');
  const paperWidthPx = Math.ceil((Number(paperCfg.widthMm) || 210) * 96 / 25.4);
  // Match the off-screen host to the actual paper width. A fixed 794px host
  // made landscape pages (297mm) overflow their parent and could be cropped
  // by html2canvas before jsPDF ever placed the image.
  container.style.cssText = `position:fixed;left:-99999px;top:0;width:${paperWidthPx}px;min-width:${paperWidthPx}px;background:#fff;overflow:visible;`;
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    await new Promise((resolve) => {
      root.render(createElement(InvoicePreviewMod.default, {
        profile: data.profile, client: data.client, details: data.details, items: data.items,
        totals: data.totals, invoiceType: data.invoiceType, customTerms: data.customTerms,
        customNotes: data.customNotes, extraSections: data.extraSections, options: data.invoiceOptions,
        cancelled: bill.status === 'cancelled', einvoice: bill.einvoice,
        templateCategory: data.invoiceType === 'quotation' ? 'quotation' : 'invoice',
      }));
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 100)));
    });
    const capScale = Math.min(4, Math.max(2, Math.round((window.devicePixelRatio || 1) * 1.2)));
    const invoiceRoot = container.firstElementChild || container;
    // The standalone Saved Invoices / Dashboard / Clients sharing renderer
    // must use the same table-fit rules and paper size as InvoiceGenerator.
    // Previously this path always made a portrait A4 PDF, so landscape, A5 and
    // narrow invoices were silently squeezed into the wrong page geometry.
    fitItemTable(invoiceRoot);
    invoiceRoot.style.boxSizing = 'border-box';
    const captureWidth = Math.max(1, invoiceRoot.clientWidth || invoiceRoot.offsetWidth || invoiceRoot.scrollWidth || 1);
    // Inline same-origin stylesheets into html2canvas's clone. This is the
    // same protection used by the editor's PDF builder; without it, saved
    // invoice/WhatsApp exports could lose the selected template CSS.
    const cssParts = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = sheet.cssRules;
        if (rules) for (const rule of Array.from(rules)) cssParts.push(rule.cssText);
      } catch { /* cross-origin font stylesheets are non-essential */ }
    }
    const canvas = await html2canvas(invoiceRoot, {
      scale: capScale, backgroundColor: '#ffffff', useCORS: false, logging: false,
      width: captureWidth,
      // Avoid activating mobile media queries for A5 or custom paper widths.
      windowWidth: Math.max(1024, Number(window.innerWidth) || 0, captureWidth),
      height: invoiceRoot.scrollHeight, windowHeight: Math.max(1, invoiceRoot.scrollHeight),
      onclone: (clonedDoc) => {
        if (cssParts.length) {
          const style = clonedDoc.createElement('style');
          style.setAttribute('data-fgsb-inlined', '1');
          style.textContent = cssParts.join('\n');
          (clonedDoc.head || clonedDoc.documentElement).appendChild(style);
        }
        const clonedInvoice = clonedDoc.getElementById('invoice-preview');
        if (clonedInvoice) {
          clonedInvoice.style.width = `${paperCfg.widthMm}mm`;
          clonedInvoice.style.maxWidth = `${paperCfg.widthMm}mm`;
          clonedInvoice.style.boxSizing = 'border-box';
          clonedInvoice.style.overflowX = 'hidden';
          clonedInvoice.style.overflowY = 'visible';
          clonedInvoice.style.border = 'none';
          clonedInvoice.style.boxShadow = 'none';
          clonedInvoice.style.borderRadius = '0';
          if (settings.pdfDarkenOnPrint !== false) clonedInvoice.classList.add('printing-mode');
        }
      },
    });
    const doc = new jsPDF({
      orientation: paperCfg.jsPdfOrientation || 'portrait',
      unit: 'mm', format: paperCfg.jsPdfFormat || 'a4', compress: true,
    });
    addCanvasAsA4Pages(doc, canvas, false, safeBreaks(invoiceRoot, canvas), {
      pageWidthMm: paperCfg.widthMm, pageHeightMm: paperCfg.heightMm,
    });
    return doc.output('blob');
  } finally {
    root.unmount();
    document.body.removeChild(container);
  }
}

// "Tax Invoice INV-2026-27-0012.pdf": the name the client sees in the chat.
export function billPdfName(bill) {
  const label = INVOICE_TYPES[bill.invoiceType || 'tax-invoice']?.label || 'Invoice';
  return `${label} ${String(bill.invoiceNumber || '').replace(/[\\/:*?"<>|]+/g, '-')}.pdf`;
}
