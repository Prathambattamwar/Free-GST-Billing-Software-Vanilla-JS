# Real-time E-Way Bill integration setup

## Included in this release

- New **E-Way Bills** menu entry and register.
- Generate E-Way Bills from saved Tax Invoices and Delivery Challans.
- Bill-to / Ship-to transactions: use the invoice's separate Ship To address, PIN and state, and send NIC/GSP transaction type 2; the billed customer's GSTIN/name remain the consignee identity. The same validation is used by live GSP generation and manual NIC JSON export.
- Fetch E-Way Bill details; update Part B / vehicle; update transporter; extend validity; cancel.
- A PHP gateway adapter for Masters India GSP. Provider API key stays on the PHP server, not in browser JavaScript.
- Existing NIC JSON download remains available as a manual fallback.

## What is still required before live generation

The application package does **not** contain an API key, GSTIN API user, provider account, production approval, or hosting credentials. Therefore live generation is not active merely by extracting this ZIP.

1. Contact [Masters India](https://www.mastersindia.co/contact-us/?products=E-Way%20Bill%20API) and request its E-Way Bill API service, sandbox account, API key, and the exact sandbox/production API base URLs for the account. Masters India is listed on GSTN's [current empanelled GSP list](https://www.gstn.org.in/empanelled-gsps).
2. In Masters India UI create an API key at Profile Settings → API Keys. Confirm with the provider whether your account uses the `api_key` header or an access-token header and request the exact API base URL for the selected sandbox/production environment. See [Masters India API key/authentication docs](https://docs.mastersindia.co/eway/authentication/api-key) and [Generate E-Way Bill API](https://docs.mastersindia.co/eway/generate-e-way-bill).
3. Complete the E-Way Bill GSP onboarding for each taxpayer GSTIN. NIC says API users must be shortlisted / enabled, complete pre-production testing and IP whitelisting; taxpayers using a GSP must select the GSP under Registration → For GSP and create their API login. See the [NIC onboarding process](https://docs.ewaybillgst.gov.in/apidocs/on-boarding-process.html).
4. Deploy `ewb-gateway/` on a PHP 8+ HTTPS host with cURL. Copy `config.example.php` to `config.php` on the host and fill the actual values.
5. Open E-Way Bills → GSP Connection in the app and test the gateway.
6. Use sandbox only until the provider and NIC/GSTN approve production access. Keep `production_approved=false` in `config.php` until written approval is received.

See `ewb-gateway/README.md` for the exact gateway setup. Do not upload a filled `config.php` to GitHub.

## Important deployment limitation

GitHub Pages serves static files and cannot execute PHP. Keep the app frontend on GitHub Pages, and host the PHP gateway separately on a PHP-capable HTTPS host. This release does not add Node.js or npm to the runtime.
