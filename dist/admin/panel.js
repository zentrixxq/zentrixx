(() => {
  const pages = {home: 'Главная', store: 'Магазин', works: 'Портфолио', services: 'Услуги'};
  const byId = id => document.getElementById(id);
  const form = byId('block-form');
  const copyForm = byId('copy-form');
  const filter = byId('filter-page');
  const status = byId('admin-status');
  const editor = form.elements;
  const copies = new Map();
  let blocks = [];
  let active;
  let busy = false;

  async function api(path = '', method = 'GET', data) {
    const response = await fetch('/api/account/admin' + path, {
      method,
      ...(data && {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)}),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      const {error} = await response.json();
      const messages = {
        changed: 'Блок уже изменён. Обновите страницу и повторите правку.',
        invalid_media: 'Формат файла не поддерживается.',
        request_too_large: 'Файл превышает лимит загрузки.',
        session_expired: 'Сессия истекла. Войдите в личный кабинет.',
        forbidden: 'Доступ к админ-панели закрыт.',
      };
      throw new Error(messages[error] ?? 'Не удалось сохранить или загрузить данные.');
    }
    return response.json();
  }

  async function run(action, success = '') {
    if (busy) return;
    busy = true;
    const buttons = [...document.querySelectorAll('main button')].filter(button => !button.disabled);
    buttons.forEach(button => {button.disabled = true;});
    status.textContent = 'Загрузка…';
    try {
      await action();
      status.textContent = success;
    } catch (error) {
      status.textContent = error.name === 'TimeoutError' ? 'Сервер не ответил вовремя.' : error.message;
    } finally {
      buttons.forEach(button => {button.disabled = false;});
      busy = false;
    }
  }

  for (const select of [filter, editor.page, copyForm.elements.page]) {
    for (const [value, label] of Object.entries(pages)) select.add(new Option(label, value));
  }

  function showEditor(block = {page: filter.value || 'home', position: 10}) {
    active = block;
    byId('empty-editor').hidden = true;
    form.hidden = false;
    form.reset();
    byId('editor-title').textContent = block.id ? 'Редактировать блок' : 'Новый блок';
    editor.page.value = block.page;
    editor.title.value = block.title ?? '';
    editor.body.value = block.body ?? '';
    editor.position.value = block.position;
    editor.alt.value = block.media_alt ?? '';
    editor.published.checked = Boolean(block.published);
    byId('delete-block').hidden = !block.id;
    byId('remove-media-row').hidden = !block.media_type;
    const preview = byId('media-preview');
    preview.replaceChildren();
    if (block.media_type) {
      const image = block.media_type.startsWith('image/');
      const file = document.createElement(image ? 'img' : 'video');
      file.src = '/api/content/media/' + block.id;
      if (image) file.alt = block.media_alt;
      else {
        file.controls = true;
        file.preload = 'metadata';
      }
      preview.append(file);
    }
    renderList();
  }

  function renderList() {
    const list = byId('block-list');
    list.replaceChildren();
    for (const block of blocks) {
      if (filter.value && filter.value !== block.page) continue;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = block.title;
      if (block.id === active?.id) button.setAttribute('aria-current', 'true');
      const meta = document.createElement('small');
      meta.textContent = pages[block.page] + ' · ' + (block.published ? 'Опубликован' : 'Черновик') + ' · ' + block.position;
      button.append(meta);
      button.addEventListener('click', () => {if (!busy) showEditor(block);});
      item.append(button);
      list.append(item);
    }
    if (!list.childElementCount) {
      const empty = document.createElement('li');
      empty.textContent = 'Блоков пока нет.';
      list.append(empty);
    }
  }

  function readFile(file) {
    if (file.size > 15 * 1024 * 1024) throw new Error('Файл должен быть не больше 15 МБ.');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result.split(',')[1]));
      reader.addEventListener('error', () => reject(new Error('Не удалось прочитать файл.')));
      reader.readAsDataURL(file);
    });
  }

  async function refreshContent() {
    const result = await api('/content');
    blocks = result.blocks;
    for (const copy of result.copies) copies.set(copy.page, copy);
    renderList();
  }

  filter.addEventListener('change', renderList);
  byId('new-block').addEventListener('click', () => {
    showEditor();
    editor.title.focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const current = active;
      const data = {
        id: current.id, revision: current.revision, page: editor.page.value,
        title: editor.title.value, body: editor.body.value, position: Number(editor.position.value),
        alt: editor.alt.value, published: editor.published.checked, removeMedia: editor.removeMedia.checked,
      };
      const file = editor.file.files[0];
      if (file) data.media = await readFile(file);
      const {id} = await api('/blocks', current.id ? 'PATCH' : 'POST', data);
      await refreshContent();
      if (filter.value && filter.value !== data.page) filter.value = data.page;
      showEditor(blocks.find(block => block.id === id));
    }, 'Блок сохранён.');
  });

  byId('delete-block').addEventListener('click', () => {
    if (!active?.id || !window.confirm('Удалить блок «' + active.title + '»?')) return;
    run(async () => {
      await api('/blocks', 'DELETE', {id: active.id, revision: active.revision});
      active = undefined;
      form.hidden = true;
      byId('empty-editor').hidden = false;
      await refreshContent();
    }, 'Блок удалён.');
  });

  function showCopy() {
    const copy = copies.get(copyForm.elements.page.value);
    copyForm.elements.title.value = copy?.title ?? '';
    copyForm.elements.body.value = copy?.body ?? '';
  }
  copyForm.elements.page.addEventListener('change', showCopy);
  copyForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(copyForm));
    run(async () => {
      await api('/content', 'PATCH', data);
      copies.set(data.page, data);
    }, 'Текст страницы сохранён.');
  });

  const productForm = byId('product-form');
  const productFields = productForm.elements;
  const productFilter = byId('filter-products');
  const categories = {packs: 'Паки', education: 'Обучение', sfx: 'SFX', design: 'Дизайн', tools: 'Инструменты'};
  const stages = {new: 'Новые', review: 'В работе', done: 'Обработаны'};
  const currency = new Intl.NumberFormat('ru', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0});
  let products = [];
  let selectedProduct;

  for (const select of [productFilter, productFields.category]) {
    for (const [value, name] of Object.entries(categories)) select.add(new Option(name, value));
  }

  function renderProducts() {
    const list = byId('product-list');
    list.replaceChildren();
    for (const product of products) {
      if (productFilter.value && productFilter.value !== product.category) continue;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = product.title;
      if (product.slug === selectedProduct?.slug) button.setAttribute('aria-current', 'true');
      const meta = document.createElement('small');
      meta.textContent = categories[product.category] + ' · ' + (product.price == null ? 'Цена уточняется' : currency.format(product.price)) +
        ' · ' + (product.visible ? 'В каталоге' : 'Скрыт');
      button.append(meta);
      button.addEventListener('click', () => {if (!busy) showProduct(product);});
      item.append(button);
      list.append(item);
    }
    if (!list.childElementCount) {
      const empty = document.createElement('li');
      empty.textContent = 'Товаров пока нет.';
      list.append(empty);
    }
  }

  function showProduct(product = {category: productFilter.value || 'packs'}) {
    selectedProduct = product;
    productForm.reset();
    productForm.hidden = false;
    byId('empty-product').hidden = true;
    byId('product-editor-title').textContent = product.slug ? 'Редактировать товар' : 'Новый товар';
    productFields.category.value = product.category;
    productFields.title.value = product.title ?? '';
    productFields.description.value = product.description ?? '';
    productFields.price.value = product.price ?? '';
    productFields.visible.checked = Boolean(product.visible);
    byId('remove-product-media').hidden = !product.media_type;
    const link = byId('open-product');
    link.hidden = !product.visible;
    if (product.slug) link.href = '/products/' + product.slug + '/';
    else link.removeAttribute('href');
    const preview = byId('product-preview');
    preview.replaceChildren();
    if (product.media_type || product.cover) {
      const video = product.media_type?.startsWith('video/');
      const file = document.createElement(video ? 'video' : 'img');
      file.src = product.media_type ? '/api/content/product-media/' + product.slug : product.cover;
      if (video) {
        file.controls = true;
        file.preload = 'metadata';
      } else file.alt = 'Превью товара';
      preview.append(file);
    }
    renderProducts();
  }

  async function refreshProducts() {
    ({products} = await api('/products'));
    renderProducts();
  }

  byId('new-product').addEventListener('click', () => {
    showProduct();
    productFields.title.focus();
  });
  productFilter.addEventListener('change', renderProducts);
  productForm.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const current = selectedProduct;
      const data = {
        slug: current.slug, revision: current.revision, title: productFields.title.value,
        description: productFields.description.value, category: productFields.category.value,
        price: productFields.price.value === '' ? null : Number(productFields.price.value),
        visible: productFields.visible.checked, removeMedia: productFields.removeMedia.checked,
      };
      const file = productFields.file.files[0];
      if (file) data.media = await readFile(file);
      const {slug} = await api('/products', current.slug ? 'PATCH' : 'POST', data);
      await refreshProducts();
      if (productFilter.value && productFilter.value !== data.category) productFilter.value = data.category;
      showProduct(products.find(product => product.slug === slug));
    }, 'Товар сохранён.');
  });

  async function refreshOrders() {
    const {stats, orders} = await api();
    byId('order-summary').textContent = 'Аккаунтов: ' + stats.accounts + ' · Заказов: ' + stats.orders;
    const list = byId('order-list');
    list.replaceChildren();
    const columns = new Map();
    for (const [stage, name] of Object.entries(stages)) {
      const column = document.createElement('section');
      column.className = 'admin-lane';
      const heading = document.createElement('h2');
      const count = orders.filter(order => order.stage === stage).length;
      heading.textContent = name;
      const total = document.createElement('span');
      total.textContent = count;
      heading.append(total);
      column.append(heading);
      if (!count) {
        const empty = document.createElement('p');
        empty.className = 'admin-hint';
        empty.textContent = 'Нет заказов';
        column.append(empty);
      }
      columns.set(stage, column);
      list.append(column);
    }
    for (const order of orders) {
      const card = document.createElement('details');
      card.className = 'admin-panel admin-order';
      const title = document.createElement('summary');
      title.textContent = '№ ' + order.id + ' · ' + (order.product_title ?? order.product) + ' · ' + currency.format(order.amount);
      const info = document.createElement('p');
      info.textContent = new Date(order.created_at).toLocaleString('ru') + ' · ' + order.email + ' · ' +
        (order.method === 'sbp' ? 'СБП' : 'Банковская карта') + ' · Ожидает оплаты';
      const note = document.createElement('form');
      const label = document.createElement('label');
      label.textContent = 'Внутренняя заметка';
      const field = document.createElement('textarea');
      field.maxLength = 1000;
      field.value = order.note;
      const save = document.createElement('button');
      save.textContent = 'Сохранить заметку';
      label.append(field);
      note.append(label, save);
      note.addEventListener('submit', event => {
        event.preventDefault();
        run(() => api('/order-note', 'PATCH', {id: order.id, note: field.value}), 'Заметка сохранена.');
      });
      const stageLabel = document.createElement('label');
      stageLabel.textContent = 'Переместить в';
      const move = document.createElement('select');
      for (const [value, name] of Object.entries(stages)) move.add(new Option(name, value));
      move.value = order.stage;
      move.addEventListener('change', () => {
        const stage = move.value;
        move.value = order.stage;
        run(async () => {
          await api('/order-stage', 'PATCH', {id: order.id, stage});
          await refreshOrders();
          const moved = list.querySelector('[data-order-id="' + order.id + '"]');
          if (moved) {
            moved.open = true;
            moved.querySelector('summary').focus();
          }
        }, 'Этап заказа обновлён.');
      });
      stageLabel.append(move);
      card.dataset.orderId = order.id;
      card.append(title, info, stageLabel, note);
      columns.get(order.stage).append(card);
    }
  }

  function showTab() {
    const tabs = [...document.querySelectorAll('[data-tab]')];
    const current = tabs.find(link => link.hash === location.hash) ?? tabs[0];
    for (const link of tabs) {
      if (link === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      byId(link.dataset.tab).hidden = link !== current;
    }
    if (current.dataset.tab === 'orders') run(refreshOrders);
    if (current.dataset.tab === 'products') run(refreshProducts);
  }

  byId('refresh-orders').addEventListener('click', () => run(refreshOrders));
  window.addEventListener('hashchange', showTab);
  run(async () => {
    await refreshContent();
    showCopy();
  }).then(showTab);
})();
