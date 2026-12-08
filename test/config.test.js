const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

function fixture(t, contents) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'dashboard-config-'));
  const file = path.join(directory, 'custom.properties');
  fs.writeFileSync(file, contents, 'utf8');
  t.after(() => {
    fs.unlinkSync(file);
    fs.rmdirSync(directory);
  });
  return file;
}

test('properties load UTF-8, separators, escaped values and continuation lines', (t) => {
  const { loadConfig } = require('../config');
  const file = fixture(t, '\uFEFF# deployment settings\r\n! comment\r\ninstance.name : Prüfung Köln\r\nbranding.title=Team\\u0020A\\\r\n  Dashboard\r\ninubit.baseUrl https\\://engine.example/api/\r\n');
  const config = loadConfig({ filePath: file, env: {} });
  assert.equal(config.browser.instanceName, 'Prüfung Köln');
  assert.equal(config.browser.branding.title, 'Team ADashboard');
  assert.equal(config.browser.baseUrl, 'https://engine.example/api');
  assert.equal(config.server.port, 3000);
});

test('legacy environment overrides properties and the custom file selector works', (t) => {
  const { loadConfig } = require('../config');
  const file = fixture(t, 'server.port=3210\ninstance.name=File\nrefresh.intervalSeconds=15');
  const config = loadConfig({ env: {
    DASHBOARD_CONFIG_FILE: file, PORT: '4210', INUBIT_INSTANCE_NAME: 'Environment',
    INUBIT_BASE_URL: 'https://other.example/rest', REFRESH_INTERVAL_SECONDS: '45'
  } });
  assert.equal(config.server.port, 4210);
  assert.equal(config.browser.instanceName, 'Environment');
  assert.equal(config.browser.refreshIntervalSeconds, 45);
  assert.equal(config.browser.baseUrl, 'https://other.example/rest');
});

test('rejects invalid values and misspelled keys with a property-specific error', (t) => {
  const { loadConfig } = require('../config');
  for (const [key, value] of [
    ['server.port', '0'], ['server.port', '3000junk'], ['refresh.intervalSeconds', '-1'],
    ['refresh.auto', 'yes'], ['inubit.baseUrl', 'javascript:alert(1)'],
    ['inubit.baseUrl', 'https://user:password@example.com'], ['theme.accent', 'red;display:none'],
    ['display.locale', 'invalid_locale'], ['display.timeZone', 'Unknown/Zone'],
    ['navigation.views', 'overview,unknown'], ['navigation.defaultView', 'unknown'],
    ['csv.delimiter', '||'], ['csv.filenamePrefix', '../demo'],
    ['api.logsPath', '/log/processLog'], ['logs.types', 'systemLog,../../secret'],
    ['logs.defaultType', 'unknown'], ['server.prt', '3000'], ['demo.mode', 'false']
  ]) {
    const file = fixture(t, `${key}=${value}`);
    assert.throws(() => loadConfig({ filePath: file, env: {} }), new RegExp(key.replaceAll('.', '\\.')));
  }
});

test('rejects inconsistent view and log selections and malformed properties', (t) => {
  const { loadConfig } = require('../config');
  for (const contents of [
    'navigation.views=overview\nnavigation.defaultView=logs-page',
    'logs.types=systemLog\nlogs.defaultType=processLog',
    'branding.title=invalid\\uZZZZ', 'branding.title=one\nbranding.title=two'
  ]) {
    const file = fixture(t, contents);
    assert.throws(() => loadConfig({ filePath: file, env: {} }), /configuration|properties/i);
  }
  assert.throws(() => loadConfig({ filePath: path.join(os.tmpdir(), 'missing-dashboard-file.properties'), env: {} }), /properties/i);
});

test('ships a valid configuration with the existing default appearance', () => {
  const { loadConfig } = require('../config');
  const config = loadConfig({ env: {} });
  assert.equal(config.browser.branding.title, 'Inubit Control Room');
  assert.equal(config.browser.demoMode, true);
  assert.equal(config.inubit.auth.mode, 'none');
  assert.equal(config.browser.theme.accent, '#ffe329');
  assert.deepEqual(config.browser.logTypes, ['systemLog', 'processLog', 'queueLog', 'connectionLog', 'schedulerLog']);
});

test('HTTP config reflects the selected installation without exposing server settings', async (t) => {
  const { loadConfig } = require('../config');
  const { createApp } = require('../server');
  const file = fixture(t, 'server.host=127.0.0.1\nbranding.title=<img src=x onerror=alert(1)>\ninstance.name=Test West\ninubit.auth.mode=basic\ninubit.auth.username=private-monitor-user\ninubit.auth.passwordEnv=PRIVATE_MONITOR_PASSWORD');
  const server = createApp(loadConfig({ filePath: file, env: { PRIVATE_MONITOR_PASSWORD: 'private-test-secret' } })).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await new Promise((resolve) => server.on('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${base}/config.js`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const context = { window: {} };
  const script = await response.text();
  vm.runInNewContext(script, context);
  for (const privateValue of ['private-monitor-user', 'PRIVATE_MONITOR_PASSWORD', 'private-test-secret', Buffer.from('private-monitor-user:private-test-secret').toString('base64')]) {
    assert.ok(!script.includes(privateValue));
  }
  assert.equal(context.window.INUBIT_CONFIG.inubit, undefined);
  assert.equal(context.window.INUBIT_CONFIG.auth, undefined);
  assert.equal(context.window.INUBIT_CONFIG.instanceName, 'Test West');
  assert.equal(context.window.INUBIT_CONFIG.branding.title, '<img src=x onerror=alert(1)>');
  assert.equal(context.window.INUBIT_CONFIG.server, undefined);
  assert.equal(context.window.INUBIT_CONFIG.filePath, undefined);
  assert.equal((await fetch(`${base}/dashboard.properties`)).status, 404);
});

test('Basic configuration resolves the selected secret variable without trimming the password', (t) => {
  const { loadConfig } = require('../config');
  const file = fixture(t, 'inubit.auth.mode=basic\ninubit.auth.userType=processEngineUser\ninubit.auth.username=monitor\ninubit.auth.passwordEnv=WEST_PASSWORD');
  const config = loadConfig({ filePath: file, env: { WEST_PASSWORD: '  secret:with spaces  ' } });
  assert.equal(config.inubit.auth.username, 'monitor');
  assert.equal(config.inubit.auth.password, '  secret:with spaces  ');
  assert.equal(config.inubit.auth.userType, 'processEngineUser');
  assert.equal(config.inubit.auth.token, undefined);
  assert.equal(config.browser.auth, undefined);
});

test('token configuration supports environment overrides and only resolves its token', (t) => {
  const { loadConfig } = require('../config');
  const file = fixture(t, 'inubit.auth.tokenEnv=WEST_TOKEN');
  const config = loadConfig({ filePath: file, env: {
    INUBIT_AUTH_MODE: 'token', INUBIT_AUTH_USER_TYPE: 'processUser', WEST_TOKEN: 'opaque-test-token'
  } });
  assert.equal(config.inubit.auth.mode, 'token');
  assert.equal(config.inubit.auth.userType, 'processUser');
  assert.equal(config.inubit.auth.token, 'opaque-test-token');
  assert.equal(config.inubit.auth.password, undefined);
  assert.ok(!JSON.stringify(config.browser).includes('opaque-test-token'));
});

test('username environment override takes precedence over the property', (t) => {
  const { loadConfig } = require('../config');
  const file = fixture(t, 'inubit.auth.mode=basic\ninubit.auth.username=file-user');
  assert.equal(loadConfig({ filePath: file, env: { INUBIT_USERNAME: 'env-user', INUBIT_PASSWORD: 'password' } }).inubit.auth.username, 'env-user');
});

test('authentication validation reports the setting without disclosing supplied secrets', (t) => {
  const { loadConfig } = require('../config');
  const cases = [
    ['inubit.auth.mode=oauth', {}, 'inubit.auth.mode'],
    ['inubit.auth.userType=admin', {}, 'inubit.auth.userType'],
    ['inubit.auth.passwordEnv=INVALID-NAME', {}, 'inubit.auth.passwordEnv'],
    ['inubit.auth.tokenEnv=INVALID NAME', {}, 'inubit.auth.tokenEnv'],
    ['inubit.auth.mode=basic', { INUBIT_PASSWORD: 'redaction-marker' }, 'inubit.auth.username'],
    ['inubit.auth.mode=basic\ninubit.auth.username=user', {}, 'inubit.auth.passwordEnv'],
    ['inubit.auth.mode=basic\ninubit.auth.username=user', { INUBIT_PASSWORD: '' }, 'inubit.auth.passwordEnv'],
    ['inubit.auth.mode=basic\ninubit.auth.username=invalid:user', { INUBIT_PASSWORD: 'redaction-marker' }, 'inubit.auth.username'],
    ['inubit.auth.mode=basic\ninubit.auth.username=invalid\\nuser', { INUBIT_PASSWORD: 'redaction-marker' }, 'inubit.auth.username'],
    ['inubit.auth.mode=basic\ninubit.auth.username=user\ninubit.baseUrl=http://engine.example/api', { INUBIT_PASSWORD: 'redaction-marker' }, 'inubit.baseUrl'],
    ['inubit.auth.mode=token', {}, 'inubit.auth.tokenEnv'],
    ['inubit.auth.mode=token', { INUBIT_TOKEN: 'redaction-marker\r\nInjected: value' }, 'inubit.auth.tokenEnv'],
    ['inubit.auth.mode=token', { INUBIT_TOKEN: 'Bearer redaction-marker' }, 'inubit.auth.tokenEnv'],
    ['inubit.auth.mode=token\ninubit.auth.userType=processEngineUser', { INUBIT_TOKEN: 'redaction-marker' }, 'inubit.auth.userType'],
    ['inubit.auth.password=redaction-marker', {}, 'inubit.auth.password']
  ];
  for (const [properties, env, key] of cases) {
    const file = fixture(t, properties);
    assert.throws(() => loadConfig({ filePath: file, env }), (error) => {
      assert.ok(error.message.includes(key), error.message);
      assert.ok(!error.message.includes('redaction-marker'));
      return true;
    });
  }
});
