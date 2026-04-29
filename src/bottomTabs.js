export function initBottomTabs() {
  const sheet = document.getElementById('sheet');
  const sheetTitle = document.getElementById('sheetTitle');
  const sheetClose = document.getElementById('sheetClose');
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.panel');
  let active = null;

  const titles = { persona: 'Persona', questions: 'Questions' };

  function open(name) {
    if (active === name) {
      close();
      return;
    }
    active = name;
    sheet.classList.add('open');
    sheetTitle.textContent = titles[name] || name;
    buttons.forEach(b => b.classList.toggle('active', b.dataset.panel === name));
    panels.forEach(p => p.classList.toggle('active', p.dataset.panel === name));
  }

  function close() {
    active = null;
    sheet.classList.remove('open');
    buttons.forEach(b => b.classList.remove('active'));
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', () => open(btn.dataset.panel));
  });
  sheetClose.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && active) close();
  });
}
