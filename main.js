(() => {
  'use strict';

  const root = document.documentElement;

  /* Typesetting: Chrome, Safari and Firefox break Korean lines next to the middle dot even
     under word-break: keep-all, so a line could open on "·". Each dot is glued to the
     character before it; short dot-joined compounds, parentheticals, hyphenated names and
     "a → b" pairs are kept whole.
     The text is unchanged; only nowrap spans are added, and without JS the page still reads,
     just with looser breaks. */
  const SHORT = 14;
  const LINK_MAX = window.innerWidth >= 480 ? 24 : 16;
  const glue = (text) => {
    const span = document.createElement('span');
    span.className = 'nb';
    span.textContent = text;
    return span;
  };
  const keepTogether = (node) => {
    const text = node.nodeValue;
    const pattern = /((?:[^\s(]*\([^()]{1,16}\)[^\s·(]*·?|\S+ → \S+|(?<![\w.-])[A-Za-z0-9.+]+(?:-[A-Za-z0-9.+]+)+(?![\w-]))(?:\s·(?=\s|$))?)|(\S*[^\s·]·\S*(?:\s·(?=\s|$))?)|(\S)(\s+·)(?=\s|$)|^(\s*·)(?=\s|$)/g;
    const frag = document.createDocumentFragment();
    let last = 0;
    let changed = false;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[0] === '' || (match[1] && match[1].length > 18)) {
        pattern.lastIndex = match.index + 1;
        continue;
      }
      if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
      if (match[1]) {
        frag.appendChild(glue(match[1]));
        changed = true;
      } else if (match[2]) {
        if (match[2].replace(/\s·$/, '').length <= SHORT) {
          frag.appendChild(glue(match[2]));
        } else {
          match[2].split(/([^\s·]\s?·)/).forEach((part, i) => {
            if (part) frag.appendChild(i % 2 ? glue(part) : document.createTextNode(part));
          });
        }
        changed = true;
      } else if (match[3]) {
        frag.appendChild(glue(match[3] + match[4]));
        changed = true;
      } else {
        const prev = node.previousSibling;
        if (prev && prev.nodeType === 1 && prev.textContent.length <= LINK_MAX && !frag.childNodes.length) {
          const wrap = glue('');
          node.parentNode.insertBefore(wrap, prev);
          wrap.appendChild(prev);
          wrap.appendChild(document.createTextNode(match[5]));
          changed = true;
        } else {
          frag.appendChild(document.createTextNode(match[5]));
        }
      }
      last = pattern.lastIndex;
    }
    if (!changed) return;
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.replaceWith(frag);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (/[·(→-]/.test(n.nodeValue) && n.parentElement && !n.parentElement.closest('script, style, svg, .nowrap, .nb'))
      ? NodeFilter.FILTER_ACCEPT
      : NodeFilter.FILTER_REJECT
  });
  const dotted = [];
  while (walker.nextNode()) dotted.push(walker.currentNode);
  dotted.forEach(keepTogether);

  /* Theme toggle: the pre-paint script in <head> has already set data-theme. */
  const toggle = document.getElementById('theme-toggle');
  const syncThemeButton = (theme) => {
    if (!toggle) return;
    const isDark = theme === 'dark';
    toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    toggle.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
  };
  if (toggle) {
    syncThemeButton(root.dataset.theme === 'dark' ? 'dark' : 'light');
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      syncThemeButton(next);
      try {
        localStorage.setItem('theme', next);
      } catch (_) {}
    });
  }

  /* Project filter: progressive enhancement; without JS every project stays visible. */
  const filters = document.querySelector('.filters');
  if (filters) {
    const buttons = Array.from(filters.querySelectorAll('button[data-filter]'));
    const items = Array.from(document.querySelectorAll('#projects [data-cat]'));
    filters.hidden = false;
    filters.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-filter]');
      if (!btn) return;
      const target = btn.dataset.filter;
      buttons.forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      items.forEach((item) => {
        const cats = (item.dataset.cat || '').split(/\s+/);
        item.hidden = target !== 'all' && !cats.includes(target);
      });
    });
  }

  /* Navigation: mark the section currently being read. */
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  if (navLinks.length > 0 && 'IntersectionObserver' in window) {
    const pairs = navLinks
      .map((link) => {
        const el = document.getElementById(link.getAttribute('href').slice(1));
        return el ? { link, el } : null;
      })
      .filter(Boolean);
    /* Sections without a nav entry (title block, skills, contact) clear the mark. */
    const sections = Array.from(document.querySelectorAll('main section[id]'));

    if (pairs.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length === 0) return;
          const activeId = visible[0].target.id;
          pairs.forEach(({ link, el }) => {
            if (el.id === activeId) {
              link.setAttribute('aria-current', 'location');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        },
        { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
      );
      sections.forEach((el) => observer.observe(el));
    }
  }
})();
