const inEnglish = document.documentElement.lang === 'en';

// Keep the article index off the reading path. Search runs entirely in the browser.
function prepareSearch(dialog) {
  const trigger = document.querySelector('.open-search');
  const field = dialog.querySelector('input');
  const status = dialog.querySelector('[role=status]');
  const results = dialog.querySelector('.results');
  let articles;
  const lower = text => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  const clean = text => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  // When a name appears throughout an essay, prefer the source note devoted
  // to it. Other queries go to the nearest named passage, including details.
  function prepare(entry) {
    const body = clean(entry.body);
    const prose = lower(body);
    const aliases = entry.url.split('/').filter(Boolean).pop().replace(/\.html$/, '').replace(/-/g, ' ');
    const featured = new Map();
    for (const [id,...keys] of entry.lookup || []) {
      keys.forEach(key => featured.set(lower(String(key)), id));
    }
    for (const {at,label} of entry.exhibits || []) featured.set(lower(label), at);
    const index = lower([entry.title,entry.otherTitle,entry.alternate,aliases,entry.topic,entry.date,body].join(' '));
    const sections = [];
    let last = 0, container;
    for (const [id, phrase] of entry.anchors || []) {
      if (!phrase) { container = id; continue; }
      const start = body.indexOf(clean(phrase), last);
      if (start < 0) continue;
      sections.push({ start, id:container || id });
      last = start;
      container = null;
    }
    return { ...entry, body, prose, featured, index, sections };
  }
  function render() {
    if (!articles) return;
    const query = lower(field.value.trim());
    const key = query.replace(/^[《「]|[》」]$/g, '');
    const hits = articles.filter(a => a.index.includes(query) || a.featured.has(key));
    status.textContent = inEnglish
      ? (!query ? 'All articles' : hits.length ? hits.length + (hits.length === 1 ? ' article' : ' articles') : 'No matches. Try another word.')
      : !query ? '全部文章' : hits.length ? '找到 ' + hits.length + ' 篇文章' : '没找到相符的文章，试试别的词。';
    results.replaceChildren();
    for (const a of hits) {
      const link = document.createElement('a');
      const meta = document.createElement('small');
      const title = document.createElement('b');
      let index = a.prose.indexOf(query);
      const preferred = a.featured.get(key);
      const section = preferred ? a.sections.find(item => item.id === preferred) :
        a.sections.filter(item => item.start <= index).pop();
      if (preferred && section) {
        const located = a.prose.indexOf(query, section.start);
        if (located >= 0) index = located;
      }
      link.href = a.url;
      const at = preferred || (query && !lower(a.title).includes(query) && section?.id);
      if (at) link.hash = encodeURIComponent(at);
      const part = a.exhibits?.find(item => item.at === at);
      meta.textContent = a.topic + '　' + a.date + (part ? '　·　' + part.label : '');
      title.textContent = a.title;
      link.append(meta, title);
      if (query && index !== -1) {
        const note = document.createElement('span');
        const match = document.createElement('mark');
        const end = index + query.length;
        match.textContent = a.body.slice(index, end);
        note.append((index > 18 ? '…' : '') + a.body.slice(Math.max(0, index - 18), index),
          match, a.body.slice(end, end + 35) + (end + 35 < a.body.length ? '…' : ''));
        link.append(note);
        // Let supporting browsers take the reader directly to a matching passage.
        if (!at && !lower(a.title).includes(query) && query.length < 90 && 'fragmentDirective' in document) {
          link.hash = ':~:text=' + encodeURIComponent(match.textContent).replace(/-/g, '%2D');
        }
      }
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function open() {
    dialog.showModal();
    field.focus();
    field.select();
    if (articles) return;
    status.textContent = inEnglish ? 'Loading articles…' : '正在载入文章…';
    try {
      const response = await fetch(dialog.dataset.index);
      if (!response.ok) throw new Error();
      articles = (await response.json()).map(prepare);
      render();
    } catch {
      status.textContent = inEnglish ? 'Couldn’t load the index. Browse the archive instead.' : '暂时无法载入文章，请从归档浏览。';
    }
  }
  trigger.hidden = false;
  trigger.addEventListener('click', open);
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target.closest('a') || e.target === dialog) dialog.close();
  });
  field.addEventListener('input', render);
  field.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
    }
    if (e.key === 'Enter') results.firstElementChild?.click();
    if (e.key === 'ArrowDown') results.firstElementChild?.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || dialog.open) return;
    if (e.target.closest('input,select,textarea,[contenteditable]')) return;
    e.preventDefault();
    open();
  });
}
const search = document.getElementById('search');
if (search?.showModal) prepareSearch(search);

// Only main sections belong here. Nested exhibits have their own navigation.
function makeContents(nav) {
  const headings = Array.from(document.querySelectorAll('.research > h2, .post-content > h1, .post-content > h2'));
  if (headings.length < 2) return;
  const details = nav.querySelector('details');
  const list = nav.querySelector('ol');
  const wide = matchMedia('(min-width: 1280px)');
  const links = headings.map((heading, i) => {
    if (!heading.id) heading.id = 'part-' + (i + 1);
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent.replace(/ With \S+\.py$/, '');
    const li = document.createElement('li');
    li.append(link);
    list.append(li);
    return link;
  });
  nav.hidden = false;
  function switchLayout() { details.open = wide.matches; }
  switchLayout();
  wide.addEventListener('change', switchLayout);
  nav.addEventListener('click', event => {
    if (event.target.closest('a') && !wide.matches) details.open = false;
  });
  let selected = -1, pending = false;
  function track() {
    pending = false;
    let index = -1;
    const line = Math.min(innerHeight * 0.25, 150);
    headings.forEach((heading, i) => { if (heading.getBoundingClientRect().top <= line) index = i; });
    if (index === selected) return;
    links[selected]?.removeAttribute('aria-current');
    links[index]?.setAttribute('aria-current', 'location');
    selected = index;
  }
  function queue() {
    if (!pending && wide.matches) {
      pending = true;
      requestAnimationFrame(track);
    }
  }
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', queue);
  queue();
}
const contents = document.querySelector('.contents');
if (contents) makeContents(contents);

// Each edition is a full page. Preserve a shared target (even inside a
// collapsed note) or follow the section the reader has scrolled to.
function pairEditions() {
  const links = document.querySelectorAll('a.language');
  if (!links.length) return;
  const story = document.querySelector('.post-content');
  const headings = story ? [...story.querySelectorAll('.research > h2, :scope > h1, :scope > h2')] : [];
  function setHash(hash) {
    for (const link of links) link.hash = hash;
  }
  function update() {
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { /* An invalid fragment should never prevent switching editions. */ }
    let section;
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top > innerHeight * 0.28) break;
      section = heading;
    }
    if (target && target !== document.body) {
      const rect = target.getBoundingClientRect();
      if (!section || (rect.top < innerHeight && rect.bottom > 0)) {
        setHash(location.hash);
        return;
      }
    }
    setHash(section ? '#' + encodeURIComponent(section.id) : '');
  }
  for (const link of links) {
    link.addEventListener('pointerenter', update);
    link.addEventListener('focus', update);
    link.addEventListener('click', update);
  }
  addEventListener('hashchange', update);
  addEventListener('pageshow', update);
  update();
}
pairEditions();
