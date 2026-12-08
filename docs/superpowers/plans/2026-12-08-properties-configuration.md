# Properties configuration implementation plan

**Goal:** Reuse the dashboard across installations by editing a central UTF-8 `dashboard.properties` file.

**Architecture:** Keep Express and native browser JavaScript. Load and validate configuration once at startup, expose only browser settings through `/config.js`, and apply settings using DOM APIs and CSS variables. Keep the existing environment overrides and explicit demo behavior.

**Scope:** Server host/port, instance and branding, theme colors, time formatting, preview refresh, navigation, API preview paths and log types, CSV exports. Real monitoring integration and configurable sample measurements are outside this change.

**Approach:** A small typed configuration module avoids a new runtime dependency. Environment-only configuration does not satisfy the requested file workflow; fetching the raw properties file would also expose server settings unnecessarily.

**Review focus:** UTF-8 and properties escapes; malformed values and unknown keys; old environment overrides; disabled/default views and direct links; browser configuration safety and server-only settings.

## Tasks

- [x] Add failing Node tests for real configuration loading, validation, precedence, custom files and the HTTP browser configuration boundary.
- [x] Implement `config.js`, a commented `dashboard.properties`, and server integration with actionable startup failures and uncached browser configuration.
- [x] Apply browser settings to identity, theme, enabled views, API previews, log filters, time formatting, refresh and CSV controls.
- [x] Document all settings, restart behavior, override precedence and demo limitations in English.
- [x] Run the complete Node suite, syntax/whitespace checks and desktop/mobile Playwright checks using an alternate configuration. Review the final diff.

## Execution notes

Work in the supplied checkout, preserving the existing in-place project workflow. No dependency changes, commits, publishing or live Inubit requests are needed. Browser plugin is not available in this session; use installed Playwright for browser verification.

## Verification

Six Node tests passed, including validation cases for malformed values, unknown keys and inconsistent selections, and a real HTTP configuration request. Fourteen Playwright/Edge checks passed at 1440x1080 and 390x844 with both default and alternate installation settings. Checks covered branding, theme, default/disabled/ordered views, log filtering, configured and disabled CSV export, API preview settings, automatic/manual timestamps, safe text rendering, document overflow and all five default views. No browser console errors, runtime errors or external requests were observed. Desktop/mobile screenshots were visually inspected.

The default listener uses `127.0.0.1`. Automatic approval review rejected the proposed all-interface default; the configurable local default resolves that concern. CodeRabbit could not run because WSL returned `Wsl/E_ACCESSDENIED`; no CodeRabbit result is claimed.
