'use strict';

const fs = require('node:fs');
const https = require('node:https');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pfxPath = process.env.LOTTERY_TLS_PFX;
const passphrase = process.env.LOTTERY_TLS_PASSPHRASE;
const port = Number(process.env.LOTTERY_TLS_PORT || 8444);

if (!pfxPath || !passphrase) {
  console.error('Run this server with tools\\serve_https.ps1.');
  process.exit(1);
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('LOTTERY_TLS_PORT must be a valid TCP port.');
  process.exit(1);
}

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.csv', 'text/csv; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

function isWithinRoot(filePath) {
  const relativePath = path.relative(root, filePath);
  return relativePath === '' ||
    (relativePath !== '..' &&
      !relativePath.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativePath));
}

function respond(req, res, status, message, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(req.method === 'HEAD' ? undefined : message);
}

const tlsOptions = {
  pfx: fs.readFileSync(pfxPath),
  passphrase,
};
delete process.env.LOTTERY_TLS_PASSPHRASE;
fs.unlinkSync(pfxPath);

const server = https.createServer(tlsOptions, (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    respond(req, res, 405, 'Method not allowed\n', { Allow: 'GET, HEAD' });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'https://localhost').pathname);
  } catch {
    respond(req, res, 400, 'Bad request\n');
    return;
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }

  const requestedPath = path.resolve(root, `.${pathname}`);
  if (!isWithinRoot(requestedPath)) {
    respond(req, res, 403, 'Forbidden\n');
    return;
  }

  fs.realpath(requestedPath, (realPathError, realPath) => {
    if (realPathError) {
      if (realPathError.code === 'ENOENT' || realPathError.code === 'ENOTDIR') {
        respond(req, res, 404, 'Not found\n');
        return;
      }
      console.error(`Failed to resolve ${pathname}: ${realPathError.message}`);
      respond(req, res, 500, 'Internal server error\n');
      return;
    }

    if (!isWithinRoot(realPath)) {
      respond(req, res, 403, 'Forbidden\n');
      return;
    }

    fs.stat(realPath, (statError, stats) => {
      if (statError) {
        if (statError.code === 'ENOENT' || statError.code === 'ENOTDIR') {
          respond(req, res, 404, 'Not found\n');
          return;
        }
        console.error(`Failed to inspect ${pathname}: ${statError.message}`);
        respond(req, res, 500, 'Internal server error\n');
        return;
      }

      if (!stats.isFile()) {
        respond(req, res, 404, 'Not found\n');
        return;
      }

      res.writeHead(200, {
        'Content-Length': stats.size,
        'Content-Type': contentTypes.get(path.extname(realPath).toLowerCase()) ||
          'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fs.createReadStream(realPath);
      stream.on('error', (error) => {
        console.error(`Failed to read ${pathname}: ${error.message}`);
        if (!res.headersSent) {
          respond(req, res, 500, 'Internal server error\n');
        } else {
          res.destroy(error);
        }
      });
      stream.pipe(res);
    });
  });
});

server.on('error', (error) => {
  console.error(`HTTPS server failed: ${error.message}`);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`LykkeTall is available at https://localhost:${port}`);
});
