const config = window.INUBIT_CONFIG || {};
const instanceName = config.instanceName || 'Inubit Instanz';
document.getElementById('instance-name').textContent = instanceName;
document.getElementById('instance-breadcrumb').textContent = instanceName.replace(' · ', ' / ');

const navItems = [...document.querySelectorAll('.nav-item[data-view]')];
const pageViews = [...document.querySelectorAll('.page-view')];
const title = document.getElementById('page-title');
const subtitle = document.getElementById('page-subtitle');
const feedback = document.getElementById('preview-feedback');
const viewDescriptions = {
  overview: 'Deine Process Engine auf einen Blick.',
  'engine-page': 'Laufzeit und Komponenten deiner Process Engine.',
  'queues-page': 'Workflows, Warteschlangen und lizenzierte Threads.',
  'logs-page': 'Systemereignisse durchsuchen und als CSV exportieren.',
  'api-page': 'Die REST-Schnittstellen für deine geplante Inubit-Anbindung.'
};

function showView({ focus = false } = {}) {
  const requested = window.location.hash.slice(1) || 'overview';
  const viewName = Object.hasOwn(viewDescriptions, requested) ? requested : 'overview';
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
  document.title = `${title.textContent} · Inubit Control Room`;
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

document.querySelectorAll('.outline-btn').forEach((button) => {
  if (button.textContent.includes('Vorschau aktualisieren')) {
    button.addEventListener('click', () => {
      const time = new Intl.DateTimeFormat('de-DE', { timeStyle: 'medium' }).format(new Date());
      feedback.textContent = `Vorschau um ${time} aktualisiert. Die dargestellten Werte sind Demodaten.`;
    });
  } else if (button.textContent.includes('CSV')) {
    button.addEventListener('click', () => {
      const table = button.closest('.table-card').querySelector('table');
      const rows = [...table.rows].filter((row) => !row.hidden);
      // Prefix spreadsheet formula triggers; CSV quotes alone do not neutralize formulas.
      const escapeCell = (value) => {
        const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
        return `"${safe.replaceAll('"', '""')}"`;
      };
      const csv = rows.map((row) => [...row.cells].map((cell) => escapeCell(cell.textContent.trim())).join(';')).join('\r\n');
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${window.location.hash.slice(1) || 'overview'}-demo.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      feedback.textContent = 'Sichtbare Demodaten als CSV exportiert.';
    });
  }
});

const logFilter = document.getElementById('log-type-filter');
logFilter.addEventListener('change', () => {
  const rows = [...document.querySelectorAll('#view-logs-page tbody tr')];
  let visible = 0;
  rows.forEach((row) => {
    row.hidden = logFilter.value !== 'Alle Logtypen' && row.cells[2].textContent !== logFilter.value;
    if (!row.hidden) visible += 1;
  });
  feedback.textContent = visible ? `${visible} Logeinträge angezeigt.` : 'Keine Demoeinträge für diesen Logtyp vorhanden.';
});

// Layout preview only: no calls to the configured Inubit endpoint are made.
