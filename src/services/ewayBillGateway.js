// Secure browser client for the separately hosted PHP E-Way Bill gateway.
// Provider API keys remain on that server; the browser only receives a short
// gateway access token entered for the current session.
const URL_KEY = 'fgsb_ewb_gateway_url';
const SESSION_TOKEN_KEY = 'fgsb_ewb_gateway_session_token';

export function getEwbGatewayConfig() {
  let url = '';
  let token = '';
  try { url = String(localStorage.getItem(URL_KEY) || '').trim(); } catch { /* storage may be disabled */ }
  try { token = String(sessionStorage.getItem(SESSION_TOKEN_KEY) || ''); } catch { /* storage may be disabled */ }
  return { url: url.replace(/\/+$/, ''), token };
}

export function saveEwbGatewayConfig({ url, token }) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\//i.test(base)) throw new Error('Use the HTTPS URL of your PHP E-Way Bill gateway.');
  if (!token || String(token).length < 32) throw new Error('Enter the gateway access token configured on your PHP server.');
  try {
    localStorage.setItem(URL_KEY, base);
    sessionStorage.setItem(SESSION_TOKEN_KEY, String(token));
  } catch {
    throw new Error('Browser storage is unavailable. Enable site storage and try again.');
  }
  return { url: base, token: String(token) };
}

export function clearEwbGatewaySession() {
  try { sessionStorage.removeItem(SESSION_TOKEN_KEY); } catch { /* ignore */ }
}

export async function ewbGatewayRequest(path, { method = 'GET', body = null, query = null } = {}) {
  const config = getEwbGatewayConfig();
  if (!config.url) throw new Error('Configure your PHP E-Way Bill gateway URL first.');
  if (!config.token) throw new Error('Enter the gateway access token for this browser session.');
  const url = new URL(`${config.url}/${String(path || '').replace(/^\/+/, '')}`);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    });
  }
  let response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers: {
        'Accept': 'application/json',
        'X-FGSB-Gateway-Token': config.token,
        ...(body == null ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body == null ? {} : { body: JSON.stringify(body) }),
      cache: 'no-store',
    });
  } catch (error) {
    throw new Error(`Could not reach the PHP gateway. Check its URL, HTTPS and CORS settings. ${error?.message || ''}`.trim());
  }
  let data = null;
  try { data = await response.json(); } catch { /* provider may return non-JSON */ }
  if (!response.ok) {
    const message = data?.error || data?.message || `Gateway returned HTTP ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data;
    throw error;
  }
  return data || {};
}

export async function testEwbGateway() {
  const data = await ewbGatewayRequest('health');
  if (!data?.ok || !data?.providerConfigured) {
    throw new Error(data?.message || 'Gateway is reachable, but the GSP API key is not configured on the server.');
  }
  return data;
}
