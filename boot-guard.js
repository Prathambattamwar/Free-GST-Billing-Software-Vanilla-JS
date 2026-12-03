/* GST Billing startup diagnostics for static hosting / GitHub Pages.
 * v1.12.25 — expense editor modal and Add Expense action; preserves browser data.
 * It reports the actual entry/resource URL when the ESM app cannot start.
 */
(function () {
  'use strict';
  if (location.protocol === 'file:') return;

  var BUILD = '1.12.25-expense-add-delegated-click';
  var failedResource = '';
  var failureReason = '';
  var shown = false;

  function escapeText(value) {
    return String(value == null ? '' : value);
  }

  function renderScreen(title, message, details) {
    if (shown || window.__fgsbBooted) return;
    var root = document.getElementById('root');
    if (!root) return;
    shown = true;

    root.innerHTML = '' +
      '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f0f2f5;color:#111827;font-family:system-ui,sans-serif">' +
        '<section style="width:min(100%,680px);padding:30px;border:1px solid #fecaca;border-radius:16px;background:#fff;box-shadow:0 12px 36px rgba(15,23,42,.08)">' +
          '<div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin-bottom:10px">GST Billing · Build ' + BUILD + '</div>' +
          '<h1 style="margin:0 0 10px;font-size:23px">' + title + '</h1>' +
          '<p id="fgsb-startup-message" style="line-height:1.65;color:#475569;margin:0 0 14px"></p>' +
          '<div style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;margin:12px 0">' +
            '<div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:6px">Startup diagnostics</div>' +
            '<pre id="fgsb-startup-details" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font-size:12px;line-height:1.55;color:#475569">Checking application files…</pre>' +
          '</div>' +
          '<p style="font-size:13px;line-height:1.6;color:#64748b">Your saved invoices and browser data have not been cleared. Do not clear site data or IndexedDB.</p>' +
          '<button id="fgsb-startup-retry" style="margin-top:8px;padding:11px 18px;border:0;border-radius:9px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">Reload application</button>' +
        '</section>' +
      '</main>';

    var messageNode = document.getElementById('fgsb-startup-message');
    if (messageNode) messageNode.textContent = message;
    var detailsNode = document.getElementById('fgsb-startup-details');
    if (detailsNode) detailsNode.textContent = details || 'No additional diagnostic details were captured.';
    var retry = document.getElementById('fgsb-startup-retry');
    if (retry) retry.addEventListener('click', function () { location.reload(); });
  }

  function importMapUrls() {
    var node = document.querySelector('script[type="importmap"]');
    if (!node) return { error: 'No browser import map was found in index.html.', urls: [] };
    try {
      var parsed = JSON.parse(node.textContent || '{}');
      var imports = parsed.imports || {};
      var keys = ['dompurify', 'fflate', 'html2canvas', 'jspdf', 'pdf-lib', 'qrcode', 'tesseract.js'];
      return {
        error: '',
        urls: keys.filter(function (key) { return imports[key]; }).map(function (key) {
          return { name: key, url: new URL(imports[key], document.baseURI).href };
        })
      };
    } catch (error) {
      return { error: 'Import map JSON could not be parsed: ' + escapeText(error && error.message), urls: [] };
    }
  }

  async function probe(label, url) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 7000) : null;
    try {
      var response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        mode: 'cors',
        signal: controller ? controller.signal : undefined
      });
      if (response.body && response.body.cancel) response.body.cancel().catch(function () {});
      return (response.ok ? 'OK ' : 'HTTP ' + response.status + ' ') + label + ' → ' + url;
    } catch (error) {
      return 'FAILED ' + label + ' → ' + url + ' (' + escapeText(error && error.message || error) + ')';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function diagnose() {
    var lines = [
      'Build: ' + BUILD,
      'Page: ' + location.href,
      'Base URL: ' + document.baseURI,
      'Expected entry: ' + new URL('./src/main.js', document.baseURI).href,
      'Online: ' + (navigator.onLine ? 'yes' : 'no')
    ];
    if (failedResource) lines.push('Failed resource event: ' + failedResource);
    if (failureReason) lines.push('Reason: ' + failureReason);

    var checks = [
      { name: 'index.html', url: new URL('./index.html', document.baseURI).href },
      { name: 'boot-guard.js', url: new URL('./boot-guard.js', document.baseURI).href },
      { name: 'src/main.js', url: new URL('./src/main.js', document.baseURI).href },
      { name: 'src/App.js', url: new URL('./src/App.js', document.baseURI).href },
      { name: 'src/vanilla/dom.js', url: new URL('./src/vanilla/dom.js', document.baseURI).href },
      { name: 'src/vanilla/client.js', url: new URL('./src/vanilla/client.js', document.baseURI).href },
      { name: 'src/index.css', url: new URL('./src/index.css', document.baseURI).href }
    ];
    var map = importMapUrls();
    if (map.error) lines.push('Import map: ' + map.error);
    map.urls.forEach(function (item) { checks.push({ name: 'CDN module ' + item.name, url: item.url }); });

    var results = await Promise.all(checks.map(function (item) { return probe(item.name, item.url); }));
    lines.push('', 'File / CDN checks:');
    results.forEach(function (line) { lines.push(line); });
    lines.push('', 'If a local file returns HTTP 404, deploy the complete extracted ZIP contents to the GitHub repository root. If a CDN module says FAILED, check the network, DNS, firewall or content blocker.');
    return lines.join('\n');
  }

  function showFailure(reason) {
    if (shown || window.__fgsbBooted) return;
    failureReason = reason || failureReason || 'The main application module did not start.';
    renderScreen(
      'GST Billing could not start',
      'The application entry module or one of its required files failed to load. The checks below identify which files and browser libraries are reachable from this deployment.',
      'Running startup checks…'
    );
    diagnose().then(function (details) {
      var node = document.getElementById('fgsb-startup-details');
      if (node) node.textContent = details;
    }).catch(function (error) {
      var node = document.getElementById('fgsb-startup-details');
      if (node) node.textContent = 'Diagnostic check failed: ' + escapeText(error && error.message || error);
    });
  }

  window.addEventListener('error', function (event) {
    if (window.__fgsbBooted || shown) return;
    // Preserve the actual module parse/link/evaluation message even when the
    // browser attributes the failure to the root <script type=module> node.
    if (event && event.message) {
      var where = event.filename ? ' at ' + event.filename + ':' + (event.lineno || 0) + ':' + (event.colno || 0) : '';
      failureReason = event.message + where;
      if (event.error && event.error.stack) failureReason += '\n' + event.error.stack;
    }
    var target = event && event.target;
    if (target && target.tagName === 'SCRIPT') {
      failedResource = target.src || target.getAttribute('src') || 'A script resource';
      if (target.type === 'module' || /\/src\//.test(failedResource)) {
        setTimeout(function () { showFailure(failureReason || 'The browser reported a module resource error.'); }, 250);
      }
    } else if (event && event.message && !window.__fgsbBooted && !shown
      && /SyntaxError|ReferenceError|TypeError|does not provide an export|already been declared/i.test(event.message)) {
      setTimeout(function () { showFailure(failureReason); }, 0);
    }
  }, true);

  window.addEventListener('securitypolicyviolation', function (event) {
    failureReason = 'Content Security Policy blocked ' + (event.blockedURI || 'a required resource') + ' (' + (event.violatedDirective || 'unknown directive') + ').';
  });

  window.addEventListener('load', function () {
    // The ESM entry point sets this after its static dependency graph has loaded.
    setTimeout(function () {
      if (window.__fgsbBooted || window.__fgsbEntryStarted || shown) return;
      showFailure(failureReason || 'src/main.js did not start. This usually means a module file, import-map CDN dependency, or GitHub Pages path did not load.');
    }, 18000);
  });
})();
