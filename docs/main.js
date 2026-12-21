// /liquidify launch site: copy-to-clipboard and the install tabs. No framework.

for (const box of document.querySelectorAll('[data-copy]')) {
  const button = box.querySelector('.cmd__copy');
  if (!button) continue;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(box.dataset.copy);
      button.textContent = 'Copied';
      button.dataset.done = '';
    } catch {
      button.textContent = 'Select and copy';
    }
    setTimeout(() => {
      button.textContent = 'Copy';
      delete button.dataset.done;
    }, 1800);
  });
}

const tabs = [...document.querySelectorAll('[role="tab"]')];
const select = (tab) => {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  }
  tab.focus();
};
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => select(tab));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) {
      e.preventDefault();
      select(tabs[(i + step + tabs.length) % tabs.length]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      select(tabs[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      select(tabs[tabs.length - 1]);
    }
  });
});
