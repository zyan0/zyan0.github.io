// Keep each facsimile a real link, including in feed readers.
(() => {
  const english = document.documentElement.lang === 'en';
  const story = document.querySelector('.research');
  if (!story) return;
  const choices = [...story.querySelectorAll('#ledger [data-picker] button')];
  choices.forEach((button, i) => {
    button.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey ||
          !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const narrow = choices[3].offsetTop !== choices[0].offsetTop;
      const step = (narrow ? 3 : 1) * (event.key === 'ArrowDown' ? 1 : -1);
      const next = choices[(i + step + choices.length) % choices.length];
      event.preventDefault();
      next.focus();
      next.click();
    });
  });
  if (!window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'watch-viewer';
  dialog.setAttribute('aria-labelledby', 'scan-title');
  dialog.innerHTML = '<form method="dialog"><b id="scan-title"></b>' +
    '<button type="button" aria-pressed="false">' + (english ? 'Zoom in' : '放大') + '</button><button>' + (english ? 'Close' : '关闭') + '</button></form>' +
    '<div tabindex="0"><img alt=""></div>';
  document.body.append(dialog);
  const title = dialog.querySelector('b');
  const zoom = dialog.querySelector('button');
  const frame = dialog.querySelector('div');
  const scan = dialog.querySelector('img');
  function size(large) {
    frame.classList.toggle('large', large);
    zoom.setAttribute('aria-pressed', String(large));
    zoom.textContent = english ? (large ? 'Fit page' : 'Zoom in') : (large ? '全图' : '放大');
    // Start a full-size page at the passage selected in the figure.
    const x = Number(frame.dataset.x) / scan.naturalWidth || .5;
    const y = Number(frame.dataset.y) / scan.naturalHeight || 0;
    frame.scrollLeft = scan.offsetWidth * x - frame.clientWidth / 2;
    frame.scrollTop = scan.offsetHeight * y - frame.clientHeight / 2;
  }
  function toggle() {
    size(!frame.classList.contains('large'));
  }
  zoom.addEventListener('click', toggle);
  scan.addEventListener('click', toggle);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  for (const link of story.querySelectorAll('[data-watch-scan]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      title.textContent = link.getAttribute('aria-label').replace(/^查看/, '');
      const box = link.querySelector('rect');
      const image = link.querySelector('svg image');
      const x = box && image ? box.x.baseVal.value + box.width.baseVal.value / 2 : 0;
      const y = box && image ? box.y.baseVal.value + box.height.baseVal.value / 2 : 0;
      frame.dataset.x = x;
      frame.dataset.y = y;
      scan.alt = title.textContent;
      scan.onload = () => size(false);
      scan.onerror = () => { dialog.close(); location.assign(link.href); };
      scan.src = link.href;
      dialog.showModal();
      size(false);
    });
  }
})();
