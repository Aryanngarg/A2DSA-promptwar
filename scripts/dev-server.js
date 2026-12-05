import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import buildCardHandler from '../api/build-card.js';
import chatHandler from '../api/chat.js';
import healthHandler from '../api/health.js';
import samplesHandler from '../api/samples.js';
import sessionHandler from '../api/session.js';
import solveBinaryHandler from '../api/solve-binary.js';
import turnHandler from '../api/turn.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function enhanceRes(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(obj));
    return res;
  };
  return res;
}

const PORT = Number(process.env.PORT || 3000);

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  enhanceRes(res);

  if (urlPath === '/api/health') {
    return healthHandler(req, res);
  }
  if (urlPath === '/api/samples') {
    return samplesHandler(req, res);
  }
  if (urlPath === '/api/build-card') {
    return buildCardHandler(req, res);
  }
  if (urlPath === '/api/session') {
    return sessionHandler(req, res);
  }
  if (urlPath === '/api/turn') {
    return turnHandler(req, res);
  }
  if (urlPath === '/api/chat') {
    return chatHandler(req, res);
  }
  if (urlPath === '/api/solve-binary') {
    return solveBinaryHandler(req, res);
  }

  const safePath = path.normalize(urlPath === '/' ? '/index.html' : urlPath);
  const targetFile = path.join(PUBLIC_DIR, safePath);
  if (!targetFile.startsWith(PUBLIC_DIR) || !fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    res.statusCode = 404;
    res.end('Not Found');
    return;
  }

  const ext = path.extname(targetFile);
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  fs.createReadStream(targetFile).pipe(res);
});

server.listen(PORT, () => {
  console.log(`A2DSA Universal Tutor running at http://localhost:${PORT}`);
});
