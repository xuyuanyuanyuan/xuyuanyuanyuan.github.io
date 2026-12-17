(() => {
  'use strict';
  const root = document.documentElement;
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const offline = root.dataset.offline === '1';
  const local = location.protocol === 'file:';
  const entries = JSON.parse(one('#entries').textContent);
  const nav = one('#navigation');
  const menu = one('#menu');
  const modal = one('#lookup');
  const query = one('#query');
  const results = one('.results');
  const filter = one('#filter');
  const theme = one('#theme');
  const projects = all('.project');
  const termMatch = (words, text) => words.trim().toLowerCase().split(/\s+/).every(w => text.toLowerCase().includes(w));
  const localPath = (path) => local && !offline && /^(\.\.?\/)/.test(path) ? path.replace(/\/(?=#|$)/,'/index.html') : path;
  if (local && !offline) {
    all('a[href]').forEach(a => a.setAttribute('href', localPath(a.getAttribute('href'))));
  }
  if (offline) {
    const raw = atob(one('#pdfdata').textContent.trim());
    const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
    all('a[href="#pdf"]').forEach(a => { a.href = url; });
  }
  function setTheme() {
    const dark = root.dataset.theme === 'dark';
    const prompt = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label',prompt);
    theme.title = prompt;
    one('meta[name="theme-color"]').content = dark ? '#19191b' : '#ffffff';
  }
  setTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('zl-mode',root.dataset.theme); } catch(e) {}
    setTheme();
  });
  function navState(open) {
    menu.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('open',open);
  }
  menu.addEventListener('click', () => navState(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) navState(false); });
  document.addEventListener('focusin', e => { if (!e.target.closest('header')) navState(false); });
  function populate() {
    const matching = entries.filter(row => termMatch(query.value,[row.title,row.group,row.text].join(' ')));
    results.replaceChildren();
    if (!matching.length) {
      const msg = document.createElement('p');
      msg.textContent = 'No results. Try “finance”, “travel”, or “vision”.';
      results.append(msg);
    }
    for (const row of matching) {
      const a = document.createElement('a');
      a.href = localPath(row.href);
      const group = document.createElement('small');
      group.textContent = row.group;
      a.textContent = row.title;
      a.append(group);
      results.append(a);
    }
  }
  function search() {
    navState(false);
    query.value = '';
    populate();
    modal.showModal();
    modal.scrollTop = 0;
    query.focus();
  }
  one('#open').addEventListener('click',search);
  query.addEventListener('input',populate);
  modal.addEventListener('click', e => {
    if (e.target.closest('a')) modal.close();
    else if (e.target === modal) {
      const b = modal.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      if (modal.open) modal.close(); else search();
    } else if (e.key === 'Escape' && nav.classList.contains('open')) {
      navState(false);
      menu.focus();
    } else if (modal.open) {
      const links = all('.results a');
      if (e.key === 'Enter' && e.target === query) {
        e.preventDefault();
        if (links[0]) links[0].click();
      }
      if (['ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const next = links.indexOf(document.activeElement) + (e.key === 'ArrowUp' ? -1 : 1);
        (links[next] || query).focus();
      }
    }
  });
  function filterList() {
    projects.forEach(p => p.hidden = !termMatch(filter.value, p.textContent));
    const any = projects.some(p => !p.hidden);
    one('.project-list').hidden = !any;
    one('#empty').hidden = any;
  }
  if (filter) {
    filter.addEventListener('input',filterList);
    one('#reset').addEventListener('click', () => { filter.value = ''; filterList(); filter.focus(); });
  }
  function progress() {
    const extent = root.scrollHeight - innerHeight;
    one('#reading').style.transform = 'scaleX(' + (extent > 1 ? Math.min(1,scrollY / extent) : 0) + ')';
  }
  function navigate() {
    const target = document.getElementById(location.hash.slice(1));
    if (offline) {
      const page = target?.closest('main') || one('#about');
      const pageId = page.id;
      root.dataset.page = pageId;
      document.title = pageId === 'about' ? 'Zeyang Liu' : page.dataset.title + ' | Zeyang Liu';
      all('main').forEach(m => m.hidden = m !== page);
      all('nav a').forEach(a => {
        if (a.dataset.nav === pageId) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      });
      one('.top').href = one('.skip').href = '#' + pageId;
      page.focus({preventScroll:true});
    }
    if (target?.matches('.project')) {
      if (filter && filter.value) { filter.value = ''; filterList(); }
      target.querySelector('details').open = true;
    }
    if (target?.matches('main') || (offline && !target)) window.scrollTo(0,0);
    else if (target) target.scrollIntoView({block:'start'});
    progress();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a && a.hash && a.href === location.href) {
      e.preventDefault();
      navigate();
    }
  });
  window.addEventListener('hashchange',navigate);
  window.addEventListener('scroll',progress,{passive:true});
  window.addEventListener('resize',progress);
  window.addEventListener('load',progress);
  navigate();
})();
