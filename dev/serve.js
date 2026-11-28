/* Starry ☆ Little Days — LAN dev server
 *
 * Serves the game (index.html + css/ + dist/) on ALL interfaces so other
 * devices on the local network (e.g. the iPad) can load it. Zero
 * dependencies: plain node http, plus esbuild (already a devDependency)
 * for the initial build and --watch rebuilds.
 *
 *   node dev/serve.js              build once, then serve
 *   node dev/serve.js --watch      rebuild on save (like npm run watch)
 *   node dev/serve.js --port 9000  (or $PORT)
 *
 * The printed http://<ip>:<port>/ line is what you type into a phone or
 * iPad browser. Refresh after each rebuild; the server itself stays up.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const portArg = args.indexOf('--port');
const port = (portArg >= 0 && parseInt(args[portArg + 1], 10))
  || parseInt(process.env.PORT, 10) || 8080;
const watch = args.includes('--watch');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
};

// mirrors the "bundle" script in package.json
const esbuild = require('esbuild');
const buildOpts = {
  entryPoints: [path.join(ROOT, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  outfile: path.join(ROOT, 'dist/game.js'),
  logLevel: 'info',
};

function lanUrls() {
  const urls = ['http://localhost:' + port + '/'];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list || []) {
      if (n.family === 'IPv4' && !n.internal) {
        urls.push('http://' + n.address + ':' + port + '/');
      }
    }
  }
  return urls;
}

async function main() {
  if (watch) {
    const ctx = await esbuild.context(buildOpts);
    await ctx.watch();
  } else {
    await esbuild.build(buildOpts);
  }

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const full = path.normalize(path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath));
    if (full !== ROOT && !full.startsWith(ROOT + path.sep)) {
      res.writeHead(403); res.end('forbidden'); return;
    }
    fs.readFile(full, (err, data) => {
      if (err) { res.writeHead(404); res.end('not found: ' + urlPath); return; }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',   // dev server: never serve a stale bundle
      });
      res.end(data);
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log('\nStarry is serving on:');
    for (const u of lanUrls()) console.log('  ' + u);
    console.log(watch ? 'watching src/ — rebuilds on save, refresh the browser\n' : '\n');
  });
}

main().catch(e => { console.error(e); process.exit(1); });
