import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import routes from './routes/index.js';

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client');
const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'");
  next();
});

const json = express.json({ limit: '1mb' });
app.use('/api', (req, res, next) => (req.method === 'POST' && req.path === '/media' ? next() : json(req, res, next)), (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); }, routes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// no-cache = browsers revalidate every time, so updates to CSS/JS are picked up immediately
app.use(express.static(clientDir, { index: false, setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
app.get('*', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(clientDir, 'index.html')); });

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[error]', err);
  const message = status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message;
  res.status(status).json({ error: message, ...(err.code && typeof err.code === 'string' ? { code: err.code } : {}), ...(err.extra || {}) });
});

export default app;
