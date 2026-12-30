'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { createStore } = require('./store');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

/**
 * Generates a valid minimal 16x16 32-bit ICO buffer in Neuloa's brand palette
 * (Butter Yellow #F5E6A8, Pale Light Blue #A8C8D8, Bright Red #C82828) so
 * GET /favicon.ico always succeeds offline with zero external dependencies.
 */
function buildFaviconIco() {
  const w = 16;
  const h = 16;
  const pixelBytes = w * h * 4;
  const maskBytes = (w / 8) * h * 2; // 4-byte aligned rows (16px -> 4 bytes/row * 16 = 64)
  const dibHeaderSize = 40;
  const imageSize = dibHeaderSize + pixelBytes + maskBytes;
  const totalSize = 6 + 16 + imageSize;
  const buf = Buffer.alloc(totalSize);

  // ICONDIR (6 bytes)
  buf.writeUInt16LE(0, 0); // reserved
  buf.writeUInt16LE(1, 2); // type = ICO
  buf.writeUInt16LE(1, 4); // count = 1

  // ICONDIRENTRY (16 bytes)
  buf.writeUInt8(w, 6);
  buf.writeUInt8(h, 7);
  buf.writeUInt8(0, 8); // color count
  buf.writeUInt8(0, 9); // reserved
  buf.writeUInt16LE(1, 10); // planes
  buf.writeUInt16LE(32, 12); // bit count
  buf.writeUInt32LE(imageSize, 14);
  buf.writeUInt32LE(22, 18); // offset

  // BITMAPINFOHEADER (40 bytes)
  let o = 22;
  buf.writeUInt32LE(dibHeaderSize, o);
  buf.writeInt32LE(w, o + 4);
  buf.writeInt32LE(h * 2, o + 8); // XOR + AND height
  buf.writeUInt16LE(1, o + 12); // planes
  buf.writeUInt16LE(32, o + 14); // bpp
  buf.writeUInt32LE(0, o + 16); // BI_RGB
  buf.writeUInt32LE(pixelBytes + maskBytes, o + 20);
  o += dibHeaderSize;

  // Pixels (bottom-up BGRA): Red hem/neck, Butter Yellow body, Pale Light Blue stripe
  for (let row = 0; row < h; row++) {
    let r = 0xf5, g = 0xe6, b = 0xa8, a = 0xff; // Butter Yellow
    if (row <= 2 || row >= 13) {
      r = 0xc8; g = 0x28; b = 0x28; // Bright Red trim
    } else if (row === 6 || row === 7 || row === 10) {
      r = 0xa8; g = 0xc8; b = 0xd8; // Pale Light Blue stripe
    }
    for (let col = 0; col < w; col++) {
      // Rounded corners
      const corner =
        (row === 0 || row === 15) && (col === 0 || col === 15);
      buf.writeUInt8(b, o++);
      buf.writeUInt8(g, o++);
      buf.writeUInt8(r, o++);
      buf.writeUInt8(corner ? 0x00 : a, o++);
    }
  }
  return buf;
}

const FAVICON_ICO = buildFaviconIco();

const STATIC_ROUTES = {
  '/': { file: 'index.html', contentType: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', contentType: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', contentType: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', contentType: 'application/javascript; charset=utf-8' },
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 65536) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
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
      } catch (_err) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const payload = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function createServer(options = {}) {
  const store = options.store || createStore({ dataFile: options.dataFile });

  const server = http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = parsedUrl.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/favicon.ico') {
      res.writeHead(200, {
        'Content-Type': 'image/x-icon',
        'Content-Length': FAVICON_ICO.length,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(FAVICON_ICO);
      return;
    }

    if (method === 'GET' && pathname === '/health') {
      sendJson(res, 200, { ok: true, app: 'neuloa' });
      return;
    }

    if (method === 'GET' && STATIC_ROUTES[pathname]) {
      const route = STATIC_ROUTES[pathname];
      const fullPath = path.join(PUBLIC_DIR, route.file);
      try {
        const content = fs.readFileSync(fullPath);
        res.writeHead(200, {
          'Content-Type': route.contentType,
          'Content-Length': content.length,
          'Cache-Control': 'no-cache',
        });
        res.end(content);
      } catch (_err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
      }
      return;
    }

    if (method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, store.getDerivedState());
      return;
    }

    if (method === 'GET' && pathname === '/api/steps') {
      sendJson(res, 200, store.getStepsPayload());
      return;
    }

    if (method === 'POST' && pathname.startsWith('/api/')) {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        sendJson(res, status, {
          ok: false,
          code: err.message,
          error: 'Invalid JSON request payload.',
          state: store.getDerivedState(),
        });
        return;
      }

      let result;
      switch (pathname) {
        case '/api/mode':
          result = store.switchMode(body.mode);
          break;
        case '/api/stripes':
          result = store.setStripeRhythm(body.mainRows, body.stripeRows);
          break;
        case '/api/stash':
          result = store.setStashOnHand(body);
          break;
        case '/api/step':
          result = store.stepRow(body.delta);
          break;
        case '/api/lock':
          result = store.toggleLock(body.locked);
          break;
        case '/api/jump':
          result = store.jumpToStep(body.step, body.confirmed, body.source);
          break;
        case '/api/undo':
          result = store.undoJump(body);
          break;
        default:
          sendJson(res, 404, { ok: false, code: 'NotFound', error: 'Unknown API endpoint.' });
          return;
      }
      sendJson(res, result.status, result.body);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  return { server, store };
}

if (require.main === module) {
  const port = Number(process.argv[2] || process.env.PORT || 8902);
  const host = '127.0.0.1';
  const { server } = createServer();

  server.listen(port, host, () => {
    console.log(`Neuloa listening on http://${host}:${port}`);
  });

  function shutdown() {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createServer };
