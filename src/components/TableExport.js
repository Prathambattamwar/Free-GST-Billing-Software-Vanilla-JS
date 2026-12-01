import { h, Fragment } from '../vanilla/dom.js';
// v1.10.77 (#85) - "all reports and statements should be downloadable in CSV,
// PDF and Excel". One set of buttons for every report table, so they all
// export the same way: CSV (toCsvLine, formula-safe), Excel (.xlsx, numbers
// stay numbers) and Print / PDF (the table alone on its own page; choose
// "Save as PDF" in the print dialog).
import { Download, FileSpreadsheet, Printer } from '../vanilla/icons.js';
import { toCsvLine } from '../utils.js';
import { toast } from './Toast.js';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const save = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const safeName = (s) => String(s || 'report').replace(/[^A-Za-z0-9 _.-]+/g, '-').replace(/\s+/g, '_').slice(0, 80);
// headers: column titles; rows: arrays of cells (numbers stay numbers).
// subtitle: one line under the title on the printed page (period, business).
export default function TableExport({ title, subtitle = '', headers, rows, filename, landscape = false }) {
    const empty = !rows || rows.length === 0;
    const name = safeName(filename || title);
    const guard = () => { if (empty) {
        toast('Nothing to export', 'warning');
        return true;
    } return false; };
    const csv = () => {
        if (guard())
            return;
        save(new Blob([[headers, ...rows].map(toCsvLine).join('\n')], { type: 'text/csv;charset=utf-8;' }), `${name}.csv`);
        toast('CSV downloaded', 'success');
    };
    const excel = async () => {
        if (guard())
            return;
        try {
            const { buildXlsx } = await import('../utils/xlsx.js');
            save(new Blob([buildXlsx([headers, ...rows], title)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${name}.xlsx`);
            toast('Excel file downloaded', 'success');
        } catch (error) {
            console.error('[GST Billing] Excel export failed to load', error);
            toast('Excel export could not load. Check your internet connection and try again.', 'error');
        }
    };
    const print = () => {
        if (guard())
            return;
        const w = window.open('', '_blank');
        if (!w) {
            toast('Allow pop-ups for this page to print the report', 'error');
            return;
        }
        const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : esc(v));
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 10mm; } body { font: 10px Arial, sans-serif; color: #000; }
      h1 { font-size: 14px; margin: 0; } p { margin: 2px 0 8px; } table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #555; padding: 3px 4px; text-align: left; } th { background: #eee; } td.n { text-align: right; white-space: nowrap; }
      </style></head><body><h1>${esc(title)}</h1><p>${esc(subtitle)}</p>
      <table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
      ${rows.map((r) => `<tr>${r.map((v) => `<td${typeof v === 'number' ? ' class="n"' : ''}>${fmt(v)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></body></html>`);
        w.document.close();
        w.focus();
        w.print();
    };
    const runAndClose = (action) => (event) => {
        action();
        const details = event.currentTarget.closest('details');
        if (details) details.open = false;
    };
    return (h("details", { className: "table-export-menu", "aria-label": `${title} export options` },
        h("summary", { className: "btn btn-secondary export-trigger", title: empty ? "No rows to export" : "Export this table", "aria-disabled": empty, onClick: (e) => { if (empty) e.preventDefault(); } },
            h(Download, { size: 15 }),
            " Export",
            h("span", { className: "export-chevron", "aria-hidden": "true" }, "▾")),
        h("div", { className: "table-export-dropdown", role: "menu" },
            h("button", { type: "button", role: "menuitem", disabled: empty, onClick: runAndClose(print), title: "Print, or Save as PDF" },
                h(Printer, { size: 15 }), " Print / PDF"),
            h("button", { type: "button", role: "menuitem", disabled: empty, onClick: runAndClose(excel), title: "Excel (.xlsx)" },
                h(FileSpreadsheet, { size: 15 }), " Excel workbook"),
            h("button", { type: "button", role: "menuitem", disabled: empty, onClick: runAndClose(csv), title: "CSV" },
                h(Download, { size: 15 }), " CSV file"))));
}
