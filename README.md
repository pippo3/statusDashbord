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

`.env.example` documents these optional overrides. The application does **not** load `.env` files automatically; set variables in your shell or deployment environment. Clear an override to use the properties value again, for example `Remove-Item Env:PORT -ErrorAction SilentlyContinue` in PowerShell. Empty overrides are rejected.

The raw properties file is not served. `/config.js` exposes only browser settings and uses `Cache-Control: no-store`; host and port stay on the server. All branding is rendered as plain text. Browser settings are public: do not put credentials or tokens into them.

## Current scope

The five responsive views contain static sample measurements, server details, events and component versions. These are demo data, not installation settings. Configuring an API address does not turn them into live values. Authentication, API requests, error handling for real engines and monitoring thresholds require a separate live-data integration.

## Verification

```powershell
npm.cmd test
node --check config.js
node --check server.js
node --check public/app.js
git diff --check
```

The Node tests cover properties parsing, validation, custom files, environment precedence, shipped defaults and the actual HTTP browser configuration boundary.
