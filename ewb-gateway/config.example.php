<?php
/**
 * Copy this file to config.php on your PHP server and fill in the values.
 * Never commit config.php or put the Masters India API key in browser code.
 */
return [
    // Use the exact HTTPS origin from your GitHub Pages / custom domain.
    // Example: https://your-account.github.io
    'allowed_origin' => 'https://YOUR-GITHUB-PAGES-OR-CUSTOM-DOMAIN',

    // Generate a long random secret (at least 32 characters) and use the same
    // value in the app's GSP Connection screen for this browser session.
    'gateway_token' => 'CHANGE-THIS-TO-A-LONG-RANDOM-32-PLUS-CHARACTER-SECRET',

    'provider' => 'Masters India',
    'environment' => 'sandbox', // sandbox or production
    'production_approved' => false, // set true only after written provider/NIC production approval

    // Ask Masters India for the correct E-Way Bill API base URL for your account.
    // The code appends /api/v1/... endpoints to this origin.
    'api_base_url' => 'https://YOUR-MASTERS-INDIA-EWAY-API-BASE-URL',

    // Generate this in Masters India UI: Profile Settings -> API Keys.
    'api_key' => 'PASTE-MASTERS-INDIA-API-KEY-HERE',

    // Optional: restrict API calls further by your hosting firewall / WAF.
    'max_body_bytes' => 250000,
];
