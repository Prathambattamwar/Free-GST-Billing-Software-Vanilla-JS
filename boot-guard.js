/* GST Billing startup diagnostics and safe recovery for static hosting.
   Waits for slower first-time GitHub Pages loads and never deletes IndexedDB data. */
(function () {
  'use strict';
  if (location.protocol === 'file:') return;

  var MAIN_TIMEOUT_MS = 30000;
  var errors = [];
  var shown = false;
  var timer = null;
  var MAX_ERRORS = 6;

  function remember(message) {
    var value = String(message || '').trim();
    if (!value || errors.indexOf(value) !== -1) return;
    errors.push(value);
    if (errors.length > MAX_ERRORS) errors.shift();
  }

  function describeState() {
    if (!window.__fgsbModuleStarted) {
      return 'The main JavaScript module did not start. Check that the complete ZIP contents, including the src folder, were uploaded to the repository root.';
    }
    if (!window.__fgsbStorageReady) {
      return 'The application JavaScript started, but the browser has not finished opening local storage. Make sure site data is allowed for this website and close other GST Billing tabs before retrying.';
    }
    if (!window.__fgsbBooted) {
      return 'The application modules and local storage loaded, but the workspace did not finish mounting. See the diagnostic details below.';
    }
    return '';
  }

  function showFailure() {
    if (shown || window.__fgsbBooted) return;
    shown = true;
    if (timer) clearTimeout(timer);
    var root = document.getElementById('root');
    if (!root) return;

    var diagnostic = describeState();
    var details = errors.length ? errors.join('\n') : 'No browser error details were exposed. The startup stage above is the best available indication.';
    root.innerHTML = '' +
      '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f5f6f8;color:#0f172a;font-family:system-ui,sans-serif">' +
        '<section style="width:min(100%,680px);padding:28px;border:1px solid #fecaca;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(15,23,42,.04)">' +
          '<h1 style="margin:0 0 10px;font-size:22px">GST Billing could not finish loading</h1>' +
          '<p style="line-height:1.6;color:#475569;margin:0 0 14px">' + diagnostic + '</p>' +
          '<details open style="margin:0 0 16px"><summary style="cursor:pointer;font-weight:600;font-size:13px">Startup diagnostics</summary>' +
            '<pre id="fgsb-startup-details" style="white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;margin-top:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#475569"></pre>' +
          '</details>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
            '<button id="fgsb-retry" type="button" style="padding:9px 14px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;font-weight:600;cursor:pointer">Reload application</button>' +
            '<button id="fgsb-clear-cache" type="button" style="padding:9px 14px;border:0;border-radius:6px;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer">Clear cached app files &amp; reload</button>' +
          '</div>' +
          '<p style="font-size:12px;line-height:1.5;color:#64748b;margin:14px 0 0">Your invoices, customers and other local records are stored separately. The cache recovery button does not delete that data.</p>' +
        '</section>' +
      '</main>';

    var pre = document.getElementById('fgsb-startup-details');
    if (pre) pre.textContent = 'Page: ' + location.href + '\nModule started: ' + !!window.__fgsbModuleStarted + '\nStorage ready: ' + !!window.__fgsbStorageReady + '\nWorkspace mounted: ' + !!window.__fgsbBooted + '\n\n' + details;

    var reload = document.getElementById('fgsb-retry');
    if (reload) reload.addEventListener('click', function () { location.reload(); });

    var clear = document.getElementById('fgsb-clear-cache');
    if (clear) clear.addEventListener('click', async function () {
      clear.disabled = true;
      clear.textContent = 'Clearing cached files…';
      try {
        if ('serviceWorker' in navigator) {
          var registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map(function (registration) { return registration.unregister(); }));
        }
        if (window.caches && caches.keys) {
          var keys = await caches.keys();
          await Promise.all(keys.filter(function (key) { return key.indexOf('fgsb-static-') === 0; }).map(function (key) { return caches.delete(key); }));
        }
        try { sessionStorage.removeItem('fgsb-boot-retry'); } catch (_) {}
      } catch (error) {
        remember('Cache cleanup: ' + (error && error.message ? error.message : error));
      }
      location.reload();
    });
  }

  window.addEventListener('error', function (event) {
    var target = event && event.target;
    if (target && target.tagName === 'SCRIPT' && target.src) {
      remember('Script/resource failed: ' + target.src);
    } else if (event && (event.message || event.error)) {
      remember((event.message || 'JavaScript error') + (event.error && event.error.stack ? '\n' + event.error.stack : ''));
    }
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    remember('Unhandled promise rejection: ' + (reason && reason.stack ? reason.stack : reason && reason.message ? reason.message : reason));
  });

  window.addEventListener('securitypolicyviolation', function (event) {
    remember('Security policy blocked ' + (event.blockedURI || 'a resource') + ' (' + (event.violatedDirective || 'CSP') + ').');
  });

  window.addEventListener('load', function () {
    timer = setTimeout(function () {
      if (!window.__fgsbBooted) showFailure();
    }, MAIN_TIMEOUT_MS);
  });

  window.addEventListener('fgsb-app-booted', function () {
    if (timer) clearTimeout(timer);
  });
})();
