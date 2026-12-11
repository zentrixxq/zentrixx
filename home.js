'use strict';

(() => {
  const translations = new Map(Object.entries({
    'К содержимому': 'Skip to content',
    'Меню ZENTRIXX': 'ZENTRIXX menu',
    'Разделы сайта': 'Site sections',
    'Основная навигация': 'Main navigation',
    'Язык сайта': 'Site language',
    'Войти': 'Sign in',
    'Аккаунт': 'Account',
    'Регистрация': 'Register',
    'Войдите по почте и паролю.': 'Sign in with your email and password.',
    'Пароль': 'Password',
    'Имя': 'Name',
    'Минимум 8 символов.': 'At least 8 characters.',
    'Нет аккаунта?': 'New here?',
    'Зарегистрироваться': 'Register',
    'Есть аккаунт?': 'Already have an account?',
    'Выйти': 'Sign out',
    'Аватар': 'Avatar',
    'Настройки профиля': 'Profile settings',
    'Загрузить аватар': 'Upload avatar',
    'Удалить аватар': 'Remove avatar',
    'Выбрать изображение': 'Choose an image',
    'JPG, PNG или WebP до 5 МБ.': 'JPG, PNG or WebP up to 5 MB.',
    'Сохранить имя': 'Save name',
    'Заказы и загрузки': 'Orders and downloads',
    'Заказы': 'Orders',
    'Загрузки': 'Downloads',
    'Покупки': 'Purchases',
    'Потрачено': 'Total spent',
    'Заказов пока нет.': 'No orders yet.',
    'Пока нет доступных загрузок.': 'No downloads available yet.',
    'Настройки': 'Settings',
    'Привет,': 'Hello,',
    'Связаться в Telegram': 'Contact us on Telegram',
    'Связаться': 'Get in touch',
    'Напишите в Telegram, если нужна помощь с заказом, загрузкой или аккаунтом.': 'Contact us on Telegram for help with an order, download or account.',
    'Пока здесь нет заказов и файлов.': 'No orders or downloads yet.',
    'Открыть магазин': 'Open shop',
    'Кадрировать аватар': 'Crop avatar',
    'Перетащите фото или настройте положение ползунками.': 'Drag the photo or adjust its position using the sliders.',
    'Предпросмотр кадра': 'Crop preview',
    'Масштаб': 'Zoom',
    'По горизонтали': 'Horizontal position',
    'По вертикали': 'Vertical position',
    'Отмена': 'Cancel',
    'Сохранить аватар': 'Save avatar',
    'Для входа в аккаунт включите JavaScript.': 'Enable JavaScript to sign in.',
    'Быстрые переходы': 'Quick links',
    'Главная': 'Home',
    'Портфолио': 'Portfolio',
    'Уведомления': 'Notifications',
    'Прочитать всё': 'Mark all as read',
    'Удалить всё': 'Clear all',
    'Добро пожаловать!': 'Welcome!',
    'Профиль ZENTRIXX готов. Имя и аватар можно изменить в настройках.': 'Your ZENTRIXX profile is ready. Customize your name and avatar in settings.',
    'Личный кабинет': 'My account',
    'В кабинете хранятся заказы и доступные файлы.': 'Find your orders and available files here.',
    'Заказ': 'Order',
    'Товар': 'Product',
    'Дата': 'Date',
    'Сумма': 'Amount',
    'Статус': 'Status',
    'Файлы': 'Files',
    'История': 'History',
    'Мои ключи': 'My keys',
    'Лицензионных ключей пока нет.': 'No license keys yet.',
    'Черновик': 'Draft',

    'Блог': 'Blog',
    'Работы появятся здесь после публикации.': 'Published work will appear here.',
    'Здесь будут разборы проектов и заметки о моушн-дизайне.': 'Project breakdowns and notes on motion design will appear here.',
    'Вернуться на главную': 'Back to home',
    'Работы': 'Portfolio',
    'Магазин': 'Shop',
    'Каталог': 'Catalog',
    'Категории магазина': 'Shop categories',
    'Все товары': 'All products',
    'Шаблоны проектов': 'Project templates',
    'Паки': 'Packs',
    'Пресеты': 'Presets',
    'SFX-паки': 'SFX packs',
    'Цифровые проекты и материалы для моушн-дизайна и монтажа.': 'Digital projects and assets for motion design and editing.',
    'Редактируемые проекты для After Effects.': 'Editable projects for After Effects.',
    'Наборы материалов для монтажа и композитинга.': 'Asset packs for editing and compositing.',
    'Настройки для анимации и оформления в After Effects.': 'Animation and styling presets for After Effects.',
    'Переходы и визуальные эффекты для монтажа.': 'Transitions and visual effects for editing.',
    'Пресеты готовятся к выпуску': 'Presets are coming soon',
    'Здесь появятся карточки пресетов после подготовки файлов.': 'Presets will be listed here once the files are ready.',
    'Направления работ': 'Areas of work',
    'Публикации готовятся': 'Posts are coming soon',
    'Обновления о проектах будут появляться в Telegram.': 'Project updates will be shared on Telegram.',
    'Напишите в Telegram.': 'Send a message on Telegram.',
    'Как связаться': 'How to get in touch',
    'Путь к товару': 'Product breadcrumbs',
    'Видео-превью': 'Video preview',
    'Видео-превью готовится к публикации.': 'The video preview is coming soon.',
    'Видео 4K': '4K video',
    'Звуковые эффекты': 'Sound effects',
    'Предметная графика и анимация продукта.': 'Product visuals and animation.',
    'Анимированный текст и графика для видео.': 'Animated text and graphics for video.',
    'Проекты': 'Shop',
    'Услуги': 'Services',
    'Об авторе': 'About',
    'Контакты': 'Contact',
    'Моушн-дизайн на заказ и готовые проекты для After Effects.': 'Custom motion design and ready-to-use After Effects projects.',
    'Анимация для брендов, продуктовые ролики и редактируемые шаблоны для видео.': 'Brand animation, product films and editable templates for video.',
    'Смотреть проекты': 'Browse projects',
    'Моушн-дизайн, типографика и 3D': 'Motion design, typography and 3D',
    'Паки, пресеты и шаблоны': 'Packs, presets and templates',
    'Редактируемые проекты для After Effects': 'Editable After Effects projects',
    'Что внутри?': 'Explore ZENTRIXX',
    'Портфолио и наборы для работы в After Effects.': 'Portfolio and creative assets for After Effects.',
    'Паки и пресеты': 'Packs and presets',
    'Редактируемые шаблоны, переходы и наборы анимации для After Effects.': 'Editable templates, transitions and animation packs for After Effects.',
    'Редактируемые шаблоны, переходы и наборы анимации для After Effects. Подставьте свой текст, цвета и материалы.': 'Editable After Effects templates, transitions and animation packs. Use your own text, colors and footage.',
    'Моушн-дизайн для брендов, продуктовые ролики и эксперименты с 3D.': 'Motion design for brands, product films and 3D experiments.',
    'Здесь появится анимация': 'Animation coming soon',
    'Открыть': 'Open',
    'Открыть каталог': 'Explore the catalog',
    'Смотреть работы': 'View the work',
    'Избранное': 'Featured',
    'Анимация для брендов, моушн-графика и 3D.': 'Brand animation, motion graphics and 3D.',
    'Все разделы': 'All sections',
    'FX-паки': 'FX packs',
    'Эффекты': 'Effects',
    'Звук': 'Audio',
    'Видео': 'Video',
    'Сообщество': 'Community',
    'Материалы': 'Resources',
    'Подписка': 'Membership',
    'Графические переходы для монтажа.': 'Graphic transitions for video editing.',
    'Звуки для переходов и акцентов в роликах.': 'Sounds for transitions and accents in video edits.',
    'Закрытый канал с материалами студии.': 'A private channel for studio materials.',
    'Обучение': 'Learning',
    'Разборы приёмов моушн-дизайна.': 'Breakdowns of motion design techniques.',
    'Поддержка студии и дополнительные материалы.': 'Support the studio and get bonus materials.',
    'В планах': 'Planned',
    'В разработке': 'In development',
    'Шоу-рил готовится к публикации.': 'The showreel is coming soon.',
    'Загляни внутрь': 'Take a look inside',
    'Онлайн': 'Online',
    'Готовящиеся к выпуску проекты и материалы для монтажа.': 'Upcoming projects and editing assets.',
    'Проект «Я 30 дней жил идеальной жизнью»': 'Project “I Lived the Perfect Life for 30 Days”',
    'Редактируемый проект After Effects.': 'An editable After Effects project.',
    'Превью готовится': 'Preview coming soon',
    'Звуковые эффекты для монтажа.': 'Sound effects for video editing.',
    'Футажи 4K': '4K footage',
    'Видео для монтажа и композитинга.': 'Footage for editing and compositing.',
    'Подборка видео для монтажа и композитинга.': 'A footage collection for editing and compositing.',
    'Моушн-дизайн, типографика и 3D.': 'Motion design, typography and 3D.',
    'Анимация айдентики': 'Brand identity animation',
    'Логотип и фирменная графика': 'Logo and brand graphics',
    'Продуктовый ролик': 'Product film',
    '3D и анимация продукта': '3D and product animation',
    'Кинетическая типографика': 'Kinetic typography',
    'Анимированный текст': 'Animated type',
    'Всё портфолио': 'Full portfolio',
    'Написать': 'Message',
    'Статус': 'Status',
    'Контент': 'Content',
    'Продукты': 'Products',
    'Поддержка': 'Support',
    'Подписка': 'Subscribe',
    'Подписаться': 'Subscribe',
    'Электронная почта': 'Email address',
    'Новости о релизах шаблонов, пресетов и проектов для After Effects.': 'Release notes for After Effects templates, presets and projects.',
    'Motion Design, пресеты и проекты для After Effects. Магазин, Boosty и обновления в Telegram.': 'Motion design, presets and After Effects projects. Shop, Boosty and updates on Telegram.',
    'Zentrixx — главная': 'Zentrixx home',
    'YouTube — шоу-рил': 'YouTube — site showreel',
    'Шоу-рил на сайте': 'Site showreel',
    'Boosty — статус запуска': 'Boosty — launch status',
    'Статус запуска Boosty': 'Boosty launch status',
    'Моушн-дизайн на заказ и проекты для After Effects.': 'Custom motion design and After Effects projects.',
    'Весь каталог': 'Full catalog',
    'Замените текст, цвета и материалы, сохранив анимацию.': 'Replace the text, colors and materials while keeping the animation.',
    'Анимация, типографика и 3D-графика в отдельном разделе.': 'Explore animation, typography and 3D work.',
    'Открыть портфолио': 'View portfolio',
    'Почта': 'Email',
    'Ссылка пока не добавлена': 'Link not available yet',
    'Соцсети': 'Social links',
    'Анимация, типографика, 3D': 'Motion, typography and 3D',
    'Проекты для After Effects': 'After Effects projects',
    'Все': 'All',
    '3D-графика': '3D graphics',
    'Типографика': 'Typography',
    'Анимация': 'Animation',
    'Все проекты': 'All projects',
    'Редактируемый шаблон титров': 'Editable title template',
    'Готовая анимация с заменой текста, цветов и материалов.': 'A ready-to-edit animation with customizable text, colors and materials.',
    'Графические переходы': 'Graphic transitions',
    'Набор переходов для монтажа роликов.': 'A collection of transitions for video editing.',
    'Планируется': 'Coming soon',
    'Объём, сроки и стоимость определяются после обсуждения задачи.': 'Scope, timing and cost depend on the brief.',
    'Обсудить анимацию для бренда': 'Discuss brand animation',
    'Обсудить 3D и продуктовый ролик': 'Discuss 3D and product films',
    'Обсудить типографику и монтаж': 'Discuss typography and editing',
    'Анимация для брендов': 'Brand animation',
    'Логотипы, фирменная графика и заставки для видео.': 'Animated logos, brand graphics and video intros.',
    '3D и продуктовые ролики': '3D and product films',
    'Форма, материалы и свет. Визуальная подача продукта.': 'Product visuals built around form, materials and lighting.',
    'Типографика и монтаж': 'Typography and editing',
    'Анимированный текст, титры и графика для контента.': 'Animated type, titles and graphics for video.',
    'Дмитрий Пикин.': 'Dmitry Pikin.',
    'Моушн-дизайнер.': 'Motion designer.',
    'Создаю анимацию, типографику и 3D-графику под конкретную задачу. Здесь собраны визуальные эксперименты и авторские цифровые проекты ZENTRIXX.': 'I create motion, typography and 3D graphics for individual briefs. ZENTRIXX brings together my visual experiments and digital projects.',
    'Сначала обсуждаем идею, формат и сроки. Затем я готовлю графику и анимацию.': 'We start with the idea, format and timeline. Then I create the artwork and animation.',
    'Обсудить задачу': 'Discuss a project',
    'Есть задача?': 'Have a project in mind?',
    'Давайте обсудим.': 'Let’s talk.',
    'Подробнее': 'Learn more',
    'Навигация в подвале': 'Footer navigation',
    'Наверх ↑': 'Back to top ↑',
    'ZENTRIXX: главная': 'ZENTRIXX home',
    'ZENTRIXX. Дмитрий Пикин.': 'ZENTRIXX. Dmitry Pikin.',
    'Лицензия': 'License',
    'Оплата и получение': 'Payment and delivery',
    'Конфиденциальность': 'Privacy',
    'Закрыть окно': 'Close dialog',
    'Задача': 'Brief',
    'Авторская работа': 'My role',
    'Формат': 'Format',
    'Визуальное исследование': 'Visual study',
    'ЦИФРОВОЙ ПРОЕКТ / AFTER EFFECTS': 'DIGITAL PROJECT / AFTER EFFECTS',
    'Готовый проект After Effects. Текст, цвета и материалы можно заменить своими, сохранив анимацию.': 'An After Effects project with customizable text, colors and materials. The animation stays in place.',
    'Набор графических переходов для монтажа роликов.': 'A collection of graphic transitions for video editing.',
    'Состояние': 'Status',
    'Готовится к выпуску': 'Coming soon',
    'Планируемая цена': 'Planned price',
    'Проект After Effects': 'After Effects project',
    'Совместимость': 'Compatibility',
    'Будет подтверждена при выпуске': 'To be confirmed at release',
    'Плагины': 'Plug-ins',
    'Требования будут указаны до продажи': 'Requirements will be listed before launch',
    'Получение': 'Delivery',
    'Файл после подтверждённой оплаты': 'Download after payment confirmation',
    'Продажа откроется после подготовки архива, проверки совместимости и публикации лицензии. Оплата сейчас недоступна.': 'Sales will open once the files, compatibility details and license are ready.',
    'Условия использования ↗': 'License terms ↗',
    'Условия использования': 'License terms',
    'КАТАЛОГ': 'CATALOG',
    'Цифровые проекты': 'Digital projects',
    'Авторские шаблоны готовятся к выпуску. Каждый товар будет сопровождаться сведениями о составе, совместимости и лицензии.': 'Templates are coming soon. Each listing will include its contents, compatibility and license terms.',
    'Редактируемый шаблон титров ↗': 'Editable title template ↗',
    'Графические переходы ↗': 'Graphic transitions ↗',
    'УСЛОВИЯ': 'TERMS',
    'Условия использования публикуются отдельно для каждого цифрового проекта до начала продаж.': 'License terms will be published for each project before sales begin.',
    'Перед оплатой в карточке будут указаны разрешённые способы применения, ограничения на передачу исходных файлов и число допустимых пользователей. До публикации этих условий покупка недоступна.': 'Each listing will explain permitted uses, limits on sharing source files and how many users the license covers. Sales will open once these terms are published.',
    'Права на авторские работы и графические материалы сохраняются за их правообладателями.': 'Rights to the work and artwork remain with their respective owners.',
    'Продажа цифровых проектов готовится к запуску. На текущем этапе платёжные данные не запрашиваются и платежи не принимаются.': 'Sales are coming soon. The site currently collects no payment details and accepts no payments.',
    'После запуска заказ оформляется на один товар с указанием электронной почты. После подтверждения оплаты предоставляется ссылка на файл: срок действия — до 72 часов, до трёх скачиваний.': 'After launch, each order will cover one item and require an email address. A confirmed payment unlocks a link valid for up to 72 hours and three downloads.',
    'Состав файлов, совместимость, итоговая цена и лицензия будут доступны до оформления заказа.': 'You can review the files, compatibility, final price and license before placing an order.',
    'КОНФИДЕНЦИАЛЬНОСТЬ': 'PRIVACY',
    'Для связи с Zentrixx доступны Telegram и электронная почта, если она указана на странице контактов.': 'You can reach Zentrixx on Telegram or by email if an address is listed on the Contact page.',
    'В локальном кабинете сохраняются почта, имя и кадрированный аватар, если вы его загрузили. Пароль хранится в виде хеша.': 'The local account stores your email, name and cropped avatar if you upload one. Your password is stored as a hash.',
    'После запуска рассылки адрес из формы подписки будет использоваться для новостей о релизах.': 'After the newsletter launches, the email address from the sign-up form will be used to send release news.',
    'Основные разделы доступны без JavaScript. Для подписки включите JavaScript.': 'Main sections are available without JavaScript. Enable it to subscribe.',
  }));
  const formMessages = new Map([
    ['Укажите корректный адрес электронной почты.', 'Enter a valid email address.'],
    ['Рассылка пока готовится к запуску.', 'The newsletter is not available yet.'],
    ['Оформляем подписку…', 'Subscribing…'],
    ['Подписка оформлена.', 'You are subscribed.'],
    ['Не удалось оформить подписку. Попробуйте ещё раз.', 'Could not subscribe. Please try again.'],
  ]);
  const russianMessages = new Map([...formMessages].map(([ru, en]) => [en, ru]));
  const textSources = new WeakMap();
  const attributeSources = new WeakMap();
  const translatedAttributes = ['aria-label', 'alt', 'placeholder', 'title'];
  const languageButtons = document.querySelectorAll('[data-language]');
  const languageSwitch = document.querySelector('.language-switch');
  const languageSummary = languageSwitch.querySelector('summary');
  const headerPopovers = document.querySelectorAll('.home-header-actions details');
  const menu = document.querySelector('.home-menu');
  const menuToggle = menu.querySelector('.home-menu-toggle');
  const menuPanel = menu.querySelector('.home-menu-panel');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const header = document.querySelector('.home-header');
  const primaryNav = header.querySelector('.home-top-links');
  if (primaryNav && !primaryNav.querySelector('a[href="/zentrixx/works/"]')) {
    const portfolio = document.createElement('a');
    portfolio.href = '/zentrixx/works/';
    portfolio.textContent = 'Портфолио';
    primaryNav.prepend(portfolio);
  }

  let language = 'ru';

  function translate(text) {
    const key = text.trim();
    const russian = russianMessages.get(key);
    if (language === 'ru') return russian ? text.replace(key, () => russian) : text;
    const english = translations.get(key) ?? formMessages.get(key);
    return english ? text.replace(key, () => english) : text;
  }

  function translateTree(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement.closest('script, style, [translate="no"]')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!textSources.has(node)) textSources.set(node, node.data);
      node.data = translate(textSources.get(node));
    }

    const select = translatedAttributes.map(name => `[${name}]`).join(',');
    const elements = [...root.querySelectorAll(select)];
    if (root.matches(select)) elements.unshift(root);
    for (const element of elements) {
      if (!attributeSources.has(element)) {
        attributeSources.set(element, translatedAttributes.map(name => element.getAttribute(name)));
      }
      attributeSources.get(element).forEach((value, index) => {
        const attribute = translatedAttributes[index];
        if (value !== null && element.hasAttribute(attribute)) element.setAttribute(attribute, translate(value));
      });
    }
  }

  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'ru';
    document.documentElement.lang = language;
    translateTree(document.body);
    const indexTitle = document.querySelector('[data-page-title]');
    document.title = indexTitle
      ? `${indexTitle.textContent} | ZENTRIXX`
      : (language === 'en' ? 'ZENTRIXX | Motion Design and Digital Projects' : 'ZENTRIXX | моушн-дизайн и цифровые проекты');
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    }
    languageSummary.querySelector('.language-flag').dataset.flag = language;
    languageSummary.querySelector('.language-current').textContent = language.toUpperCase();
    languageSummary.setAttribute('aria-label', language === 'en' ? 'Site language, English' : 'Язык сайта, русский');
    try { localStorage.setItem('zentrixx-language', language); } catch { /* Optional preference. */ }
    document.dispatchEvent(new Event('zentrixx:languagechange'));
  }

  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      setLanguage(button.dataset.language);
      languageSwitch.open = false;
      languageSummary.focus();
    });
  }
  for (const popover of headerPopovers) {
    popover.addEventListener('focusout', event => {
      if (event.relatedTarget && !popover.contains(event.relatedTarget)) popover.open = false;
    });
  }
  let dismissTimer;
  let openedByHover = false;
  function setMenu(open, keyboard = false, hover = false) {
    clearTimeout(dismissTimer);
    openedByHover = open && hover;
    menu.toggleAttribute('data-open', open);
    menu.toggleAttribute('data-keyboard', keyboard);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuPanel.inert = !open;
  }
  menuToggle.addEventListener('pointerenter', event => {
    if (canHover.matches && event.pointerType === 'mouse' && menuPanel.inert) setMenu(true, false, true);
  });
  menu.addEventListener('pointerenter', () => clearTimeout(dismissTimer));
  menu.addEventListener('pointerleave', event => {
    if (!canHover.matches || event.pointerType !== 'mouse') return;
    dismissTimer = setTimeout(() => {
      if (!menuPanel.contains(document.activeElement)) setMenu(false);
    }, 90);
  });
  menuToggle.addEventListener('click', event => {
    const keyboard = event.detail === 0;
    setMenu(menuPanel.inert || (!keyboard && openedByHover), keyboard);
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget) && !menu.matches(':hover')) setMenu(false, true);
  });
  menuPanel.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
    for (const popover of headerPopovers) {
      if (!popover.contains(event.target)) popover.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const popover of headerPopovers) {
      if (!popover.open) continue;
      const restoreFocus = popover.contains(document.activeElement);
      popover.open = false;
      if (restoreFocus) popover.querySelector('summary').focus();
    }
    if (menu.hasAttribute('data-open')) {
      setMenu(false, true);
      if (menu.contains(document.activeElement)) menuToggle.focus();
    }
  });
  function updateHeaderSize() {
    header.classList.toggle('is-compact', window.scrollY > 36);
  }
  window.addEventListener('scroll', updateHeaderSize, { passive: true });
  window.addEventListener('pageshow', updateHeaderSize);
  updateHeaderSize();

  const liveContent = new MutationObserver(records => {
    for (const root of new Set(records.map(record => record.target))) translateTree(root);
  });
  const dialogContent = document.querySelector('#dialog-content');
  if (dialogContent) liveContent.observe(dialogContent, { childList: true });
  let savedLanguage;
  try { savedLanguage = localStorage.getItem('zentrixx-language'); } catch { /* Optional preference. */ }
  setLanguage(savedLanguage);

  const accountLink = header.querySelector('.header-login');
  if (accountLink && !document.documentElement.hasAttribute('data-static-preview')) {
    function profileBadge(user) {
      const badge = document.createElement('span');
      badge.className = 'header-profile';
      badge.translate = false;
      const avatar = document.createElement(user.avatar ? 'img' : 'span');
      avatar.className = 'header-profile-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      if (user.avatar) {
        avatar.alt = '';
        avatar.src = user.avatar;
      } else {
        avatar.textContent = [...user.name][0].toLocaleUpperCase();
      }
      const name = document.createElement('span');
      name.className = 'header-profile-name';
      name.textContent = user.name;
      badge.append(avatar, name);
      return badge;
    }

    const accountMenu = document.createElement('details');
    accountMenu.className = 'header-account';
    accountMenu.hidden = true;
    accountMenu.innerHTML = `
      <summary></summary>
      <nav class="header-popover header-account-panel" aria-label="Аккаунт">
        <a class="header-account-home" href="/zentrixx/account/"></a>
        <a href="/zentrixx/account/">Заказы и загрузки</a>
        <a href="/zentrixx/account/?view=settings">Настройки</a>
        <a href="/zentrixx/account/?view=support">Поддержка</a>
        <button type="button">Выйти</button>
        <p role="status" hidden></p>
      </nav>`;
    accountLink.after(accountMenu);
    const telegramLink = header.querySelector('.header-telegram');
    const noticesMenu = document.createElement('details');
    noticesMenu.className = 'header-notices';
    noticesMenu.hidden = true;
    noticesMenu.innerHTML = `
      <summary aria-label="Уведомления">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></svg>
        <span class="header-notice-dot" hidden></span>
      </summary>
      <section class="header-popover header-notices-panel">
        <h2>Уведомления</h2>
        <div class="header-notice-actions">
          <button type="button" data-read-notices>Прочитать всё</button>
          <button type="button" data-delete-notices>Удалить всё</button>
        </div>
        <div class="header-notice-list"></div>
        <p class="header-notice-status" role="status"></p>
      </section>`;
    accountMenu.before(noticesMenu);
    const noticeSummary = noticesMenu.querySelector('summary');
    const noticeDot = noticesMenu.querySelector('.header-notice-dot');
    const noticeList = noticesMenu.querySelector('.header-notice-list');
    const noticeStatus = noticesMenu.querySelector('[role="status"]');
    const readButton = noticesMenu.querySelector('[data-read-notices]');
    const deleteButton = noticesMenu.querySelector('[data-delete-notices]');
    let noticeRequest = 0;
    let activeNotices = [];
    let noticeFailed = false;

    function displayNotices() {
      const english = language === 'en';
      const unread = activeNotices.some(notice => !notice.read);
      noticeSummary.setAttribute('aria-label', english
        ? (unread ? 'Notifications, unread' : 'Notifications')
        : (unread ? 'Уведомления, есть непрочитанные' : 'Уведомления'));
      noticeDot.hidden = !unread;
      readButton.disabled = !unread;
      deleteButton.disabled = !activeNotices.length;
      noticeStatus.textContent = noticeFailed
        ? (english ? 'Could not load notifications.' : 'Не удалось обновить уведомления.')
        : activeNotices.length ? '' : (english ? 'No notifications yet.' : 'Уведомлений пока нет.');
      noticeList.replaceChildren();
      for (const notice of activeNotices) {
        const article = document.createElement('article');
        article.className = 'header-notice-message';
        article.toggleAttribute('data-unread', !notice.read);
        const title = document.createElement('strong');
        const text = document.createElement('p');
        if (notice.kind === 'order') {
          title.textContent = english ? 'Order placed' : 'Заказ оформлен';
          const link = document.createElement('a');
          link.href = '/zentrixx/account/';
          link.textContent = english ? 'View order details' : 'Посмотреть заказ в личном кабинете';
          text.append(link);
        } else {
          title.textContent = english ? 'Welcome!' : 'Добро пожаловать!';
          text.textContent = english ? 'Your ZENTRIXX profile is ready. Customize your name and avatar in settings.'
            : 'Профиль ZENTRIXX готов. Имя и аватар можно изменить в настройках.';
        }
        const time = document.createElement('time');
        const date = new Date(notice.created_at);
        time.dateTime = date.toISOString();
        time.textContent = date.toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' });
        article.append(title, text, time);
        noticeList.append(article);
      }
    }

    async function updateNotices(method = 'GET') {
      const request = ++noticeRequest;
      readButton.disabled = deleteButton.disabled = true;
      try {
        const response = await fetch('/api/account/notices', { method, signal: AbortSignal.timeout(6000) });
        if (!response.ok) throw new Error();
        const { notices } = await response.json();
        if (request !== noticeRequest) return;
        activeNotices = notices;
        noticeFailed = false;
      } catch {
        if (request !== noticeRequest) return;
        noticeFailed = true;
      }
      displayNotices();
    }

    readButton.addEventListener('click', () => updateNotices('PATCH'));
    deleteButton.addEventListener('click', () => updateNotices('DELETE'));
    document.addEventListener('zentrixx:languagechange', displayNotices);
    document.addEventListener('zentrixx:ordercreated', () => updateNotices());
    noticesMenu.addEventListener('toggle', () => {
      if (noticesMenu.open) accountMenu.open = false;
    });
    accountMenu.addEventListener('toggle', () => {
      if (accountMenu.open) noticesMenu.open = false;
    });
    noticesMenu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && noticesMenu.open) {
        noticesMenu.open = false;
        noticeSummary.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!noticesMenu.contains(event.target)) noticesMenu.open = false;
    });
    translateTree(noticesMenu);

    const summary = accountMenu.querySelector('summary');
    const logoutButton = accountMenu.querySelector('button');
    const status = accountMenu.querySelector('[role="status"]');
    const chevron = document.createElement('span');
    chevron.className = 'home-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    translateTree(accountMenu);

    function renderHeaderAccount(user) {
      accountLink.hidden = Boolean(user);
      accountMenu.hidden = !user;
      noticesMenu.hidden = !user;
      if (telegramLink) telegramLink.hidden = Boolean(user);
      if (!user) {
        accountMenu.open = false;
        noticesMenu.open = false;
        noticeRequest++;
        activeNotices = [];
        return;
      }
      updateNotices();
      summary.replaceChildren(profileBadge(user), chevron);
      accountMenu.querySelector('.header-account-home').replaceChildren(profileBadge(user));
    }

    accountMenu.addEventListener('focusout', event => {
      if (event.relatedTarget && !accountMenu.contains(event.relatedTarget)) accountMenu.open = false;
    });
    document.addEventListener('click', event => {
      if (!accountMenu.contains(event.target) || event.target.closest('.header-account-panel a')) accountMenu.open = false;
    });
    accountMenu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && accountMenu.open) {
        accountMenu.open = false;
        summary.focus();
      }
    });
    logoutButton.addEventListener('click', async () => {
      logoutButton.disabled = true;
      status.hidden = true;
      try {
        const response = await fetch('/api/account/logout', { method: 'POST', signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error();
        location.assign('/zentrixx/account/');
      } catch {
        status.textContent = language === 'en' ? 'Could not sign out. Try again.' : 'Не удалось выйти. Попробуйте ещё раз.';
        status.hidden = false;
        logoutButton.disabled = false;
      }
    });

    function refreshHeaderAccount() {
      fetch('/api/account', { signal: AbortSignal.timeout(5000) })
        .then(response => response.ok ? response.json() : { user: null })
        .then(({ user }) => renderHeaderAccount(user))
        .catch(() => renderHeaderAccount(null));
    }
    document.addEventListener('zentrixx:accountchange', event => renderHeaderAccount(event.detail));
    if (!document.querySelector('#account-profile')) refreshHeaderAccount();
    window.addEventListener('pageshow', event => {
      if (event.persisted) refreshHeaderAccount();
    });
  }
})();
