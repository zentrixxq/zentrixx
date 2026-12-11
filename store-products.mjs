import {randomUUID} from 'node:crypto';
import {decodeMedia, maxMedia, serveMedia} from './content-api.mjs';

const seed = [
  ['title-template', 'Шаблон титров', 'Title template', 'Редактируемый проект After Effects.', 'Editable After Effects project.', 1490, 'design', '/assets/type.svg'],
  ['transitions', 'Графические переходы', 'Graphic transitions', 'Набор переходов для видеомонтажа.', 'A set of transitions for video editing.', 500, 'packs', '/assets/transitions.svg'],
  ['footage-4k', 'Футажи 4K', '4K footage', 'Материалы для монтажа и композитинга.', 'Footage for editing and compositing.', null, 'packs', '/assets/banner-preview-cases.webp'],
  ['sfx-pack', 'SFX Pack', 'SFX Pack', 'Звуковые эффекты для монтажа. Аудиопревью готовится.', 'Sound effects for editing. Audio preview is pending.', null, 'sfx', '/assets/bold.svg'],
];

export const categoryNames = {
  packs: ['Паки', 'Packs'],
  education: ['Обучение', 'Education'],
  sfx: ['SFX', 'SFX'],
  design: ['Дизайн', 'Design'],
  tools: ['Инструменты', 'Tools'],
};
const sectionTags = {packs: 'templates transitions footage', education: '', sfx: 'sfx', design: 'templates titles graphics', tools: 'presets'};
const seededTags = {
  'title-template': ['design', 'templates titles graphics'],
  transitions: ['packs', 'templates transitions'],
  'footage-4k': ['packs', 'footage'],
  'sfx-pack': ['sfx', 'sfx'],
};
const fields = 'slug, title, title_en, description, description_en, price, category, visible, cover, media_type, revision';
export const productUrl = slug => '/products/' + slug + '/';
export const mediaUrl = slug => '/api/content/product-media/' + slug;
export const priceText = price => price == null ? 'Цена уточняется' : new Intl.NumberFormat('ru').format(price) + ' ₽';

export async function createStore(db, {send, readJson, RequestError}) {
  const insertSeed = db.prepare(`
    INSERT INTO store_products (slug, title, title_en, description, description_en, price, category, visible, cover)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?) ON CONFLICT(slug) DO NOTHING
  `);
  await db.batch(seed.map(product => [insertSeed, ...product]));
  const sortColumn = db.dialect === 'postgres' ? 'display_order' : 'rowid';
  const list = db.prepare('SELECT ' + fields + ' FROM store_products ORDER BY ' + sortColumn);
  const published = db.prepare('SELECT ' + fields + ' FROM store_products WHERE visible = 1 ORDER BY ' + sortColumn);
  const get = db.prepare('SELECT ' + fields + ' FROM store_products WHERE slug = ?');
  const asset = db.prepare('SELECT media_type, media FROM store_products WHERE slug = ? AND (visible = 1 OR ? = 1)');
  const create = db.prepare(`
    INSERT INTO store_products (slug, title, description, price, category, visible, media_type, media)
    VALUES (:slug, :title, :description, :price, :category, :visible, :type, :bytes)
  `);
  const update = db.prepare(`
    UPDATE store_products SET title_en = CASE WHEN title = :title THEN title_en ELSE '' END,
      description_en = CASE WHEN description = :description THEN description_en ELSE '' END,
      title = :title, description = :description, price = :price, category = :category, visible = :visible,
      media_type = CASE WHEN :replace = 1 THEN :type ELSE media_type END,
      media = CASE WHEN :replace = 1 THEN :bytes ELSE media END,
      revision = revision + 1
    WHERE slug = :slug AND revision = :revision
  `);

  async function manage(req, res) {
    if (req.method === 'GET') return send(res, 200, {products: await list.all()});
    const input = await readJson(req, Math.ceil(maxMedia * 4 / 3) + 32 * 1024);
    const {title, description, price, category, visible} = input;
    if (typeof title !== 'string' || !title.trim() || title.length > 140 ||
        typeof description !== 'string' || description.length > 3000 ||
        typeof category !== 'string' || !Object.hasOwn(categoryNames, category) ||
        typeof visible !== 'boolean' || (price !== null && (!Number.isInteger(price) || price < 1 || price > 99999999))) {
      throw new RequestError(400, 'invalid_data');
    }
    const {bytes, type} = decodeMedia(input.media, RequestError);
    const data = {title: title.trim(), description: description.trim(), price, category, visible: Number(visible), bytes, type};
    if (req.method === 'POST') {
      const slug = 'item-' + randomUUID();
      await create.run({...data, slug});
      return send(res, 201, {slug});
    }
    const {slug, revision} = input;
    if (typeof slug !== 'string' || !Number.isInteger(revision)) throw new RequestError(400, 'invalid_data');
    const replace = Number(Boolean(bytes) || input.removeMedia === true);
    if (!(await update.run({...data, slug, revision, replace})).changes) throw new RequestError(409, 'changed');
    return send(res, 200, {slug});
  }

  return {
    published: () => published.all(),
    get: slug => typeof slug === 'string' ? get.get(slug) : undefined,
    manage,
    async media(req, res, slug, isAdmin) {
      const row = await asset.get(slug, Number(isAdmin));
      if (!row?.media) throw new RequestError(404, 'not_found');
      return serveMedia(req, res, row.media, row.media_type);
    },
  };
}

const html = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const label = (ru, en) => '<span' + (en ? ' data-en="' + html(en) + '"' : '') + '>' + html(ru) + '</span>';

function cover(product, detail) {
  if (product.media_type?.startsWith('video/')) {
    return '<video class="store-upload-video" src="' + mediaUrl(product.slug) + '"' +
      (detail ? ' controls' : ' muted aria-hidden="true"') + ' playsinline preload="metadata"></video>';
  }
  const source = product.media_type ? mediaUrl(product.slug) : product.cover;
  return source
    ? '<img src="' + html(source) + '" alt=""' + (detail ? '' : ' loading="lazy" decoding="async"') + '>'
    : '<div class="studio-demo-cover">' + label('Превью будет позже', 'Preview coming later') + '</div>';
}

function tagsFor(product) {
  const {slug, category} = product;
  return seededTags[slug]?.[0] === category ? seededTags[slug][1] : sectionTags[category];
}

function card(product) {
  const {slug, category, title, title_en, description, description_en, price} = product;
  const tags = tagsFor(product);
  const url = productUrl(slug);
  return `<article class="studio-card" data-product="${slug}" data-product-group="${category}" data-tags="${tags}" data-kind="${category === 'sfx' ? 'audio' : 'asset'}"${product.media_type ? ' data-upload-preview' : ''}>
    <a class="studio-media" href="${url}" aria-label="${html(title)}">${cover(product, false)}</a>
    <div class="studio-card-copy"><h3>${label(title, title_en)}</h3><p>${label(description, description_en)}</p>
      <div class="studio-card-meta"><span class="studio-price">${label(priceText(price), price == null ? 'Price pending' : '')}</span>
        <a class="studio-card-open" href="${url}">${label('Открыть', 'Open')}<span class="studio-card-arrow" aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`;
}

export function renderCatalog(source, products) {
  return source.replace(/(<div class="studio-deck" data-store-reveal>)[\s\S]*?(\n\s*<\/div>\s*\n\s*<(?:template|\/div)\b)/,
    (_, open, close) => open + products.map(card).join('\n') + close);
}

const collectionFilters = {
  'after-effects-templates': product => product.category === 'design' && tagsFor(product).includes('templates'),
  packs: product => product.category === 'packs',
  presets: product => tagsFor(product).includes('presets'),
  fx: product => tagsFor(product).includes('transitions'),
  sfx: product => product.category === 'sfx',
};

export function renderCollection(source, name, products) {
  const filter = collectionFilters[name];
  if (!Object.hasOwn(collectionFilters, name)) return source;
  const items = products.filter(filter);
  return source.replace(/<div class="home-window-inner site-page-grid">[\s\S]*?<\/div>\s*<\/section>/, () =>
    '<div class="home-window-inner studio-deck">' +
    (items.length ? items.map(card).join('\n') : '<p class="studio-empty">В этой категории пока нет товаров.</p>') +
    '</div></section>');
}

export function renderHomeProducts(source, products) {
  return source.replace(/<article\b[^>]*>[\s\S]*?<\/article>/g, markup => {
    const slug = /href="\/products\/(sfx-pack|footage-4k)\/"/.exec(markup)?.[1];
    if (!slug) return markup;
    const product = products.find(item => item.slug === slug);
    if (!product?.visible) return '';
    if (product.revision === 1) return markup;
    return markup
      .replace(/(<h5[^>]*>)[^<]*/, (_, open) => open + html(product.title))
      .replace(/(<p>)[^<]*/, (_, open) => open + html(product.description))
      .replace(/(<span class="home-extra-status">)[^<]*/, (_, open) => open + html(priceText(product.price)))
      .replace(/<div class="home-media-placeholder">[\s\S]*?<\/div>/, () =>
        product.media_type ? '<div class="store-home-preview">' + cover(product, true) + '</div>' : markup.match(/<div class="home-media-placeholder">[\s\S]*?<\/div>/)[0]);
  });
}

export function renderProduct(source, checkoutTemplate, product, related, legacy) {
  const {slug, title, title_en, description, description_en, price, category, revision, media_type} = product;
  const titleHtml = label(title, title_en);
  const amount = priceText(price);
  const descriptionHtml = label(description, description_en);
  const updateCopy = !legacy || revision > 1;
  let page = source
    .replace(/<dialog class="studio-checkout"[\s\S]*?<\/dialog>/, '')
    .replace(/(<span class="studio-product-tag")[^>]*>[\s\S]*?<\/span>/, () =>
      '<span class="studio-product-tag" data-en="' + categoryNames[category][1] + '">' + categoryNames[category][0] + '</span>')
    .replace(/(<div class="studio-product-price">\s*<strong)[^>]*>[^<]*<\/strong>/, (_, start) => start + '>' + html(amount) + '</strong>')
    .replace(/<div class="product-release">[\s\S]*?<\/div>/, () => price == null
      ? '<div class="product-release"><p class="studio-buy-note">' + label('Готовится к выпуску', 'In preparation') + '</p></div>'
      : `<div class="product-release"><button type="button" class="studio-action" data-checkout-open><svg class="home-icon" aria-hidden="true"><use href="/assets/home-icons.svg#stack"/></svg>${label('Купить за ' + amount, 'Buy for ' + amount)}</button><p class="studio-buy-note">${label('Детали заказа сохраняются в личном кабинете.', 'Order details are saved to your account.')}</p></div>`);
  if (updateCopy) {
    page = page
      .replace(/<title>[^<]*<\/title>/, () => '<title>' + html(title) + ' | ZENTRIXX</title>')
      .replace(/(<meta name="description" content=")[^"]*"/, (_, start) => start + html(description || title) + '"')
      .replace(/(<h1 id="product-title"[^>]*>)[\s\S]*?<\/h1>/, (_, start) => start + titleHtml + '</h1>')
      .replace(/(<\/h1>\s*<p>)[\s\S]*?<\/p>/, (_, start) => start + descriptionHtml + '</p>')
      .replace(/(<div class="studio-product-description-body">\s*<p>)[\s\S]*?<\/p>/, (_, start) => start + descriptionHtml + '</p>');
  }
  if (!legacy) {
    page = page
      .replace(/(<link rel="canonical" href="https:\/\/zntrxmotion\.ru)[^"]*/, (_, start) => start + productUrl(slug))
      .replace(/<ul class="studio-product-checks">[\s\S]*?<\/ul>/, '');
  }
  if (!legacy || media_type) {
    page = page.replace(/<figure class="home-window product-preview"[^>]*>[\s\S]*?<\/figure>/, () =>
      '<figure class="home-window product-preview"><div class="product-preview-frame store-product-frame">' + cover(product, true) + '</div></figure>');
  }
  if (price != null) {
    const order = checkoutTemplate
      .replace(/(<div class="studio-order-summary"><strong>)[^<]*/, (_, start) => start + html(title))
      .replace(/<span data-en="500 ₽">500 ₽<\/span>/, () => '<span>' + html(amount) + '</span>')
      .replace('data-order-product="transitions" data-price="500"', 'data-order-product="' + slug + '" data-price="' + price + '"')
      .replace(/(<output data-checkout-total>)[^<]*/, (_, start) => start + html(amount));
    page = page.replace('</main>', () => order + '\n</main>');
  }
  return renderCatalog(page, related);
}
