import { h } from '../vanilla/dom.js';
import Dashboard from './Dashboard.js';

// Each item in the Quotations menu is a separate register route. The shared
// register engine is deliberately mounted with a fixed document preset so its
// list, counts, search, cancelled records and trash are isolated by document.
const SECTION_PRESETS = Object.freeze({
    quotations: Object.freeze({ type: 'quotation', heading: 'Quotations', newLabel: 'New Quotation', folder: 'invoices' }),
    salesorders: Object.freeze({ type: 'all', folder: 'orders', heading: 'Sales Orders', newLabel: 'New Sales Order' }),
    proforma: Object.freeze({ type: 'proforma', heading: 'Pro Forma Invoices', newLabel: 'New Pro Forma Invoice', folder: 'invoices' }),
    deliverychallans: Object.freeze({ type: 'delivery-challan', heading: 'Delivery Challans', newLabel: 'New Delivery Challan', folder: 'invoices' }),
});

export const DOCUMENT_SECTION_IDS = Object.freeze(Object.keys(SECTION_PRESETS));

export default function DocumentSectionView({ section, ...props }) {
    const preset = SECTION_PRESETS[section];
    if (!preset) return null;
    return h('div', {
        className: 'document-register-route',
        'data-document-section': section,
        key: `document-register-${section}`,
    }, h(Dashboard, {
        ...props,
        key: `document-register-list-${section}`,
        initialPreset: preset,
    }));
}
