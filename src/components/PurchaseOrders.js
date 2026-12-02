import { h, Fragment } from '../vanilla/dom.js';
// v1.10.83 (#112) - the Purchase orders tab of Purchases: the list, View, and
// the PO as a PDF to print or send. The form is the purchase bill form in PO
// mode (PurchaseBills.jsx), which owns saving, Convert and Cancel.
import { useState } from '../vanilla/dom.js';
import { ClipboardList, Search, X, Eye, Edit3, Copy, Ban, FileText, Download, Printer, MessageCircle, Mail } from '../vanilla/icons.js';
import ActionsMenu from './ActionsMenu.js';
import { formatCurrency, splitPurchaseTax, parseLocalDate, numberToWords } from '../utils.js';
import { purchaseTotals, poStatus, PO_STATUS_LABELS, purchaseLineTax } from '../utils/purchaseOrders.js';
import { getPrintSettings } from '../utils/printSettings.js';
import { getDocumentTemplate, getDocumentTemplateId } from '../utils/documentTemplates.js';
import { sendPdfOnWhatsApp } from '../utils/share.js';
import { toast } from './Toast.js';
import HelpButton from './HelpButton.js';
const STATUS_COLORS = {
    open: { bg: 'rgba(37, 99, 235, 0.14)', color: '#3b82f6' },
    'partly-received': { bg: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b' },
    received: { bg: 'rgba(5, 150, 105, 0.14)', color: '#059669' },
    cancelled: { bg: 'rgba(100, 116, 139, 0.16)', color: '#94a3b8' },
};
const showDate = (d) => (d ? parseLocalDate(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const fmt = (n) => (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// v1.10.85 (#171) - after any line discount.
const lineAmount = (it) => purchaseLineTax({ ...it, quantity: Number(it.quantity) || 0, rate: Number(it.rate) || 0 }).amount;
// Same accent colour the purchase bill PDF uses.
function accentRGB(ps, template) {
    const source = ps?.userColorsEnabled ? (ps.pdfAccent || template?.accent) : template?.accent;
    const hex = String(source || '#1e40af').replace('#', '');
    return /^[0-9a-f]{6}$/i.test(hex) ? [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) : [30, 64, 175];
}
// The PO as an A4 PDF: your business at the top, the supplier, the items, the
// GST split, terms and a signature box. jsPDF only, like the purchase bill PDF.
async function buildPoPdf(po, profile) {
    const { jsPDF } = await import('jspdf');
    const ps = getPrintSettings();
    const templateId = getDocumentTemplateId('purchase', ps);
    const template = getDocumentTemplate(templateId);
    const isLandscape = templateId === 'landscape-template';
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: isLandscape ? 'landscape' : 'portrait' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const L = 15, R = pageWidth - 15, contentW = R - L;
    const accent = accentRGB(ps, template);
    const t = purchaseTotals(po.items);
    let y = 18;
    // Business (left) and the title with PO details (right).
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(0);
    doc.setTextColor(...accent);
    doc.text('PURCHASE ORDER', R, y, { align: 'right' });
    doc.setFontSize(14);
    const nameLines = doc.splitTextToSize(profile?.businessName || '', 105);
    nameLines.forEach((line, i) => doc.text(line, L, y + i * 6));
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80);
    let ly = y + Math.max(1, nameLines.length) * 6;
    const bizLines = [
        ...doc.splitTextToSize(profile?.address || '', 105),
        profile?.state ? `State: ${profile.state}` : '',
        profile?.gstin ? `GSTIN: ${profile.gstin}` : '',
        [profile?.phone && `Phone: ${profile.phone}`, profile?.email].filter(Boolean).join('   '),
    ].filter(Boolean);
    bizLines.forEach(line => { doc.text(line, L, ly); ly += 4.5; });
    let ry = y + 8;
    doc.setFontSize(10);
    doc.setTextColor(0);
    [['PO No', po.poNumber || '-'], ['PO date', showDate(po.date) || '-'], ...(po.expectedDate ? [['Expected by', showDate(po.expectedDate)]] : [])]
        .forEach(([k, v]) => { doc.setFont('helvetica', 'normal'); doc.text(`${k}:`, R - 45, ry); doc.setFont('helvetica', 'bold'); doc.text(String(v), R, ry, { align: 'right' }); ry += 5; });
    y = Math.max(ly, ry) + 3;
    doc.setDrawColor(...accent);
    doc.setLineWidth(0.5);
    doc.line(L, y, R, y);
    y += 7;
    // Supplier
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text('TO (SUPPLIER)', L, y);
    y += 5;
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text(po.supplierName || '-', L, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(60);
    if (po.supplierAddress)
        doc.splitTextToSize(po.supplierAddress, Math.min(150, contentW * 0.68)).forEach(line => { doc.text(line, L, y); y += 4.5; });
    if (po.supplierGstin) {
        doc.text(`GSTIN: ${po.supplierGstin}`, L, y);
        y += 4.5;
    }
    doc.text(po.interstate ? 'Inter-state supply (IGST)' : 'Within the state (CGST + SGST)', L, y);
    y += 8;
    // Items
    const cols = {
        n: L, d: L + 7, h: L + contentW * 0.43,
        q: L + contentW * 0.60, u: L + contentW * 0.63,
        r: L + contentW * 0.78, g: L + contentW * 0.87,
    };
    const descriptionWidth = Math.max(35, cols.h - cols.d - 8);
    const head = () => {
        doc.setFillColor(...accent);
        doc.rect(L, y - 4.2, contentW, 7.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text('#', cols.n, y);
        doc.text('Description', cols.d, y);
        doc.text('HSN', cols.h, y);
        doc.text('Qty', cols.q, y, { align: 'right' });
        doc.text('Unit', cols.u, y);
        doc.text('Rate', cols.r, y, { align: 'right' });
        doc.text('GST%', cols.g, y, { align: 'right' });
        doc.text('Amount', R, y, { align: 'right' });
        y += 2;
        doc.setLineWidth(0.2);
        doc.setDrawColor(...accent);
        doc.line(L, y, R, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
    };
    head();
    (po.items || []).forEach((it, idx) => {
        const name = doc.splitTextToSize(String(it.name || '-'), descriptionWidth);
        const rowH = Math.max(6, name.length * 4.5);
        if (y + rowH > pageHeight - 18) {
            doc.addPage();
            y = 20;
            head();
        }
        doc.text(String(idx + 1), cols.n, y);
        name.forEach((line, i) => doc.text(line, cols.d, y + i * 4.5));
        doc.text(String(it.hsn || '-'), cols.h, y);
        doc.text(String(it.quantity || 0), cols.q, y, { align: 'right' });
        doc.text(String(it.unit || ''), cols.u, y);
        doc.text(fmt(it.rate), cols.r, y, { align: 'right' });
        doc.text(`${Number(it.taxPercent) || 0}%`, cols.g, y, { align: 'right' });
        doc.text(fmt(lineAmount(it)), R, y, { align: 'right' });
        y += rowH;
    });
    // Totals
    if (y > pageHeight - 67) {
        doc.addPage();
        y = 20;
    }
    y += 2;
    doc.setDrawColor(...accent);
    doc.setLineWidth(0.4);
    doc.line(L + contentW * 0.62, y, R, y);
    y += 6;
    doc.setFontSize(9);
    doc.setTextColor(60);
    const split = splitPurchaseTax(t.tax, !!po.interstate);
    const rows = [['Taxable value', t.taxable],
        ...(po.interstate ? [['IGST', split.igst]] : [['CGST', split.cgst], ['SGST', split.sgst]]),
        ...(t.cess > 0.005 ? [['Cess', t.cess]] : [])];
    rows.forEach(([k, v]) => { doc.text(k, L + contentW * 0.62, y); doc.text(fmt(v), R, y, { align: 'right' }); y += 5; });
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.line(L + contentW * 0.62, y - 2, R, y - 2);
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text('TOTAL (INR)', L + contentW * 0.62, y);
    doc.text(fmt(t.finalTotal), R, y, { align: 'right' });
    y += 6;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(80);
    doc.splitTextToSize(numberToWords(Math.round(t.finalTotal * 100) / 100), R - L).forEach(line => { doc.text(line, L, y); y += 4.2; });
    y += 4;
    // Terms
    if (po.note) {
        const lines = doc.splitTextToSize(po.note, R - L);
        if (y + 6 + lines.length * 4.5 > pageHeight - 35) {
            doc.addPage();
            y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(0);
        doc.text('Notes / terms', L, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(60);
        lines.forEach(line => { doc.text(line, L, y); y += 4.5; });
    }
    // Signature, bottom right.
    if (y > pageHeight - 48) {
        doc.addPage();
        y = 20;
    }
    const sy = Math.max(y + 8, pageHeight - 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0);
    doc.text(`For ${profile?.businessName || ''}`, R, sy, { align: 'right' });
    const sig = profile?.signature || (ps.signatureShow !== false ? ps.signatureImage : '');
    if (sig && /^data:image\/(png|jpe?g)/i.test(sig)) {
        try {
            const p = doc.getImageProperties(sig);
            const h = 14, w = Math.min(50, (p.width / p.height) * h);
            doc.addImage(sig, R - w, sy + 2, w, h);
        }
        catch { /* an unreadable image leaves the space blank for a pen */ }
    }
    doc.setFont('helvetica', 'normal');
    doc.text('Authorised signatory', R, sy + 22, { align: 'right' });
    return doc;
}
const pdfName = (po) => `${String(po.poNumber || 'Purchase-order').replace(/[^A-Za-z0-9._-]/g, '_')}.pdf`;
// Text for WhatsApp and email: what is ordered and the total.
function poMessage(po, profile) {
    const t = purchaseTotals(po.items);
    return [
        `*Purchase order ${po.poNumber}*`,
        profile?.businessName ? `From: ${profile.businessName}` : '',
        `Date: ${showDate(po.date)}${po.expectedDate ? `   Expected by: ${showDate(po.expectedDate)}` : ''}`,
        '',
        ...(po.items || []).map((it, i) => `${i + 1}. ${it.name} - ${it.quantity}${it.unit ? ` ${it.unit}` : ''} @ ${formatCurrency(it.rate)}`),
        '',
        `*Total: ${formatCurrency(t.finalTotal)}* (with GST)`,
        po.note ? `\nNotes: ${po.note}` : '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
}
export default function PurchaseOrders({ orders, purchases, ownerProfile, onNew, onEdit, onConvert, onDuplicate, onCancel }) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [viewPo, setViewPo] = useState(null);
    const rows = orders.map(po => ({ po, status: poStatus(po, purchases) }));
    const q = search.trim().toLowerCase();
    const filtered = rows.filter(({ po, status }) => (!statusFilter || status === statusFilter) &&
        (!q || [po.poNumber, po.supplierName, po.supplierGstin].some(v => String(v || '').toLowerCase().includes(q))));
    const downloadPdf = async (po) => {
        try {
            (await buildPoPdf(po, ownerProfile)).save(pdfName(po));
        }
        catch (err) {
            console.error('PO PDF failed:', err);
            toast('Could not make the PDF', 'error');
        }
    };
    const printPdf = async (po) => {
        try {
            const doc = await buildPoPdf(po, ownerProfile);
            doc.autoPrint();
            // A blocked pop-up still gets the file, as a download.
            if (!window.open(doc.output('bloburl'), '_blank'))
                doc.save(pdfName(po));
        }
        catch (err) {
            console.error('PO print failed:', err);
            toast('Could not make the PDF', 'error');
        }
    };
    // v1.10.86 - the PDF goes along: the Share sheet on a phone, copied for
    // Ctrl+V in the chat on the PC (utils/share.js sendPdfOnWhatsApp).
    const shareWhatsApp = (po) => sendPdfOnWhatsApp({
        phone: '', toast,
        prepare: async () => ({ blob: (await buildPoPdf(po, ownerProfile)).output('blob'), fileName: pdfName(po), message: poMessage(po, ownerProfile) }),
    });
    const shareEmail = (po) => {
        const subject = `Purchase order ${po.poNumber}${ownerProfile?.businessName ? ` from ${ownerProfile.businessName}` : ''}`;
        const body = `Dear ${po.supplierName || 'Sir/Madam'},\n\nPlease supply the following.\n\n${poMessage(po, ownerProfile).replace(/\*/g, '')}\n\nRegards`;
        window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
    };
    const view = viewPo ? rows.find(r => r.po.id === viewPo) : null;
    return (h(Fragment, null,
        h("div", { className: "glass-panel p-4 mb-6" },
            h("div", { style: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' } },
                h("div", { className: "search-box", style: { maxWidth: '300px' } },
                    h(Search, { size: 16, className: "search-icon" }),
                    h("input", { type: "text", placeholder: "Search PO number, supplier...", value: search, onChange: e => setSearch(e.target.value), className: "search-input", "aria-label": "Search purchase orders" })),
                h("select", { className: "filter-select", value: statusFilter, onChange: e => setStatusFilter(e.target.value), "aria-label": "Status" },
                    h("option", { value: "" }, "All statuses"),
                    Object.entries(PO_STATUS_LABELS).map(([k, label]) => h("option", { key: k, value: k }, label))),
                (search || statusFilter) && (h("button", { className: "icon-btn icon-btn-red", onClick: () => { setSearch(''); setStatusFilter(''); }, title: "Clear filters", "aria-label": "Clear filters" },
                    h(X, { size: 15 }))))),
        h("div", { className: "glass-panel" },
            h("div", { className: "table-header" },
                h("h3", null,
                    "Purchase orders ",
                    h(HelpButton, { title: "Purchase orders", doc: "purchases#po-list", size: 16, style: { marginLeft: 6 } }))),
            filtered.length === 0 ? (h("div", { className: "empty-state" },
                h(ClipboardList, { size: 48 }),
                h("p", null, orders.length === 0 ? 'No purchase orders yet.' : 'No purchase orders match your filters.'),
                orders.length === 0 && h("button", { className: "btn btn-primary", onClick: onNew }, "New purchase order"))) : (h("div", { className: "table-scroll" },
                h("table", { className: "data-table", style: { minWidth: '760px' } },
                    h("thead", null,
                        h("tr", null,
                            h("th", null, "PO number"),
                            h("th", null, "Date"),
                            h("th", null, "Supplier"),
                            h("th", null, "Expected"),
                            h("th", { style: { textAlign: 'right' } }, "Total"),
                            h("th", null, "Status"),
                            h("th", { className: "col-center" }, "Actions"))),
                    h("tbody", null, filtered.map(({ po, status }) => {
                        // Received and cancelled orders are read-only: View and
                        // Duplicate, as for a converted quotation.
                        const readOnly = status === 'received' || status === 'cancelled';
                        const sc = STATUS_COLORS[status];
                        return (h("tr", { key: po.id },
                            h("td", null,
                                h("span", { className: "invoice-badge" }, po.poNumber)),
                            h("td", { className: "text-muted" }, showDate(po.date)),
                            h("td", { className: "font-medium" }, po.supplierName),
                            h("td", { className: "text-muted" }, showDate(po.expectedDate) || '-'),
                            h("td", { style: { textAlign: 'right' }, className: "font-bold" }, formatCurrency(purchaseTotals(po.items).finalTotal)),
                            h("td", null,
                                h("span", { className: "type-badge", style: { background: sc.bg, color: sc.color } }, PO_STATUS_LABELS[status])),
                            h("td", null,
                                h("div", { className: "table-actions", style: { justifyContent: 'center' } },
                                    h("button", { className: "icon-btn icon-btn-blue", onClick: () => setViewPo(po.id), title: "View", "aria-label": `View ${po.poNumber}` },
                                        h(Eye, { size: 15 })),
                                    status === 'open' && (h("button", { className: "icon-btn icon-btn-blue", onClick: () => onEdit(po), title: "Edit", "aria-label": `Edit ${po.poNumber}` },
                                        h(Edit3, { size: 15 }))),
                                    !readOnly && (h("button", { className: "icon-btn icon-btn-green", onClick: () => onConvert(po), title: "Convert to purchase bill", "aria-label": `Convert ${po.poNumber} to purchase bill` },
                                        h(FileText, { size: 15 }))),
                                    h(ActionsMenu, { label: `More actions for ${po.poNumber}`, items: [
                                            { label: 'Duplicate', icon: Copy, onClick: () => onDuplicate(po) },
                                            { label: 'Print', icon: Printer, onClick: () => printPdf(po), hidden: readOnly },
                                            { label: 'Download PDF', icon: Download, onClick: () => downloadPdf(po), hidden: readOnly },
                                            { label: 'WhatsApp', icon: MessageCircle, tone: 'green', onClick: () => shareWhatsApp(po), hidden: readOnly },
                                            { label: 'Email', icon: Mail, onClick: () => shareEmail(po), hidden: readOnly },
                                            { label: 'Cancel order', icon: Ban, tone: 'danger', onClick: () => onCancel(po), hidden: readOnly },
                                        ] })))));
                    })))))),
        view && (() => {
            const { po, status } = view;
            const t = purchaseTotals(po.items);
            const split = splitPurchaseTax(t.tax, !!po.interstate);
            const readOnly = status === 'received' || status === 'cancelled';
            const close = () => setViewPo(null);
            const muted = { color: 'var(--text-muted)' };
            return (h("div", { className: "modal-overlay", onClick: close },
                h("div", { className: "modal-content", onClick: e => e.stopPropagation(), style: { maxWidth: 720 } },
                    h("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' } },
                        h("h3", { className: "section-title", style: { margin: 0 } },
                            "Purchase order \u00B7 ",
                            po.poNumber,
                            " ",
                            h(HelpButton, { title: "Viewing and sending a purchase order", doc: "purchases#po-view", size: 16, style: { marginLeft: 6 } })),
                        h("button", { className: "icon-btn", onClick: close, title: "Close", "aria-label": "Close" },
                            h(X, { size: 18 }))),
                    h("div", { style: { fontSize: '0.85rem', ...muted, marginBottom: '1rem' } },
                        showDate(po.date),
                        po.expectedDate ? ` · Expected by ${showDate(po.expectedDate)}` : '',
                        " \u00B7 ",
                        PO_STATUS_LABELS[status],
                        " \u00B7 ",
                        po.interstate ? 'Inter-state (IGST)' : 'Within the state (CGST + SGST)'),
                    h("div", { style: { background: 'var(--bg-secondary)', padding: '0.75rem 1rem', borderRadius: 6, marginBottom: '1rem' } },
                        h("div", { style: { fontSize: '0.72rem', ...muted, textTransform: 'uppercase', marginBottom: 4 } }, "Supplier"),
                        h("div", { style: { fontWeight: 600 } }, po.supplierName || '-'),
                        po.supplierAddress && h("div", { style: { fontSize: '0.85rem', ...muted } }, po.supplierAddress),
                        po.supplierGstin && h("div", { style: { fontSize: '0.82rem' } },
                            "GSTIN: ",
                            h("strong", null, po.supplierGstin))),
                    h("div", { style: { overflowX: 'auto', maxHeight: 260, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6, marginBottom: '1rem' } },
                        h("table", { className: "data-table", style: { fontSize: '0.82rem', width: '100%', minWidth: 520 } },
                            h("thead", null,
                                h("tr", null,
                                    h("th", null, "#"),
                                    h("th", null, "Description"),
                                    h("th", null, "HSN"),
                                    h("th", { style: { textAlign: 'right' } }, "Qty"),
                                    h("th", null, "Unit"),
                                    h("th", { style: { textAlign: 'right' } }, "Rate"),
                                    h("th", { style: { textAlign: 'right' } }, "GST%"),
                                    h("th", { style: { textAlign: 'right' } }, "Amount"))),
                            h("tbody", null, (po.items || []).map((it, idx) => (h("tr", { key: idx },
                                h("td", { style: muted }, idx + 1),
                                h("td", { style: { whiteSpace: 'normal', wordBreak: 'break-word' } }, it.name),
                                h("td", { style: muted }, it.hsn || '-'),
                                h("td", { style: { textAlign: 'right' } }, it.quantity),
                                h("td", { style: muted }, it.unit || ''),
                                h("td", { style: { textAlign: 'right' } }, formatCurrency(it.rate || 0)),
                                h("td", { style: { textAlign: 'right' } },
                                    Number(it.taxPercent) || 0,
                                    "%"),
                                h("td", { style: { textAlign: 'right', fontWeight: 600 } }, formatCurrency(lineAmount(it))))))))),
                    h("div", { style: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.35rem 1rem', fontSize: '0.9rem', maxWidth: 320, marginLeft: 'auto' } },
                        h("span", { style: muted }, "Taxable value"),
                        h("span", { style: { textAlign: 'right' } }, formatCurrency(t.taxable)),
                        po.interstate ? (h(Fragment, null,
                            h("span", { style: muted }, "IGST"),
                            h("span", { style: { textAlign: 'right' } }, formatCurrency(split.igst)))) : (h(Fragment, null,
                            h("span", { style: muted }, "CGST"),
                            h("span", { style: { textAlign: 'right' } }, formatCurrency(split.cgst)),
                            h("span", { style: muted }, "SGST"),
                            h("span", { style: { textAlign: 'right' } }, formatCurrency(split.sgst)))),
                        t.cess > 0.005 && h(Fragment, null,
                            h("span", { style: muted }, "Cess"),
                            h("span", { style: { textAlign: 'right' } }, formatCurrency(t.cess))),
                        h("span", { style: { borderTop: '2px solid var(--text)', paddingTop: 6, fontWeight: 700 } }, "TOTAL"),
                        h("span", { style: { borderTop: '2px solid var(--text)', paddingTop: 6, textAlign: 'right', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text)' } }, formatCurrency(t.finalTotal))),
                    po.note && h("p", { style: { fontSize: '0.82rem', ...muted, marginTop: '1rem', whiteSpace: 'pre-wrap' } },
                        "Notes / terms: ",
                        po.note),
                    h("div", { style: { display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' } },
                        h("button", { className: "btn btn-secondary", onClick: close }, "Close"),
                        h("button", { className: "btn btn-secondary", onClick: () => { close(); onDuplicate(po); } },
                            h(Copy, { size: 14 }),
                            " Duplicate"),
                        !readOnly && h(Fragment, null,
                            status === 'open' && h("button", { className: "btn btn-secondary", onClick: () => { close(); onEdit(po); } },
                                h(Edit3, { size: 14 }),
                                " Edit"),
                            h("button", { className: "btn btn-secondary", onClick: () => shareWhatsApp(po) },
                                h(MessageCircle, { size: 14 }),
                                " WhatsApp"),
                            h("button", { className: "btn btn-secondary", onClick: () => shareEmail(po) },
                                h(Mail, { size: 14 }),
                                " Email"),
                            h("button", { className: "btn btn-secondary", onClick: () => printPdf(po) },
                                h(Printer, { size: 14 }),
                                " Print"),
                            h("button", { className: "btn btn-secondary", onClick: () => downloadPdf(po) },
                                h(Download, { size: 14 }),
                                " Download PDF"),
                            h("button", { className: "btn btn-primary", onClick: () => { close(); onConvert(po); } },
                                h(FileText, { size: 14 }),
                                " Convert to purchase bill"))))));
        })()));
}
