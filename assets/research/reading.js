// Each figure is a complete sequence of source notes without scripting.
for (const figure of document.querySelectorAll('.research [data-compare]')) {
  const controls = figure.querySelector('[data-picker]');
  const buttons = [...controls.querySelectorAll('button')];
  const sheets = [...figure.querySelectorAll('[data-sheet]')];
  if (!buttons.length || buttons.length !== sheets.length) continue;
  function show(n) {
    figure.dataset.step = n;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === n));
      sheets[i].hidden = n !== i;
    });
  }
  buttons.forEach((button,i) => {
    button.addEventListener('click', () => show(i));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 :
        (i + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length;
      buttons[target].focus();
      show(target);
    });
  });
  show(Number(figure.dataset.start || 0));
  controls.hidden = false;
}

// Resolve old bookmarks as well as direct links from the research index.
// Wait for the version picker to finish enhancing its native <details> first.
document.addEventListener('DOMContentLoaded', () => {
  const story = document.querySelector('.research');
  if (!story) return;
  function targetOf(hash) {
    let node;
    try { node = document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
    return node && story.contains(node) ? node : null;
  }
  function reveal(node) {
    if (!node) return;
    let changed = false;
    for (let detail = node.closest('details'); detail; detail = detail.parentElement.closest('details')) {
      if (!detail.open) {
        detail.open = true;
        changed = true;
      }
    }
    if (changed) node.scrollIntoView({block:'start'});
  }
  // A cold iframe gets its starting camera in the URL. A viewer that is
  // already awake can move straight there without rebuilding the house.
  const visit = story.querySelector('[data-visit]');
  const model = story.querySelector('#courtyard iframe');
  if (visit && model) visit.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const view = visit.closest('[data-compare]').querySelector('[data-sheet]:not([hidden])')?.dataset.view;
    if (!view) return;
    const target = model.contentDocument?.querySelector('[data-view="' + view + '"]');
    if (target) target.click();
    else {
      const url = new URL(model.src);
      url.searchParams.set('view', view);
      if (model.src !== url.href) model.src = url.href;
    }
  });
  const resume = document.createElement('button');
  resume.type = 'button';
  resume.className = 'return-link';
  resume.textContent = document.documentElement.lang === 'en' ? 'Back to where I was' : '回到刚才那句';
  resume.hidden = true;
  document.body.append(resume);
  let origin;
  const forget = () => { origin = null; resume.hidden = true; };
  const directory = story.querySelector('#guide');
  const inNotes = node => directory && (directory.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.pathname !== location.pathname || link.host !== location.host) return;
    const destination = targetOf(link.hash);
    if (destination) {
      const offset = link.getBoundingClientRect().top;
      if (story.contains(link) && !inNotes(link) && !link.closest('details') &&
          (destination.closest('details:not([open])') || Math.abs(destination.getBoundingClientRect().top-offset) > innerHeight * .65)) {
        origin = { link, offset, hash:location.hash };
        resume.hidden = false;
      } else if (!inNotes(destination)) forget();
      // Also handle a second click on the current fragment after a manual collapse.
      if (link.hash === location.hash) reveal(destination);
    } else forget();
  });
  function restore() {
    if (!origin) return;
    const { link, offset } = origin;
    forget();
    link.focus({preventScroll:true});
    window.scrollBy(0, link.getBoundingClientRect().top - Math.min(offset,innerHeight-60));
  }
  resume.addEventListener('click', () => {
    if (!origin) return;
    history.replaceState(history.state, '', location.pathname + location.search + origin.hash);
    restore();
  });
  window.addEventListener('hashchange', () => {
    if (origin && origin.hash === location.hash) {
      requestAnimationFrame(restore);
    } else {
      const node = targetOf(location.hash);
      if (!node) forget();
      reveal(node);
    }
  });
  window.addEventListener('scroll', () => {
    if (!origin) return;
    const y = origin.link.getBoundingClientRect().top;
    if (y >= 0 && y <= innerHeight-24) forget();
  }, {passive:true});
  reveal(targetOf(location.hash));
});
