'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function send(res, status, contentType, body, headOnly = false) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'microphone=(self), on-device-speech-recognition=(self)',
    'X-Frame-Options': 'DENY'
  });
  res.end(headOnly ? undefined : body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return send(res, 405, 'text/plain; charset=utf-8', 'Method not allowed');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  } catch {
    return send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
  }

  if (pathname === '/healthz') {
    return send(res, 200, 'application/json; charset=utf-8', JSON.stringify({ ok: true, service: 'vanikhata' }), req.method === 'HEAD');
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, relativePath);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
    return send(res, 403, 'text/plain; charset=utf-8', 'Forbidden', req.method === 'HEAD');
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      return send(res, 404, 'text/plain; charset=utf-8', 'Not found', req.method === 'HEAD');
    }
    fs.readFile(filePath, (readError, content) => {
      if (readError) return send(res, 500, 'text/plain; charset=utf-8', 'Unable to load VaniKhata.', req.method === 'HEAD');
      const ext = path.extname(filePath).toLowerCase();
      send(res, 200, MIME[ext] || 'application/octet-stream', content, req.method === 'HEAD');
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`VaniKhata is running on http://0.0.0.0:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
