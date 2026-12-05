(() => {
  'use strict';

  const root = document.documentElement;
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reducedMotion = () => Boolean(motionQuery && motionQuery.matches);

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

  /* Running head: mark the section currently being read. */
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

  /* Reading progress: one hairline under the masthead. */
  const bar = document.querySelector('.progress i');
  if (bar) {
    let queued = false;
    const paint = () => {
      queued = false;
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(paint);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    paint();
  }

  /* Ledger rows: the band follows the pointer or keyboard focus. */
  document.querySelectorAll('[data-index]').forEach((index) => {
    let current = null;
    const activate = (row) => {
      if (row === current) return;
      if (current) current.classList.remove('is-active');
      current = row && index.contains(row) ? row : null;
      if (current) current.classList.add('is-active');
    };
    index.addEventListener('pointerover', (event) => activate(event.target.closest('.row')));
    index.addEventListener('pointerleave', () => activate(null));
    index.addEventListener('focusin', (event) => activate(event.target.closest('.row')));
    index.addEventListener('focusout', (event) => {
      if (!index.contains(event.relatedTarget)) activate(null);
    });
  });

  /* Fig. A: a schematic of the two research tracks on one shared ruler.
     Top: image tokens and the delimiter tokens whose hidden states are scaled.
     Bottom: action chunks from the policy server, held and clamped by the safety gate.
     No measured values are drawn. */
  const fig = document.getElementById('fig1');
  if (fig) figureA(fig);

  function figureA(figure) {
    const svg = figure.querySelector('.fig1-svg');
    const stage = svg && svg.parentElement;
    if (!svg || !stage) return;
    figure.hidden = false;

    const NS = 'http://www.w3.org/2000/svg';
    const out = figure.querySelector('output');
    const outVlm = out && out.querySelector('.o-vlm');
    const outRobot = out && out.querySelector('.o-robot');
    const labelVlm = stage.querySelector('[data-track="vlm"]');
    const labelRobot = stage.querySelector('[data-track="robot"]');
    const IMAGES = 5;
    const CHUNK = 8;
    const LIMIT = 0.72;

    const make = (name, attrs, parent) => {
      const node = document.createElementNS(NS, name);
      Object.keys(attrs).forEach((key) => node.setAttribute(key, attrs[key]));
      if (parent) parent.appendChild(node);
      return node;
    };
    const jitter = (i) => {
      const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
      return s - Math.floor(s);
    };
    const target = (u) =>
      0.58 * Math.sin(2 * Math.PI * 1.55 * u + 0.35) +
      0.34 * Math.sin(2 * Math.PI * 4.1 * u + 1.2) +
      0.12 * Math.sin(2 * Math.PI * 9.3 * u);

    let geo = null;
    let index = -1;

    function build() {
      const W = Math.round(svg.getBoundingClientRect().width);
      if (W < 120) return;
      const wide = W >= 860;
      const narrow = W < 560;
      const per = narrow ? 7 : 12;
      const N = IMAGES * per + (IMAGES - 1);
      const H = narrow ? 300 : 316;
      const gutter = wide ? 128 : 0;
      const head = wide ? 0 : 26;
      const x0 = gutter + 8;
      const x1 = W - 8;
      const sw = (x1 - x0) / (N - 1);
      const X = (i) => x0 + i * sw;
      const R = Math.round(H * 0.5);

      const tokY = R - 30;
      const baseY = tokY - 16;
      const topY = 10 + head;
      const lowB = R + 18 + head;
      const highB = H - 34;
      const midB = Math.round((lowB + highB) / 2);
      const amp = Math.min(54, (highB - lowB) / 2);
      const brY = H - 12;

      const oldN = geo ? geo.N : N;
      const isDelim = (i) => (i + 1) % (per + 1) === 0;
      const delims = [];
      for (let i = 0; i < N; i += 1) if (isDelim(i)) delims.push(i);

      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('width', String(W));
      svg.setAttribute('height', String(H));
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      /* shared highlight band: yellow over VLM, green across the ruler, cyan over the robot track */
      const bw = Math.max(12, sw * 0.9);
      const bandVlm = make('rect', { class: 'band-vlm', y: 0, width: bw, height: R - 5 }, svg);
      const bandVla = make('rect', { class: 'band-vla', y: R - 5, width: bw, height: 10 }, svg);
      const bandRobot = make('rect', { class: 'band-robot', y: R + 5, width: bw, height: H - R - 5 }, svg);

      let ticks = '';
      for (let i = 0; i < N; i += 1) ticks += 'M' + X(i).toFixed(2) + ' ' + (R - 4) + 'V' + (R + 4);
      make('path', { class: 'f-ink', d: ticks }, svg);

      /* top track: hidden-state response, before (dotted) and after (ink) delimiter scaling */
      const sigma = Math.max(sw * 0.7, 2.2);
      const level = (x, gain) => {
        const t = (x - x0) / sw;
        const i0 = Math.max(0, Math.min(N - 1, Math.floor(t)));
        const i1 = Math.min(N - 1, i0 + 1);
        const f = Math.min(1, Math.max(0, t - i0));
        const a = 0.12 + 0.07 * jitter(i0);
        const b = 0.12 + 0.07 * jitter(i1);
        let v = a + (b - a) * (f * f * (3 - 2 * f));
        delims.forEach((d) => {
          const dx = (x - X(d)) / sigma;
          v += gain * Math.exp(-dx * dx);
        });
        return v;
      };
      const yOf = (v) => baseY - Math.min(1, v) * (baseY - topY);
      let after = '';
      for (let x = x0; x <= x1 + 0.01; x += 1.5) {
        after += (after ? 'L' : 'M') + x.toFixed(1) + ' ' + yOf(level(x, 0.8)).toFixed(2);
      }
      let before = '';
      delims.forEach((d) => {
        const from = Math.max(x0, X(d) - sigma * 2.6);
        const to = Math.min(x1, X(d) + sigma * 2.6);
        for (let x = from, first = true; x <= to + 0.01; x += 1, first = false) {
          before += (first ? 'M' : 'L') + x.toFixed(1) + ' ' + yOf(level(x, 0.16)).toFixed(2);
        }
      });
      make('path', { class: 'f-dash', d: before }, svg);
      make('path', { class: 'f-ink', d: after }, svg);

      const side = Math.max(3, Math.min(9, sw * 0.62));
      const diamond = Math.max(3.5, Math.min(7, sw * 0.6));
      for (let i = 0; i < N; i += 1) {
        const cx = X(i);
        if (isDelim(i)) {
          make('path', {
            class: 'f-delim',
            d: 'M' + cx.toFixed(2) + ' ' + (tokY - diamond) + 'L' + (cx + diamond).toFixed(2) + ' ' + tokY +
              'L' + cx.toFixed(2) + ' ' + (tokY + diamond) + 'L' + (cx - diamond).toFixed(2) + ' ' + tokY + 'Z'
          }, svg);
        } else {
          make('rect', {
            class: 'f-tok',
            x: (cx - side / 2).toFixed(2),
            y: (tokY - side / 2).toFixed(2),
            width: side.toFixed(2),
            height: side.toFixed(2)
          }, svg);
        }
      }

      /* bottom track: target (dotted), safety limits (dashed), executed hold-and-clamp steps (ink) */
      const tv = (i) => target(i / (N - 1));
      let goal = '';
      for (let x = x0; x <= x1 + 0.01; x += 1.5) {
        goal += (goal ? 'L' : 'M') + x.toFixed(1) + ' ' + (midB - target((x - x0) / (x1 - x0)) * amp).toFixed(2);
      }
      make('path', { class: 'f-dash', d: goal }, svg);
      const yHi = (midB - LIMIT * amp).toFixed(2);
      const yLo = (midB + LIMIT * amp).toFixed(2);
      make('path', { class: 'f-limit', d: 'M' + x0 + ' ' + yHi + 'H' + x1 + 'M' + x0 + ' ' + yLo + 'H' + x1 }, svg);
      const exec = [];
      for (let i = 0; i < N; i += 1) exec.push(Math.max(-LIMIT, Math.min(LIMIT, tv(i))));
      let steps = 'M' + X(0).toFixed(2) + ' ' + (midB - exec[0] * amp).toFixed(2);
      for (let i = 1; i < N; i += 1) steps += 'H' + X(i).toFixed(2) + 'V' + (midB - exec[i] * amp).toFixed(2);
      steps += 'H' + x1;
      make('path', { class: 'f-ink', d: steps }, svg);

      let brackets = '';
      for (let c = 0; c * CHUNK < N; c += 1) {
        const a = X(c * CHUNK) + 1;
        const b = X(Math.min(N - 1, (c + 1) * CHUNK)) - 1;
        brackets += 'M' + a.toFixed(2) + ' ' + (brY - 5) + 'V' + brY + 'H' + b.toFixed(2) + 'V' + (brY - 5);
      }
      make('path', { class: 'f-ink', d: brackets }, svg);

      const note = (x, y, copy, anchor) => {
        const t = make('text', { x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': anchor || 'start' }, svg);
        t.textContent = copy;
      };
      note(x1, Number(yHi) - 7, '안전 한계', 'end');
      if (!narrow) {
        note(X(delims[0]) + diamond + 8, topY + 12, 'DELIM ×λ');
        note(X((per - 1) / 2), yOf(0.2) - 10, 'IMG', 'middle');
        note(X(0), brY - 9, 'action chunk');
      }

      const nowVlm = make('circle', { class: 'f-now f-now-vlm', r: 4.5 }, svg);
      const nowRobot = make('circle', { class: 'f-now f-now-robot', r: 4.5 }, svg);

      geo = { N, X, bw, level, yOf, exec, midB, amp, tv, isDelim, bandVlm, bandVla, bandRobot, nowVlm, nowRobot, sw, W };

      const cs = window.getComputedStyle(stage);
      const padTop = parseFloat(cs.paddingTop) || 0;
      if (labelVlm) labelVlm.style.top = (padTop + (wide ? (topY + baseY) / 2 + 12 : 12)) + 'px';
      if (labelRobot) labelRobot.style.top = (padTop + (wide ? midB : R + 18)) + 'px';

      svg.setAttribute('aria-valuemin', '1');
      svg.setAttribute('aria-valuemax', String(N));
      const start = index < 0 ? delims[1] : Math.round((index / Math.max(1, oldN - 1)) * (N - 1));
      show(start);
    }

    function show(i) {
      if (!geo) return;
      index = Math.max(0, Math.min(geo.N - 1, i));
      const x = geo.X(index);
      const bx = (x - geo.bw / 2).toFixed(2);
      geo.bandVlm.setAttribute('x', bx);
      geo.bandVla.setAttribute('x', bx);
      geo.bandRobot.setAttribute('x', bx);
      geo.nowVlm.setAttribute('cx', x.toFixed(2));
      geo.nowVlm.setAttribute('cy', geo.yOf(geo.level(x, 0.8)).toFixed(2));
      geo.nowRobot.setAttribute('cx', x.toFixed(2));
      geo.nowRobot.setAttribute('cy', (geo.midB - geo.exec[index] * geo.amp).toFixed(2));

      const phase = index % CHUNK;
      const vlm = geo.isDelim(index) ? '구분자 토큰 · 은닉 상태 ×λ' : '이미지 토큰';
      let robot = '실기 실행';
      if (Math.abs(geo.tv(index)) > LIMIT) robot = '안전 게이트 · clamp';
      else if (phase === 0) robot = 'action chunk → Action Queue';
      else if (phase === CHUNK / 2) robot = '관측 → Policy Server';
      if (outVlm) outVlm.textContent = 'VLM · ' + vlm;
      if (outRobot) outRobot.textContent = 'Robot · ' + robot;
      svg.setAttribute('aria-valuenow', String(index + 1));
      svg.setAttribute('aria-valuetext', 'VLM ' + vlm + ', Robot ' + robot);
    }

    /* scrubbing: pointer, touch drag, keyboard */
    let held = false;
    let focused = false;
    let visible = true;
    const fromEvent = (event) => {
      const r = svg.getBoundingClientRect();
      const x = (event.clientX - r.left) * (geo.W / r.width);
      return Math.round((x - geo.X(0)) / geo.sw);
    };
    svg.addEventListener('pointerenter', (event) => {
      held = true;
      if (geo) show(fromEvent(event));
    });
    svg.addEventListener('pointermove', (event) => {
      if (geo) show(fromEvent(event));
    });
    svg.addEventListener('pointerdown', (event) => {
      held = true;
      if (geo) show(fromEvent(event));
    });
    const release = () => {
      held = false;
      schedule();
    };
    svg.addEventListener('pointerleave', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('focus', () => {
      focused = true;
    });
    svg.addEventListener('blur', () => {
      focused = false;
      schedule();
    });
    svg.addEventListener('keydown', (event) => {
      if (!geo) return;
      const moves = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: CHUNK, PageDown: -CHUNK };
      let next = null;
      if (event.key in moves) next = index + moves[event.key];
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = geo.N - 1;
      if (next === null) return;
      event.preventDefault();
      show(next);
    });

    /* gentle advance while nobody is reading the figure by hand */
    let raf = 0;
    let last = 0;
    let wait = 900;
    const running = () => geo && visible && !held && !focused && !document.hidden && !reducedMotion();
    const tick = (ts) => {
      raf = 0;
      if (!running()) {
        last = 0;
        return;
      }
      if (!last) last = ts;
      if (ts - last >= wait) {
        last = ts;
        if (index >= geo.N - 1) {
          show(0);
          wait = 900;
        } else {
          show(index + 1);
          wait = index >= geo.N - 1 ? 1600 : geo.isDelim(index) ? 760 : 150;
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    function schedule() {
      if (running()) {
        if (!raf) raf = window.requestAnimationFrame(tick);
      } else if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        schedule();
      }).observe(stage);
    }
    document.addEventListener('visibilitychange', schedule);
    if (motionQuery && motionQuery.addEventListener) motionQuery.addEventListener('change', schedule);

    let lastWidth = 0;
    const rebuild = () => {
      const w = Math.round(svg.getBoundingClientRect().width);
      if (!w || w === lastWidth) return;
      lastWidth = w;
      build();
      schedule();
    };
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(stage);
    else window.addEventListener('resize', rebuild);
    rebuild();
  }

  /* Reveal: armed only after the reader's first scroll or key press, so nothing is
     hidden on load, for crawlers, or with reduced motion. */
  const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
  if (reveals.length > 0 && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove('pre');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    let armed = false;
    const arm = () => {
      if (armed || reducedMotion()) return;
      armed = true;
      reveals.forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.96) {
          el.classList.add('pre');
          io.observe(el);
        }
      });
    };
    ['wheel', 'touchstart', 'keydown'].forEach((type) => {
      window.addEventListener(type, arm, { passive: true, once: true });
    });
  }
})();
