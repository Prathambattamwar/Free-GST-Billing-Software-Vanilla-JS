// v1.10.83 - business type decides which features are switched on.
//
// Asked for: "business type comes first" - a kirana shop should not see
// Manufacturing, and a freelancer should not see Products or Purchases.
// The first-run wizard and Settings → Business type both use this file, so
// the two can never disagree. Pure: no storage, no React (unit-tested in
// scripts/businesstype-test.mjs).
//
// Applying a type only changes what is SHOWN. Nothing is ever deleted.

import { FEATURE_GROUPS, isModuleEnabled } from '../utils.js';
import { applyBusinessPreset, getBusinessPresetForType } from './printSettings.js';

// ERR-033 - what the first-run wizard saves. The business preset goes first,
// THEN the language and paper picked in the wizard (four presets set English,
// which overwrote a Hindi / Tamil choice), and the paper also goes into the
// invoice defaults, which is what the invoice screen reads. Tested in
// scripts/businesstype-test.mjs.
// v1.10.86 - the first-run welcome asks only the business type, so language
// and paper are optional (Settings → Print & PDF has them).
export function wizardResult(current, { biz, language, paperSize }) {
  let next = { ...current, onboardingComplete: true, onboardingSkipped: false };
  if (biz) next = printStyleForType(next, biz);
  if (language) next.labelLanguage = language;
  if (paperSize) next.paperSize = paperSize;
  const invoiceDefaults = { ...(biz ? invoiceDefaultsForType(biz) : {}), ...(paperSize ? { paperSize } : {}) };
  return { printSettings: next, invoiceDefaults };
}

// v1.10.86 - the print style that goes with a type (Settings → Company →
// Business type sets it; Print & PDF only shows it). Language stays as selected.
// Additional business profiles reuse a maintained operational print baseline;
// none of these presets auto-selects a coloured document gallery theme.
export const businessPrintPresetForType = (typeId) => getBusinessPresetForType(typeId);

export const printStyleForType = (current, typeId) => {
  const presetId = businessPrintPresetForType(typeId);
  return presetId
    ? { ...applyBusinessPreset(current, presetId), labelLanguage: current.labelLanguage, activeBusinessPresetId: presetId }
    : { ...current, activeBusinessPresetId: '' };
};

// Every module a person can switch (core ones are always on).
export const SWITCHABLE_MODULES = FEATURE_GROUPS.flatMap(g => g.modules).filter(m => !m.core).map(m => m.id);

// Menu helpers every type keeps: they are about the app, not the business.
// v1.10.86 - phoneButton; controlPanel went (its menu item moved into Settings).
const APP_HELPERS = ['guide', 'notifications', 'darkMode', 'offlineButton'];
// Every type sells, and every business handles cash (the cash book).
const SELLING = ['receipts', 'cashBook', 'reports', 'gstReturns', 'incomeTax', 'upiQr'];
const GOODS = ['inventory', 'purchases', 'expenses'];
// v1.10.85 (#135) - sales orders go with purchase orders: wholesale and manufacturing.
const TRADING = [...GOODS, 'purchaseOrders', 'salesOrders', 'gstr2b', 'ewayBill', 'tdsTcs'];
// v1.10.86 - 'cashSaleDefault' (Start with Cash Sale) for counter sales: retail and restaurant.
// v1.10.85 (#137) - 'barcodes' is on for retail, wholesale and manufacturing (and Everything).

// `on` lists what the type turns on; every other switchable module goes off.
// Existing type IDs are stable for saved settings. Additional industries map
// to the nearest maintained print preset without selecting a gallery theme.
export const BUSINESS_TYPES = [
  { id: 'retail_shop', label: 'Retail shop / Kirana', hint: 'Counter sales, daily stock, supplier purchases and quick receipts.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', ...SELLING] },
  { id: 'supermarket', label: 'Supermarket / Grocery store', hint: 'Multiple product categories, stock tracking, barcodes and counter billing.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', 'priceLevels', ...SELLING] },
  { id: 'pharmacy', label: 'Pharmacy / Medical store', hint: 'Medicine stock, supplier purchases, barcodes and counter receipts.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', 'priceLevels', ...SELLING] },
  { id: 'fashion', label: 'Fashion / Garments / Footwear', hint: 'Apparel stock, barcodes, customer billing and separate retail/dealer price levels.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', 'priceLevels', ...SELLING] },
  { id: 'electronics', label: 'Electronics / Mobile store', hint: 'Product stock, barcodes, supplier purchases and counter billing.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', 'priceLevels', ...SELLING] },
  { id: 'restaurant', label: 'Restaurant / Cafe', hint: 'Quick bills, UPI payments, counter sales and supply purchases.', on: [...GOODS, 'phoneFirst', 'cashSaleDefault', ...SELLING] },
  { id: 'bakery', label: 'Bakery / Sweet shop', hint: 'Fast counter billing, ingredient purchases, product stock and daily expenses.', on: [...GOODS, 'phoneFirst', 'cashSaleDefault', ...SELLING] },
  { id: 'wholesale', label: 'Wholesale / Trading', hint: 'Bulk buying and selling, purchase orders, sales orders and e-way bills.', on: [...TRADING, 'barcodes', 'priceLevels', ...SELLING] },
  { id: 'distributor', label: 'Distributor / Stockist', hint: 'Dealer pricing, bulk orders, supplier purchases and stock movement.', on: [...TRADING, 'barcodes', 'priceLevels', ...SELLING] },
  { id: 'ecommerce', label: 'E-commerce / Online seller', hint: 'Online orders, product stock, price levels, dispatch and customer receipts.', on: [...TRADING, 'barcodes', 'salesOrders', 'priceLevels', ...SELLING] },
  { id: 'hardware', label: 'Hardware / Building materials', hint: 'Bulk materials, purchase orders, size-based billing and project costing.', on: [...TRADING, 'barcodes', 'priceLevels', 'sizeBilling', 'costCentres', ...SELLING] },
  { id: 'automotive', label: 'Automobile / Auto parts / Garage', hint: 'Spare parts, repair services, supplier purchases, stock and recurring service work.', on: [...GOODS, 'recurring', 'phoneFirst', 'barcodes', 'priceLevels', 'purchaseOrders', 'gstr2b', 'ewayBill', ...SELLING] },
  { id: 'manufacturer', label: 'Manufacturing', hint: 'Raw materials, bill of materials, production, stock and dispatch documents.', on: [...TRADING, 'manufacturing', 'costCentres', 'barcodes', ...SELLING] },
  { id: 'printing', label: 'Printing / Signage / Fabrication', hint: 'Job-based production, material purchases, size billing and project costing.', on: [...GOODS, 'purchaseOrders', 'manufacturing', 'sizeBilling', 'barcodes', 'costCentres', 'salesOrders', ...SELLING] },
  { id: 'agriculture', label: 'Agriculture / Dairy / Farm supplies', hint: 'Farm inputs or produce, inventory, supplier purchases and counter sales.', on: [...GOODS, 'gstr2b', 'phoneFirst', 'barcodes', 'cashSaleDefault', 'priceLevels', ...SELLING] },
  { id: 'freelancer', label: 'Freelancer / Consultant', hint: 'Bill for your time or services; recurring work and expense tracking.', on: ['expenses', 'recurring', 'tdsTcs', ...SELLING] },
  { id: 'it_services', label: 'IT / Software / Digital agency', hint: 'Projects, retainers, recurring invoices, expenses and cost centres.', on: ['expenses', 'recurring', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'professional', label: 'Professional practice / CA / Legal / Architect', hint: 'Consulting fees, retainers, client billing, expenses and TDS/TCS.', on: ['expenses', 'recurring', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'service', label: 'Service / Repair shop', hint: 'Repairs, spare parts, service jobs, supplier purchases and yearly contracts.', on: [...GOODS, 'recurring', 'phoneFirst', ...SELLING] },
  { id: 'salon', label: 'Salon / Spa / Beauty / Wellness', hint: 'Service packages, repeat customers, product stock and operating expenses.', on: [...GOODS, 'recurring', 'phoneFirst', 'tdsTcs', ...SELLING] },
  { id: 'clinic', label: 'Clinic / Healthcare practitioner', hint: 'Consultation and service billing, consumables, purchases and repeat visits.', on: [...GOODS, 'recurring', 'phoneFirst', 'tdsTcs', ...SELLING] },
  { id: 'education', label: 'Education / Coaching / Training', hint: 'Course fees, recurring tuition, student receipts and operating expenses.', on: ['expenses', 'recurring', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'construction', label: 'Construction / Contractor', hint: 'Site-wise costs, materials, purchase orders, work orders and project billing.', on: [...TRADING, 'costCentres', 'barcodes', ...SELLING] },
  { id: 'transport', label: 'Transport / Logistics', hint: 'Freight and service invoices, trip expenses, customer follow-up and job costing.', on: [...GOODS, 'recurring', 'tdsTcs', 'costCentres', 'purchaseOrders', 'salesOrders', 'ewayBill', ...SELLING] },
  { id: 'real_estate', label: 'Real estate / Rental / Property management', hint: 'Rent schedules, recurring invoices, maintenance expenses and property-wise tracking.', on: ['expenses', 'recurring', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'hotel', label: 'Hotel / Guest house / Homestay', hint: 'Guest billing, quick payments, supply purchases and recurring business expenses.', on: [...GOODS, 'recurring', 'phoneFirst', 'cashSaleDefault', 'costCentres', ...SELLING] },
  { id: 'event_management', label: 'Event management / Catering', hint: 'Event-wise estimates, advances, recurring clients, materials and project costs.', on: [...GOODS, 'recurring', 'phoneFirst', 'tdsTcs', 'costCentres', 'salesOrders', ...SELLING] },
  { id: 'import_export', label: 'Import / Export business', hint: 'International trading, supplier purchases, multi-price lists and dispatch records.', on: [...TRADING, 'barcodes', 'salesOrders', 'priceLevels', 'costCentres', ...SELLING] },
  { id: 'travel', label: 'Travel agency / Tour operator', hint: 'Tour packages, booking advances, service invoices, recurring clients and expenses.', on: ['expenses', 'recurring', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'nonprofit', label: 'NGO / Trust / Association', hint: 'Receipts, contributions, programme expenses, cash book and activity-wise reports.', on: ['expenses', 'recurring', 'costCentres', 'receipts', 'cashBook', 'reports', 'upiQr'] },
  { id: 'home_services', label: 'Home services / Maintenance', hint: 'On-site jobs, service visits, recurring maintenance and travel expenses.', on: ['expenses', 'recurring', 'phoneFirst', 'tdsTcs', 'costCentres', ...SELLING] },
  { id: 'fitness', label: 'Gym / Fitness / Sports studio', hint: 'Memberships, recurring fees, member receipts, product sales and expenses.', on: [...GOODS, 'recurring', 'phoneFirst', 'tdsTcs', ...SELLING] },
  { id: 'everything', label: 'Everything', hint: 'Show every feature the app has; configure the menu manually.', on: SWITCHABLE_MODULES },
];

export const businessTypeById = (id) => BUSINESS_TYPES.find(t => t.id === id) || null;

// v1.10.83 - what a type sets on NEW invoices (saved as the invoice defaults
// when the type is chosen; invoices already made keep their own options).
// A freelancer bills services by the hour, day or job, so invoices start in
// Services mode and the unit is not printed next to the quantity.
const SERVICE_FIRST_TYPES = new Set([
  'freelancer', 'it_services', 'professional', 'education', 'salon',
  'clinic', 'real_estate', 'travel', 'home_services', 'fitness',
]);
export const invoiceDefaultsForType = (typeId) => (SERVICE_FIRST_TYPES.has(typeId)
  ? { invoiceMode: 'services', showItemUnit: false }
  : {});

// The full switch map a type gives: every switchable module, true or false.
export const modulesForType = (typeId) => {
  const type = businessTypeById(typeId);
  if (!type) return null;
  const on = new Set([...type.on, ...APP_HELPERS]);
  return Object.fromEntries(SWITCHABLE_MODULES.map(id => [id, on.has(id)]));
};

// The new saved map after applying a type. Keys this file does not know
// (a module from a newer version) are kept as they were.
export const applyBusinessType = (typeId, currentMap = {}) => {
  const target = modulesForType(typeId);
  return target ? { ...currentMap, ...target } : { ...currentMap };
};

// What would change going from one switch map to another (the "Turn on /
// Turn off" line under the unsaved Business type and Features tabs).
export const featureChanges = (fromMap = {}, toMap = {}) => {
  const turnOn = [], turnOff = [];
  for (const id of SWITCHABLE_MODULES) {
    const now = isModuleEnabled(id, fromMap), want = isModuleEnabled(id, toMap);
    if (want && !now) turnOn.push(id);
    if (!want && now) turnOff.push(id);
  }
  return { turnOn, turnOff };
};

// What applying a type would change.
export const businessTypeChanges = (typeId, currentMap = {}) =>
  featureChanges(currentMap, applyBusinessType(typeId, currentMap));

const LABELS = Object.fromEntries(FEATURE_GROUPS.flatMap(g => g.modules).map(m => [m.id, m.label]));
export const moduleLabel = (id) => LABELS[id] || id;

// ---- Sidebar order ----
// v1.10.86 - the order now has groups; it lives in utils/menuGroups.js.
export { orderedMenu, moveMenuItem } from './menuGroups.js';
