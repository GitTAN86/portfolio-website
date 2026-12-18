// Serves ../out/ the way the live host does, with the Content-Security-Policy from out/.htaccess, so tests catch anything the live server would block.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../out');
const csp = readFileSync(path.join(root, '.htaccess'), 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1].replace('; upgrade-insecure-requests', '');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
http.createServer(async (req, res) => {
  let file = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (file.endsWith('/')) file += 'index.html';
  try {
    const body = await readFile(path.join(root, path.normalize(file).replace(/^(\.\.[/\\])+/, '')));
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Security-Policy': csp }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(Number(process.env.PORT || 3300));
