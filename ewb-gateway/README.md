# Optenix GST Billing — E-Way Bill PHP gateway

This gateway keeps the Masters India provider API key on the PHP host. The GitHub Pages app sends requests only to this gateway. It requires **PHP 8.0+**, the **cURL extension**, HTTPS, and an outbound connection to the Masters India API.

## Install

1. Upload the whole `ewb-gateway` folder to a PHP-enabled HTTPS host, for example `https://api.yourdomain.in/ewb-gateway/`.
2. Copy `config.example.php` to `config.php` on the server (do not commit or share `config.php`).
3. Fill in:
   - `allowed_origin`: the exact origin of the app, without a trailing slash (for example `https://your-account.github.io`).
   - `gateway_token`: a private random secret of 32+ characters.
   - `environment`: `sandbox` until the GSP approves production access.
   - `production_approved`: keep `false`; set `true` only after written production approval.
   - `api_base_url`: the exact E-Way Bill API base URL provided by Masters India for your account/environment. The gateway appends `/api/v1/...` paths.
   - `api_key`: the key created in Masters India under Profile Settings → API Keys. Confirm with Masters India that your account uses the `api_key` header (their docs also describe token-based auth for some products / legacy APIs).
4. Confirm Apache allows `.htaccess` rewrite rules, `mod_rewrite` and `Require all denied`. If using Nginx, implement equivalent route rewriting and protect `config.php` from HTTP access.
5. In the GST Billing app, open **E-Way Bills → GSP Connection**. Enter the gateway URL and the same `gateway_token`, then select **Save & Test Connection**.
6. Test only with the provider sandbox until Masters India and GSTN/NIC enable production access for the GSTIN.

## API routes

- `GET /health`
- `POST /generate`
- `GET /details?gstin=...&number=...`
- `POST /update-part-b`
- `POST /update-transporter`
- `POST /extend`
- `POST /cancel`

The gateway sends the Masters India `api_key` authentication header and proxies the documented E-Way Bill API v1 paths. Provider response JSON is returned to the app. The provider's exact API base URL and onboarding requirements must be confirmed with Masters India; do not guess production endpoints.

## Security notes

- Never put the GSP API key in JavaScript, localStorage, GitHub Pages, or a public repository.
- `config.php` is deliberately ignored by the root `.gitignore` and blocked by the included `.htaccess`.
- The browser gateway token is a shared bearer secret and can be inspected by anyone using the same browser session. This is suitable only for a controlled pilot / single-tenant setup. **Do not expose this shared-token design as a multi-customer SaaS service.** Before multi-tenant rollout, implement real user authentication, server-side GSTIN/tenant authorization, per-user rate limits, audit logs, and secret rotation.
- Live statutory actions (generate, update, extend, cancel) should be tested in sandbox first. A local success state is only saved after the GSP returns a successful response.
