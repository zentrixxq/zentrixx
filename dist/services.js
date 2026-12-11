(() => {
  const page = document.querySelector('[data-studio-page]');
  const header = document.querySelector('[data-studio-header]');
  const demoTemplate = page.querySelector('#catalog-demo-card');
  if (demoTemplate) {
    const groups = [
      {group: 'packs', tags: 'templates transitions'},
      {group: 'sfx', tags: 'sfx'},
      {group: 'design', tags: 'templates titles'},
      {group: 'tools', tags: 'tools'},
      {group: 'education', tags: 'education'},
    ];
    const demos = document.createDocumentFragment();
    for (let index = 0; index < 15; index++) {
      const {group, tags} = groups[index % groups.length];
      const card = demoTemplate.content.firstElementChild.cloneNode(true);
      const title = card.querySelector('[data-demo-title]');
      title.textContent += ' ' + (index + 1);
      title.dataset.en += ' ' + (index + 1);
      card.dataset.productGroup = group;
      card.dataset.tags = tags;
      demos.append(card);
    }
    page.querySelector('.studio-deck').append(demos);
  }
  const cards = [...page.querySelectorAll('.studio-card')];
  const search = page.querySelector('#studio-search');
  const empty = page.querySelector('.studio-empty');
  const menus = [...(header || page).querySelectorAll('.studio-categories details')];
  const links = [...(header || page).querySelectorAll('.studio-categories a')];
  const labels = [...(header?.querySelectorAll('[data-en]') || []), ...page.querySelectorAll('[data-en]')].map(node => [node, node.textContent]);
  const russianTitle = document.title;
  const quickFilters = [...page.querySelectorAll('[data-quick-filter]')];
  const checkout = page.querySelector('.studio-checkout');
  let quickCategory = 'all';

  function categoryOf(url) {
    return url.searchParams.get('category') || 'all';
  }

  function render() {
    const english = document.documentElement.lang === 'en';
    const category = categoryOf(new URL(location.href));
    for (const [node, russian] of labels) node.textContent = english ? node.dataset.en : russian;
    document.title = english
      ? page.querySelector('h1').textContent + ' | ZENTRIXX'
      : russianTitle;
    for (const link of links) {
      const url = new URL(link.href);
      const current = url.pathname === location.pathname && categoryOf(url) === category;
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    for (const menu of menus) {
      menu.querySelector('summary').classList.toggle('is-current', Boolean(menu.querySelector('[aria-current]')));
    }
    if (!search) return;
    for (const button of quickFilters) {
      button.setAttribute('aria-pressed', String(button.dataset.quickFilter === quickCategory));
    }
    search.placeholder = english ? 'Search the catalog' : 'Поиск по каталогу';
    const query = search.value.toLowerCase().trim();
    for (const card of cards) {
      const matchesCategory = category === 'all' || card.dataset.tags.split(' ').includes(category);
      const matchesGroup = quickCategory === 'all' || card.dataset.productGroup === quickCategory;
      const matchesQuery = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase().includes(query);
      card.hidden = !(matchesCategory && matchesGroup && matchesQuery);
    }
    empty.hidden = cards.some(card => !card.hidden);
  }

  for (const menu of menus) {
    const summary = menu.querySelector('summary');
    function closeOtherMenus() {
      for (const other of menus) if (other !== menu) other.open = false;
    }
    menu.addEventListener('toggle', () => {
      if (menu.open) closeOtherMenus();
    });
    let hovered = false;
    menu.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      closeOtherMenus();
      menu.open = true;
    });
    menu.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = false;
      if (!menu.querySelector('.studio-dropdown :focus-visible')) menu.open = false;
    });
    summary.addEventListener('click', event => {
      if (hovered && event.detail > 0) {
        event.preventDefault();
        closeOtherMenus();
        menu.open = true;
      }
    });
    menu.addEventListener('focusout', event => {
      if (!hovered && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }
  document.addEventListener('click', event => {
    for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const menu of menus) if (menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  for (const video of page.querySelectorAll('.studio-card .store-upload-video')) {
    const link = video.closest('a');
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') video.play().catch(() => {});
    });
    link.addEventListener('pointerleave', () => video.pause());
  }

  if (search) {
    for (const button of quickFilters) {
      const group = button.dataset.quickFilter;
      const total = group === 'all' ? cards.length : cards.filter(card => card.dataset.productGroup === group).length;
      button.querySelector('.studio-quick-count').textContent = total;
      button.addEventListener('click', () => {
        quickCategory = group;
        if (location.search) history.pushState(null, '', location.pathname);
        render();
      });
    }
    for (const link of links) link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const url = new URL(link.href);
      if (url.pathname !== location.pathname) return;
      event.preventDefault();
      history.pushState(null, '', url);
      for (const menu of menus) menu.open = false;
      quickCategory = 'all';
      render();
      if (link.closest('details')) link.closest('details').querySelector('summary').focus();
    });
    search.addEventListener('input', render);
    fetch('/config.json').then(response => response.json()).then(config => {
      for (const card of cards) {
        const source = config.productPreviews?.[card.dataset.product];
        if (card.hasAttribute('data-upload-preview') || typeof source !== 'string' || !source.startsWith('/assets/') || card.dataset.kind === 'audio') continue;
        const media = card.querySelector('.studio-media');
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.preload = 'none';
        video.setAttribute('aria-hidden', 'true');
        media.append(video);
        video.addEventListener('playing', () => media.classList.add('is-playing'));
        function stop() {
          video.pause();
          media.classList.remove('is-playing');
        }
        media.addEventListener('pointerenter', event => {
          if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          if (!video.getAttribute('src')) video.src = source;
          video.play().catch(stop);
        });
        media.addEventListener('pointerleave', stop);
      }
    }).catch(() => {});
    addEventListener('popstate', () => {
      quickCategory = 'all';
      render();
    });
  }
  if (checkout) {
    const form = checkout.querySelector('form');
    const status = checkout.querySelector('[role="status"]');
    page.querySelector('[data-checkout-open]').addEventListener('click', () => checkout.showModal());
    checkout.querySelector('[data-checkout-close]').addEventListener('click', () => checkout.close());
    const product = form.dataset.orderProduct;
    const account = form.querySelector('.studio-checkout-account');
    function updateTotal() {
      const code = form.elements.promotion.value.trim().toUpperCase();
      const price = Number(form.dataset.price);
      const english = document.documentElement.lang === 'en';
      const valid = code === 'DEMO10';
      form.elements.promotion.setCustomValidity(!code || valid ? '' : (english ? 'Unknown promo code.' : 'Промокод не найден.'));
      form.querySelector('#checkout-promo-note').textContent = valid
        ? (english ? '10% discount applied.' : 'Скидка 10% применена.')
        : (english ? 'Use DEMO10 for 10% off.' : 'Промокод DEMO10 даёт скидку 10%.');
      form.querySelector('[data-checkout-total]').textContent = new Intl.NumberFormat(english ? 'en' : 'ru')
        .format(valid ? Math.round(price * 0.9) : price) + ' ₽';
    }
    checkout.addEventListener('close', () => {
      form.reset();
      status.hidden = true;
      if (account) account.hidden = true;
      updateTotal();
    });
    form.addEventListener('input', () => {
      status.hidden = true;
      if (account) account.hidden = true;
      updateTotal();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const english = document.documentElement.lang === 'en';
      button.disabled = true;
      status.hidden = true;
      account.hidden = true;
      try {
        const response = await fetch('/api/account/checkout', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            product,
            expectedPrice: Number(form.dataset.price),
            email: form.elements.email.value.trim(),
            promotion: form.elements.promotion.value.trim().toUpperCase(),
            method: form.elements.method.value,
          }),
          signal: AbortSignal.timeout(6000),
        });
        if (response.status === 401) {
          status.textContent = english ? 'Sign in to place an order.' : 'Войдите в кабинет, чтобы оформить заказ.';
          account.hidden = false;
        } else if (response.status === 409) {
          const {error} = await response.json();
          status.textContent = error === 'price_changed'
            ? (english ? 'The price changed. Reload this page.' : 'Цена изменилась. Обновите страницу.')
            : (english ? 'This product is unavailable.' : 'Товар больше недоступен.');
        } else {
          if (!response.ok) throw new Error();
          status.textContent = response.status === 201
            ? (english ? 'Order placed.' : 'Заказ оформлен.')
            : (english ? 'This order is already in your account.' : 'Этот заказ уже есть в личном кабинете.');
          account.hidden = false;
          document.dispatchEvent(new Event('zentrixx:ordercreated'));
        }
      } catch {
        status.textContent = english ? 'Could not place the order.' : 'Не удалось оформить заказ.';
      } finally {
        if (checkout.open) status.hidden = false;
        button.disabled = false;
      }
    });
  }
  document.addEventListener('zentrixx:languagechange', render);
  render();

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealCards = cards.filter(card => card.parentElement.hasAttribute('data-store-reveal'));
    if (!revealCards.length) return;
    const pending = 'is-reveal-pending';
    const delays = [0, 46, 78];
    const distances = [10, 8, 6];
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        const grid = target.parentElement;
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const visibleCards = [...grid.children].filter(card => !card.hidden);
        const column = visibleCards.indexOf(target) % columns;
        target.style.setProperty('--store-reveal-delay', (delays[column] ?? 0) + 'ms');
        target.style.setProperty('--store-reveal-distance', (distances[column] ?? 10) + 'px');
        target.classList.remove(pending);
        observer.unobserve(target);
      }
    }, {threshold: 0.16});
    for (const card of revealCards) {
      card.classList.add(pending);
      observer.observe(card);
      card.addEventListener('focusin', () => {
        if (!card.classList.contains(pending)) return;
        card.classList.remove(pending);
        observer.unobserve(card);
      }, {once: true});
    }
  }
})();
