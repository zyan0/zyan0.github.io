(() => {
  const chart = document.querySelector('.index-terms');
  const picker = chart.querySelector('[role="group"]');
  const terms = [...picker.querySelectorAll('button')];
  const plots = [...chart.querySelectorAll('.query')];
  function choose(which) {
    plots.forEach((plot, i) => {
      plot.hidden = i !== which;
      terms[i].setAttribute('aria-pressed', String(i === which));
    });
  }
  terms.forEach((term, i) => term.addEventListener('click', () => choose(i)));
  choose(0);
  picker.hidden = false;

  const section = document.querySelector('.sources .holdings');
  const tools = section.querySelector('.tools');
  const input = tools.querySelector('input');
  const tabs = [...tools.querySelectorAll('[data-book]')];
  const count = section.querySelector('.counter');
  const empty = section.querySelector('.clear-filter');
  let book = '';

  // Search the catalogue with either script, leaving the actual descriptions intact.
  const han = new Map('義义圖图書书館馆學学東东陽阳遼辽寧宁國国開开興兴揚扬繡绣緒绪觀观瀾澜閣阁倉仓錦锦續续傳传齋斋懺忏夢梦統统愽博冊册詞词類类藝艺屬属彈弹'.match(/../gu).map(pair => [...pair]));
  const fold = s => [...s.normalize('NFKC').toLowerCase()].map(c => han.get(c) || c).join('')
    .replace(/[\s《》]/gu, '');
  const entries = [...section.querySelectorAll('.entry')].map(node => {
    const original = fold(node.textContent);
    const numbers = original.replace(/一百二十回/g, '120回').replace(/五十六回/g, '56回')
      .replace(/四十四回/g, '44回').replace(/十四卷/g, '14卷').replace(/十二卷/g, '12卷')
      .replace(/八卷/g, '8卷').replace(/四卷/g, '4卷');
    return {node, text:original + ' ' + numbers};
  });

  function show() {
    const words = input.value.trim().split(/\s+/u).map(fold);
    let n = 0;
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.book === book));
    for (const {node, text} of entries) {
      node.hidden = (book !== '' && book !== node.dataset.title) || !words.every(w => text.includes(w));
      if (!node.hidden) n++;
    }
    count.textContent = document.documentElement.lang === 'en'
      ? n + (n === 1 ? ' record' : ' records')
      : '共 ' + n + ' 条著录';
    empty.hidden = n !== 0;
  }
  function reset() {
    input.value = book = '';
    show();
  }
  for (const tab of tabs) tab.addEventListener('click', () => { book = tab.dataset.book; show(); });
  input.addEventListener('input', show);
  empty.querySelector('button').addEventListener('click', () => { reset(); input.focus(); });
  tools.hidden = count.hidden = false;
  show();

  // A citation may point to a row excluded by the current filters.
  function reveal(hash) {
    if (!hash.startsWith('#b-')) return;
    const row = document.getElementById(hash.slice(1));
    if (row?.hidden) reset();
    return row;
  }
  document.querySelectorAll('.sources a[href^="#b-"]').forEach(link => {
    link.addEventListener('click', () => reveal(link.hash));
  });
  function locate() { reveal(location.hash)?.scrollIntoView(); }
  window.addEventListener('hashchange', locate);
  if (location.hash) requestAnimationFrame(locate);
})();
