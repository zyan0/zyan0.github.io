(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const title = row => en ? row.title_en : row.title;
  const division = row => row.division === '补遗' ? 'Supplement' : 'Main catalogue';
  const pageLabel = page => en ? 'p. ' + page : page + ' 页';
  const language = document.querySelector('a.language');
  const get = id => document.getElementById(id);
  const {scans, indexSource, bookParts, entries} = JSON.parse(get('data').textContent);
  const quick = [...document.querySelectorAll('.quick button')];
  const pairs = {62:46, 46:62, 53:54, 54:53, 47:62, 72:43, 43:72, 70:71, 71:70, 4:15, 15:4};
  const byId = id => entries.find(row => row.id === String(id));
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s，。、“”《》·,.！?？!「」]/g,'');
  const hash = n => '#p' + n;
  for (const row of entries) {
    row.pages = [row.page, ...(row.extra || '').split(' ').filter(Boolean)];
    row.terms = normalize([row.index, row.division + row.catalog, row.title_en, row.opening_en, row.note_en, quick.find(b => b.dataset.id === row.id)?.textContent, division(row)].join(' '));
  }
  let current = byId(62);
  let shown = entries;
  let leaf = current.page;

  // Each PDF volume contains 100 facing-page scans. The first printed
  // page is on scan 8. The other volume, 总目稿, has six preliminary pages.
  function original(page) {
    const i = Math.floor(Number(page) / 2) + 7;
    return bookParts[Math.floor(i / 100)] + '#page=' + (i % 100 + 1);
  }
  function makeButton(label, callback) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', callback);
    return button;
  }
  function picture(id, url, description) {
    const image = get(id);
    if (image.getAttribute('src') !== url) image.src = url;
    image.alt = description;
  }
  function readPage(page) {
    leaf = page;
    const url = hash(leaf);
    if (location.hash !== url) history.replaceState(null, '', url);
    if (language) language.hash = url;
    get('ylink').href = original(leaf);
    get('ylink').textContent = (en ? '' : '第 ') + pageLabel(leaf) + ' ↗';
    picture('yimg', scans + 'yan-' + leaf + '.webp',
      en ? 'Yan ying ju, p. ' + leaf + '. ' + title(current) + '. ' + (leaf === current.page ? current.opening_en : 'Related page') :
      '《燕影剧》第 ' + leaf + ' 页。' + current.title + '。' + (leaf === current.page ? current.opening : '参照页'));
    [...get('sheets').children].forEach((button, n) => {
      button.setAttribute('aria-pressed', String(current.pages[n] === leaf));
    });
  }
  function select(row, page = row.page) {
    current = row;
    const position = shown.indexOf(current);
    get('pos').textContent = (position + 1) + ' / ' + shown.length;
    get('prev').disabled = position === 0;
    get('next').disabled = position >= shown.length - 1;
    get('picker').value = row.id;
    quick.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === row.id)));

    const list = get('list');
    const active = get('r' + row.id);
    for (const button of list.children) {
      button.setAttribute('aria-current', String(button === active));
      button.tabIndex = button === active ? 0 : -1;
    }
    const item = active.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (item.bottom > frame.bottom || item.top < frame.top) {
      list.scrollTop += item.top - frame.top - (frame.height - item.height) / 2;
    }

    get('kicker').textContent = en ? 'No. ' + row.section + ' / ' + division(row) + ', column ' + row.column + ' from right' :
      '第 ' + row.section + ' 段　/　' + row.division + '右起第 ' + row.column + ' 栏';
    get('name').textContent = title(row);
    if (en) {
      const original = document.createElement('small');
      original.lang = 'zh';
      original.textContent = row.original;
      get('name').append(original);
    }
    get('remark').textContent = en
      ? row.note_en || ('Find “' + row.opening_en + '” on page ' + row.page + ' of the play. Where does the catalogue begin its extract?')
      : row.note || ('从“' + row.opening + '”读起。对照《燕影剧》第 ' + row.page + ' 页，看看目录从哪一句开始摘录。');
    picture('cimg', scans + 'mu-' + row.catalog + '-' + row.column + '.webp',
      en ? division(row) + ', p. ' + row.catalog + ', column ' + row.column + ' from right. ' + title(row) + ', credited to Yan ying ju.' :
      '《中国俗曲总目稿》' + row.division + '第 ' + row.catalog + ' 页，右起第 ' + row.column + ' 栏，' + row.original + '，出处燕影剧。');
    get('clink').href = indexSource + '#page=' + (Number(row.catalog) + 6);
    get('clink').textContent = pageLabel(row.catalog) + ' ↗';
    const sheets = get('sheets');
    sheets.replaceChildren();
    if (row.pages.length > 1) {
      row.pages.forEach(n => sheets.append(makeButton(pageLabel(n), () => readPage(n))));
    }
    readPage(page);
    const reference = get('reference');
    reference.textContent = en ? 'Opening · ' + row.opening + '　' + row.opening_en + '　' : '摘句检索　' + row.opening + '　';
    const link = byId(pairs[row.id]);
    if (link) {
      reference.append(makeButton(en ? 'Compare ' + title(link) + ', p. ' + link.page + ' →' : '对照《' + link.title + '》第 ' + link.page + ' 页 →', () => jump(link)));
    }
  }

  function step(delta, focus = false) {
    const row = shown[shown.indexOf(current) + delta];
    if (!row) return;
    select(row);
    if (focus) get('r' + row.id).focus({preventScroll:true});
  }
  function listItem(row, showOpening) {
    const item = makeButton('', () => select(row));
    item.id = 'r' + row.id;
    const part = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      item.append(element);
    };
    part('span', row.section);
    part('strong', title(row));
    part('span', pageLabel(row.page));
    if (showOpening) part('small', en ? row.opening_en : row.opening);
    item.setAttribute('aria-label', en ? 'No. ' + row.section + ', ' + title(row) + ', page ' + row.page + '. ' + row.opening_en :
      '第' + row.section + '段 ' + row.title + '，' + row.page + '页。' + row.opening);
    item.addEventListener('keydown', event => {
      const here = shown.indexOf(row);
      const moves = {ArrowDown:1, ArrowUp:-1, End:shown.length - 1 - here, Home:-here};
      if (event.key in moves) {
        event.preventDefault();
        step(moves[event.key], true);
      }
    });
    return item;
  }
  function filter(page) {
    const query = normalize(get('search').value)
      .replace(/^(?:page|p)([0-9]+)$/, '$1页').replace(/^(?:no|number|#)([0-9]+)$/, '$1段');
    const number = query.match(/^(?:第)?(\d+)(段|折|出|页|頁)?$/);
    shown = entries.filter(row => {
      if (!number) return row.terms.includes(query);
      const [, value, unit] = number;
      if (['段','折','出'].includes(unit)) return row.section === value;
      if (['页','頁'].includes(unit)) return row.catalog === value || row.pages.includes(value);
      return [row.section, row.catalog, ...row.pages].includes(value);
    });
    if (get('order').value === 'catalog') {
      shown.sort((a,b) => (a.catalog - b.catalog) || (a.column - b.column));
    }
    get('count').textContent = shown.length + (en ? (shown.length === 1 ? ' entry' : ' entries') : ' 条');
    const list = get('list');
    const picker = get('picker');
    list.replaceChildren();
    picker.replaceChildren();
    for (const row of shown) {
      const match = query && !number && !normalize(row.title + row.original + row.title_en).includes(query);
      list.append(listItem(row, row.section === '34' || match));
      picker.append(new Option(title(row) + ' · ' + pageLabel(row.page), row.id));
    }
    get('entry').hidden = !shown.length;
    get('none').hidden = !!shown.length;
    picker.disabled = !shown.length;
    if (!shown.length) {
      quick.forEach(button => button.setAttribute('aria-pressed','false'));
      picker.append(new Option(en ? 'No entries' : '未找到条目',''));
      return;
    }
    const row = shown.includes(current) ? current : shown[0];
    const requested = page || number?.[1];
    select(row, row.pages.includes(requested) ? requested : row.page);
  }
  function jump(row, page) {
    current = row;
    get('search').value = '';
    filter(page);
  }
  function readHash() {
    const page = location.hash.match(/^#p(\d+)$/)?.[1];
    const row = entries.find(item => item.pages.includes(page));
    jump(row || byId(62), page);
  }
  get('prev').onclick = () => step(-1);
  get('next').onclick = () => step(1);
  get('search').addEventListener('input', event => { if (!event.isComposing) filter(); });
  get('search').addEventListener('compositionend', () => filter());
  get('search').onkeydown = event => {
    if (!event.isComposing && event.key === 'Enter' && shown.length) {
      event.preventDefault();
      if (current !== shown[0]) select(shown[0]);
      get('search').blur();
    }
  };
  get('order').onchange = () => filter(leaf);
  get('picker').onchange = event => select(byId(event.target.value));
  quick.forEach(button => button.onclick = () => jump(byId(button.dataset.id)));
  get('clear').onclick = () => jump(byId(62));
  window.addEventListener('hashchange', readHash);
  document.addEventListener('keydown', event => {
    if (get('viewer').open || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        ['SELECT','INPUT'].includes(event.target.tagName)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1, get('list').contains(event.target));
    }
    if (event.key === '/') {
      event.preventDefault();
      get('search').focus();
    }
  });

  function zoom(change) {
    const box = get('glass');
    box.classList.toggle('zoom', change);
    get('zoom').textContent = en ? (change ? 'Fit page' : 'Zoom in') : change ? '全页' : '放大';
    requestAnimationFrame(() => { box.scrollLeft = box.scrollWidth; box.scrollTop = 0; });
  }
  function view(strip) {
    const image = strip ? get('cimg') : get('yimg');
    if (!get('viewer').showModal) return location.assign(image.src);
    get('vh').textContent = en
      ? (strip ? division(current) + ', p. ' + current.catalog + ' · Column ' + current.column : 'Yan ying ju · p. ' + leaf)
      : strip ? current.division + ' ' + current.catalog + ' 页 · 第 ' + current.column + ' 栏' : '燕影剧 · ' + leaf + ' 页';
    get('glass').classList.toggle('strip', strip);
    get('big').onload = () => zoom(strip);
    picture('big', image.getAttribute('src'), image.alt);
    get('viewer').showModal();
    zoom(strip);
  }
  get('cut').onclick = () => view(true);
  get('leaf').onclick = () => view(false);
  get('zoom').onclick = () => zoom(!get('glass').classList.contains('zoom'));
  get('close').onclick = () => get('viewer').close();
  get('viewer').onclick = event => {
    if (event.target === get('viewer')) get('viewer').close();
  };
  readHash();
})();
