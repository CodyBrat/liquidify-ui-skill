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

// ── docs pages ──

const flash = (el, text, done = 'Copied') => {
  const before = el.textContent;
  el.textContent = text ?? done;
  el.dataset.done = '';
  setTimeout(() => {
    el.textContent = before;
    delete el.dataset.done;
  }, 1600);
};

// Copy buttons on code blocks.
for (const button of document.querySelectorAll('.code__copy')) {
  button.addEventListener('click', async () => {
    const code = button.parentElement.querySelector('code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      flash(button);
    } catch {
      flash(button, 'Select and copy');
    }
  });
}

// Colour swatches copy their hex.
for (const swatch of document.querySelectorAll('.swatch')) {
  swatch.addEventListener('click', async () => {
    const label = swatch.querySelector('code');
    try {
      await navigator.clipboard.writeText(swatch.dataset.copy);
      const before = label.textContent;
      label.textContent = 'Copied';
      swatch.dataset.done = '';
      setTimeout(() => {
        label.textContent = before;
        delete swatch.dataset.done;
      }, 1200);
    } catch {}
  });
}

// "Copy page as Markdown" / "Copy SKILL.md": fetch the raw file and copy it.
for (const button of document.querySelectorAll('[data-copy-url]')) {
  button.addEventListener('click', async () => {
    const text = fetch(button.dataset.copyUrl).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.text();
    });
    try {
      // Safari only allows a clipboard write that starts inside the click, so hand it the
      // pending text as a promise; other browsers fall back to writeText once it arrives.
      if (typeof ClipboardItem === 'function') {
        await navigator.clipboard
          .write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })])
          .catch(async () => navigator.clipboard.writeText(await text));
      } else {
        await navigator.clipboard.writeText(await text);
      }
      flash(button);
    } catch {
      flash(button, 'Open "View raw"');
    }
  });
}

// Pitfalls: filter table rows as you type.
const filter = document.getElementById('filter');
if (filter) {
  const rows = [...document.querySelectorAll('.prose tbody tr')];
  const count = document.querySelector('.search__count');
  const apply = () => {
    const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const row of rows) {
      const text = row.textContent.toLowerCase();
      const match = words.every((w) => text.includes(w));
      row.hidden = !match;
      if (match) shown++;
    }
    count.textContent = words.length ? `${shown} of ${rows.length} pitfalls` : '';
  };
  filter.addEventListener('input', apply);
}
