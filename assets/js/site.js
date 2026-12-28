/* Progressive enhancement: navigation and all published posts work without JS. */
(() => {
  const form = document.getElementById('archive-search');
  if (form) {
    const query = document.getElementById('post-query');
    const tag = document.getElementById('tag-filter');
    const count = document.getElementById('archive-count');
    const empty = document.getElementById('archive-empty');
    const posts = [...document.querySelectorAll('.archive-post')].map(element => {
      let tags = [];
      try { tags = JSON.parse(element.dataset.tags || '[]') || []; } catch { /* Keep text search available. */ }
      return { element, tags, search: `${element.dataset.search} ${tags.join(' ')}`.normalize('NFKC').toLocaleLowerCase() };
    });
    const years = [...document.querySelectorAll('.archive-year')];
    const initial = new URLSearchParams(location.search);
    query.value = initial.get('q') || '';
    if ([...tag.options].some(option => option.value === initial.get('tag'))) tag.value = initial.get('tag');
    const apply = (updateUrl = true) => {
      const terms = query.value.trim().normalize('NFKC').toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const visibleYears = new Set();
      let visible = 0;
      posts.forEach(post => {
        const matches = terms.every(term => post.search.includes(term)) && (!tag.value || post.tags.includes(tag.value));
        post.element.hidden = !matches;
        if (matches) { visible++; visibleYears.add(post.element.dataset.year); }
      });
      years.forEach(year => { year.hidden = !visibleYears.has(year.dataset.year); });
      count.textContent = terms.length || tag.value ? `${posts.length}편 중 ${visible}편` : `전체 ${posts.length}편`;
      empty.hidden = visible !== 0;
      if (updateUrl) {
        const url = new URL(location.href);
        query.value.trim() ? url.searchParams.set('q', query.value.trim()) : url.searchParams.delete('q');
        tag.value ? url.searchParams.set('tag', tag.value) : url.searchParams.delete('tag');
        history.replaceState(null, '', url);
      }
    };
    form.hidden = false;
    form.addEventListener('submit', event => { event.preventDefault(); apply(); });
    query.addEventListener('input', () => apply());
    tag.addEventListener('change', () => apply());
    form.addEventListener('reset', () => { query.value = ''; tag.value = ''; apply(); });
    document.getElementById('clear-search').addEventListener('click', () => { form.reset(); query.focus(); });
    apply(false);
  }
  const content = document.getElementById('article-content');
  const toc = document.getElementById('article-toc');
  if (content && toc) {
    const headings = [...content.querySelectorAll('h2, h3')];
    if (headings.length > 1) {
      const list = document.getElementById('toc-list');
      headings.forEach((heading, index) => {
        if (!heading.id) { let id = `section-${index + 1}`; while (document.getElementById(id)) id += '-heading'; heading.id = id; }
        const item = document.createElement('li');
        if (heading.tagName === 'H3') item.className = 'toc-subheading';
        const link = document.createElement('a');
        link.href = `#${encodeURIComponent(heading.id)}`;
        link.textContent = heading.textContent;
        item.append(link); list.append(item);
      });
      toc.hidden = false;
      toc.open = window.matchMedia('(min-width: 1000px)').matches;
    }
  }
  if (content) {
    const zoomables = [...content.querySelectorAll('img')].filter(img => !img.closest('a'));
    if (zoomables.length > 0) {
      const overlay = document.createElement('div');
      overlay.className = 'img-lightbox';
      overlay.hidden = true;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', '이미지 확대 보기');
      overlay.innerHTML =
        '<div class="img-lightbox-bar">' +
          '<span class="img-lightbox-caption" id="img-lightbox-caption"></span>' +
          '<div class="img-lightbox-actions">' +
            '<button type="button" class="img-lightbox-btn" data-action="zoom">원본 확대</button>' +
            '<a class="img-lightbox-btn" data-action="raw" target="_blank" rel="noopener noreferrer">새 탭</a>' +
            '<button type="button" class="img-lightbox-btn" data-action="close" aria-label="닫기">닫기 (ESC)</button>' +
          '</div>' +
        '</div>' +
        '<div class="img-lightbox-stage"><img class="img-lightbox-img" alt=""></div>';
      document.body.append(overlay);

      const stage = overlay.querySelector('.img-lightbox-stage');
      const viewImg = overlay.querySelector('.img-lightbox-img');
      const captionEl = overlay.querySelector('#img-lightbox-caption');
      const zoomBtn = overlay.querySelector('[data-action="zoom"]');
      const rawLink = overlay.querySelector('[data-action="raw"]');
      const closeBtn = overlay.querySelector('[data-action="close"]');
      let activeIndex = -1;
      let zoomed = false;
      let triggerEl = null;

      const setZoom = (next) => {
        zoomed = next;
        overlay.classList.toggle('is-zoomed', zoomed);
        zoomBtn.textContent = zoomed ? '화면에 맞추기' : '원본 확대';
        if (!zoomed) { stage.scrollTop = 0; stage.scrollLeft = 0; }
      };

      const render = (index) => {
        activeIndex = (index + zoomables.length) % zoomables.length;
        const target = zoomables[activeIndex];
        const src = target.currentSrc || target.getAttribute('src') || '';
        const alt = target.getAttribute('alt') || '확대 이미지';
        viewImg.src = src;
        viewImg.alt = alt;
        rawLink.href = src;
        captionEl.textContent = zoomables.length > 1 ? `${alt} (${activeIndex + 1} / ${zoomables.length})` : alt;
        setZoom(false);
      };

      const open = (index, trigger) => {
        triggerEl = trigger;
        render(index);
        overlay.hidden = false;
        document.documentElement.classList.add('lightbox-open');
        closeBtn.focus();
      };

      const close = () => {
        if (overlay.hidden) return;
        overlay.hidden = true;
        document.documentElement.classList.remove('lightbox-open');
        setZoom(false);
        if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
      };

      zoomables.forEach((img, index) => {
        img.classList.add('is-zoomable');
        img.tabIndex = 0;
        if (!img.title) img.title = '클릭하여 확대 보기';
        img.addEventListener('click', () => open(index, img));
        img.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open(index, img);
          }
        });
      });

      zoomBtn.addEventListener('click', () => setZoom(!zoomed));
      viewImg.addEventListener('click', (event) => { event.stopPropagation(); setZoom(!zoomed); });
      closeBtn.addEventListener('click', close);
      stage.addEventListener('click', (event) => { if (event.target === stage) close(); });
      document.addEventListener('keydown', (event) => {
        if (overlay.hidden) return;
        if (event.key === 'Escape') close();
        else if (event.key === 'ArrowRight' && zoomables.length > 1) render(activeIndex + 1);
        else if (event.key === 'ArrowLeft' && zoomables.length > 1) render(activeIndex - 1);
      });
    }
  }
})();
