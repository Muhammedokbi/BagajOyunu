// Bağımlılıksız küçük yerel sunucu:  node araclar/sunucu.mjs [port]
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const tur = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const port = Number(process.argv[2] || process.env.PORT || 5173);

http.createServer((istek, yanit) => {
  try {
    let yol = normalize(decodeURIComponent(new URL(istek.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    if (/[/\\]$/.test(yol)) yol += 'index.html';
    const dosya = join(kok, yol);
    if (!dosya.startsWith(kok + sep)) throw 0;
    const { size } = statSync(dosya);
    yanit.writeHead(200, { 'content-type': tur[extname(dosya)] || 'application/octet-stream', 'content-length': size, 'cache-control': 'no-store' });
    createReadStream(dosya).pipe(yanit);
  } catch { yanit.writeHead(404); yanit.end('yok'); }
}).listen(port, '127.0.0.1', () => console.log(`Film hazır: http://localhost:${port}`));
