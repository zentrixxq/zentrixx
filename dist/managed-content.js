(() => {
  const section = document.querySelector('[data-content-page]');
  const fields = [...document.querySelectorAll('[data-content-copy]')];
  const initial = fields.map(field => field.textContent);

  function render(block) {
    const article = document.createElement('article');
    article.className = 'home-window managed-block';
    if (block.media_type) {
      const image = block.media_type.startsWith('image/');
      const media = document.createElement(image ? 'img' : 'video');
      media.src = '/api/content/media/' + block.id;
      if (image) {
        media.alt = block.media_alt;
        media.loading = 'lazy';
        media.decoding = 'async';
      } else {
        media.controls = true;
        media.playsInline = true;
        media.preload = 'metadata';
      }
      article.append(media);
    }
    const content = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = block.title;
    content.append(title);
    if (block.body) {
      const body = document.createElement('p');
      body.textContent = block.body;
      content.append(body);
    }
    article.append(content);
    return article;
  }

  fetch('/api/content?page=' + encodeURIComponent(section.dataset.contentPage))
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data) return;
      const applyCopy = () => {
        const english = document.documentElement.lang === 'en';
        fields.forEach((field, index) => {
          field.textContent = english ? field.dataset.en ?? initial[index]
            : data.copy?.[field.dataset.contentCopy] || initial[index];
        });
      };
      applyCopy();
      document.addEventListener('zentrixx:languagechange', applyCopy);
      section.replaceChildren(...data.blocks.map(render));
      section.hidden = !data.blocks.length;
    })
    .catch(() => {});
})();
