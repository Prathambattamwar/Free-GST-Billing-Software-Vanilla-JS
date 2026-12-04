import { h } from '../vanilla/dom.js';
import { ChevronDown } from '../vanilla/icons.js';
import { menuGroups, closedGroups, toggleGroup } from '../utils/menuGroups.js';
import { getMenuOrder, getMenuClosed, setMenuClosed } from '../store.js';
import { rollupDot } from '../utils/attention.js';

// Icon-led parent categories follow the navigation hierarchy in the supplied
// reference. The destinations underneath remain the real screens in this app.
// Icon URLs from Icons8 (custom brand set):
const GROUP_ICONS = {
    revenue: 'https://img.icons8.com/plumpy/24/Profitability.png',
    'quotations-plus': 'https://img.icons8.com/external-icongeek26-outline-icongeek26/64/external-Quotation-e-commerce-icongeek26-outline-icongeek26.png',
    buying: 'https://img.icons8.com/external-basicons-solid-edtgraphics/50/1A1A1A/external-Purchases-delivery-basicons-solid-edtgraphics.png',
    expenses: 'https://img.icons8.com/dotty-filled/80/1A1A1A/services.png',
    catalog: 'https://img.icons8.com/dotty-filled/80/1A1A1A/services.png',
    payments: 'https://img.icons8.com/ios-filled/50/card-in-use-1.png',
    customers: 'https://img.icons8.com/material-rounded/48/conference-background-selected.png',
    insights: 'https://img.icons8.com/fluency-systems-filled/48/combo-chart.png',
    settings: 'https://img.icons8.com/fluency-systems-filled/48/combo-chart.png',
    dashboard: 'https://img.icons8.com/plumpy/24/Profitability.png',
};

export function NavDot({ dot }) {
    if (!dot)
        return null;
    return (h("span", { className: `nav-dot${dot.count ? ' nav-dot-count' : ''}`, role: "img", "aria-label": dot.text, title: dot.text, "data-count": dot.count ? (dot.count > 99 ? '99+' : String(dot.count)) : undefined }));
}

function NavItem({ item, currentView, dots, onPick, compact = false }) {
    const Icon = item.icon;
    const active = currentView === item.id;
    return h("div", { className: `nav-row${compact ? ' nav-row-child' : ' nav-row-single'}`, "data-nav-item": item.id },
        h("button", {
            type: "button",
            className: `nav-btn${compact ? ' nav-btn-child' : ' nav-btn-single'}${active ? ' nav-btn-active' : ''}`,
            "aria-current": active ? 'page' : undefined,
            title: dots[item.id]?.text || item.label,
            onClick: () => onPick(item),
        }),
            !compact && Icon ? (typeof Icon === 'string' ? h('img', { src: Icon, className: 'nav-item-icon', style: { width: 20, height: 20, flexShrink: 0 } }) : h(Icon, { size: 18 })) : null,
            h("span", null, item.label),
            h(NavDot, { dot: dots[item.id] }));
}

export default function SidebarMenu({ items, currentView, onPick, dots = {} }) {
    const byId = Object.fromEntries(items.map(item => [item.id, item]));
    const closed = closedGroups(getMenuClosed());
    // Quotations is a dedicated category matching the reference navigation.
    // Build it from the app's actual document destinations.
    const quotationIds = ['quotations', 'salesorders', 'proforma', 'deliverychallans'];
    const quotationGroup = {
        id: 'quotations-plus',
        label: 'Quotations',
        items: quotationIds.filter(id => byId[id]),
    };
    const groups = menuGroups(getMenuOrder())
        .filter(group => group.id !== 'quotations-plus')
        .map(group => ({
            ...group,
            items: group.items.filter(id => !quotationIds.includes(id)),
        }))
        .filter(group => group.items.length)
        .map(group => ({ ...group, visible: group.items.filter(id => byId[id]) }))
        .filter(group => group.visible.length);
    const salesIndex = groups.findIndex(group => group.id === 'revenue');
    groups.splice(salesIndex >= 0 ? salesIndex + 1 : 0, 0, {
        ...quotationGroup,
        visible: quotationGroup.items,
    });
    // The previous iteration used "quotations" as both the group ID and the
    // child page ID. Ignore that legacy closed flag so the new group opens
    // visibly the first time after this update.
    const legacyClosed = closed.filter(id => id !== 'quotations');

    return h("div", { className: "nav-groups" }, groups.map(group => {
        const isClosed = legacyClosed.includes(group.id);
        const Icon = GROUP_ICONS[group.id];
        const hasSubmenu = group.visible.length > 1;

        // One-destination categories behave like the direct links in the
        // reference menu (for example Purchases, Customers and Reports).
        if (!hasSubmenu) {
            const item = byId[group.visible[0]];
            const active = currentView === item.id;
            return h("div", { key: group.id, "data-nav-group": group.id, className: "nav-group nav-group-direct" },
                h("div", { className: "nav-row nav-row-single", "data-nav-item": item.id },
                    h("button", {
                        type: "button",
                        className: `nav-btn nav-btn-single${active ? ' nav-btn-active' : ''}`,
                        "aria-current": active ? 'page' : undefined,
                        title: dots[item.id]?.text || group.label,
                        onClick: () => onPick(item),
                    },
                        Icon ? (typeof Icon === 'string' ? h('img', { src: Icon, className: 'nav-item-icon', style: { width: 20, height: 20, flexShrink: 0 } }) : h(Icon, { size: 18 })) : null,
                        h("span", null, group.label),
                        h(NavDot, { dot: dots[item.id] }))));
        }

        const rows = isClosed ? group.visible.filter(id => id === currentView) : group.visible;
        const headDot = rollupDot(group.items.filter(id => !rows.includes(id)), dots);
        const hasActiveChild = group.visible.includes(currentView);

        return h("div", {
            key: group.id,
            "data-nav-group": group.id,
            className: `nav-group${isClosed && !rows.length ? ' nav-group-shut' : ''}${headDot ? ' nav-group-has-dot' : ''}${hasActiveChild ? ' nav-group-active' : ''}`,
        },
            h("div", { className: "nav-group-head" },
                h("button", {
                    type: "button",
                    className: `nav-group-btn${hasActiveChild ? ' nav-group-btn-active' : ''}`,
                    'data-keep-open': true,
                    'data-quotations-menu': group.id === 'quotations-plus' ? 'true' : undefined,
                    "aria-expanded": !isClosed,
                    "aria-controls": `nav-group-${group.id}`,
                    title: `${isClosed ? 'Open' : 'Close'} ${group.label}${headDot ? ` - ${headDot.text}` : ''}`,
                    onClick: () => setMenuClosed(toggleGroup(closed, group.id)),
                },
                    Icon ? (typeof Icon === 'string' ? h('img', { src: Icon, className: 'nav-group-icon', style: { width: 20, height: 20, flexShrink: 0 } }) : h(Icon, { size: 18, className: "nav-group-icon" })) : null,
                    Icon ? (typeof Icon === 'string' ? h('img', { src: Icon, className: 'nav-group-icon', style: { width: 20, height: 20, flexShrink: 0 } }) : h(Icon, { size: 18, className: "nav-group-icon" })) : null,
                    h(NavDot, { dot: headDot }),
                    h(ChevronDown, { size: 14, className: `nav-group-chevron${isClosed ? ' closed' : ''}`, "aria-hidden": "true" })),
            h("div", { id: `nav-group-${group.id}`, className: `nav-group-items${isClosed ? ' nav-group-items-closed' : ''}` },
                rows.map(id => h(NavItem, {
                    key: id,
                    item: byId[id],
                    currentView,
                    dots,
                    onPick,
                    compact: true,
                })))));
    }));
}
