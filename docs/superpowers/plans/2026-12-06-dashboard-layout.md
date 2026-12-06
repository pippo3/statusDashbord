# Dashboard layout implementation plan

**Goal:** Modernize the existing SEFE-inspired dashboard, demonstrate the differences and commit on master.

**Architecture:** Keep Express and native HTML/CSS/JavaScript. Preserve the five demo views and existing example data. Use a single shared theme with responsive navigation and readable tables.

**Design:** User approved the recommended SEFE direction and direct implementation. Navy #04161e navigation, yellow #ffe329 selection, cool #f4f7f6 canvas, white panels, teal/cyan charts, 10px corners, clear headings and tabular metrics. Preserve the distinction between demonstration data and a connected production system.

**Constraints:** No new application dependencies or live Inubit requests. Existing local changes belong to the requested dashboard and are included. Work in place on master as explicitly requested.

## Tasks

- [x] Capture the existing desktop view and generate a complete primary-screen visual reference.
- [x] Consolidate the theme, improve typography and panel hierarchy, retain all five views, and make navigation/tables usable at 390px.
- [x] Correct link fragments and synchronize navigation with browser history. Verify direct links, invalid fragments, back/forward and mobile navigation.
- [x] Check screenshots at desktop/mobile sizes, inspect against the visual reference, run JavaScript syntax and Git whitespace checks, and review the diff.
- [x] Show before/after evidence and commit all intended dashboard files on master.

## Verification focus

Direct subpage links, history navigation, unknown fragments, keyboard focus, mobile navigation, table overflow, readable contrast and explicit demo labeling. Use Playwright because the integrated browser host returned unavailable. Keep QA dependencies, scripts and images outside committed source; retain before/after images as requested comparison artifacts outside the repository.

## Verification result

13 Playwright checks passed using installed Edge at 1440x1080 and 390x844. Direct links, browser history, skip link preserving subpage, demo refresh, filtered CSV export and empty log state passed; no console/page errors or document overflow. JavaScript syntax and Git whitespace checks passed. Independent review identified a skip-link routing issue, reproduced and fixed. CodeRabbit final invocation could not start because WSL returned Wsl/Service/E_UNEXPECTED.

Visual comparison: inspected concept and desktop/mobile screenshots directly for navigation, palette, typography, spacing, panel hierarchy, chart/ring geometry and responsive behavior. Intentional deviations: original event details and metric annotations retained instead of invented concept rows; system fonts replace unreliable remote fonts. Header copy updated from personal greeting to current view title; explicit demo labeling retained. Comparison screenshots are outside the repository.
