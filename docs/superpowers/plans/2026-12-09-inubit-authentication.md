# INUBIT authentication implementation plan

**Goal:** Configure INUBIT REST authentication without exposing credentials to the browser, and document the configuration in English.

**Architecture:** Keep the existing properties loader and explicit browser allowlist. Add server-only `inubit.auth` configuration and a request builder using Node's built-in `Request`. The existing dashboard remains a demo; no new public proxy or live monitoring requests are introduced.

**Reference:** https://docs.virtimo.net/en/inubit-docs/9.0/rest-api/rest-authentication.html

**Settings:** `inubit.auth.mode` (`none`, `basic`, `token`), `inubit.auth.userType` (`auto`, `processEngineUser`, `processUser`), `inubit.auth.username`, `inubit.auth.passwordEnv`, `inubit.auth.tokenEnv`. Password/token properties name environment variables rather than contain secrets. `INUBIT_AUTH_MODE`, `INUBIT_AUTH_USER_TYPE` and `INUBIT_USERNAME` override corresponding properties. The active mode resolves only its required secret.

**Request contract:** `createInubitRequest(config, endpoint, { authenticated = true } = {})` returns a GET `Request`. Authenticated requests require HTTPS, preserve the configured API prefix and query parameters, and cannot follow redirects. Basic uses `Authorization`; token mode uses `X-AUTH-TOKEN: Bearer ...`. An explicit anonymous request carries no credentials or userType. Invalid modes, user types, credentials, secret references and paths fail without echoing secret values.

## Tasks

- [x] Add failing tests for loading and validating authentication, secret environment references, overrides and credential exclusion from the actual `/config.js` response.
- [x] Add failing request-builder tests for Basic/token/anonymous requests, query handling, path confinement and HTTPS enforcement.
- [x] Implement server-only authentication configuration and request construction without new dependencies.
- [x] Update the properties file, environment example and README in English, covering defaults, examples, external user prerequisites, token lifecycle and demo scope.
- [x] Run all Node tests, syntax checks and Git whitespace checks; inspect the final diff.

## Review focus

Keep raw passwords unchanged; reject invalid Basic usernames and token header values. Never expose usernames, secrets, secret references or auth headers through browser configuration or error messages. Preserve existing query parameters while controlling userType. Reject request paths escaping the configured API prefix. Do not equate INUBIT API authentication with authentication of dashboard visitors.

## Verification and review

Sixteen Node tests cover the original configuration behavior, auth resolution/validation, browser confidentiality and request construction. Real `server.js` startup smoke checks passed in Basic and token modes with synthetic environment secrets; browser responses excluded those secrets and auth references. Syntax and whitespace checks passed.

An independent read-only review found no Critical or Important issues. It identified a raw query control-character validation gap, reproduced by a failing test and fixed before completion. Percent-encoded query values intentionally remain query data, while raw controls anywhere in the endpoint and encoded controls in path segments are rejected. No real INUBIT credential acceptance or live monitoring integration was tested.
