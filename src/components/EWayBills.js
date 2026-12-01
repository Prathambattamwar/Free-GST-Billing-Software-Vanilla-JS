import { h, Fragment } from '../vanilla/dom.js';
import { useEffect, useMemo, useState } from '../vanilla/dom.js';
import {
  AlertTriangle, Ban, CheckCircle, Clock, ExternalLink, FileText, RefreshCw,
  Search, Settings, ShieldCheck, Truck, X,
} from '../vanilla/icons.js';
import PageHeader, { BarButton } from './PageHeader.js';
import { toast } from './Toast.js';
import { getAllBills, getProfile, saveBill } from '../store.js';
import { formatCurrency, generateEWayBillJSON, getStateCode, stateNameForCode, localToday } from '../utils.js';
import {
  clearEwbGatewaySession, ewbGatewayRequest, getEwbGatewayConfig,
  saveEwbGatewayConfig, testEwbGateway,
} from '../services/ewayBillGateway.js';

const PROVIDER = 'Masters India';
const PROVIDER_DOCS = 'https://docs.mastersindia.co/eway';
const PROVIDER_CONTACT = 'https://www.mastersindia.co/contact-us/?products=E-Way%20Bill%20API';
const clean = (value) => String(value ?? '').trim();
const dateDMY = (value) => {
  if (!value) return '';
  const s = String(value).slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
};
const addressLines = (value) => {
  const parts = String(value || '').split(/[\n,]+/).map(clean).filter(Boolean);
  const first = (parts.shift() || String(value || '').trim()).slice(0, 100);
  const second = parts.join(', ').slice(0, 100);
  return { first, second };
};
const billType = (bill) => bill?.invoiceType || bill?.data?.invoiceType || 'tax-invoice';
const billNo = (bill) => bill?.invoiceNumber || bill?.id || bill?.data?.details?.invoiceNumber || '—';
const billDate = (bill) => bill?.invoiceDate || bill?.data?.details?.invoiceDate || '';
const totalOf = (bill) => Number(bill?.totalAmount ?? bill?.data?.totals?.total) || 0;
const statusOf = (ewb) => {
  const s = String(ewb?.status || '').toLowerCase();
  if (s.includes('cancel')) return 'Cancelled';
  if (s.includes('reject')) return 'Rejected';
  if (s.includes('active')) return 'Active';
  return ewb?.number ? 'Generated' : '—';
};
const parseProviderDate = (value) => {
  if (!value) return null;
  const raw = String(value).trim();
  const dmy = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i);
  if (dmy) {
    let hour = Number(dmy[4] || 0);
    const meridiem = String(dmy[7] || '').toUpperCase();
    if (meridiem === 'PM' && hour < 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;
    const date = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), hour, Number(dmy[5] || 0), Number(dmy[6] || 0));
    return Number.isFinite(date.getTime()) ? date : null;
  }
  const parsed = new Date(raw);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
};
const safePrintUrl = (value) => {
  const raw = clean(value);
  if (!raw) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch { return ''; }
};
const isExpired = (value) => {
  const d = parseProviderDate(value);
  return !!d && d.getTime() < Date.now();
};
const initialTransport = {
  distance: '100', mode: '1', vehicleNumber: '', vehicleType: 'R',
  transporterId: '', transporterName: '', transportDocNo: '', transportDocDate: '',
};
const initialGateway = getEwbGatewayConfig();

function Label({ children }) { return h('label', { className: 'ewb-field-label' }, children); }
function Field({ label, value, onChange, type = 'text', placeholder = '', required = false, options = null }) {
  return h('div', { className: 'ewb-field' },
    h(Label, null, label, required ? h('span', { className: 'ewb-required' }, ' *') : null),
    options
      ? h('select', { className: 'input', value: value ?? '', onChange: e => onChange(e.target.value), required },
          options.map(option => h('option', { key: option.value, value: option.value }, option.label)))
      : h('input', { className: 'input', type, value: value ?? '', onInput: e => onChange(e.target.value), placeholder, required }));
}
function StatCard({ label, value, tone = 'normal', icon: Icon }) {
  return h('div', { className: `ewb-stat ewb-stat-${tone}` },
    h('div', { className: 'ewb-stat-top' }, h('span', null, label), Icon ? h(Icon, { size: 17 }) : null),
    h('strong', null, String(value)));
}
function StatusPill({ value }) {
  const text = value || 'Not generated';
  const key = String(text).toLowerCase();
  const tone = key.includes('active') ? 'active' : key.includes('cancel') || key.includes('reject') || key.includes('expired') ? 'danger' : key.includes('expire') ? 'warn' : 'neutral';
  return h('span', { className: `ewb-status ewb-status-${tone}` }, text);
}

function buildMastersIndiaPayload(bill, transport, fallbackProfile) {
  const data = bill?.data || {};
  const profile = { ...(fallbackProfile || {}), ...(data.profile || {}) };
  const client = data.client || {};
  const details = data.details || {};
  const items = Array.isArray(data.items) ? data.items : [];
  const totals = data.totals || {};
  const type = billType(bill);
  if (!['tax-invoice', 'delivery-challan'].includes(type)) throw new Error('Only Tax Invoices and Delivery Challans can generate an E-Way Bill.');

  // The common NIC JSON builder also handles Bill-to / Ship-to data so the
  // manual JSON export and the live GSP route use the same validated address.
  const hasSeparateShipTo = details.shipToSameAsBilling === false;
  const nic = generateEWayBillJSON(profile, client, details, items, totals, type, {
    taxInclusive: !!data.taxInclusive,
    distance: Number(transport.distance) || 0,
  });
  const source = nic.billLists?.[0];
  if (!source) throw new Error('Could not prepare the E-Way Bill data from this invoice.');
  const fromAddress = addressLines(profile.address);
  const toAddress = addressLines(hasSeparateShipTo ? details.shippingAddress : client.address);
  const fromState = stateNameForCode(source.fromStateCode) || clean(profile.state);
  const toState = stateNameForCode(source.toStateCode) || clean(hasSeparateShipTo ? details.shippingState : client.state);
  const mode = ({ '1': 'Road', '2': 'Rail', '3': 'Air', '4': 'Ship' })[String(transport.mode)] || 'Road';
  const itemList = (source.itemList || []).map((item) => ({
    product_name: item.productName,
    product_description: item.productDesc,
    hsn_code: String(item.hsnCode || ''),
    quantity: Number(item.quantity) || 0,
    unit_of_product: item.qtyUnit || 'OTH',
    cgst_rate: Number(item.cgstRate) || 0,
    sgst_rate: Number(item.sgstRate) || 0,
    igst_rate: Number(item.igstRate) || 0,
    cess_rate: Number(item.cessRate) || 0,
    cessNonAdvol: 0,
    taxable_amount: Number(item.taxableAmount) || 0,
  }));
  return {
    userGstin: source.userGstin,
    supply_type: 'outward',
    sub_supply_type: 'Supply',
    sub_supply_description: '',
    document_type: type === 'delivery-challan' ? 'Delivery Challan' : 'Tax Invoice',
    document_number: source.docNo,
    document_date: source.docDate,
    gstin_of_consignor: source.fromGstin,
    legal_name_of_consignor: clean(profile.legalName || profile.businessName),
    address1_of_consignor: fromAddress.first,
    address2_of_consignor: fromAddress.second,
    place_of_consignor: source.fromPlace,
    pincode_of_consignor: source.fromPincode,
    state_of_consignor: fromState,
    actual_from_state_name: fromState,
    gstin_of_consignee: source.toGstin,
    legal_name_of_consignee: clean(client.name || 'Unregistered Person'),
    address1_of_consignee: toAddress.first,
    address2_of_consignee: toAddress.second,
    place_of_consignee: source.toPlace,
    pincode_of_consignee: source.toPincode,
    state_of_supply: toState,
    actual_to_state_name: toState,
    transaction_type: hasSeparateShipTo ? 2 : 1,
    other_value: 0,
    total_invoice_value: Number(source.totInvValue) || 0,
    taxable_amount: Number(source.totalValue) || 0,
    cgst_amount: Number(source.cgstValue) || 0,
    sgst_amount: Number(source.sgstValue) || 0,
    igst_amount: Number(source.igstValue) || 0,
    cess_amount: Number(source.cessValue) || 0,
    cess_nonadvol_value: 0,
    transporter_id: clean(transport.transporterId).toUpperCase(),
    transporter_name: clean(transport.transporterName),
    transporter_document_number: clean(transport.transportDocNo),
    transporter_document_date: dateDMY(transport.transportDocDate),
    transportation_mode: mode,
    transportation_distance: String(Math.max(1, Number(transport.distance) || 1)),
    vehicle_number: transport.mode === '1' ? clean(transport.vehicleNumber).toUpperCase() : '',
    vehicle_type: transport.vehicleType === 'O' ? 'Over Dimensional Cargo' : 'Regular',
    generate_status: 1,
    data_source: 'erp',
    user_ref: String(bill.id || billNo(bill)),
    location_code: '',
    eway_bill_status: 'ABC',
    auto_print: 'N',
    email: clean(client.email),
    delete_record: 'N',
    itemList,
  };
}

function ActionDialog({ action, record, profile, onClose, onSuccess }) {
  const [form, setForm] = useState({
    vehicleNumber: record?.ewayBill?.vehicleNumber || '',
    vehicleType: 'R', mode: '1', place: clean(profile?.city || profile?.state),
    state: clean(profile?.state), transporterId: '', transporterName: '',
    transporterDocNo: '', transporterDocDate: '', reasonCode: '1', reason: '',
    remainingDistance: '20', extendReason: 'Natural Calamity', remarks: '',
    cancelReason: 'Others', cancelRemark: '',
  });
  const [busy, setBusy] = useState(false);
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const submit = async () => {
    setBusy(true);
    try {
      const gstin = record?.data?.profile?.gstin || profile?.gstin || '';
      const ewbNo = record?.ewayBill?.number;
      let path = '';
      let body = { userGstin: gstin, eway_bill_number: ewbNo, data_source: 'erp' };
      if (action === 'vehicle') {
        path = 'update-part-b';
        body = { ...body, vehicle_number: clean(form.vehicleNumber).toUpperCase(), vehicle_type: form.vehicleType === 'O' ? 'o' : 'r', place_of_consignor: form.place, state_of_consignor: form.state, reason_code_for_vehicle_updation: form.reasonCode, reason_for_vehicle_updation: form.reason, transporter_document_number: form.transporterDocNo, transporter_document_date: dateDMY(form.transporterDocDate), mode_of_transport: Number(form.mode) };
      } else if (action === 'transporter') {
        path = 'update-transporter';
        body = { ...body, transporter_id: clean(form.transporterId).toUpperCase(), transporter_name: clean(form.transporterName) };
      } else if (action === 'extend') {
        path = 'extend';
        body = { ...body, vehicle_number: clean(form.vehicleNumber).toUpperCase(), place_of_consignor: form.place, state_of_consignor: form.state, remaining_distance: Number(form.remainingDistance), transporter_document_number: form.transporterDocNo, transporter_document_date: dateDMY(form.transporterDocDate), mode_of_transport: form.mode, extend_validity_reason: form.extendReason, extend_remarks: form.remarks, consignment_status: 'T', from_pincode: Number(record?.data?.profile?.pin || record?.data?.profile?.pincode || profile?.pin || profile?.pincode || 0), transit_type: 'W', address_line1: clean(profile?.address).slice(0, 100), address_line2: clean(profile?.city), address_line3: clean(profile?.state) };
      } else if (action === 'cancel') {
        path = 'cancel';
        body = { ...body, reason_of_cancel: form.cancelReason, cancel_remark: clean(form.cancelRemark) };
      } else {
        throw new Error('Unknown E-Way Bill action.');
      }
      if (action === 'vehicle' && form.mode === '1' && (!clean(form.vehicleNumber) || !/^[A-Z0-9-]{6,15}$/i.test(form.vehicleNumber.replace(/\s+/g, '')))) throw new Error('Enter a valid vehicle registration number.');
      if (action === 'vehicle' && form.mode !== '1' && !clean(form.transporterDocNo)) throw new Error('Enter the transport document number for rail, air or ship movement.');
      if (action === 'transporter' && !form.transporterId && !form.transporterName) throw new Error('Enter the transporter GSTIN or transporter name.');
      if (action === 'extend' && !(Number(form.remainingDistance) > 0)) throw new Error('Enter the remaining distance in kilometres.');
      if (action === 'cancel' && !clean(form.cancelRemark)) throw new Error('Enter a cancellation remark.');
      const response = await ewbGatewayRequest(path, { method: 'POST', body });
      const message = response?.results?.message;
      if (response?.results?.status !== 'Success' || message?.error === true) throw new Error(typeof message === 'string' ? message : (message?.message || 'The GSP did not confirm this update.'));
      await onSuccess(response, action, form);
    } catch (error) {
      toast(error.message || 'E-Way Bill action failed.', 'error', 8000);
    } finally { setBusy(false); }
  };
  const title = ({ vehicle: 'Update Vehicle Details (Part B)', transporter: 'Update Transporter', extend: 'Extend E-Way Bill Validity', cancel: 'Cancel E-Way Bill' })[action];
  return h('div', { className: 'modal-overlay', onClick: onClose },
    h('div', { className: 'modal-content ewb-modal', onClick: e => e.stopPropagation() },
      h('div', { className: 'ewb-modal-head' }, h('div', null, h('h3', null, title), h('p', null, `E-Way Bill ${record?.ewayBill?.number || ''}`)), h('button', { className: 'icon-btn', onClick: onClose, type: 'button' }, h(X, { size: 18 }))),
      action === 'vehicle' && h(Fragment, null,
        h(Field, { label: 'Transport Mode', value: form.mode, onChange: v => change('mode', v), options: [{ value: '1', label: 'Road' }, { value: '2', label: 'Rail' }, { value: '3', label: 'Air' }, { value: '4', label: 'Ship' }] }),
        form.mode === '1' && h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Vehicle Number', value: form.vehicleNumber, onChange: v => change('vehicleNumber', v), placeholder: 'MH12AB1234', required: true }),
          h(Field, { label: 'Vehicle Type', value: form.vehicleType, onChange: v => change('vehicleType', v), options: [{ value: 'R', label: 'Regular' }, { value: 'O', label: 'Over Dimensional Cargo' }] })),
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Transport Document Number', value: form.transporterDocNo, onChange: v => change('transporterDocNo', v), required: form.mode !== '1' }),
          h(Field, { label: 'Transport Document Date', value: form.transporterDocDate, onChange: v => change('transporterDocDate', v), type: 'date' })),
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Vehicle Update Reason', value: form.reasonCode, onChange: v => change('reasonCode', v), options: [{ value: '1', label: 'Due to Break Down' }, { value: '2', label: 'Due to Transshipment' }, { value: '3', label: 'Others' }, { value: '4', label: 'First Time' }] }),
          h(Field, { label: 'Reason Remarks', value: form.reason, onChange: v => change('reason', v), placeholder: 'Add remarks when required' }))),
      action === 'transporter' && h(Fragment, null,
        h(Field, { label: 'Transporter GSTIN / ID', value: form.transporterId, onChange: v => change('transporterId', v), placeholder: '15 character GSTIN' }),
        h(Field, { label: 'Transporter Name', value: form.transporterName, onChange: v => change('transporterName', v) })),
      action === 'extend' && h(Fragment, null,
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Remaining Distance (km)', value: form.remainingDistance, onChange: v => change('remainingDistance', v), type: 'number', required: true }),
          h(Field, { label: 'Vehicle Number', value: form.vehicleNumber, onChange: v => change('vehicleNumber', v) })),
        h(Field, { label: 'Reason for Extension', value: form.extendReason, onChange: v => change('extendReason', v), options: ['Natural Calamity', 'Law and Order Situation', 'Transhipment', 'Accident', 'Others'].map(v => ({ value: v, label: v })) }),
        h(Field, { label: 'Remarks', value: form.remarks, onChange: v => change('remarks', v), required: true })),
      action === 'cancel' && h(Fragment, null,
        h(Field, { label: 'Reason', value: form.cancelReason, onChange: v => change('cancelReason', v), options: ['Duplicate', 'Order Cancelled', 'Data Entry Mistake', 'Others'].map(v => ({ value: v, label: v })) }),
        h(Field, { label: 'Cancellation Remark', value: form.cancelRemark, onChange: v => change('cancelRemark', v), required: true })),
      h('div', { className: 'ewb-modal-actions' },
        h('button', { className: 'btn btn-secondary', type: 'button', onClick: onClose, disabled: busy }, 'Close'),
        h('button', { className: `btn ${action === 'cancel' ? 'btn-danger' : 'btn-primary'}`, type: 'button', onClick: submit, disabled: busy }, busy ? 'Submitting…' : action === 'cancel' ? 'Cancel E-Way Bill' : 'Submit Update'))));
}

export default function EWayBills({ profile: activeProfile = null }) {
  const [profile, setProfile] = useState(activeProfile);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [gatewayUrl, setGatewayUrl] = useState(initialGateway.url);
  const [gatewayToken, setGatewayToken] = useState(initialGateway.token);
  const [connected, setConnected] = useState(false);
  const [checking, setChecking] = useState(false);
  const [showSetup, setShowSetup] = useState(!initialGateway.url || !initialGateway.token);
  const [selectedBill, setSelectedBill] = useState(null);
  const [transport, setTransport] = useState(initialTransport);
  const [busyGenerate, setBusyGenerate] = useState(false);
  const [actionDialog, setActionDialog] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [all, liveProfile] = await Promise.all([getAllBills(), activeProfile ? Promise.resolve(activeProfile) : getProfile()]);
      setProfile(liveProfile || activeProfile || null);
      const gstin = clean((liveProfile || activeProfile)?.gstin).toUpperCase();
      const scoped = (all || []).filter(bill => {
        const owner = clean(bill?.data?.profile?.gstin || bill?.ownerGstin).toUpperCase();
        return !gstin || !owner || owner === gstin;
      });
      setBills(scoped);
    } catch (error) {
      toast(error.message || 'Could not load invoices for E-Way Bill.', 'error');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeProfile?.gstin]);

  const ewbRecords = useMemo(() => bills.filter(b => b?.ewayBill?.number), [bills]);
  const eligible = useMemo(() => bills.filter(b => {
    const type = billType(b);
    return ['tax-invoice', 'delivery-challan'].includes(type)
      && b.status !== 'cancelled' && !b.ewayBill?.number
      && b.data?.items?.length;
  }), [bills]);
  const activeRecords = ewbRecords.filter(b => statusOf(b.ewayBill) === 'Active' && !isExpired(b.ewayBill.validUpto));
  const expiringRecords = ewbRecords.filter(b => {
    if (!b.ewayBill?.validUpto || statusOf(b.ewayBill) !== 'Active') return false;
    const d = parseProviderDate(b.ewayBill.validUpto);
    return !!d && d.getTime() >= Date.now() && d.getTime() - Date.now() < 24 * 60 * 60 * 1000;
  });
  const cancelledRecords = ewbRecords.filter(b => statusOf(b.ewayBill) === 'Cancelled');
  const failedRecords = ewbRecords.filter(b => statusOf(b.ewayBill) === 'Rejected' || b.ewayBill?.error);

  const rows = useMemo(() => {
    const source = tab === 'ready' ? eligible : tab === 'all' ? ewbRecords : tab === 'active' ? activeRecords : tab === 'expiring' ? expiringRecords : tab === 'cancelled' ? cancelledRecords : failedRecords;
    const q = search.toLowerCase().trim();
    return source.filter(b => !q || [billNo(b), b.clientName, b.ewayBill?.number, b.data?.client?.name].some(v => String(v || '').toLowerCase().includes(q)));
  }, [tab, ewbRecords, eligible, activeRecords, expiringRecords, cancelledRecords, failedRecords, search]);

  const testConnection = async () => {
    setChecking(true);
    try {
      saveEwbGatewayConfig({ url: gatewayUrl, token: gatewayToken });
      const result = await testEwbGateway();
      setConnected(true);
      setShowSetup(false);
      toast(`${result.provider || PROVIDER} gateway connected (${result.environment || 'configured'}).`, 'success');
    } catch (error) {
      setConnected(false);
      toast(error.message || 'Gateway connection failed.', 'error', 8000);
    } finally { setChecking(false); }
  };

  // Re-check a previously configured PHP gateway automatically after reload.
  useEffect(() => {
    if (initialGateway.url && initialGateway.token) {
      testEwbGateway().then(() => setConnected(true)).catch(() => setConnected(false));
    }
  }, []);

  const openGenerate = (bill) => {
    setTransport({ ...initialTransport, mode: '1', distance: '100' });
    setSelectedBill(bill);
  };

  const generateLive = async () => {
    if (!selectedBill) return;
    setBusyGenerate(true);
    try {
      if (!connected) await testEwbGateway();
      const payload = buildMastersIndiaPayload(selectedBill, transport, profile);
      const result = await ewbGatewayRequest('generate', { method: 'POST', body: payload });
      const message = result?.results?.message;
      const no = message?.ewayBillNo || message?.eway_bill_number || result?.ewayBillNo;
      if (result?.results?.status !== 'Success' || message?.error === true || !no) {
        const detail = typeof message === 'string' ? message : (message?.message || result?.error || 'The GSP did not return a successful E-Way Bill number.');
        throw new Error(detail);
      }
      const savedEwb = {
        number: String(no), date: message?.ewayBillDate || message?.eway_bill_date || new Date().toISOString(),
        validUpto: message?.validUpto || message?.eway_bill_valid_date || '', status: 'Active',
        provider: PROVIDER, requestId: result?.results?.requestId || '',
        printUrl: message?.url || '', vehicleNumber: transport.vehicleNumber || '',
        transporterId: transport.transporterId || '', lastSyncedAt: new Date().toISOString(),
      };
      const updated = { ...selectedBill, ewayBill: savedEwb };
      await saveBill(updated, { overwrite: true });
      setBills(prev => prev.map(b => b.id === updated.id ? updated : b));
      setSelectedBill(null);
      setConnected(true);
      toast(`E-Way Bill ${savedEwb.number} generated successfully.`, 'success', 8000);
    } catch (error) {
      toast(error.message || 'Could not generate the E-Way Bill.', 'error', 9000);
    } finally { setBusyGenerate(false); }
  };

  const refreshRemote = async (bill) => {
    try {
      const gstin = bill?.data?.profile?.gstin || profile?.gstin;
      const result = await ewbGatewayRequest('details', { query: { gstin, number: bill.ewayBill.number } });
      const message = result?.results?.message || {};
      if (result?.results?.status !== 'Success') throw new Error(typeof message === 'string' ? message : 'Could not refresh E-Way Bill details.');
      const updated = { ...bill, ewayBill: { ...bill.ewayBill, status: message.eway_bill_status || (message.cancel_status ? 'Cancelled' : 'Active'), validUpto: message.eway_bill_valid_date || bill.ewayBill.validUpto, vehicleNumber: message.VehiclListDetails?.slice(-1)[0]?.vehicle_number || bill.ewayBill.vehicleNumber, printUrl: safePrintUrl(message.url || bill.ewayBill.printUrl), lastSyncedAt: new Date().toISOString(), details: message } };
      await saveBill(updated, { overwrite: true });
      setBills(prev => prev.map(b => b.id === updated.id ? updated : b));
      toast('E-Way Bill details refreshed.', 'success');
    } catch (error) { toast(error.message || 'Refresh failed.', 'error'); }
  };

  const actionSuccess = async (record, response, action, form = {}) => {
    const message = response?.results?.message || {};
    const patch = { ...record, ewayBill: {
      ...record.ewayBill,
      ...(action === 'cancel' ? { status: 'Cancelled', cancelledAt: message.cancelDate || new Date().toISOString() } : {}),
      ...(message.validUpto ? { validUpto: message.validUpto } : {}),
      ...(action === 'vehicle' ? {
        vehicleNumber: form.mode === '1' ? clean(form.vehicleNumber).toUpperCase() : record.ewayBill.vehicleNumber,
        vehicleType: form.vehicleType,
        transportMode: form.mode,
        transportDocNo: form.transporterDocNo,
        transportDocDate: dateDMY(form.transporterDocDate),
      } : {}),
      ...(action === 'transporter' ? { transporterId: clean(form.transporterId).toUpperCase(), transporterName: clean(form.transporterName) } : {}),
      ...(action === 'extend' ? { remainingDistance: Number(form.remainingDistance) || 0, extendedAt: new Date().toISOString() } : {}),
      lastResponse: message,
      lastSyncedAt: new Date().toISOString(),
      lastAction: action,
    } };
    await saveBill(patch, { overwrite: true });
    setBills(prev => prev.map(b => b.id === patch.id ? patch : b));
    setActionDialog(null);
    toast(action === 'cancel' ? 'E-Way Bill cancelled.' : 'E-Way Bill updated successfully.', 'success');
  };

  const submitAction = async (response, action, form) => {
    await actionSuccess(actionDialog.record, response, action, form);
  };

  const openAction = (type, record) => setActionDialog({ type, record });

  const pageActions = h(BarButton, { icon: RefreshCw, label: 'Refresh', onClick: load, disabled: loading });
  const tableRecord = (bill, readyRow = false) => {
    const client = bill?.data?.client?.name || bill.clientName || '—';
    const type = billType(bill) === 'delivery-challan' ? 'Delivery Challan' : 'Tax Invoice';
    const documentCell = h('td', null,
      h('strong', null, billNo(bill)),
      h('div', { className: 'ewb-cell-sub' }, type));
    const customerCell = h('td', null,
      h('span', null, client),
      h('div', { className: 'ewb-cell-sub' }, billDate(bill)
        ? new Date(`${String(billDate(bill)).slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        : '—'));
    const amountCell = h('td', { className: 'ewb-amount' }, formatCurrency(totalOf(bill), bill.currency || 'INR'));
    const ewbCell = h('td', null, readyRow
      ? h(StatusPill, { value: 'Ready to generate' })
      : h(Fragment, null,
          h('strong', null, bill.ewayBill.number),
          h('div', { className: 'ewb-cell-sub' }, bill.ewayBill.validUpto
            ? `Valid till ${bill.ewayBill.validUpto}`
            : `Generated ${bill.ewayBill.date || ''}`)));
    let actionsCell;
    if (readyRow) {
      actionsCell = h('td', null,
        h('button', { className: 'btn btn-primary btn-sm', onClick: () => openGenerate(bill) },
          h(Truck, { size: 15 }), ' Generate'));
    } else {
      const actions = [
        ...(safePrintUrl(bill.ewayBill.printUrl) ? [h('a', { key: 'pdf', className: 'btn btn-secondary btn-sm', href: safePrintUrl(bill.ewayBill.printUrl), target: '_blank', rel: 'noopener noreferrer' }, 'View PDF')] : []),
        h('button', { key: 'refresh', className: 'btn btn-secondary btn-sm', onClick: () => refreshRemote(bill), title: 'Fetch latest status from GSP' }, h(RefreshCw, { size: 14 }), ' Refresh'),
        h('button', { key: 'vehicle', className: 'btn btn-secondary btn-sm', onClick: () => openAction('vehicle', bill), title: 'Update vehicle details' }, 'Vehicle'),
        h('button', { key: 'transporter', className: 'btn btn-secondary btn-sm', onClick: () => openAction('transporter', bill), title: 'Update transporter' }, 'Transporter'),
        h('button', { key: 'extend', className: 'btn btn-secondary btn-sm', onClick: () => openAction('extend', bill), title: 'Extend validity' }, 'Extend'),
      ];
      if (statusOf(bill.ewayBill) !== 'Cancelled') {
        actions.push(h('button', { key: 'cancel', className: 'btn btn-danger btn-sm', onClick: () => openAction('cancel', bill), title: 'Cancel E-Way Bill' }, h(Ban, { size: 14 }), ' Cancel'));
      }
      actionsCell = h('td', null,
        h(StatusPill, { value: isExpired(bill.ewayBill.validUpto) && statusOf(bill.ewayBill) === 'Active' ? 'Expired' : statusOf(bill.ewayBill) }),
        h('div', { className: 'ewb-row-actions' }, actions));
    }
    return h('tr', { key: bill.id }, documentCell, customerCell, amountCell, ewbCell, actionsCell);
  };

  return h('div', { className: 'eway-bills-page' },
    h(PageHeader, { title: 'E-Way Bills', subtitle: 'Generate and manage real-time E-Way Bills through your GSP connection.', meta: `${ewbRecords.length} generated`, secondary: pageActions, primary: h('button', { className: 'btn btn-primary', onClick: () => setShowSetup(true) }, h(Settings, { size: 16 }), ' GSP Connection') }),
    h('div', { className: 'ewb-provider-banner' },
      h('div', { className: 'ewb-provider-mark' }, h(ShieldCheck, { size: 22 })),
      h('div', { className: 'ewb-provider-copy' },
        h('strong', null, `${PROVIDER} GSP connector`),
        h('span', null, 'Provider API credentials stay on your PHP server. The browser only talks to your private gateway.')), 
      h('span', { className: `ewb-connection-pill ${connected ? 'is-connected' : 'is-not-connected'}` }, h('i', null), connected ? 'Connected' : 'Not connected')),
    h('div', { className: 'ewb-stats-grid' },
      h(StatCard, { label: 'Generated', value: ewbRecords.length, icon: FileText }),
      h(StatCard, { label: 'Active', value: activeRecords.length, tone: 'good', icon: CheckCircle }),
      h(StatCard, { label: 'Expiring in 24h', value: expiringRecords.length, tone: 'warn', icon: Clock }),
      h(StatCard, { label: 'Cancelled / Rejected', value: cancelledRecords.length + failedRecords.length, tone: 'danger', icon: AlertTriangle })),
    (!connected || showSetup) && h('section', { className: 'ewb-setup-card' },
      h('div', { className: 'ewb-section-heading' },
        h('div', null, h('h2', null, 'Connect your GSP'), h('p', null, 'This app is hosted on GitHub Pages, so the secure PHP gateway must be hosted separately on HTTPS.')),
        h('button', { type: 'button', className: 'icon-btn', title: 'Close setup', onClick: () => setShowSetup(false) }, h(X, { size: 17 }))),
      h('div', { className: 'ewb-setup-steps' },
        h('div', null, h('b', null, '1'), h('span', null, 'Request the E-Way Bill API sandbox, API key and approved API URL from Masters India.')),
        h('div', null, h('b', null, '2'), h('span', null, 'On the E-Way Bill portal, use Registration → For GSP, select Masters India and create the GSTIN API user.')),
        h('div', null, h('b', null, '3'), h('span', null, 'Upload the included ewb-gateway folder to PHP hosting with HTTPS and PHP cURL.')),
        h('div', null, h('b', null, '4'), h('span', null, 'Put the GSP API key in the server config. Never paste it into this browser screen.'))),
      h('div', { className: 'ewb-form-grid' },
        h(Field, { label: 'PHP Gateway HTTPS URL', value: gatewayUrl, onChange: setGatewayUrl, placeholder: 'https://api.yourdomain.in/ewb-gateway', required: true }),
        h(Field, { label: 'Gateway Access Token (session only)', value: gatewayToken, onChange: setGatewayToken, placeholder: 'Same gateway_token value in server config.php', required: true })),
      h('div', { className: 'ewb-setup-actions' },
        h('button', { className: 'btn btn-primary', onClick: testConnection, disabled: checking }, checking ? 'Checking…' : 'Save & Test Connection'),
        h('a', { href: PROVIDER_CONTACT, target: '_blank', rel: 'noopener noreferrer', className: 'btn btn-secondary' }, 'Contact Masters India', h(ExternalLink, { size: 14 })),
        h('a', { href: PROVIDER_DOCS, target: '_blank', rel: 'noopener noreferrer', className: 'ewb-doc-link' }, 'API documentation', h(ExternalLink, { size: 13 }))),
      h('p', { className: 'ewb-setup-note' }, 'The Masters India API key is stored only in PHP server configuration. The token above only protects calls to your own gateway; for multi-customer SaaS use, add real user authentication and per-GSTIN tenant authorization before exposing this gateway.')),
    h('section', { className: 'ewb-register-card' },
      h('div', { className: 'ewb-register-head' },
        h('div', null, h('h2', null, 'E-Way Bill Register'), h('p', null, 'Generate bills from saved Tax Invoices and Delivery Challans, then manage them here.')),
        h('div', { className: 'ewb-search' }, h(Search, { size: 16 }), h('input', { value: search, onInput: e => setSearch(e.target.value), placeholder: 'Search document, customer or EWB number' }))),
      h('div', { className: 'ewb-tabs' },
        [['all', 'Generated'], ['ready', `Ready to generate (${eligible.length})`], ['active', 'Active'], ['expiring', 'Expiring'], ['cancelled', 'Cancelled'], ['failed', 'Failed']].map(([id, label]) => h('button', { key: id, type: 'button', className: tab === id ? 'is-active' : '', onClick: () => setTab(id) }, label))),
      loading ? h('div', { className: 'ewb-empty' }, 'Loading E-Way Bill records…') : rows.length === 0 ? h('div', { className: 'ewb-empty' },
        h(Truck, { size: 28 }),
        h('strong', null, tab === 'ready' ? 'No saved invoices are ready for E-Way Bill.' : tab === 'all' ? 'No E-Way Bills generated yet.' : 'No records found.'),
        h('span', null, tab === 'ready' ? 'Save a Tax Invoice or Delivery Challan first. It will appear here.' : 'Generated E-Way Bills will appear here after the GSP confirms them.'))
        : h('div', { className: 'ewb-table-wrap' }, h('table', { className: 'ewb-table' },
          h('thead', null, h('tr', null, h('th', null, 'Document'), h('th', null, 'Customer / Date'), h('th', null, 'Invoice Value'), h('th', null, 'E-Way Bill'), h('th', null, 'Status / Actions'))),
          h('tbody', null, rows.map(b => tableRecord(b, tab === 'ready'))))),
      h('div', { className: 'ewb-register-foot' },
        h('span', null, `Showing ${rows.length} record${rows.length === 1 ? '' : 's'}`),
        h('span', null, `Business GSTIN: ${profile?.gstin || 'Add GSTIN in Settings'}`))),
    selectedBill && h('div', { className: 'modal-overlay', onClick: () => setSelectedBill(null) },
      h('div', { className: 'modal-content ewb-modal', onClick: e => e.stopPropagation() },
        h('div', { className: 'ewb-modal-head' }, h('div', null, h('h3', null, 'Generate E-Way Bill'), h('p', null, `${billNo(selectedBill)} · ${selectedBill?.data?.client?.name || selectedBill.clientName || 'Customer'}`)), h('button', { className: 'icon-btn', onClick: () => setSelectedBill(null), type: 'button' }, h(X, { size: 18 }))),
        h('div', { className: 'ewb-source-summary' },
          h('span', null, 'Invoice Value'), h('strong', null, formatCurrency(totalOf(selectedBill), selectedBill.currency || 'INR')),
          h('span', null, 'Document Date'), h('strong', null, billDate(selectedBill) || '—')),
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Approx. Distance (km)', value: transport.distance, onChange: v => setTransport(p => ({ ...p, distance: v })), type: 'number', required: true }),
          h(Field, { label: 'Transport Mode', value: transport.mode, onChange: v => setTransport(p => ({ ...p, mode: v })), options: [{ value: '1', label: 'Road' }, { value: '2', label: 'Rail' }, { value: '3', label: 'Air' }, { value: '4', label: 'Ship' }] })),
        transport.mode === '1' && h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Vehicle Number', value: transport.vehicleNumber, onChange: v => setTransport(p => ({ ...p, vehicleNumber: v })), placeholder: 'MH12AB1234', required: true }),
          h(Field, { label: 'Vehicle Type', value: transport.vehicleType, onChange: v => setTransport(p => ({ ...p, vehicleType: v })), options: [{ value: 'R', label: 'Regular' }, { value: 'O', label: 'Over Dimensional Cargo' }] })),
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Transporter GSTIN / ID', value: transport.transporterId, onChange: v => setTransport(p => ({ ...p, transporterId: v })), placeholder: 'Optional' }),
          h(Field, { label: 'Transporter Name', value: transport.transporterName, onChange: v => setTransport(p => ({ ...p, transporterName: v })) })),
        h('div', { className: 'ewb-form-grid' },
          h(Field, { label: 'Transport Document Number', value: transport.transportDocNo, onChange: v => setTransport(p => ({ ...p, transportDocNo: v })) }),
          h(Field, { label: 'Transport Document Date', value: transport.transportDocDate, onChange: v => setTransport(p => ({ ...p, transportDocDate: v })), type: 'date' })),
        h('div', { className: 'ewb-validation-note' }, 'Before generation, verify seller / consignee GSTIN, state, PIN codes, invoice values and HSN details. The E-Way Bill is issued by the government only after the GSP confirms success.'),
        h('div', { className: 'ewb-modal-actions' },
          h('button', { className: 'btn btn-secondary', onClick: () => setSelectedBill(null), disabled: busyGenerate }, 'Cancel'),
          h('button', { className: 'btn btn-primary', onClick: generateLive, disabled: busyGenerate || !connected }, busyGenerate ? 'Generating…' : 'Generate Live E-Way Bill')))),
    actionDialog && h(ActionDialog, { key: `${actionDialog.type}-${actionDialog.record.id}`, action: actionDialog.type, record: actionDialog.record, profile, onClose: () => setActionDialog(null), onSuccess: submitAction }),
    h('div', { className: 'ewb-compliance-foot' }, h(ShieldCheck, { size: 15 }), 'Live actions are sent through the configured GSP server. Local records change only after a successful provider response.'));
}
