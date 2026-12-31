'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { WorkspaceStore } = require('./store');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Generate a tiny valid 16x16 32-bit BGRA Windows ICO (warm linen & walnut yarn ball) 100% offline
function buildFaviconIco() {
  const w = 16, h = 16;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(1, 4); // 1 image

  const bmpHeaderSize = 40;
  const pixelBytes = w * h * 4;
  const maskRowBytes = Math.ceil(w / 32) * 4;
  const maskBytes = maskRowBytes * h;
  const imageSize = bmpHeaderSize + pixelBytes + maskBytes;

  const dir = Buffer.alloc(16);
  dir.writeUInt8(w, 0);
  dir.writeUInt8(h, 1);
  dir.writeUInt8(0, 2);
  dir.writeUInt8(0, 3);
  dir.writeUInt16LE(1, 4);
  dir.writeUInt16LE(32, 6);
  dir.writeUInt32LE(imageSize, 8);
  dir.writeUInt32LE(6 + 16, 12);

  const dib = Buffer.alloc(bmpHeaderSize);
  dib.writeUInt32LE(bmpHeaderSize, 0);
  dib.writeInt32LE(w, 4);
  dib.writeInt32LE(h * 2, 8); // XOR + AND height
  dib.writeUInt16LE(1, 12);
  dib.writeUInt16LE(32, 14);
  dib.writeUInt32LE(0, 16);
  dib.writeUInt32LE(pixelBytes + maskBytes, 20);

  const pixels = Buffer.alloc(pixelBytes);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - 7.5;
      const dy = y - 7.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const off = ((h - 1 - y) * w + x) * 4;
      if (dist <= 6.8) {
        // Warm terracotta-red / butter-yellow striped yarn ball
        const isStripe = Math.abs(x + y - 15) <= 1 || Math.abs(x - y) <= 1;
        const r = isStripe ? 0xC8 : 0xF5;
        const g = isStripe ? 0x28 : 0xE6;
        const b = isStripe ? 0x28 : 0xA8;
        pixels[off] = b;
        pixels[off + 1] = g;
        pixels[off + 2] = r;
        pixels[off + 3] = 255;
      } else {
        pixels[off] = 0;
        pixels[off + 1] = 0;
        pixels[off + 2] = 0;
        pixels[off + 3] = 0;
      }
    }
  }
  const mask = Buffer.alloc(maskBytes, 0);
  return Buffer.concat([header, dir, dib, pixels, mask]);
}

const FAVICON_ICO = buildFaviconIco();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    const LIMIT = 5 * 1024 * 1024;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > LIMIT) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function createServer(options = {}) {
  const store = options.store || new WorkspaceStore(options.dataFile);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    try {
      // Favicon
      if (method === 'GET' && pathname === '/favicon.ico') {
        res.writeHead(200, {
          'Content-Type': 'image/x-icon',
          'Cache-Control': 'public, max-age=86400',
          'Content-Length': FAVICON_ICO.length
        });
        res.end(FAVICON_ICO);
        return;
      }

      // API Routes
      if (pathname.startsWith('/api/')) {
        if (method === 'GET' && pathname === '/api/state') {
          return sendJson(res, 200, store.getDerivedState());
        }
        if (method === 'GET' && pathname === '/api/steps') {
          return sendJson(res, 200, store.getSteps());
        }
        if (method === 'GET' && pathname === '/api/stash-inventory') {
          return sendJson(res, 200, store.getStashPayload());
        }
        const discoverMatch = method === 'GET' && /^\/api\/stash-inventory\/([^/]+)\/discover$/.exec(pathname);
        if (discoverMatch) {
          const entryId = decodeURIComponent(discoverMatch[1]);
          const result = store.discoverForEntry(entryId);
          return sendJson(res, result.status, result);
        }
        if (method === 'GET' && pathname === '/api/projects') {
          return sendJson(res, 200, store.getProjectsPayload());
        }
        if (method === 'GET' && pathname === '/api/snapshot') {
          const snap = store.exportSnapshot();
          const body = JSON.stringify(snap, null, 2);
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': 'attachment; filename="neuloa-workspace-snapshot.json"',
            'Cache-Control': 'no-store',
            'Content-Length': Buffer.byteLength(body)
          });
          res.end(body);
          return;
        }

        if (method === 'POST') {
          let body;
          try {
            body = await readJsonBody(req);
          } catch (err) {
            if (err && err.message === 'PAYLOAD_TOO_LARGE') {
              return sendJson(res, 413, { error: 'Payload too large.' });
            }
            return sendJson(res, 400, { error: 'Invalid or corrupted JSON payload. Existing workspace was not changed.' });
          }

          if (pathname === '/api/mode') {
            const r = store.setMode(body.mode);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/step') {
            const r = store.stepRow(body.delta);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/lock') {
            const r = store.toggleLock(body.locked);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/jump') {
            const r = store.jumpToStep(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/undo') {
            const r = store.undoJump();
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/undo/dismiss') {
            const r = store.dismissUndo();
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/stripes') {
            const r = store.setStripeRhythm(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/stash') {
            const r = store.setOnHand(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/role-link') {
            const r = store.linkRoleToStash(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/stash-inventory') {
            const r = store.addStashEntry(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/stash-inventory/update') {
            const r = store.updateStashEntry(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/projects/select') {
            const r = store.selectProject(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/projects/parametric') {
            const r = store.createParametricProject(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/projects/import') {
            const r = store.importLocalPattern(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/projects/delete') {
            const r = store.deleteProject(body);
            return sendJson(res, r.status, r);
          }
          if (pathname === '/api/snapshot/import') {
            const payload = body && body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : body;
            const r = store.importSnapshot(payload);
            return sendJson(res, r.status, r);
          }
        }

        return sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
      }

      // Static frontend files
      if (method === 'GET') {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
        const fullPath = path.join(PUBLIC_DIR, safePath);
        if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath);
        const content = fs.readFileSync(fullPath);
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
          'Content-Length': content.length
        });
        res.end(content);
        return;
      }

      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method not allowed');
    } catch (err) {
      sendJson(res, 500, { error: 'Internal server error', detail: err && err.message ? err.message : String(err) });
    }
  });

  return { server, store };
}

if (require.main === module) {
  const port = Number(process.argv[2] || process.env.PORT || 8902);
  const host = process.env.HOST || '127.0.0.1';
  const { server } = createServer();
  server.listen(port, host, () => {
    console.log(`Neuloa listening on http://${host}:${port}`);
  });
}

module.exports = { createServer };
