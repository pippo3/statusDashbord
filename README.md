# Inubit Control Room

A Node.js/Express dashboard preview that can be reused across installations by editing `dashboard.properties`. It uses native HTML, CSS, JavaScript and local system fonts, with no external browser resources.

## Start

```powershell
npm.cmd install
npm.cmd start
```

Open `http://127.0.0.1:3000`. The default listener is local (`127.0.0.1`). Edit `server.host` and `server.port` for your deployment.

## Configure an installation

Edit the commented **`dashboard.properties`** file in the project root, restart Node, and reload the browser. The file is read once at startup. Invalid values, duplicate keys and unknown property names stop startup with an error; they are not silently ignored.

For example:

```properties
server.host=127.0.0.1
server.port=3100
instance.name=Test · Hamburg
branding.title=Integration Operations
branding.name=ACME
branding.subtitle=OPERATIONS
branding.mark=A
inubit.baseUrl=https://inubit-test.example:8080/ibis/rest
theme.accent=#ffcc00
navigation.views=overview,logs-page,api-page
navigation.defaultView=overview
logs.types=systemLog,processLog
logs.defaultType=processLog
logs.previewType=processLog
csv.filenamePrefix=acme-test
```

You can keep separate configuration files for different installations:

```powershell
Copy-Item dashboard.properties dashboard.test.properties
# Edit dashboard.test.properties, then select it before starting:
$env:DASHBOARD_CONFIG_FILE = '.\dashboard.test.properties'
npm.cmd start
```

Relative `DASHBOARD_CONFIG_FILE` paths are resolved against the working directory. Absolute paths are supported. Without this variable, the application reads `dashboard.properties` next to `server.js`, regardless of the working directory. A missing selected file is an error. Omitted keys in an existing file use the built-in defaults listed below.

### Property format

Files use UTF-8, including umlauts. Use one `key=value` per line without quotes. `key: value` and whitespace separators are also accepted. Put `#` or `!` comments on their own lines; inline comments are part of the value. Hex colors such as `theme.accent=#ffe329` are accepted.

Java-style escapes (`\n`, `\r`, `\t`, `\f`, `\uXXXX`, escaped separators and `\\`) and line continuations with a trailing backslash are supported. Double literal backslashes in property values. Surrounding whitespace is trimmed. Lists use commas, without duplicate or empty entries. Boolean values must be `true` or `false`.

### Server and identity

| Property | Default | Meaning |
| --- | --- | --- |
| `server.host` | `127.0.0.1` | IP address or hostname to bind; server-only. |
| `server.port` | `3000` | Listener port, integer 1–65535; server-only. |
| `instance.name` | `Produktion · Berlin` | Sidebar instance name and header breadcrumb. |
| `branding.title` | `Inubit Control Room` | Browser title suffix and footer title. |
| `branding.name` | `INUBIT` | Sidebar brand name. |
| `branding.subtitle` | `CONTROL ROOM` | Sidebar brand subtitle. |
| `branding.mark` | `i` | Text in the sidebar brand symbol. Use a short value. |
| `branding.footer` | `Layout Preview v0.2 · API data will be connected in the next phase` | Footer description. |

### API explorer and logs

These settings configure the **API preview**, not a live connection. The configured base URL is displayed in the API Explorer. Paths are appended to that base URL; keep any shared API prefix in `inubit.baseUrl`.

| Property | Default | Meaning |
| --- | --- | --- |
| `inubit.baseUrl` | `https://inubit.example.local:8080/ibis/rest` | Absolute HTTP(S) URL without credentials, query or fragment. |
| `api.readyPath` | `/ready` | Readiness preview path. |
| `api.metricsPath` | `/metrics?format=json` | Metrics preview path, including any query. |
| `api.logsPath` | `/log/{logName}` | Log preview template; `{logName}` is required exactly once. |
| `api.systemPath` | `/system` | System information preview path. |
| `logs.types` | `systemLog,processLog,queueLog,connectionLog,schedulerLog` | Available log filter names. Only matching demo rows are shown. |
| `logs.defaultType` | `all` | Initial filter: `all` or an entry in `logs.types`. |
| `logs.previewType` | `processLog` | Log used in the API Explorer; must be in `logs.types`. |
| `logs.pageSize` | `50` | API preview `noOfItems` value, integer 1–10000. Does not generate additional demo rows. |

All API paths must start with a single `/`. Log names allow letters, digits, underscores and hyphens. When reducing `logs.types`, also select a matching `logs.previewType` and `logs.defaultType` (or `all`).

### Server-side INUBIT authentication

Authentication configuration is private to the Node process. It is not included in `/config.js`, browser scripts or API previews. Set the mode and credential references in `dashboard.properties`; provide the actual password or token through the process environment. Literal password/token properties are not supported.

| Property | Default | Meaning |
| --- | --- | --- |
| `inubit.auth.mode` | `none` | `none`, `basic` or `token`. |
| `inubit.auth.userType` | `auto` | `auto` omits `userType`; `processEngineUser` selects INUBIT user management; `processUser` selects external user management. |
| `inubit.auth.username` | Empty | Required for Basic authentication. Colons and control characters are rejected. |
| `inubit.auth.passwordEnv` | `INUBIT_PASSWORD` | Name of the environment variable containing the Basic password. |
| `inubit.auth.tokenEnv` | `INUBIT_TOKEN` | Name of the environment variable containing a raw token, without the `Bearer ` prefix. |

Only the selected mode's secret is required. `none` starts without credentials. Missing/empty required secrets and invalid combinations stop startup with a setting-specific error that does not echo the secret. Passwords retain their exact whitespace. Environment variable names must use letters, digits and underscores and must not start with a digit. Tokens must use Bearer-token characters without whitespace or control characters.

Authenticated targets must use HTTPS. The request builder rejects redirects to avoid forwarding authentication headers to another target. These settings authenticate the dashboard's server to INUBIT; they do not add login or access control for dashboard visitors.

#### Basic authentication for INUBIT user management

```properties
inubit.baseUrl=https://inubit.example:8080/ibis/rest
inubit.auth.mode=basic
inubit.auth.userType=processEngineUser
inubit.auth.username=monitoring-user
inubit.auth.passwordEnv=INUBIT_PASSWORD
```

Set the password in the environment of the process that starts Node. In an interactive PowerShell session, enter it without putting a literal password in shell history:

```powershell
$credential = Get-Credential -UserName 'monitoring-user' -Message 'Enter the INUBIT monitoring password'
$env:INUBIT_PASSWORD = $credential.GetNetworkCredential().Password
npm.cmd start
```

The username still comes from `inubit.auth.username` (or its environment override); the credential prompt supplies only the password in this example. For a service/container deployment, inject the secret through its environment configuration instead of using an interactive prompt.

Basic mode prepares `Authorization: Basic <base64(username:password)>`. An explicit `processEngineUser` selection is added as a query parameter. Use `auto` when INUBIT should choose user management, or `processUser` for supported endpoints using external credentials.

#### Token authentication for external user management

```properties
inubit.baseUrl=https://inubit.example:8080/ibis/rest
inubit.auth.mode=token
inubit.auth.userType=processUser
inubit.auth.tokenEnv=INUBIT_TOKEN
```

Provide a valid raw token through `INUBIT_TOKEN` or the custom variable named by `inubit.auth.tokenEnv`. The server prepares `X-AUTH-TOKEN: Bearer <token>`; it does not use `Authorization: Bearer`. `processEngineUser` is rejected for token mode.

According to the [INUBIT 9.0 authentication documentation](https://docs.virtimo.net/en/inubit-docs/9.0/rest-api/rest-authentication.html), token authentication for external users requires the Process User Server to point to BPC or Keycloak. Configure the shared user base and applicable role assignments in INUBIT. Endpoint support must be checked separately; external-user authentication is not a guarantee of access to every monitoring endpoint.

This implementation accepts an existing token. It does not perform an OAuth login or obtain/refresh tokens automatically. On expiration, supply a replacement token and restart Node. Authentication configuration is loaded once at startup, including referenced environment values.

#### Server request integration

`inubit-request.js` exports `createInubitRequest(config, endpoint, { authenticated = true } = {})`. It returns a built-in `Request` with method `GET`, the configured credentials and `redirect: 'error'`; it does not send anything itself. Use a supported Node.js release with built-in `Request`/`fetch`.

```javascript
const { loadConfig } = require('./config');
const { createInubitRequest } = require('./inubit-request');

const config = loadConfig();
const metricsRequest = createInubitRequest(config, config.browser.api.metricsPath);
// Set headers such as Accept as required by the specific endpoint.
metricsRequest.headers.set('Accept', 'application/json');

// The following call belongs in a future live-data integration:
// const response = await fetch(metricsRequest);

// Build an anonymous request for endpoints that permit it:
const readyRequest = createInubitRequest(config, config.browser.api.readyPath, {
  authenticated: false
});
```

API-relative paths keep the configured base prefix (`/ibis/rest`, for example). Existing query parameters are preserved. The configured user type replaces any `userType` in the path query; `auto`, `none` and explicit anonymous requests omit it. Anonymous requests omit both authentication headers. Absolute URLs, traversal segments, encoded path separators, double-encoded path segments and fragments are rejected. Raw control characters anywhere in an endpoint and encoded control characters in path segments are rejected; percent-encoded query values remain query data. Never log full configuration objects, prepared requests or authentication headers because they contain credentials.

The dashboard still renders demo data and does not invoke this helper for live monitoring. The properties and helper prepare authentication for that integration. No public credential-bearing proxy endpoint is added.

### Navigation, preview updates and CSV

| Property | Default | Meaning |
| --- | --- | --- |
| `navigation.views` | `overview,engine-page,queues-page,logs-page,api-page` | Enabled navigation views in display order. |
| `navigation.defaultView` | `overview` | Initial view and fallback for unknown/disabled fragments; must be enabled. |
| `refresh.intervalSeconds` | `60` | Automatic preview interval, integer 1–86400 seconds. |
| `refresh.auto` | `false` | Automatically update the preview timestamp. |
| `display.locale` | `de-DE` | Locale for preview timestamps. Does not translate the interface or demo data. |
| `display.timeZone` | `Europe/Berlin` | Time zone for preview timestamps. |
| `csv.enabled` | `true` | Show CSV export buttons. |
| `csv.delimiter` | `;` | CSV separator: `;`, `,` or `\|`. |
| `csv.filenamePrefix` | `inubit` | Download prefix; letters, digits, underscores and hyphens. |

Disabled views are hidden from navigation and overview links. A direct link to a disabled view displays the configured default view. This is a presentation setting, not access control. CSV exports contain the visible demo table rows, with a UTF-8 BOM, escaped quotes and spreadsheet formula protection. Filenames follow `<prefix>-<view>-demo.csv`.

Manual and automatic refresh update the preview timestamp only. Neither sends Inubit requests. Demo badges remain visible. Period selectors remain disabled because the preview includes only one sample period.

### Theme

Use six-digit hex colors. These tokens control the main palette; status colors and component tints retain their semantic styles. Choose readable foreground/background combinations.

| Property | Default | Meaning |
| --- | --- | --- |
| `theme.ink` | `#04161e` | Main text and sidebar background. |
| `theme.muted` | `#596e73` | Secondary text. |
| `theme.line` | `#d7e0df` | Main borders. |
| `theme.surface` | `#ffffff` | Cards and form surfaces. |
| `theme.canvas` | `#f4f7f6` | Page background. |
| `theme.primary` | `#087d78` | Charts, queues and thread bars. |
| `theme.accent` | `#ffe329` | Active navigation and brand symbol. |
| `theme.info` | `#099de0` | Progress bars and keyboard focus outlines. |
| `theme.danger` | `#b94a43` | Error summary text. |

### Environment overrides

Precedence is **environment variable > selected properties file > built-in default**. Existing deployment variables remain supported:

| Environment variable | Overrides |
| --- | --- |
| `HOST` | `server.host` |
| `PORT` | `server.port` |
| `INUBIT_INSTANCE_NAME` | `instance.name` |
| `INUBIT_BASE_URL` | `inubit.baseUrl` |
| `REFRESH_INTERVAL_SECONDS` | `refresh.intervalSeconds` |
| `INUBIT_AUTH_MODE` | `inubit.auth.mode` |
| `INUBIT_AUTH_USER_TYPE` | `inubit.auth.userType` |
| `INUBIT_USERNAME` | `inubit.auth.username` |

`INUBIT_PASSWORD` and `INUBIT_TOKEN` are the default secret variable names. They do not override the `passwordEnv`/`tokenEnv` references: if those properties name different variables, set the selected variables instead. Secrets are resolved only for the active authentication mode.

`.env.example` documents these optional overrides. The application does **not** load `.env` files automatically; set variables in your shell or deployment environment. Clear an override to use the properties value again, for example `Remove-Item Env:PORT -ErrorAction SilentlyContinue` in PowerShell. Empty overrides are rejected.

The raw properties file is not served. `/config.js` exposes only browser settings and uses `Cache-Control: no-store`; host, port and the entire `inubit.auth` configuration stay on the server. All branding is rendered as plain text. Browser settings are public: do not put credentials or tokens into branding, URLs, endpoint queries or other public settings.

## Current scope

The five responsive views contain static sample measurements, server details, events and component versions. These are demo data, not installation settings. Configuring an API address or authentication does not turn them into live values. Server-side authentication configuration and request preparation are implemented. Actual API polling, response handling for real engines, OAuth token acquisition/refresh and monitoring thresholds require a separate live-data integration.

## Verification

```powershell
npm.cmd test
node --check config.js
node --check server.js
node --check inubit-request.js
node --check public/app.js
git diff --check
```

The Node tests cover properties parsing, validation, custom files, environment precedence, shipped defaults, authentication modes and secret resolution, prepared request headers/query parameters, anonymous requests, HTTPS/path checks and the actual HTTP browser configuration boundary. They do not verify credentials against a real INUBIT installation.
