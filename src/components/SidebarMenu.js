import { h } from '../vanilla/dom.js';
import {
    Banknote, BarChart3, BookOpen, ChevronDown, FileText, IndianRupee,
    Package, ShoppingCart, Users, Wallet,
} from '../vanilla/icons.js';
import { menuGroups, closedGroups, toggleGroup } from '../utils/menuGroups.js';
import { getMenuOrder, getMenuClosed, setMenuClosed } from '../store.js';
import { rollupDot } from '../utils/attention.js';

// Icon-led parent categories follow the navigation hierarchy in the supplied
// reference. The destinations underneath remain the real screens in this app.
const GROUP_ICONS = {
    revenue: Banknote,
    quotations: FileText,
    buying: ShoppingCart,
    expenses: Wallet,
    catalog: Package,
    payments: IndianRupee,
    customers: Users,
    insights: BookOpen,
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
        },
            !compact && Icon ? h(Icon, { size: 18 }) : null,
            h("span", null, item.label),
            h(NavDot, { dot: dots[item.id] })));
}

export default function SidebarMenu({ items, currentView, onPick, dots = {} }) {
    const byId = Object.fromEntries(items.map(item => [item.id, item]));
    const closed = closedGroups(getMenuClosed());
    // Switched-off and hidden items are left out; a group with none to show is hidden.
    const groups = menuGroups(getMenuOrder())
        .map(group => ({ ...group, visible: group.items.filter(id => byId[id]) }))
        .filter(group => group.visible.length);

    return h("div", { className: "nav-groups" }, groups.map(group => {
        const isClosed = closed.includes(group.id);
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
                        Icon ? h(Icon, { size: 18 }) : null,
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
                    "data-keep-open": true,
                    "aria-expanded": !isClosed,
                    "aria-controls": `nav-group-${group.id}`,
                    title: `${isClosed ? 'Open' : 'Close'} ${group.label}${headDot ? ` - ${headDot.text}` : ''}`,
                    onClick: () => setMenuClosed(toggleGroup(closed, group.id)),
                },
                    Icon ? h(Icon, { size: 18, className: "nav-group-icon" }) : null,
                    h("span", { className: "nav-group-label" }, group.label),
                    h(NavDot, { dot: headDot }),
                    h(ChevronDown, { size: 14, className: `nav-group-chevron${isClosed ? ' closed' : ''}`, "aria-hidden": "true" }))),
            h("div", { id: `nav-group-${group.id}`, className: `nav-group-items${isClosed ? ' nav-group-items-closed' : ''}` },
                rows.map(id => h(NavItem, {
                    key: id,
                    item: byId[id],
                    currentView,
                    dots,
                    onPick,
                    compact: true,
                }))));
    }));
}
