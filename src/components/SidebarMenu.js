import { h } from '../vanilla/dom.js';
import { ChevronDown, Home, Receipt, FileText, ShoppingCart, Wallet, Package, Banknote, Users, BarChart3, Settings } from '../vanilla/icons.js';
import { menuGroups, closedGroups, toggleGroup } from '../utils/menuGroups.js';
import { getMenuOrder, getMenuClosed, setMenuClosed } from '../store.js';
import { rollupDot } from '../utils/attention.js';

// Keep the sidebar's icon and label in the same button. These classes are
// intentionally isolated from the legacy .nav-group/.nav-btn styling so an
// old compact/auto-hide rule cannot split a category from its title.
const GROUP_ICONS = {
  dashboard: Home,
  revenue: Receipt,
  'quotations-plus': FileText,
  buying: ShoppingCart,
  expenses: Wallet,
  catalog: Package,
  payments: Banknote,
  customers: Users,
  insights: BarChart3,
  settings: Settings,
};

// Kept as a named export because App.js uses this notification marker in
// the mobile navigation button as well as the desktop sidebar.
export function NavDot({ dot }) {
  if (!dot) return null;
  return h('span', {
    className: `nav-dot${dot.count ? ' nav-dot-count' : ''}`,
    role: 'img',
    'aria-label': dot.text,
    title: dot.text,
    'data-count': dot.count ? (dot.count > 99 ? '99+' : String(dot.count)) : undefined,
  });
}

function MenuDot({ dot }) {
  if (!dot) return null;
  return h('span', {
    className: `menu-v2-dot${dot.count ? ' menu-v2-dot-count' : ''}`,
    role: 'img',
    'aria-label': dot.text,
    title: dot.text,
    'data-count': dot.count ? (dot.count > 99 ? '99+' : String(dot.count)) : undefined,
  });
}

function MenuIcon({ Icon }) {
  if (!Icon) return null;
  return typeof Icon === 'string'
    ? h('img', { src: Icon, className: 'menu-v2-icon', alt: '', 'aria-hidden': 'true' })
    : h(Icon, { size: 18, className: 'menu-v2-icon', 'aria-hidden': 'true' });
}

function MenuLink({ item, currentView, dots, onPick }) {
  const active = currentView === item.id;
  return h('button', {
    type: 'button',
    className: `menu-v2-item${active ? ' is-active' : ''}`,
    'data-nav-item': item.id,
    'aria-current': active ? 'page' : undefined,
    title: dots[item.id]?.text || item.label,
    onClick: () => onPick(item),
  },
    h('span', { className: 'menu-v2-item-label' }, item.label),
    h(MenuDot, { dot: dots[item.id] }));
}

export default function SidebarMenu({ items, currentView, onPick, dots = {} }) {
  const byId = Object.fromEntries(items.map(item => [item.id, item]));
  const closed = closedGroups(getMenuClosed());

  // Quotations, pro forma invoices and delivery challans share one document
  // category, while every destination remains its own real app route.
  const quotationIds = ['quotations', 'salesorders', 'proforma', 'deliverychallans'];
  const quotationGroup = {
    id: 'quotations-plus',
    label: 'Sales documents',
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

  return h('div', { className: 'sidebar-menu-v2', 'aria-label': 'Main navigation' },
    groups.map(group => {
      const Icon = GROUP_ICONS[group.id];
      const hasSubmenu = group.visible.length > 1;

      // A category with one available destination is a direct navigation row.
      if (!hasSubmenu) {
        const item = byId[group.visible[0]];
        const active = currentView === item.id;
        return h('div', {
          key: group.id,
          className: 'menu-v2-section menu-v2-section-direct',
          'data-nav-group': group.id,
        },
          h('button', {
            type: 'button',
            className: `menu-v2-parent menu-v2-direct${active ? ' is-active' : ''}`,
            'data-nav-item': item.id,
            'aria-current': active ? 'page' : undefined,
            title: dots[item.id]?.text || item.label,
            onClick: () => onPick(item),
          },
            h(MenuIcon, { Icon }),
            h('span', { className: 'menu-v2-parent-label' }, item.label),
            h(MenuDot, { dot: dots[item.id] })));
      }

      const isClosed = closed.includes(group.id);
      const visibleRows = isClosed
        ? group.visible.filter(id => id === currentView)
        : group.visible;
      const hasActiveChild = group.visible.includes(currentView);
      const headDot = rollupDot(group.items.filter(id => !visibleRows.includes(id)), dots);

      return h('section', {
        key: group.id,
        className: `menu-v2-section${hasActiveChild ? ' has-active-child' : ''}`,
        'data-nav-group': group.id,
      },
        h('button', {
          type: 'button',
          className: `menu-v2-parent${hasActiveChild ? ' is-active' : ''}`,
          'data-keep-open': true,
          'aria-expanded': !isClosed,
          'aria-controls': `menu-v2-submenu-${group.id}`,
          title: `${isClosed ? 'Open' : 'Close'} ${group.label}${headDot ? ` - ${headDot.text}` : ''}`,
          onClick: () => setMenuClosed(toggleGroup(closed, group.id)),
        },
          h(MenuIcon, { Icon }),
          h('span', { className: 'menu-v2-parent-label' }, group.label),
          h(MenuDot, { dot: headDot }),
          h(ChevronDown, {
            size: 15,
            className: `menu-v2-chevron${isClosed ? ' is-closed' : ''}`,
            'aria-hidden': 'true',
          })),
        visibleRows.length > 0 && h('div', {
          id: `menu-v2-submenu-${group.id}`,
          className: 'menu-v2-submenu',
          'aria-label': `${group.label} pages`,
        }, visibleRows.map(id => h(MenuLink, {
          key: id,
          item: byId[id],
          currentView,
          dots,
          onPick,
        }))));
    }));
}
