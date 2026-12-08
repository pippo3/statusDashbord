const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');

const views = ['overview', 'engine-page', 'queues-page', 'logs-page', 'api-page'];
const schema = {
  'server.host': ['host', '127.0.0.1'],
  'server.port': ['port', '3000'],
  'instance.name': ['text', 'Produktion · Berlin'],
  'branding.title': ['text', 'Inubit Control Room'],
  'branding.name': ['text', 'INUBIT'],
  'branding.subtitle': ['text', 'CONTROL ROOM'],
  'branding.mark': ['text', 'i'],
  'branding.footer': ['text', 'Layout Preview v0.2 · API data will be connected in the next phase'],
  'inubit.baseUrl': ['url', 'https://inubit.example.local:8080/ibis/rest'],
  'inubit.auth.mode': ['authMode', 'none'],
  'inubit.auth.userType': ['userType', 'auto'],
  'inubit.auth.username': ['optionalText', ''],
  'inubit.auth.passwordEnv': ['envName', 'INUBIT_PASSWORD'],
  'inubit.auth.tokenEnv': ['envName', 'INUBIT_TOKEN'],
  'api.readyPath': ['endpoint', '/ready'],
  'api.metricsPath': ['endpoint', '/metrics?format=json'],
  'api.logsPath': ['logEndpoint', '/log/{logName}'],
  'api.systemPath': ['endpoint', '/system'],
  'logs.types': ['logs', 'systemLog,processLog,queueLog,connectionLog,schedulerLog'],
  'logs.defaultType': ['text', 'all'],
  'logs.previewType': ['text', 'processLog'],
  'logs.pageSize': ['pageSize', '50'],
  'refresh.intervalSeconds': ['interval', '60'],
  'refresh.auto': ['boolean', 'false'],
  'display.locale': ['locale', 'de-DE'],
  'display.timeZone': ['timeZone', 'Europe/Berlin'],
  'navigation.views': ['views', views.join(',')],
  'navigation.defaultView': ['text', 'overview'],
  'csv.enabled': ['boolean', 'true'],
  'csv.delimiter': ['delimiter', ';'],
  'csv.filenamePrefix': ['filename', 'inubit'],
  'theme.ink': ['color', '#04161e'],
  'theme.muted': ['color', '#596e73'],
  'theme.line': ['color', '#d7e0df'],
  'theme.surface': ['color', '#ffffff'],
  'theme.canvas': ['color', '#f4f7f6'],
  'theme.primary': ['color', '#087d78'],
  'theme.accent': ['color', '#ffe329'],
  'theme.info': ['color', '#099de0'],
  'theme.danger': ['color', '#b94a43']
};

function invalid(key, reason) {
  throw new Error(`Invalid configuration: ${key} ${reason}.`);
}

// UTF-8 properties with Java-style separators, escapes and continuation lines.
function parseProperties(source) {
  const properties = Object.create(null);
  const decode = (value) => value.replace(/\\(u[0-9a-fA-F]{4}|u|[\s\S])/g, (_match, escaped) => {
    if (escaped === 'u') throw new Error('Invalid properties Unicode escape.');
    if (escaped.startsWith('u')) return String.fromCharCode(parseInt(escaped.slice(1), 16));
    return ({ t: '\t', r: '\r', n: '\n', f: '\f' })[escaped] ?? escaped;
  });
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index].trimStart();
    if (!line || /^[#!]/.test(line)) continue;
    while ((line.match(/\\+$/)?.[0].length || 0) % 2 === 1) {
      if (index + 1 === lines.length) throw new Error('Invalid properties continuation at end of file.');
      line = line.slice(0, -1) + lines[++index].trimStart();
    }
    let split = 0;
    while (split < line.length) {
      if (line[split] === '\\') split += 2;
      else if (/[\s=:]/.test(line[split])) break;
      else split += 1;
    }
    const key = decode(line.slice(0, split));
    let value = line.slice(split).replace(/^\s+/, '').replace(/^[=:]\s*/, '');
    value = decode(value);
    if (Object.hasOwn(properties, key)) throw new Error(`Duplicate properties key: ${key}.`);
    properties[key] = value;
  }
  return properties;
}

function validate(key, type, raw) {
  const value = raw.trim();
  if (type === 'optionalText') return value;
  if (!value) invalid(key, 'must not be empty');
  if (type === 'authMode' && !['none', 'basic', 'token'].includes(value)) invalid(key, 'must be none, basic or token');
  if (type === 'userType' && !['auto', 'processEngineUser', 'processUser'].includes(value)) invalid(key, 'must be auto, processEngineUser or processUser');
  if (type === 'envName' && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) invalid(key, 'must name an environment variable using letters, digits or underscores');
  if (['port', 'pageSize', 'interval'].includes(type)) {
    const maximum = { port: 65535, pageSize: 10000, interval: 86400 }[type];
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > maximum) {
      invalid(key, `must be an integer between 1 and ${maximum}`);
    }
    return Number(value);
  }
  if (type === 'boolean') {
    if (!['true', 'false'].includes(value)) invalid(key, 'must be true or false');
    return value === 'true';
  }
  if (type === 'host' && !net.isIP(value) && !/^(?=.{1,253}$)[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?$/.test(value)) invalid(key, 'must be an IP address or hostname');
  if (type === 'color' && !/^#[0-9a-fA-F]{6}$/.test(value)) invalid(key, 'must be a six-digit hex color such as #087d78');
  if (type === 'filename' && !/^[a-zA-Z0-9_-]+$/.test(value)) invalid(key, 'must contain only letters, numbers, underscores or hyphens');
  if (type === 'delimiter' && ![';', ',', '|'].includes(value)) invalid(key, 'must be ; or , or |');
  if (type === 'locale' || type === 'timeZone') {
    try {
      new Intl.DateTimeFormat(type === 'locale' ? value : 'en-US', type === 'timeZone' ? { timeZone: value } : {}).format();
    } catch { invalid(key, `must be a valid ${type}`); }
  }
  if (type === 'url') {
    let url;
    try { url = new URL(value); } catch { invalid(key, 'must be an absolute HTTP(S) URL'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      invalid(key, 'must be an HTTP(S) URL without credentials, query or fragment');
    }
    return value.replace(/\/+$/, '');
  }
  if (type === 'endpoint' || type === 'logEndpoint') {
    if (!value.startsWith('/') || value.startsWith('//') || /[\s\\#]/.test(value)) invalid(key, 'must be an API path starting with a single /');
    if (type === 'logEndpoint' && value.split('{logName}').length !== 2) invalid(key, 'must contain {logName} exactly once');
  }
  if (type === 'logs' || type === 'views') {
    const items = value.split(',').map((item) => item.trim());
    if (items.some((item) => type === 'logs' ? !/^[a-zA-Z0-9_-]+$/.test(item) : !views.includes(item)) || new Set(items).size !== items.length) {
      invalid(key, type === 'logs' ? 'must contain unique log names (letters, numbers, _ or -)' : `must contain unique view names from ${views.join(', ')}`);
    }
    return items;
  }
  return value;
}

function loadConfig({ filePath, env = process.env } = {}) {
  const selectedFile = path.resolve(filePath || env.DASHBOARD_CONFIG_FILE || path.join(__dirname, 'dashboard.properties'));
  let properties;
  try { properties = parseProperties(fs.readFileSync(selectedFile, 'utf8')); }
  catch (error) { throw new Error(`Cannot load properties file ${selectedFile}: ${error.message}`); }
  for (const key of Object.keys(properties)) {
    if (!Object.hasOwn(schema, key)) invalid(key, 'is an unknown properties key');
  }
  const overrides = {
    PORT: 'server.port', HOST: 'server.host', INUBIT_INSTANCE_NAME: 'instance.name',
    INUBIT_BASE_URL: 'inubit.baseUrl', REFRESH_INTERVAL_SECONDS: 'refresh.intervalSeconds',
    INUBIT_AUTH_MODE: 'inubit.auth.mode', INUBIT_AUTH_USER_TYPE: 'inubit.auth.userType',
    INUBIT_USERNAME: 'inubit.auth.username'
  };
  for (const [name, key] of Object.entries(overrides)) {
    if (env[name] !== undefined) properties[key] = env[name];
  }
  const values = Object.fromEntries(Object.entries(schema).map(([key, [type, fallback]]) => [key, validate(key, type, properties[key] ?? fallback)]));
  if (!values['navigation.views'].includes(values['navigation.defaultView'])) invalid('navigation.defaultView', 'must be included in navigation.views');
  if (values['logs.defaultType'] !== 'all' && !values['logs.types'].includes(values['logs.defaultType'])) invalid('logs.defaultType', 'must be all or included in logs.types');
  if (!values['logs.types'].includes(values['logs.previewType'])) invalid('logs.previewType', 'must be included in logs.types');
  const group = (prefix) => Object.fromEntries(Object.entries(values).filter(([key]) => key.startsWith(`${prefix}.`)).map(([key, value]) => [key.slice(prefix.length + 1), value]));
  const auth = group('inubit.auth');
  const secretFromEnvironment = (property) => {
    const secret = env[values[property]];
    if (typeof secret !== 'string' || secret.length === 0) invalid(property, 'must reference a nonempty environment variable');
    return secret;
  };
  if (auth.mode !== 'none' && new URL(values['inubit.baseUrl']).protocol !== 'https:') invalid('inubit.baseUrl', 'must use HTTPS when authentication is enabled');
  if (auth.mode === 'basic') {
    if (!auth.username || /[:\u0000-\u001f\u007f-\u009f]/.test(auth.username)) invalid('inubit.auth.username', 'must be nonempty and contain no colon or control characters');
    // Password whitespace is significant. Do not trim or include it in errors.
    auth.password = secretFromEnvironment('inubit.auth.passwordEnv');
  }
  if (auth.mode === 'token') {
    if (auth.userType === 'processEngineUser') invalid('inubit.auth.userType', 'must be auto or processUser for token authentication');
    auth.token = secretFromEnvironment('inubit.auth.tokenEnv');
    if (!/^[a-zA-Z0-9._~+\/-]+=*$/.test(auth.token)) invalid('inubit.auth.tokenEnv', 'must reference a raw Bearer token without a prefix, whitespace or control characters');
  }
  return {
    server: group('server'),
    inubit: { baseUrl: values['inubit.baseUrl'], auth },
    browser: {
      instanceName: values['instance.name'], baseUrl: values['inubit.baseUrl'],
      branding: group('branding'), api: group('api'), theme: group('theme'),
      navigation: group('navigation'), csv: group('csv'), display: group('display'),
      logTypes: values['logs.types'], defaultLogType: values['logs.defaultType'],
      previewLogType: values['logs.previewType'], logPageSize: values['logs.pageSize'],
      refreshIntervalSeconds: values['refresh.intervalSeconds'], autoRefresh: values['refresh.auto'],
      demoMode: true
    }
  };
}

module.exports = { loadConfig };
