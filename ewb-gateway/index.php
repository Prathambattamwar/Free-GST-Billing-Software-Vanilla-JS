<?php
/**
 * Optenix GST Billing - secure E-Way Bill gateway (PHP 8.0+, cURL).
 * The provider API key is read only on the server. Never return it to clients.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function ewb_json(int $status, array $data): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function ewb_header(string $name): string {
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    if (isset($_SERVER[$key])) return trim((string)$_SERVER[$key]);
    if (function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) if (strcasecmp((string)$k, $name) === 0) return trim((string)$v);
    }
    return '';
}

$configPath = __DIR__ . '/config.php';
if (!is_file($configPath)) {
    ewb_json(503, ['ok' => false, 'error' => 'E-Way Bill gateway is not configured. Copy config.example.php to config.php on the PHP server.']);
}
$config = require $configPath;
if (!is_array($config)) ewb_json(500, ['ok' => false, 'error' => 'Invalid gateway configuration.']);

$allowedOrigin = rtrim((string)($config['allowed_origin'] ?? ''), '/');
$origin = rtrim((string)($_SERVER['HTTP_ORIGIN'] ?? ''), '/');
if ($origin !== '' && ($allowedOrigin === '' || !hash_equals($allowedOrigin, $origin))) {
    ewb_json(403, ['ok' => false, 'error' => 'This website origin is not allowed to use the E-Way Bill gateway.']);
}
if ($origin !== '') {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-FGSB-Gateway-Token');
header('Access-Control-Max-Age: 600');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$gatewayToken = (string)($config['gateway_token'] ?? '');
$providedToken = ewb_header('X-FGSB-Gateway-Token');
if (strlen($gatewayToken) < 32 || $providedToken === '' || !hash_equals($gatewayToken, $providedToken)) {
    ewb_json(401, ['ok' => false, 'error' => 'Gateway access token is invalid.']);
}

$providerKey = trim((string)($config['api_key'] ?? ''));
$apiBase = rtrim(trim((string)($config['api_base_url'] ?? '')), '/');
$provider = (string)($config['provider'] ?? 'Masters India');
$environment = strtolower((string)($config['environment'] ?? 'sandbox'));
$productionApproved = ($config['production_approved'] ?? false) === true;
$providerConfigured = $providerKey !== '' && $apiBase !== '' && filter_var($apiBase, FILTER_VALIDATE_URL) && str_starts_with($apiBase, 'https://') && !str_contains($apiBase, 'YOUR-');

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$pathInfo = parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';
$scriptDir = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/'))), '/');
$route = trim(substr($pathInfo, strlen($scriptDir)), '/');
if ($route === '' || $route === 'index.php') $route = trim((string)($_GET['route'] ?? ''), '/');

if ($route === 'health' && $method === 'GET') {
    ewb_json(200, [
        'ok' => true,
        'provider' => $provider,
        'environment' => $environment,
        'providerConfigured' => $providerConfigured && in_array($environment, ['sandbox', 'production'], true) && ($environment !== 'production' || $productionApproved),
        'message' => !$providerConfigured ? 'Gateway is reachable, but the GSP API key or API base URL is missing.' : ($environment === 'production' && !$productionApproved ? 'Production is locked until written provider/NIC approval is recorded in server config.' : 'Gateway and provider configuration are ready.'),
    ]);
}

if ($environment === 'production' && !$productionApproved) {
    ewb_json(403, ['ok' => false, 'error' => 'Production mode is locked. Set production_approved=true only after written GSP/NIC production approval.']);
}
if (!in_array($environment, ['sandbox', 'production'], true)) {
    ewb_json(500, ['ok' => false, 'error' => 'Gateway environment must be sandbox or production.']);
}
if (!$providerConfigured) {
    ewb_json(503, ['ok' => false, 'providerConfigured' => false, 'error' => 'Add the Masters India E-Way Bill API key and exact API base URL to the PHP server config.php.']);
}
if (!extension_loaded('curl')) ewb_json(500, ['ok' => false, 'error' => 'PHP cURL extension is required on the gateway host.']);

$maxBytes = max(1000, (int)($config['max_body_bytes'] ?? 250000));
$rawBody = file_get_contents('php://input') ?: '';
if (strlen($rawBody) > $maxBytes) ewb_json(413, ['ok' => false, 'error' => 'Request body is too large.']);
$body = $rawBody !== '' ? json_decode($rawBody, true) : [];
if (!is_array($body)) ewb_json(400, ['ok' => false, 'error' => 'Request body must be valid JSON.']);

$routes = [
    'generate' => ['POST', '/api/v1/ewayBillsGenerate/'],
    'details' => ['GET', '/api/v1/getEwayBillData/'],
    'update-part-b' => ['POST', '/api/v1/updateVehicleNumber/'],
    'update-transporter' => ['POST', '/api/v1/transporterIdUpdate/'],
    'extend' => ['POST', '/api/v1/ewayBillValidityExtend/'],
    'cancel' => ['POST', '/api/v1/ewayBillCancel/'],
];
if (!isset($routes[$route])) ewb_json(404, ['ok' => false, 'error' => 'Unknown E-Way Bill gateway action.']);
[$expectedMethod, $providerPath] = $routes[$route];
if ($method !== $expectedMethod) ewb_json(405, ['ok' => false, 'error' => 'HTTP method not allowed for this action.']);

$query = [];
if ($route === 'details') {
    $gstin = strtoupper(trim((string)($_GET['gstin'] ?? '')));
    $number = preg_replace('/\D+/', '', (string)($_GET['number'] ?? ''));
    if (!preg_match('/^[0-9A-Z]{15}$/', $gstin) || $number === '') ewb_json(422, ['ok' => false, 'error' => 'A valid GSTIN and E-Way Bill number are required.']);
    $query = ['action' => 'GetEwayBill', 'gstin' => $gstin, 'eway_bill_number' => $number];
} else {
    $gstin = strtoupper(trim((string)($body['userGstin'] ?? '')));
    $number = preg_replace('/\D+/', '', (string)($body['eway_bill_number'] ?? ''));
    if (!preg_match('/^[0-9A-Z]{15}$/', $gstin)) ewb_json(422, ['ok' => false, 'error' => 'A valid 15-character GSTIN is required.']);
    if ($route === 'generate') {
        if (!in_array((string)($body['document_type'] ?? ''), ['Tax Invoice', 'Delivery Challan'], true)) ewb_json(422, ['ok' => false, 'error' => 'Only Tax Invoice and Delivery Challan documents can generate an E-Way Bill.']);
        if (empty($body['document_number']) || empty($body['document_date']) || empty($body['itemList']) || !is_array($body['itemList'])) ewb_json(422, ['ok' => false, 'error' => 'Document number, date and at least one item are required.']);
    } elseif ($number === '') {
        ewb_json(422, ['ok' => false, 'error' => 'A valid E-Way Bill number is required.']);
    }
}

$url = $apiBase . $providerPath;
if ($query) $url .= '?' . http_build_query($query);
$headers = ['Accept: application/json', 'Content-Type: application/json', 'api_key: ' . $providerKey];
$ch = curl_init($url);
$options = [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 12,
    CURLOPT_TIMEOUT => 45,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_HTTPHEADER => $headers,
];
if ($method === 'POST') {
    $options[CURLOPT_POST] = true;
    $options[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}
curl_setopt_array($ch, $options);
$responseBody = curl_exec($ch);
$curlError = curl_error($ch);
$httpStatus = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
if ($responseBody === false) ewb_json(502, ['ok' => false, 'error' => 'The GSP request failed at the PHP gateway.', 'detail' => $curlError]);
$providerData = json_decode((string)$responseBody, true);
if (!is_array($providerData)) {
    ewb_json(502, ['ok' => false, 'error' => 'The GSP returned a non-JSON response.', 'providerHttpStatus' => $httpStatus]);
}
http_response_code($httpStatus >= 400 ? $httpStatus : 200);
echo json_encode($providerData, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
