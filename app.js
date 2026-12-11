'use strict';
const $ = s => document.querySelector(s);
const dialog = $('#detail-dialog');
const content = $('#dialog-content');
let previousFocus = null;
let routeOpen = false;
let routeReturnUrl = '/zentrixx/';
const localText = (russian, english) => document.documentElement.lang === 'en' ? english : russian;
const pages = {
 '/zentrixx/license/': () => `<p class="eyebrow">УСЛОВИЯ</p><h2 id="dialog-title">Лицензия</h2><p>Условия использования публикуются отдельно для каждого цифрового проекта до начала продаж.</p><p>Перед оплатой в карточке будут указаны разрешённые способы применения, ограничения на передачу исходных файлов и число допустимых пользователей. До публикации этих условий покупка недоступна.</p><p>Права на авторские работы и графические материалы сохраняются за их правообладателями.</p>`,
 '/zentrixx/payment-and-delivery/': () => `<p class="eyebrow">УСЛОВИЯ</p><h2 id="dialog-title">Оплата и получение</h2><p>Продажа цифровых проектов готовится к запуску. На текущем этапе платёжные данные не запрашиваются и платежи не принимаются.</p><p>После запуска заказ оформляется на один товар с указанием электронной почты. После подтверждения оплаты предоставляется ссылка на файл: срок действия — до 72 часов, до трёх скачиваний.</p><p>Состав файлов, совместимость, итоговая цена и лицензия будут доступны до оформления заказа.</p>`,
 '/zentrixx/privacy/': () => `<p class="eyebrow">КОНФИДЕНЦИАЛЬНОСТЬ</p><h2 id="dialog-title">Конфиденциальность</h2><p>Для связи с Zentrixx доступны Telegram и электронная почта, если она указана на странице контактов.</p><p>В локальном кабинете сохраняются почта, имя и кадрированный аватар, если вы его загрузили. Пароль хранится в виде хеша.</p><p>После запуска рассылки адрес из формы подписки будет использоваться для новостей о релизах.</p>`
};
function show(html, route = false) {
 if (!dialog.open) previousFocus = document.activeElement;
 content.innerHTML = html;
 routeOpen = route;
 if (!dialog.open) dialog.showModal();
 dialog.scrollTop = 0;
 $('.dialog-close').focus();
}
function closeDialog() {if(dialog.open) dialog.close();}
function route(path, push = true) {
 if (pages[path]) {
  if (push) {
   if (!dialog.open) routeReturnUrl = location.pathname + location.search + location.hash;
   history.pushState({}, '', path);
  }
  show(pages[path](), true);
 }
}
document.addEventListener('click',e=>{
 const routeLink=e.target.closest('[data-route]');
 if(!routeLink || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
 const url = new URL(routeLink.href);
 if (url.origin !== location.origin || !Object.hasOwn(pages, url.pathname)) return;
 e.preventDefault();
 route(url.pathname);
});
$('.dialog-close').addEventListener('click',closeDialog);
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
dialog.addEventListener('close',()=>{if(routeOpen){history.replaceState({},'',routeReturnUrl);routeOpen=false;}if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});});
window.addEventListener('popstate',()=>{routeOpen=false;if(!pages[location.pathname])closeDialog();if(location.pathname!=='/zentrixx/')route(location.pathname,false);});
const mobileMenuToggle = $('.menu-toggle');
const mobileNav = $('#mobile-nav');
if (mobileMenuToggle && mobileNav) {
 function setMobileMenu(open) {
  mobileMenuToggle.setAttribute('aria-expanded', String(open));
  mobileMenuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileNav.hidden = !open;
 }
 mobileMenuToggle.addEventListener('click', () => setMobileMenu(mobileNav.hidden));
 mobileNav.addEventListener('click', event => { if (event.target.closest('a')) setMobileMenu(false); });
 document.addEventListener('keydown', event => { if (event.key === 'Escape') setMobileMenu(false); });
}
function socialProfileUrl(value, domains) {
 if (typeof value !== 'string' || !value.trim()) return null;
 try {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password &&
   domains.includes(url.hostname) && url.pathname !== '/' ? url.href : null;
 } catch {
  return null;
 }
}

function enableHeroSocialLinks(config) {
 const links = {
  youtube: socialProfileUrl(config.youtube, ['youtube.com', 'www.youtube.com', 'youtu.be']),
  instagram: socialProfileUrl(config.instagram, ['instagram.com', 'www.instagram.com']),
  email: typeof config.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)
   ? 'mailto:' + encodeURIComponent(config.email).replace('%40', '@') : null,
 };
 for (const [platform, href] of Object.entries(links)) {
  const link = document.querySelector(`.hero-social-link[data-social="${platform}"]`);
  if (!href || !link) continue;
  link.href = href;
  if (platform !== 'email') {
   link.target = '_blank';
   link.rel = 'noopener';
  }
  link.removeAttribute('aria-disabled');
  link.removeAttribute('role');
  link.removeAttribute('title');
 }
}

function enableVideo(source, player, fallback) {
 if (!player || typeof source !== 'string' || !source.startsWith('/') || !URL.canParse(source, location.origin)) return;
 const url = new URL(source, location.origin);
 if (url.origin !== location.origin || url.username || url.password || !/\.(mp4|webm)$/i.test(url.pathname)) return;

 player.addEventListener('loadedmetadata', () => {
  fallback.hidden = true;
  player.hidden = false;
 }, { once: true });
 player.addEventListener('error', () => {
  player.hidden = true;
  fallback.hidden = false;
 }, { once: true });
 player.src = url.href;
}

function enableFooterSocialLinks(config) {
 const links = {
  telegram: socialProfileUrl(config.telegram, ['t.me']),
  youtube: socialProfileUrl(config.youtube, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']),
  boosty: socialProfileUrl(config.boosty, ['boosty.to', 'www.boosty.to']),
 };
 for (const link of document.querySelectorAll('[data-footer-social]')) {
  const href = links[link.dataset.footerSocial];
  if (!href) continue;
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener';
  link.removeAttribute('aria-label');
  link.removeAttribute('title');
 }
}

function enableNewsletter(source) {
 const form = $('#footer-subscribe');
 if (!form) return;
 const email = form.elements.email;
 const button = form.querySelector('button');
 const status = $('#footer-subscribe-status');
 const url = typeof source === 'string' && source.startsWith('/') && URL.canParse(source, location.origin)
  ? new URL(source, location.origin) : null;
 const endpoint = url?.origin === location.origin && !url.username && !url.password ? url : null;
 const showStatus = (ru, en) => {
  status.hidden = false;
  status.textContent = localText(ru, en);
 };

 email.addEventListener('input', () => {
  email.removeAttribute('aria-invalid');
  email.removeAttribute('aria-describedby');
  status.hidden = true;
 });
 form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  if (!email.validity.valid) {
   email.setAttribute('aria-invalid', 'true');
   showStatus('Укажите корректный адрес электронной почты.', 'Enter a valid email address.');
   email.setAttribute('aria-describedby', status.id);
   email.focus();
   return;
  }
  if (!endpoint) {
   showStatus('Рассылка пока готовится к запуску.', 'The newsletter is not available yet.');
   return;
  }

  button.disabled = true;
  email.readOnly = true;
  showStatus('Оформляем подписку…', 'Subscribing…');
  try {
   const response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email: email.value.trim()}),
   });
   if (!response.ok || (await response.json()).subscribed !== true) throw new Error('Subscription failed');
   form.reset();
   showStatus('Подписка оформлена.', 'You are subscribed.');
  } catch {
   showStatus('Не удалось оформить подписку. Попробуйте ещё раз.', 'Could not subscribe. Please try again.');
  } finally {
   email.readOnly = false;
   button.disabled = false;
  }
 });
 button.disabled = false;
}

let newsletterEndpoint;
fetch('/zentrixx/config.json').then(r=>r.json()).then(config=>{
 newsletterEndpoint = config.newsletterEndpoint;
 enableHeroSocialLinks(config);
 enableFooterSocialLinks(config);
 enableVideo(config.showreel, $('.home-reel-player'), $('.home-showreel-empty'));
 const preview = $('[data-product-preview]');
 if (preview) {
  enableVideo(config.productPreviews?.[preview.dataset.productPreview],
   preview.querySelector('video'), preview.querySelector('.product-preview-empty'));
 }
 const contacts = $('#public-contacts');
 if (!contacts) return;
 const telegram = socialProfileUrl(config.telegram, ['t.me']);
 if (telegram) contacts.querySelector('a').href = telegram;
 if (typeof config.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)) {
  const email = document.createElement('a');
  email.href = 'mailto:' + encodeURIComponent(config.email).replace('%40', '@');
  email.className = 'text-link';
  email.textContent = config.email;
  contacts.append(email);
 }
}).catch(()=>{}).finally(()=>enableNewsletter(newsletterEndpoint));

$('#year').textContent = new Date().getFullYear();
route(location.pathname, false);
if (location.pathname === '/zentrixx/') {
 const legacyRoutes = {'#contact':'/zentrixx/contact/', '#services':'/zentrixx/services/', '#about':'/zentrixx/about/'};
 if (Object.hasOwn(legacyRoutes, location.hash)) location.replace(legacyRoutes[location.hash]);
}
