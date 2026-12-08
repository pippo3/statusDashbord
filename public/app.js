const config = window.INUBIT_CONFIG;
const instanceName = config.instanceName;
document.getElementById('instance-name').textContent = instanceName;
document.getElementById('instance-breadcrumb').textContent = instanceName.replace(' · ', ' / ');
document.querySelector('.brand strong').textContent = config.branding.name;
document.querySelector('.brand small').textContent = config.branding.subtitle;
document.querySelector('.brand-mark').textContent = config.branding.mark;
document.querySelector('footer').textContent = `${config.branding.title} · ${config.branding.footer}`;

const themeTokens = {
  ink: 'ink', muted: 'muted', line: 'line', surface: 'surface', canvas: 'canvas',
  primary: 'teal', accent: 'yellow', info: 'blue', danger: 'red'
};
Object.entries(themeTokens).forEach(([setting, token]) => {
  document.documentElement.style.setProperty(`--${token}`, config.theme[setting]);
});

document.getElementById('api-base-url').textContent = config.baseUrl;
const previewLogPath = config.api.logsPath.replace('{logName}', encodeURIComponent(config.previewLogType));
const logQuery = new URLSearchParams(previewLogPath.split('?')[1] || '');
logQuery.set('noOfItems', config.logPageSize);
const endpointPaths = {
  ready: config.api.readyPath, metrics: config.api.metricsPath,
  logs: `${previewLogPath.split('?')[0]}?${logQuery}`,
  system: config.api.systemPath
};
document.querySelectorAll('[data-endpoint]').forEach((element) => {
  const endpoint = element.dataset.endpoint;
  element.textContent = endpoint === 'logs-template' ? config.api.logsPath : endpointPaths[endpoint];
  element.title = `${config.baseUrl}${element.textContent}`;
});
document.getElementById('log-response-preview').textContent = JSON.stringify({ items: config.logPageSize, logName: config.previewLogType });

const navItems = [...document.querySelectorAll('.nav-item[data-view]')];
const pageViews = [...document.querySelectorAll('.page-view')];
const title = document.getElementById('page-title');
const subtitle = document.getElementById('page-subtitle');
const feedback = document.getElementById('preview-feedback');
const enabledViews = config.navigation.views;
navItems.forEach((item) => { item.hidden = !enabledViews.includes(item.dataset.view); });
enabledViews.forEach((viewName) => {
  const item = navItems.find((link) => link.dataset.view === viewName);
  item.parentElement.append(item);
});
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  const target = link.getAttribute('href').slice(1);
  if (navItems.some((item) => item.dataset.view === target)) link.hidden = !enabledViews.includes(target);
});
const viewDescriptions = {
  overview: 'Deine Process Engine auf einen Blick.',
  'engine-page': 'Laufzeit und Komponenten deiner Process Engine.',
  'queues-page': 'Workflows, Warteschlangen und lizenzierte Threads.',
  'logs-page': 'Systemereignisse durchsuchen und als CSV exportieren.',
  'api-page': 'Die REST-Schnittstellen für deine geplante Inubit-Anbindung.'
};

function showView({ focus = false } = {}) {
  const requested = window.location.hash.slice(1) || config.navigation.defaultView;
  const viewName = enabledViews.includes(requested) ? requested : config.navigation.defaultView;
  pageViews.forEach((view) => {
    const active = view.id === `view-${viewName}`;
    view.classList.toggle('active', active);
    view.hidden = !active;
  });
  navItems.forEach((item) => {
    const active = item.dataset.view === viewName;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  const selected = navItems.find((item) => item.dataset.view === viewName);
  title.textContent = selected.textContent.trim();
  subtitle.textContent = viewDescriptions[viewName];
  document.title = `${title.textContent} · ${config.branding.title}`;
  feedback.textContent = '';
  if (focus) {
    document.getElementById('main-content').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

window.addEventListener('hashchange', () => showView({ focus: true }));
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('main-content').focus({ preventScroll: true });
  document.getElementById('main-content').scrollIntoView();
});
showView();

const timestampFormat = new Intl.DateTimeFormat(config.display.locale, {
  timeStyle: 'medium', timeZone: config.display.timeZone
});
document.getElementById('refresh-details').textContent = config.autoRefresh
  ? `Vorschau automatisch alle ${config.refreshIntervalSeconds} s · ${config.display.timeZone}`
  : `Vorschau manuell · ${config.display.timeZone}`;

function refreshPreview({ announce = false } = {}) {
  const time = timestampFormat.format(new Date());
  document.getElementById('last-preview-updated').textContent = `Vorschau: ${time}`;
  if (announce) feedback.textContent = `Vorschau um ${time} aktualisiert. Die dargestellten Werte sind Demodaten.`;
}
if (config.autoRefresh) window.setInterval(refreshPreview, config.refreshIntervalSeconds * 1000);

document.querySelectorAll('.outline-btn').forEach((button) => {
  if (button.textContent.includes('Vorschau aktualisieren')) {
    button.addEventListener('click', () => refreshPreview({ announce: true }));
  } else if (button.textContent.includes('CSV')) {
    button.hidden = !config.csv.enabled;
    button.addEventListener('click', () => {
      if (!config.csv.enabled) return;
      const table = button.closest('.table-card').querySelector('table');
      const rows = [...table.rows].filter((row) => !row.hidden);
      // Prefix spreadsheet formula triggers; CSV quotes alone do not neutralize formulas.
      const escapeCell = (value) => {
        const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
        return `"${safe.replaceAll('"', '""')}"`;
      };
      const csv = rows.map((row) => [...row.cells].map((cell) => escapeCell(cell.textContent.trim())).join(config.csv.delimiter)).join('\r\n');
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      const activeView = pageViews.find((view) => !view.hidden).id.replace('view-', '');
      link.download = `${config.csv.filenamePrefix}-${activeView}-demo.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      feedback.textContent = 'Sichtbare Demodaten als CSV exportiert.';
    });
  }
});

const logFilter = document.getElementById('log-type-filter');
logFilter.replaceChildren(new Option('Alle Logtypen', 'all'), ...config.logTypes.map((name) => new Option(name, name)));
logFilter.value = config.defaultLogType;
function filterLogs({ announce = false } = {}) {
  const rows = [...document.querySelectorAll('#view-logs-page tbody tr')];
  let visible = 0;
  rows.forEach((row) => {
    const logType = row.cells[2].textContent;
    row.hidden = !config.logTypes.includes(logType) || (logFilter.value !== 'all' && logType !== logFilter.value);
    if (!row.hidden) visible += 1;
  });
  if (announce) feedback.textContent = visible ? `${visible} Logeinträge angezeigt.` : 'Keine Demoeinträge für diesen Logtyp vorhanden.';
}
logFilter.addEventListener('change', () => filterLogs({ announce: true }));
filterLogs();

// Layout preview only: no calls to the configured Inubit endpoint are made.
