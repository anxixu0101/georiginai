'use strict';
// Local developer preview. Only the public files under dist/ can be served.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const root = fs.realpathSync(path.resolve(__dirname, '..', 'dist'));
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json'
};
function locate(requestUrl) {
  const url = new URL(requestUrl, 'http://127.0.0.1');
  const name = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  if (/[\\:\0]/.test(name) || name.split('/').some(part => part.startsWith('.'))) return null;
  const file = fs.realpathSync(path.join(root, name));
  if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) return null;
  return file;
}
function serve(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (next) return next();
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let file;
  try { file = locate(req.url); } catch { file = null; }
  if (!file) {
    if (next) return next();
    res.writeHead(404);
    return res.end('Not found');
  }
  res.writeHead(200, {
    'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}
if (require.main === module) {
  const server = http.createServer(serve);
  const host = '127.0.0.1';
  const port = Number(process.env.EP_PORT || 4173);
  server.once('error', e => {
    if (e.code === 'EADDRINUSE') server.listen(0, host);
    else throw e;
  });
  server.once('listening', () => {
    const url = 'http://' + host + ':' + server.address().port + '/';
    console.log('Preview ' + url);
    console.log('Press Ctrl+C to stop.');
    if (process.argv.includes('--open') && process.platform === 'win32') {
      execFile('cmd.exe', ['/d','/c','start','""',url], err => {
        if (err) console.log('Open the address above in your browser.');
      });
    }
  });
  server.listen(port, host);
}
module.exports = { locate, serve };
