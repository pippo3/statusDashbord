const test = require('node:test');
const assert = require('node:assert/strict');

function installation(auth) {
  return { inubit: { baseUrl: 'https://engine.example/ibis/rest', auth } };
}

test('Basic requests preserve the API prefix and existing query while setting userType', () => {
  const { createInubitRequest } = require('../inubit-request');
  const request = createInubitRequest(installation({ mode: 'basic', username: 'monitor', password: 'pass:word', userType: 'processEngineUser' }), '/metrics?format=json&userType=processUser');
  assert.equal(request.url, 'https://engine.example/ibis/rest/metrics?format=json&userType=processEngineUser');
  assert.equal(request.method, 'GET');
  assert.equal(request.headers.get('Authorization'), 'Basic bW9uaXRvcjpwYXNzOndvcmQ=');
  assert.equal(request.headers.get('X-AUTH-TOKEN'), null);
  assert.equal(request.redirect, 'error');
});

test('token requests use the documented X-AUTH-TOKEN header and external user type', () => {
  const { createInubitRequest } = require('../inubit-request');
  const request = createInubitRequest(installation({ mode: 'token', token: 'test-token', userType: 'processUser' }), '/log/processLog?noOfItems=25');
  assert.equal(request.url, 'https://engine.example/ibis/rest/log/processLog?noOfItems=25&userType=processUser');
  assert.equal(request.headers.get('X-AUTH-TOKEN'), 'Bearer test-token');
  assert.equal(request.headers.get('Authorization'), null);
});

test('explicit anonymous requests have no credentials or userType even for an authenticated installation', () => {
  const { createInubitRequest } = require('../inubit-request');
  const request = createInubitRequest(installation({ mode: 'basic', username: 'monitor', password: 'secret', userType: 'processEngineUser' }), '/ready?userType=processUser', { authenticated: false });
  assert.equal(request.url, 'https://engine.example/ibis/rest/ready');
  assert.equal(request.headers.get('Authorization'), null);
  assert.equal(request.headers.get('X-AUTH-TOKEN'), null);
});

test('auto user type leaves selection to INUBIT and none mode allows an HTTP preview target', () => {
  const { createInubitRequest } = require('../inubit-request');
  const basic = createInubitRequest(installation({ mode: 'basic', username: 'monitor', password: 'secret', userType: 'auto' }), '/metrics?format=json');
  assert.equal(basic.url, 'https://engine.example/ibis/rest/metrics?format=json');
  const config = installation({ mode: 'none', userType: 'auto' });
  config.inubit.baseUrl = 'http://localhost:8000/ibis/rest';
  const anonymous = createInubitRequest(config, '/ready');
  assert.equal(anonymous.url, 'http://localhost:8000/ibis/rest/ready');
  assert.equal(anonymous.headers.get('Authorization'), null);
});

test('rejects request paths outside the configured API prefix and insecure authenticated transport', () => {
  const { createInubitRequest } = require('../inubit-request');
  const config = installation({ mode: 'token', token: 'private-marker', userType: 'processUser' });
  for (const endpoint of ['https://other.example/metrics', '//other.example/metrics', '/../metrics', '/%2e%2e/metrics', '/log/../../metrics', '/metrics#fragment', '/\\other.example/metrics', '/metrics\r\nInjected: value', '/metrics?filter=a\u0001b', '/metrics?filter=a\u007fb', '/metrics?filter=a\u0000']) {
    assert.throws(() => createInubitRequest(config, endpoint), /endpoint/i);
  }
  config.inubit.baseUrl = 'http://engine.example/ibis/rest';
  assert.throws(() => createInubitRequest(config, '/metrics'), (error) => /HTTPS/.test(error.message) && !error.message.includes('private-marker'));
});

test('preserves percent-encoded query data while rejecting raw query controls', () => {
  const { createInubitRequest } = require('../inubit-request');
  const config = installation({ mode: 'none', userType: 'auto' });
  assert.equal(createInubitRequest(config, '/metrics?filter=a%01b').url, 'https://engine.example/ibis/rest/metrics?filter=a%01b');
  assert.throws(() => createInubitRequest(config, '/metrics?filter=a\u0085b'), /endpoint/i);
});
