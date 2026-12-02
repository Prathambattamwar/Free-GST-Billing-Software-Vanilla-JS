(function () {
  'use strict';
  if (location.protocol === 'file:') return;

  var KEY = 'fgsb-boot-retry';
  var failedScript = '';
  var policyFailure = '';
  var failureReason = '';

  function showFailure() {
    if (window.__fgsbBooted) return;
    var root = document.getElementById('root');
    if (!root) return;
    var details = [failedScript, policyFailure, failureReason].filter(Boolean).join('\n');
    root.innerHTML = '' +
      '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f0f2f5;color:#111827;font-family:system-ui,sans-serif">' +
        '<section style="max-width:620px;padding:30px;border:1px solid #fecaca;border-radius:16px;background:#fff;box-shadow:0 12px 36px rgba(15,23,42,.08)">' +
          '<h1 style="margin:0 0 10px;font-size:23px">GST Billing could not load</h1>' +
          '<p style="line-height:1.65;color:#475569">A required application module did not finish loading. Check the details below, confirm that all project files are deployed at the repository root, and verify your internet connection for browser libraries.</p>' +
          (details ? '<pre style="white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569"></pre>' : '') +
          '<button id="fgsb-retry" style="margin-top:8px;padding:11px 18px;border:0;border-radius:9px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">Reload application</button>' +
        '</section>' +
      '</main>';
    var pre = root.querySelector('pre');
    if (pre) pre.textContent = details;
    var btn = document.getElementById('fgsb-retry');
    if (btn) btn.addEventListener('click', function () { location.reload(); });
  }

  function showSlowStartup() {
    if (window.__fgsbBooted) return;
    var root = document.getElementById('root');
    if (!root || document.getElementById('fgsb-slow-startup')) return;
    root.innerHTML = '' +
      '<main id="fgsb-slow-startup" role="status" style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f0f2f5;color:#111827;font-family:system-ui,sans-serif">' +
        '<section style="max-width:560px;padding:30px;border:1px solid #e5e7eb;border-radius:16px;background:#fff;box-shadow:0 12px 36px rgba(15,23,42,.08);text-align:center">' +
          '<h1 style="margin:0 0 10px;font-size:23px">GST Billing is still starting</h1>' +
          '<p style="line-height:1.65;color:#475569">The application code has loaded and is waiting for your local browser data to initialize. Your saved data has not been cleared. Check that this site is allowed to use browser storage, or reload the application.</p>' +
          '<button id="fgsb-slow-retry" style="margin-top:8px;padding:11px 18px;border:0;border-radius:9px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">Reload application</button>' +
        '</section>' +
      '</main>';
    var btn = document.getElementById('fgsb-slow-retry');
    if (btn) btn.addEventListener('click', function () { location.reload(); });
  }

  function retryOnce() {
    if (window.__fgsbBooted) return;
    try {
      if (sessionStorage.getItem(KEY)) {
        if (!failureReason && !failedScript && !policyFailure) {
          failureReason = 'The main application module did not start after the automatic cache-recovery attempt.';
        }
        showFailure();
        return;
      }
      sessionStorage.setItem(KEY, '1');
    } catch (_) { showFailure(); return; }

    var appPath = new URL('.', location.href).pathname;
    var jobs = [];
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      jobs.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
        return Promise.all(regs.filter(function (reg) {
          try { return new URL(reg.scope).pathname === appPath; } catch (_) { return false; }
        }).map(function (reg) { return reg.unregister(); }));
      }));
    }
    if (window.caches && caches.keys) {
      jobs.push(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (key) { return key.indexOf('fgsb-static-') === 0; }).map(function (key) { return caches.delete(key); }));
      }));
    }
    Promise.all(jobs).catch(function () {}).then(function () { location.reload(); });
  }

  window.addEventListener('error', function (event) {
    var target = event && event.target;
    if (target && target.tagName === 'SCRIPT' && target.type === 'module') {
      failedScript = target.src || 'Application JavaScript module';
      retryOnce();
    }
  }, true);

  window.addEventListener('securitypolicyviolation', function (event) {
    policyFailure = 'Browser security policy blocked ' + (event.blockedURI || 'an application resource') +
      ' (' + (event.violatedDirective || 'CSP') + ').';
  });

  window.addEventListener('load', function () {
    // The app's entry module waits for IndexedDB before setting __fgsbBooted.
    // Do not mistake a slow database/open operation for a missing JS file.
    setTimeout(function () {
      if (window.__fgsbBooted) return;
      if (window.__fgsbEntryStarted) {
        // The JS module graph loaded. Leave startup in control of main.js and
        // show a storage-oriented message only after a generous grace period.
        setTimeout(showSlowStartup, 40000);
        return;
      }
      // Allow slow GitHub Pages/CDN module graphs to finish before recovery.
      setTimeout(function () {
        if (window.__fgsbBooted || window.__fgsbEntryStarted) return;
        failureReason = 'The application entry module did not start within 20 seconds after the page load event.';
        retryOnce();
      }, 20000);
    }, 0);
  });
})();
