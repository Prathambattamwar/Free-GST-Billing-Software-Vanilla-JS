// v1.10.86 (#188) - keeping an A4 / A5 invoice inside its paper.
//
// The item table is laid out by the browser (table-layout: auto), and amount
// columns never wrap. With every column on (HSN, qty, rate, discount, CGST %
// and amount, SGST % and amount) and large amounts, the columns need more
// room than the sheet has: the table ran into the right margin, or past the
// sheet, and the PDF of a too-wide sheet was shrunk as a whole, leaving the
// invoice small with a blank strip down the right. Now the table steps down
// to tighter padding and a smaller figure size, only as far as it has to.

export const TABLE_FIT_LEVELS = 3;
// Keep enough room for useful descriptions while still allowing a fully
// fixed-layout fallback for GST tables with many tax columns.
export const MIN_NAME_WIDTH = 104;

// measure(level) -> { table, room, name } in CSS px, after applying `level`
// (0 = as designed). Returns the first level at which the table fits.
export function pickTableFitLevel(measure) {
  for (let level = 0; level <= TABLE_FIT_LEVELS; level++) {
    const { table = 0, room = Infinity, name = Infinity } = measure(level) || {};
    if (table <= room + 1 && name >= MIN_NAME_WIDTH) return level;
  }
  return TABLE_FIT_LEVELS;
}

// The room an item table has inside its parent (unscaled layout px, so the
// preview's zoom transform does not matter).
function tableRoom(table) {
  const parent = table.parentElement;
  if (!parent) return Infinity;
  const p = getComputedStyle(parent);
  const t = getComputedStyle(table);
  const px = (v) => parseFloat(v) || 0;
  return parent.clientWidth - px(p.paddingLeft) - px(p.paddingRight) - px(t.marginLeft) - px(t.marginRight);
}

// Sets data-table-fit on the invoice root (removed when the table fits as
// designed). Safe to call on every render: it only reads and writes one
// attribute.
export function fitItemTable(root) {
  if (!root || typeof getComputedStyle === 'undefined') return 0;
  // The item table, and the HSN tax summary of the grid designs.
  const tables = [...root.querySelectorAll('table.inv-table, table.inv-hsn-summary, .grid-inv table.grid-items')];
  if (!tables.length) { root.removeAttribute('data-table-fit'); return 0; }
  const level = pickTableFitLevel((lvl) => {
    if (lvl) root.setAttribute('data-table-fit', String(lvl)); else root.removeAttribute('data-table-fit');
    const name = tables[0].querySelector('tbody .inv-td-name');
    // The table that overflows the most decides.
    const over = tables.map((t) => ({ table: Math.max(t.offsetWidth || 0, t.scrollWidth || 0), room: tableRoom(t) })).sort((a, b) => (b.table - b.room) - (a.table - a.room))[0];
    return { ...over, name: name ? name.offsetWidth : Infinity };
  });
  if (level) root.setAttribute('data-table-fit', String(level)); else root.removeAttribute('data-table-fit');
  return level;
}

// PDF placement must never exceed the paper width. Values above 100% are
// capped by the exporter; this helper normalises older saved preferences.
export function pdfScalePlan(paperWidthMm, scale) {
  const s = Number.isFinite(scale) && scale > 0 ? Math.min(1, Math.max(0.5, scale)) : 1;
  return { layoutWidthMm: paperWidthMm, placeScale: s };
}
