(() => {
  const cases = [...document.querySelectorAll('.portfolio-case')];
  const translations = [...document.querySelectorAll('.portfolio-page [data-en]')]
    .map(node => [node, node.textContent]);
  const russianTitle = document.title;

  function localize() {
    const english = document.documentElement.lang === 'en';
    for (const [node, russian] of translations) {
      node.textContent = english ? node.dataset.en : russian;
    }
    document.title = english ? 'Motion Design Portfolio | ZENTRIXX' : russianTitle;
  }
  document.addEventListener('zentrixx:languagechange', localize);
  localize();

  fetch('/zentrixx/config.json').then(response => response.json()).then(config => {
    for (const section of cases) {
      const media = section.querySelector('[data-work-preview]');
      enableVideo(config.portfolioPreviews?.[media.dataset.workPreview],
        media.querySelector('video'), media.querySelector('.portfolio-poster'));
    }
  }).catch(() => {});

  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('is-pending');
      observer.unobserve(target);
    }
  }, {threshold: 0.18});

  for (const section of cases.slice(1)) {
    if (section.getBoundingClientRect().top < innerHeight) continue;
    section.classList.add('is-pending');
    observer.observe(section);
    section.addEventListener('focusin', () => {
      section.classList.remove('is-pending');
      observer.unobserve(section);
    }, {once: true});
  }
})();
