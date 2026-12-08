// Server-only request construction. This module does not send network requests.
function createInubitRequest(config, endpoint, { authenticated = true } = {}) {
  const invalidEndpoint = () => { throw new Error('Invalid INUBIT endpoint: use an API-relative path without traversal, fragments or control characters.'); };
  if (typeof endpoint !== 'string' || !endpoint.startsWith('/') || endpoint.startsWith('//') || /[\s\\#\u0000-\u001f\u007f-\u009f]/.test(endpoint)) invalidEndpoint();
  // Reject encoded traversal, separators and double encoding before URL normalization.
  for (const segment of endpoint.split('?')[0].split('/')) {
    let decoded;
    try { decoded = decodeURIComponent(segment); } catch { invalidEndpoint(); }
    if (decoded === '.' || decoded === '..' || /[%/\\\u0000-\u0020\u007f-\u009f]/.test(decoded)) invalidEndpoint();
  }
  const { baseUrl, auth } = config.inubit;
  const url = new URL(`${baseUrl.replace(/\/+$/, '')}${endpoint}`);
  const headers = new Headers();
  // Selection belongs to configuration, including when a path already has a query.
  url.searchParams.delete('userType');
  if (authenticated && auth.mode !== 'none') {
    if (url.protocol !== 'https:') throw new Error('Authenticated INUBIT requests require HTTPS.');
    if (auth.userType !== 'auto') url.searchParams.set('userType', auth.userType);
    if (auth.mode === 'basic') headers.set('Authorization', `Basic ${Buffer.from(`${auth.username}:${auth.password}`, 'utf8').toString('base64')}`);
    else if (auth.mode === 'token') headers.set('X-AUTH-TOKEN', `Bearer ${auth.token}`);
    else throw new Error('Unsupported INUBIT authentication mode.');
  }
  // Redirects must not forward custom authentication headers to another target.
  return new Request(url, { method: 'GET', headers, redirect: 'error' });
}

module.exports = { createInubitRequest };
