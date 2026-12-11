import {productUrl, renderCatalog, renderCollection, renderHomeProducts, renderProduct} from './store-products.mjs';
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createAccountHandler} from './account-api.mjs';

const root = path.resolve('dist');
const port = Number(process.env.ZENTRIXX_PORT || 4173);
const accountDatabase = process.env.ZENTRIXX_ACCOUNT_DB ||
  fileURLToPath(new URL('./.data/accounts.sqlite', import.meta.url));
const publicOrigin = process.env.ZENTRIXX_PUBLIC_ORIGIN ? new URL(process.env.ZENTRIXX_PUBLIC_ORIGIN) : null;
const {handleAccount, getAdmin, store} = await createAccountHandler(accountDatabase, port, publicOrigin);
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png',
  '.webp':'image/webp', '.json':'application/json', '.xml':'application/xml',
  '.txt':'text/plain', '.woff2':'font/woff2', '.ttf':'font/ttf',
  '.mp4':'video/mp4', '.webm':'video/webm',
};

const storeTemplate = path.join(root, 'products', 'transitions', 'index.html');
const productShell = await readFile(storeTemplate, 'utf8');
const checkoutTemplate = productShell.match(/<dialog class="studio-checkout"[\s\S]*?<\/dialog>/)[0];

async function serveVideo(req, res, file, size, headers) {
  headers['Accept-Ranges'] = 'bytes';
  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  const partial = range && Boolean(range[1] || range[2]);
  if (partial) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start >= size || start > end) {
      res.writeHead(416, {...headers, 'Content-Range': `bytes */${size}`});
      res.end();
      return;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = Math.max(0, end - start + 1);
  res.writeHead(partial ? 206 : 200, headers);
  if (req.method === 'HEAD' || size === 0) {
    res.end();
    return;
  }
  await pipeline(createReadStream(file, {start, end}), res);
}

http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/api/account' || pathname.startsWith('/api/account/') || pathname === '/api/content' || pathname.startsWith('/api/content/')) {
      await handleAccount(req, res, pathname);
      return;
    }
    let file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403);
      res.end();
      return;
    }
    const productPath = /^\/products\/([a-z0-9-]+)(?:\/index\.html|\/)?$/i.exec('/' + path.relative(root, file).split(path.sep).join('/'));
    if (productPath) {
      const product = await store.get(productPath[1].toLowerCase());
      if (product) {
        if (!product.visible) {
          res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'});
          return res.end('Товар не найден.');
        }
        let source = productShell;
        let legacy = false;
        if (product.cover) {
          source = await readFile(path.join(root, 'products', product.slug, 'index.html'), 'utf8');
          legacy = true;
        }
        const related = (await store.published()).filter(item => item.slug !== product.slug).slice(0, 3);
        const html = renderProduct(source, checkoutTemplate, product, related, legacy);
        res.writeHead(200, {'Content-Type': mime['.html'], 'Cache-Control': 'no-store'});
        return res.end(req.method === 'HEAD' ? undefined : html);
      }
    }
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const adminPage = path.relative(root, file).toLowerCase() === path.join('admin', 'index.html');
    if (adminPage) {
      const {user, isAdmin} = await getAdmin(req);
      if (!user) {
        res.writeHead(303, {Location: '/account/', 'Cache-Control': 'no-store'});
        return res.end();
      }
      if (!isAdmin) {
        res.writeHead(403, {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'});
        return res.end('Доступ разрешён только администратору.');
      }
    }
    const type = mime[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    const headers = {'Content-Type':type, 'Cache-Control':'no-cache'};
    if (adminPage || file === path.join(root, 'account', 'index.html')) {
      headers['Cache-Control'] = 'no-store';
      headers['Content-Security-Policy'] = "default-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
      headers['X-Content-Type-Options'] = 'nosniff';
      headers['X-Robots-Tag'] = 'noindex, nofollow';
    }
    if (type.startsWith('video/')) {
      await serveVideo(req, res, file, (await stat(file)).size, headers);
      return;
    }
    let data = await readFile(file);
    const relative = path.relative(root, file).toLowerCase();
    if (relative === 'index.html') data = renderHomeProducts(data.toString('utf8'), await store.published());
    if (relative === path.join('products', 'index.html')) {
      data = renderCatalog(data.toString('utf8'), await store.published());
    } else if (productPath && type === mime['.html']) {
      data = renderCollection(data.toString('utf8'), productPath[1].toLowerCase(), await store.published());
    }
    if (file === path.join(root, 'sitemap.xml')) {
      const products = await store.published();
      const hidden = new Set(['title-template', 'transitions', 'footage-4k', 'sfx-pack']);
      for (const product of products) hidden.delete(product.slug);
      let xml = data.toString('utf8');
      xml = xml.replace(/<url>[\s\S]*?<\/url>/g, entry =>
        [...hidden].some(slug => entry.includes('https://zntrxmotion.ru' + productUrl(slug) + '</loc>')) ? '' : entry);
      const extras = products.filter(product => !product.cover).map(product =>
        '<url><loc>https://zntrxmotion.ru' + productUrl(product.slug) + '</loc></url>');
      data = xml.replace('</urlset>', extras.join('\n') + '\n</urlset>');
    }
    res.writeHead(200, headers);
    res.end(data);
  } catch {
    if (res.headersSent || res.destroyed) return;
    res.writeHead(404);
    res.end('Страница не найдена');
  }
}).listen(port, process.env.ZENTRIXX_BIND_HOST ?? '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
