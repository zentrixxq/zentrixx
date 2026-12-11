import {readFile, writeFile, rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const publicPages = [
  '/', '/works/', '/services/', '/products/', '/products/after-effects-templates/',
  '/products/title-template/', '/products/transitions/', '/products/packs/',
  '/products/fx/', '/products/sfx/', '/products/sfx-pack/', '/products/footage-4k/',
  '/about/', '/contact/',
];

export async function buildSeo(dist, publicOrigin) {
  const origin = publicOrigin ? new URL(publicOrigin) : null;
  if (origin && (origin.protocol !== 'https:' || origin.href !== origin.origin + '/')) {
    throw new Error('ZENTRIXX_SITE_URL должен содержать только HTTPS-адрес сайта.');
  }
  const entries = [];
  for (const route of publicPages) {
    const file = path.join(dist, route.slice(1), 'index.html');
    let html = await readFile(file, 'utf8');
    if (!html.includes('</head>') || /<meta name="robots"[^>]+noindex/i.test(html)) {
      throw new Error(`Проверьте заголовок страницы ${route} перед добавлением в sitemap.`);
    }
    html = html.replace(/^ *<link rel="canonical"[^>]*>\r?\n/m, '');
    if (origin) {
      const url = new URL(route, origin).href;
      const newline = html.includes('\r\n') ? '\r\n' : '\n';
      html = html.replace('</head>', `  <link rel="canonical" href="${url}">${newline}</head>`);
      entries.push(`  <url><loc>${url}</loc></url>`);
    }
    await writeFile(file, html);
  }
  const sitemap = path.join(dist, 'sitemap.xml');
  if (origin) {
    await writeFile(sitemap, [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries, '</urlset>', '',
    ].join('\n'));
  } else {
    await rm(sitemap, {force: true});
  }
  await writeFile(path.join(dist, 'robots.txt'), origin
    ? `User-agent: *\nDisallow: /api/\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`
    : 'User-agent: *\nDisallow: /\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildSeo('dist', process.env.ZENTRIXX_SITE_URL);
}
