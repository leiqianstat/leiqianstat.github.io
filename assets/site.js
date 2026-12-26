const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

// For local previews, file: URLs may have separate or disabled storage.
const theme = $('#theme');
function syncTheme() {
  theme.setAttribute('aria-pressed', getComputedStyle(document.documentElement).colorScheme === 'dark');
}
syncTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
theme.onclick = () => {
  const next = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch {}
  syncTheme();
};

const nav = $('#nav');
const current = $('a[aria-current]', nav);
if (current) {
  // Move the existing underline, not the link or its current-page state.
  let hovered;
  function alignUnderline() {
    const target = hovered || $('a:focus-visible', nav) || current;
    current.style.setProperty('--underline-x', (target.offsetLeft - current.offsetLeft) + 'px');
    current.style.setProperty('--underline-width', target === current ? '100%' : target.offsetWidth + 'px');
  }
  for (const link of all('a', nav)) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = link;
      alignUnderline();
    });
  }
  nav.addEventListener('pointerleave', () => { hovered = null; alignUnderline(); });
  nav.addEventListener('focusin', () => { hovered = null; alignUnderline(); });
  nav.addEventListener('focusout', alignUnderline);
  new ResizeObserver(alignUnderline).observe(nav);
}

const toggle = $('#toggle');
function menu(open) {
  toggle.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
}
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!event.target.closest('#toggle')) menu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.head-inner')) menu(false);
});

function matches(input, text) {
  const lower = text.toLowerCase();
  return input.value.trim().toLowerCase().split(/\s+/).every(word => lower.includes(word));
}

const dialog = $('#search-dialog');
const query = $('#query');
const results = all('.results a');
query.oninput = () => {
  for (const item of results) item.hidden = !matches(query, item.textContent + ' ' + (item.dataset.keywords || ''));
  $('.results p').hidden = results.some(item => !item.hidden);
};
query.onkeydown = event => {
  const first = results.find(item => !item.hidden);
  if (event.key === 'Enter') first?.click();
  if (event.key === 'ArrowDown') first?.focus();
};
$('#find').onclick = () => {
  menu(false);
  query.value = '';
  query.oninput();
  dialog.showModal();
  query.focus();
};
dialog.onclick = event => {
  if (event.target === dialog || event.target.closest('button, a')) dialog.close();
};
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (dialog.open) dialog.close();
    else $('#find').click();
  }
  if (event.key === 'Escape' && $('#nav').classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});

const filter = $('#filter');
if (filter) {
  const list = $('#paper-list');
  const papers = all('.paper', list); // Keep the original, newest-first order.
  const groupButtons = all('.grouping button');
  function groupBy(key) {
    const groups = new Map();
    for (const paper of papers) {
      const label = paper.dataset[key];
      if (!groups.has(label)) {
        const section = document.createElement('section');
        section.className = 'paper-group';
        const heading = document.createElement('h2');
        heading.textContent = label;
        section.append(heading);
        groups.set(label, section);
      }
      // Move the existing article so its abstract, citation and permalink survive.
      groups.get(label).append(paper);
    }
    list.replaceChildren(...groups.values());
    for (const button of groupButtons) button.setAttribute('aria-pressed', button.dataset.group === key);
    filter.oninput();
  }

  filter.oninput = () => {
    for (const p of papers) {
      const fields = all('h3, .authors, .venue', p).map(el => el.textContent);
      p.hidden = !matches(filter, [...fields, p.dataset.venue, p.dataset.topic].join(' '));
    }
    for (const group of list.children) group.hidden = !$('.paper:not([hidden])', group);
    $('#no-papers').hidden = papers.some(p => !p.hidden);
  };
  for (const button of groupButtons) {
    button.onclick = () => groupBy(button.dataset.group);
  }
  window.addEventListener('hashchange', () => {
    filter.value = '';
    filter.oninput();
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
}

for (const button of all('.resources button')) {
  button.onclick = () => {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    for (const other of all('button', button.parentElement)) {
      const open = other === button && !expanded;
      other.setAttribute('aria-expanded', open);
      document.getElementById(other.getAttribute('aria-controls')).hidden = !open;
    }
  };
}

for (const copy of all('.copy')) {
  copy.onclick = async () => {
    const text = copy.nextElementSibling;
    const label = $('span', copy);
    try {
      await navigator.clipboard.writeText(text.textContent);
      label.textContent = 'Copied!';
    } catch {
      window.getSelection().selectAllChildren(text);
      label.textContent = 'Selected — press Ctrl/Cmd+C';
    }
    setTimeout(() => { label.textContent = 'Copy BibTeX'; }, 2500);
  };
}
