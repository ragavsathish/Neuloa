'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { NeuloaStore, DomainError } = require('./store');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

/**
 * Generates a valid 16x16 32-bit BGRA Windows ICO binary offline
 * (warm Nordic linen background with butter-yellow & trim-red knit stripes).
 */
function buildOfflineFaviconIco() {
  const width = 16;
  const height = 16;
  const xorBytes = width * height * 4;
  const andRowStride = Math.ceil(width / 32) * 4; // 4 bytes per row for 16px
  const andBytes = andRowStride * height;
  const bmpHeaderSize = 40;
  const imageSize = bmpHeaderSize + xorBytes + andBytes;
  const headerSize = 6 + 16;
  const buf = Buffer.alloc(headerSize + imageSize, 0);

  // ICONDIR
  buf.writeUInt16LE(0, 0); // reserved
  buf.writeUInt16LE(1, 2); // type = ICO
  buf.writeUInt16LE(1, 4); // count = 1

  // ICONDIRENTRY
  buf.writeUInt8(width, 6);
  buf.writeUInt8(height, 7);
  buf.writeUInt8(0, 8);
  buf.writeUInt8(0, 9);
  buf.writeUInt16LE(1, 10);  // planes
  buf.writeUInt16LE(32, 12); // bpp
  buf.writeUInt32LE(imageSize, 14);
  buf.writeUInt32LE(headerSize, 18);

  // BITMAPINFOHEADER
  let o = headerSize;
  buf.writeUInt32LE(bmpHeaderSize, o);
  buf.writeInt32LE(width, o + 4);
  buf.writeInt32LE(height * 2, o + 8); // XOR + AND height
  buf.writeUInt16LE(1, o + 12);
  buf.writeUInt16LE(32, o + 14);
  buf.writeUInt32LE(0, o + 16);
  buf.writeUInt32LE(xorBytes + andBytes, o + 20);

  // Pixel data (bottom-up BGRA)
  const pxOffset = o + bmpHeaderSize;
  for (let y = 0; y < height; y++) {
    const rowFromTop = height - 1 - y;
    for (let x = 0; x < width; x++) {
      const idx = pxOffset + (y * width + x) * 4;
      const isBorder = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      let r = 0xFA, g = 0xF7, b = 0xF2, a = 0xFF;
      if (isBorder) {
        r = 0x2B; g = 0x25; b = 0x20;
      } else if (rowFromTop <= 2 || rowFromTop >= 13) {
        r = 0xC8; g = 0x28; b = 0x28; // Trim red
      } else if (rowFromTop === 6 || rowFromTop === 7 || rowFromTop === 10) {
        r = 0xA8; g = 0xC8; b = 0xD8; // Stripe blue
      } else {
        r = 0xF5; g = 0xE6; b = 0xA8; // Main butter yellow
      }
      buf[idx] = b;
      buf[idx + 1] = g;
      buf[idx + 2] = r;
      buf[idx + 3] = a;
    }
  }
  return buf;
}

const FAVICON_ICO = buildOfflineFaviconIco();

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new DomainError(413, 'PayloadTooLarge', 'Request payload exceeds size limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new DomainError(400, 'MalformedJSON', 'Invalid or corrupted JSON payload.'));
      }
    });
    req.on('error', err => reject(err));
  });
}

function createServer(options = {}) {
  const store = options.store || new NeuloaStore(options.dataFilePath);

  const server = http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = parsedUrl.pathname;
      const method = req.method || 'GET';

      // Offline binary favicon
      if (method === 'GET' && pathname === '/favicon.ico') {
        res.writeHead(200, {
          'Content-Type': 'image/x-icon',
          'Content-Length': FAVICON_ICO.length,
          'Cache-Control': 'public, max-age=86400'
        });
        res.end(FAVICON_ICO);
        return;
      }

      // API Routes
      if (pathname.startsWith('/api/')) {
        if (method === 'GET' && pathname === '/api/state') {
          return sendJson(res, 200, store.getState());
        }
        if (method === 'GET' && pathname === '/api/steps') {
          return sendJson(res, 200, store.getSteps());
        }
        if (method === 'GET' && pathname === '/api/stash-inventory') {
          return sendJson(res, 200, store.getStashInventory());
        }
        if (method === 'GET' && pathname === '/api/snapshot') {
          const snapshot = store.exportSnapshot();
          return sendJson(res, 200, snapshot, {
            'Content-Disposition': 'attachment; filename="neuloa-workspace-snapshot.json"'
          });
        }

        if (method === 'POST' && pathname === '/api/mode') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.switchMode(body.mode));
        }
        if (method === 'POST' && pathname === '/api/lock') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.toggleLock(body.locked));
        }
        if (method === 'POST' && pathname === '/api/step') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.stepRow(body.delta));
        }
        if (method === 'POST' && pathname === '/api/stripes') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.setStripeRhythm(body.mainRows, body.stripeRows));
        }
        if (method === 'POST' && pathname === '/api/stash') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.setStashOnHand(body));
        }
        if (method === 'POST' && pathname === '/api/jump') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.jumpToStep(body.step, body.confirmed, body.source || 'direct'));
        }
        if (method === 'POST' && pathname === '/api/undo') {
          await readJsonBody(req);
          return sendJson(res, 200, store.undoJump());
        }
        if (method === 'POST' && pathname === '/api/undo/dismiss') {
          await readJsonBody(req);
          return sendJson(res, 200, store.dismissUndo());
        }
        if (method === 'POST' && pathname === '/api/stash-inventory') {
          const body = await readJsonBody(req);
          return sendJson(res, 201, store.addStashEntry(body));
        }
        if (method === 'POST' && pathname === '/api/stash-inventory/update') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.updateStashEntry(body));
        }
        if (method === 'POST' && pathname === '/api/role-link') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, store.linkRoleToStash(body.role, body.entryId));
        }
        if (method === 'POST' && pathname === '/api/snapshot/import') {
          let body;
          try {
            body = await readJsonBody(req);
          } catch (e) {
            return sendJson(res, 400, {
              error: 'Invalid or corrupted backup file. Existing workspace was not changed.',
              code: 'InvalidSnapshot',
              state: store.getState()
            });
          }
          const candidate = body && body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : body;
          return sendJson(res, 200, store.importSnapshot(candidate));
        }

        return sendJson(res, 404, { error: `Unknown API endpoint: ${method} ${pathname}` });
      }

      // Static files
      if (method === 'GET') {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
        const fullPath = path.join(PUBLIC_DIR, safePath);
        if (fullPath.startsWith(PUBLIC_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          const ext = path.extname(fullPath).toLowerCase();
          const data = fs.readFileSync(fullPath);
          res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Content-Length': data.length,
            'Cache-Control': 'no-cache'
          });
          res.end(data);
          return;
        }
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    } catch (err) {
      if (err instanceof DomainError) {
        return sendJson(res, err.statusCode, {
          error: err.message,
          code: err.code,
          state: store.getState()
        });
      }
      return sendJson(res, 500, { error: 'Internal server error' });
    }
  });

  return { server, store };
}

if (require.main === module) {
  const portArg = process.argv[2] || process.env.PORT || '8902';
  const port = parseInt(portArg, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`Invalid PORT: ${portArg}`);
    process.exit(1);
  }
  const { server } = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`Neuloa listening on http://127.0.0.1:${port}`);
  });
}

module.exports = {
  createServer,
  buildOfflineFaviconIco
};
