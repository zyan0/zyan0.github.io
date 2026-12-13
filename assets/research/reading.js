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
