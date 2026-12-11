'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const auth = byId('account-auth');
  const authTitle = byId('account-auth-title');
  const profile = byId('account-profile');
  const footer = byId('account-footer');
  const login = byId('login-form');
  const register = byId('register-form');
  const authButtons = [login, register].map(form => form.querySelector('button[type="submit"]'));
  const authFeedback = form => form.querySelector('.account-auth-feedback');
  const currentAuthForm = () => registering ? register : login;
  const settings = byId('profile-form');
  const logout = byId('account-logout');
  const fileInput = byId('avatar-file');
  const maxAvatarBytes = 5 * 1024 * 1024;
  const chooseAvatar = byId('choose-avatar');
  const removeAvatar = byId('remove-avatar');
  const crop = byId('avatar-crop');
  const cropSave = byId('crop-save');
  const cropCancel = byId('crop-cancel');
  const canvas = byId('crop-canvas');
  const context = canvas.getContext('2d');
  const zoom = byId('crop-zoom');
  const horizontal = byId('crop-x');
  const vertical = byId('crop-y');
  const messages = new Map();
  const isEnglish = () => document.documentElement.lang === 'en';
  const copy = {
    invalid_credentials: ['Проверьте почту и пароль.', 'Check your email and password.'],
    registration_conflict: ['Если у вас уже есть аккаунт, попробуйте войти.', 'If you already have an account, try signing in.'],
    invalid_email: ['Введите корректный адрес почты.', 'Enter a valid email address.'],
    invalid_password: ['Пароль должен содержать не менее 8 символов.', 'Use at least 8 characters.'],
    invalid_name: ['Введите имя длиной до 60 символов.', 'Enter a name of up to 60 characters.'],
    required_email: ['Введите электронную почту.', 'Enter your email address.'],
    required_password: ['Введите пароль.', 'Enter your password.'],
    required_name: ['Введите имя.', 'Enter your name.'],
    too_many_attempts: ['Слишком много попыток. Попробуйте через несколько минут.', 'Too many attempts. Try again in a few minutes.'],
    session_expired: ['Войдите снова, чтобы продолжить.', 'Sign in again to continue.'],
    unavailable: ['Сервер кабинета недоступен. Попробуйте ещё раз.', 'The account server is unavailable. Try again.'],
    invalid_avatar: ['Выберите читаемое изображение JPG, PNG или WebP.', 'Choose a readable JPG, PNG or WebP image.'],
    avatar_too_large: ['Размер фотографии превышает 5 МБ.', 'The photo exceeds 5 MB.'],
    request_too_large: ['Изображение слишком большое. Попробуйте другое фото.', 'The image is too large. Try a different photo.'],
    saving: ['Сохраняем…', 'Saving…'],
    signing_in: ['Выполняем вход…', 'Signing in…'],
    creating: ['Создаём аккаунт…', 'Creating your account…'],
    saved: ['Имя сохранено.', 'Name saved.'],
    avatar_saved: ['Аватар сохранён.', 'Avatar saved.'],
    avatar_removed: ['Аватар удалён.', 'Avatar removed.'],
  };
  const isRegisterUrl = url => url.searchParams.get('mode') === 'register';
  const adminTab = profile.querySelector('#admin-link');
  let registering = isRegisterUrl(new URL(location.href));
  let submittingAuth = false;
  let changingProfile = false;
  let sourceImage;
  let drag;

  function announce(id, key, error = false) {
    const node = byId(id);
    if (key) messages.set(node, copy[key] ?? copy.unavailable);
    else messages.delete(node);
    node.textContent = messages.get(node)?.[isEnglish() ? 1 : 0] ?? '';
    node.toggleAttribute('data-error', error);
  }

  function clearAuthFeedback(form) {
    const invalidField = form.querySelector('input[aria-invalid="true"]');
    invalidField?.removeAttribute('aria-invalid');
    invalidField?.removeAttribute('aria-errormessage');
    announce(authFeedback(form).id);
  }

  function validateAuth(form) {
    for (const field of form.querySelectorAll('input')) {
      const missing = field.validity.valueMissing || (field.name === 'name' && !field.value.trim());
      if (field.validity.valid && !missing) continue;

      const feedbackId = authFeedback(form).id;
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-errormessage', feedbackId);
      announce(feedbackId, `${missing ? 'required' : 'invalid'}_${field.name}`, true);
      field.focus();
      return false;
    }
    return true;
  }

  function updateAuthHeading() {
    authTitle.textContent = registering
      ? (isEnglish() ? 'Create account' : 'Регистрация')
      : (isEnglish() ? 'Sign in to your account' : 'Вход в кабинет');
    auth.querySelector('.account-auth-intro').hidden = registering;
    byId('account-mode-path').textContent = registering ? 'account / register' : 'account / login';
    document.title = isEnglish() ? 'Account | ZENTRIXX' : 'Аккаунт | ZENTRIXX';
  }

  document.addEventListener('zentrixx:languagechange', () => {
    updateAuthHeading();
    for (const [node, pair] of messages) node.textContent = pair[isEnglish() ? 1 : 0];
  });

  async function request(path = '', method = 'GET', data) {
    const response = await fetch('/api/account' + path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !Object.hasOwn(result, 'user')) throw new Error(result.error ?? 'unavailable');
    return result.user;
  }

  function showAuth(focus = false) {
    orderRequest++;
    adminTab.hidden = true;
    ordersLoadedFor = undefined;
    orderRows = [];
    document.dispatchEvent(new CustomEvent('zentrixx:accountchange', { detail: null }));
    updateAuthHeading();
    profile.hidden = true;
    footer.hidden = true;
    login.hidden = registering;
    register.hidden = !registering;
    byId('register-link').hidden = registering;
    byId('login-link').hidden = !registering;
    auth.hidden = false;
    if (focus) (registering ? byId('register-name') : byId('login-email')).focus();
  }

  function switchAuthMode(url) {
    const nextMode = isRegisterUrl(url);
    if (registering === nextMode) return;
    clearAuthFeedback(currentAuthForm());
    registering = nextMode;
    showAuth();
    authTitle.focus({ preventScroll: true });
  }

  for (const link of document.querySelectorAll('.account-switch a, .header-login')) {
    link.addEventListener('click', event => {
      if (auth.hidden || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const url = new URL(link.href);
      if (registering !== isRegisterUrl(url)) history.pushState(null, '', url);
      switchAuthMode(url);
    });
  }
  window.addEventListener('popstate', () => {
    if (!auth.hidden) switchAuthMode(new URL(location.href));
    else if (!profile.hidden) showAccountSection();
  });

  document.addEventListener('click', event => {
    if (profile.hidden || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('[data-account-view], .header-account-panel a');
    if (!link || new URL(link.href).pathname !== '/account/') return;
    event.preventDefault();
    if (link.href !== location.href) history.pushState(null, '', link.href);
    showAccountSection();
    byId('account-profile-title').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  function showAccountSection() {
    const view = new URLSearchParams(location.search).get('view');
    const section = view === 'settings' || view === 'support' ? view : 'overview';
    for (const panel of profile.querySelectorAll('[data-account-section]')) {
      panel.hidden = panel.dataset.accountSection !== section;
    }
    for (const link of profile.querySelectorAll('[data-account-view]')) {
      if (link.dataset.accountView === section) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  const draftTitles = {
    'title-template': ['Шаблон титров', 'Title template'],
    transitions: ['Графические переходы', 'Graphic transitions'],
  };
  let orderRows = [];
  let ordersLoadedFor;
  let orderRequest = 0;
  let orderLoadFailed = false;
  function appendOrder(body, order, english) {
    const locale = english ? 'en' : 'ru';
    const draft = order.status === 'draft';
    const values = [
      (draft ? '#' : '№ ') + order.id,
      (english ? order.product_title_en : null) || order.product_title || draftTitles[order.product]?.[english ? 1 : 0] || order.product,
      new Date(order.created_at).toLocaleDateString(locale),
      new Intl.NumberFormat(locale, {style: 'currency', currency: 'RUB', maximumFractionDigits: 0}).format(order.amount),
      draft ? (english ? 'Draft' : 'Черновик') : (english ? 'Awaiting payment' : 'Ожидает оплаты'),
    ];
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }

  function renderOrders() {
    const body = byId('account-orders-body');
    const english = isEnglish();
    body.replaceChildren();
    for (const order of orderRows) appendOrder(body, order, english);
    if (!orderRows.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = 5;
      cell.textContent = orderLoadFailed
        ? (english ? 'Could not load orders.' : 'Не удалось загрузить заказы.')
        : (english ? 'No orders yet.' : 'Заказов пока нет.');
    }
  }

  async function loadOrders(email) {
    if (ordersLoadedFor === email) return;
    ordersLoadedFor = email;
    const requestId = ++orderRequest;
    orderRows = [];
    orderLoadFailed = false;
    renderOrders();
    try {
      const response = await fetch('/api/account/orders', {signal: AbortSignal.timeout(6000)});
      if (!response.ok) throw new Error();
      const {orders} = await response.json();
      if (requestId !== orderRequest) return;
      orderRows = orders;
    } catch {
      if (requestId !== orderRequest) return;
      ordersLoadedFor = undefined;
      orderLoadFailed = true;
    }
    renderOrders();
  }
  document.addEventListener('zentrixx:languagechange', renderOrders);
  window.addEventListener('pageshow', event => {
    if (event.persisted && !profile.hidden) {
      ordersLoadedFor = undefined;
      loadOrders(byId('profile-email').value);
    }
  });

  function showProfile(user, resetName = false) {
    if (registering) {
      history.replaceState(null, '', '/account/');
      registering = false;
    }
    auth.hidden = true;
    byId('profile-heading-name').textContent = user.name;
    byId('profile-email').value = user.email;
    adminTab.hidden = !user.isAdmin;
    loadOrders(user.email);
    if (resetName) byId('profile-name').value = user.name;
    showAccountSection();
    for (const [imageId, initialId] of [['profile-avatar', 'avatar-initial'], ['greeting-avatar', 'greeting-initial']]) {
      const avatar = byId(imageId);
      const initial = byId(initialId);
      initial.textContent = [...user.name][0].toLocaleUpperCase();
      initial.hidden = Boolean(user.avatar);
      avatar.hidden = !user.avatar;
      if (user.avatar) avatar.src = user.avatar;
      else avatar.removeAttribute('src');
    }
    removeAvatar.hidden = !user.avatar;
    profile.hidden = false;
    footer.hidden = false;
    document.dispatchEvent(new CustomEvent('zentrixx:accountchange', { detail: user }));
  }

  async function submitAuth(event, isRegistration) {
    event.preventDefault();
    if (submittingAuth) return;
    const form = event.currentTarget;
    clearAuthFeedback(form);
    if (!validateAuth(form)) return;

    const feedbackId = authFeedback(form).id;
    submittingAuth = true;
    authButtons.forEach(button => { button.disabled = true; });
    announce(feedbackId, isRegistration ? 'creating' : 'signing_in');
    try {
      const user = await request(isRegistration ? '/register' : '/login', 'POST',
        Object.fromEntries(new FormData(form)));
      announce(feedbackId);
      showProfile(user, true);
      byId('account-profile-title').focus();
      form.reset();
    } catch (error) {
      if (registering === isRegistration) announce(feedbackId, error.message, true);
    } finally {
      submittingAuth = false;
      authButtons.forEach(button => { button.disabled = false; });
    }
  }

  for (const form of [login, register]) {
    form.addEventListener('submit', event => submitAuth(event, form === register));
    form.addEventListener('input', event => {
      const invalidField = form.querySelector('input[aria-invalid="true"]');
      if (authFeedback(form).hasAttribute('data-error') && (!invalidField || invalidField === event.target)) {
        clearAuthFeedback(form);
      }
    });
  }

  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      await request('/logout', 'POST');
      announce('logout-feedback');
      announce('profile-feedback');
      clearAuthFeedback(login);
      history.replaceState(null, '', '/account/');
      registering = false;
      showAuth(true);
    } catch (error) {
      announce('logout-feedback', error.message, true);
    } finally {
      logout.disabled = false;
    }
  });

  async function saveProfile(changes, message, feedback = 'profile-feedback') {
    if (changingProfile) return false;
    changingProfile = true;
    const buttons = [settings.querySelector('button'), chooseAvatar, removeAvatar, cropSave, cropCancel, logout];
    buttons.forEach(button => { button.disabled = true; });
    announce(feedback, 'saving');
    try {
      const user = await request('', 'PATCH', changes);
      showProfile(user, Object.hasOwn(changes, 'name'));
      announce(feedback);
      announce('profile-feedback', message);
      return true;
    } catch (error) {
      if (error.message === 'session_expired') {
        crop.close();
        registering = false;
        showAuth(true);
        announce(authFeedback(login).id, error.message, true);
      } else {
        announce(feedback, error.message, true);
      }
      return false;
    } finally {
      changingProfile = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  settings.addEventListener('submit', event => {
    event.preventDefault();
    saveProfile({ name: byId('profile-name').value }, 'saved');
  });
  chooseAvatar.addEventListener('click', () => fileInput.click());
  removeAvatar.addEventListener('click', () => saveProfile({ avatar: null }, 'avatar_removed'));

  function frame() {
    const size = canvas.width;
    const scale = size / Math.min(sourceImage.width, sourceImage.height) * Number(zoom.value);
    const width = sourceImage.width * scale;
    const height = sourceImage.height * scale;
    return { size, width, height, maxX: (width - size) / 2, maxY: (height - size) / 2 };
  }

  function draw() {
    if (!sourceImage) return;
    const { size, width, height, maxX, maxY } = frame();
    context.fillStyle = '#151417';
    context.fillRect(0, 0, size, size);
    context.drawImage(sourceImage, -maxX * (1 - horizontal.value / 100),
      -maxY * (1 - vertical.value / 100), width, height);
  }

  for (const slider of [zoom, horizontal, vertical]) slider.addEventListener('input', draw);
  canvas.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !sourceImage) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      horizontal: Number(horizontal.value), vertical: Number(vertical.value),
    };
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const { size, maxX, maxY } = frame();
    const scale = size / canvas.clientWidth * 100;
    if (maxX > 0) horizontal.value = drag.horizontal + (event.clientX - drag.x) * scale / maxX;
    if (maxY > 0) vertical.value = drag.vertical + (event.clientY - drag.y) * scale / maxY;
    draw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (file.size > maxAvatarBytes) return announce('profile-feedback', 'avatar_too_large', true);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return announce('profile-feedback', 'invalid_avatar', true);
    }
    chooseAvatar.disabled = true;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 24_000_000) {
        bitmap.close();
        return announce('profile-feedback', 'invalid_avatar', true);
      }
      sourceImage = bitmap;
      zoom.value = '1';
      horizontal.value = vertical.value = '0';
      announce('crop-feedback');
      announce('profile-feedback');
      draw();
      crop.showModal();
      zoom.focus();
    } catch {
      bitmap?.close();
      announce('profile-feedback', 'invalid_avatar', true);
    } finally {
      chooseAvatar.disabled = false;
    }
  });

  cropCancel.addEventListener('click', () => crop.close());
  crop.addEventListener('cancel', event => { if (changingProfile) event.preventDefault(); });
  crop.addEventListener('close', () => {
    drag = null;
    sourceImage?.close();
    sourceImage = null;
    if (!profile.hidden) chooseAvatar.focus();
  });
  cropSave.addEventListener('click', async () => {
    if (!sourceImage) return;
    if (await saveProfile({ avatar: canvas.toDataURL('image/jpeg', .88) }, 'avatar_saved', 'crop-feedback')) {
      crop.close();
    }
  });

  updateAuthHeading();
  request().then(user => {
    if (user) showProfile(user, true);
    else showAuth();
  }).catch(() => {
    showAuth();
    announce(authFeedback(currentAuthForm()).id, 'unavailable', true);
  });
})();
