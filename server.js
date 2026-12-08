const express = require('express');
const path = require('node:path');
const { loadConfig } = require('./config');

function createApp(config) {
  const app = express();
  app.get('/config.js', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.type('application/javascript').send(`window.INUBIT_CONFIG = ${JSON.stringify(config.browser)};`);
  });
  app.get(/\.properties$/i, (_req, res) => res.sendStatus(404));
  app.use(express.static(path.join(__dirname, 'public')));
  app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
  return app;
}

if (require.main === module) {
  try {
    const config = loadConfig();
    createApp(config).listen(config.server.port, config.server.host, () => {
      const host = config.server.host.includes(':') ? `[${config.server.host}]` : config.server.host;
      console.log(`${config.browser.branding.title} läuft auf http://${host}:${config.server.port} (Demo)`);
    }).on('error', (error) => {
      console.error(`Dashboard startup failed: ${error.message}`);
      process.exitCode = 1;
    });
  } catch (error) {
    console.error(`Dashboard configuration error: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { createApp };
