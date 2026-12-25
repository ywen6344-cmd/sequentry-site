/* 序引延航 · 站点导航、研究检索、联系邮件草稿与专题筛选 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const menu = $('.sh-menu'), nav = $('#sh-nav'), toggle = $('#sh-toggle'), research = $('#sh-research');
  const mobile = matchMedia('(max-width: 900px)');
  function openResearch(show) {
    if (!research || !toggle) return;
    research.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
  }
  function openMenu(show) {
    if (!menu || !nav) return;
    menu.setAttribute('aria-expanded', String(show));
    menu.textContent = show ? '收起' : '菜单';
    nav.classList.toggle('sh-open', show);
    openResearch(show && mobile.matches);
  }
  if (menu) menu.addEventListener('click', () => openMenu(!nav.classList.contains('sh-open')));
  if (toggle) toggle.addEventListener('click', () => openResearch(research.hidden));
  mobile.addEventListener('change', () => openMenu(false));
  document.addEventListener('click', e => {
    if (!e.target.closest('.sh') || e.target.closest('.sh a')) openMenu(false);
    else if (!e.target.closest('.sh-more,.sh-menu')) openResearch(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.sh')) openMenu(false);
    else if (!e.target.closest('.sh-more,.sh-menu') && !mobile.matches) openResearch(false);
  });
  if (nav) {
    for (const a of nav.querySelectorAll('a[href^="/"]')) {
      if (a.pathname !== '/' && location.pathname.startsWith(a.pathname)) {
        a.setAttribute('aria-current', 'page');
        if (a.closest('.sh-more') && toggle) toggle.classList.add('sh-active');
      }
    }
  }
  function show(dialog) {
    if (!dialog) return;
    openMenu(false);
    const previous = $('dialog[open]');
    if (previous) previous.close();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  all('dialog.sq-dialog').forEach(d => {
    const closeBtn = d.querySelector('[data-close]');
    if (closeBtn) closeBtn.addEventListener('click', () => d.close());
    d.addEventListener('click', e => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
  });

  const search = $('#sq-search'), results = $('#sq-results');
  let loaded = false;
  function searchSite() {
    show(search);
    const focusSearch = () => results?.querySelector('input')?.focus();
    if (loaded) { focusSearch(); return; }
    loaded = true;
    results.textContent = '正在加载站内索引…';
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = '/pagefind/pagefind-ui.css'; document.head.append(css);
    const js = document.createElement('script');
    js.src = '/pagefind/pagefind-ui.js';
    js.onerror = () => { results.textContent = '搜索暂时无法加载，请使用下方的栏目入口。'; loaded = false; };
    js.onload = () => {
      results.textContent = '';
      new PagefindUI({
        element: '#sq-results',
        showImages: false,
        showSubResults: false,
        pageSize: 6,
        translations: {
          placeholder: '搜索研究、拆解与内容',
          zero_results: '没有找到与「[SEARCH_TERM]」相关的内容'
        }
      });
      requestAnimationFrame(focusSearch);
    };
    document.head.append(js);
  }
  all('[data-dialog]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.dialog === 'sq-search') searchSite();
    else show(document.getElementById(b.dataset.dialog));
  }));
  document.addEventListener('keydown', e => {
    if ($('dialog[open]')) return;
    if (e.key === 'Escape') {
      if (nav?.classList.contains('sh-open')) { openMenu(false); menu?.focus(); }
      else if (research && !research.hidden) { openResearch(false); toggle?.focus(); }
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !$('#q') && !e.target.closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault();
      searchSite();
    }
  });

  const form = $('#sq-intake'), dialog = $('#sq-consult'), draft = $('#sq-draft');
  const address = 'yanhang@sequentry.com';
  const topics = {
    talk: ['欢迎写一封短消息。', '如果你对我们的研究观点、品牌系统思考感兴趣，或有具体问题想找人交流，留几句话即可。', '例如，读了某篇研究后的思考，或你正在面对的跨境与品牌问题。'],
    twinlit: ['了解 Twinlit 数字呈现。', 'Twinlit 专注产品与品牌数字孪生建档、货架视觉与独立站线上呈现。欢迎留下你的品类或想交流的问题。', '例如，想了解 Twinlit 现阶段的进展，或分享一款正在推进的产品。'],
    atlas: ['关于序引海图与市场数据。', '如果你对海图每日信号、独立站样本或相关数据观察有反馈与建议，欢迎写信告诉我们。', '例如，你关注的海外市场、细分品类或希望看到的公开数据维度。'],
    other: ['欢迎联系我们。', '无论是什么话题，留下简短说明，我们看到后会通过邮件回复。', '写下你想交流的内容。']
  };
  let origin = '';
  if (form && dialog && draft) {
    const f = form.elements;
    function renderTopic() {
      const [title, note, ph] = topics[f.need.value] || topics.talk;
      $('#sq-consult-title').textContent = title;
      $('#sq-consult-note').textContent = note;
      f.product.placeholder = ph;
    }
    function write() {
      form.hidden = false;
      draft.hidden = true;
      dialog.scrollTop = 0;
    }
    function openContact(trigger) {
      const val = trigger?.dataset.inquiry;
      f.need.value = (val && topics[val]) ? val : 'talk';
      origin = trigger?.dataset.from || '';
      renderTopic();
      write();
      show(dialog);
    }
    all('[data-inquiry]').forEach(a => a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openContact(a);
    }));
    f.need.addEventListener('change', renderTopic);
    f.product.addEventListener('input', () => f.product.setCustomValidity(''));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!f.product.value.trim()) {
        f.product.setCustomValidity('请简单写下你想聊的内容。');
        f.product.reportValidity();
        return;
      }
      const label = f.need.selectedOptions[0].textContent;
      const text = [
        '你好，想和你交流：' + label + '。',
        origin ? '来源页面　《' + origin + '》' : '',
        '具体内容　' + f.product.value.trim(),
        f.reply.value.trim() ? '联系方式　' + f.reply.value.trim() : ''
      ].filter(Boolean).join('\n');
      const title = '【序引延航】' + label;
      $('#sq-mail').textContent = '收件人　' + address + '\n主题　' + title + '\n\n' + text;
      $('#sq-send').href = 'mailto:' + address + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
      $('#sq-status').textContent = '邮件尚未发送。请打开邮件应用确认发送，或复制内容直接寄给 ' + address + '。';
      form.hidden = true;
      draft.hidden = false;
      dialog.scrollTop = 0;
      $('#sq-send').focus();
    });
    $('#sq-edit').onclick = () => { write(); f.product.focus(); };
    $('#sq-copy').onclick = async () => {
      const mail = $('#sq-mail');
      try {
        await navigator.clipboard.writeText(mail.textContent);
        $('#sq-status').textContent = '已复制。请粘贴到自己的邮件应用中发送。';
      } catch {
        const r = document.createRange();
        r.selectNodeContents(mail);
        const s = getSelection();
        s.removeAllRanges();
        s.addRange(r);
        $('#sq-status').textContent = '已选中邮件内容，请使用系统复制命令。';
      }
    };
    $('#sq-send').addEventListener('click', () => {
      $('#sq-status').textContent = '请在邮件应用里确认发送。没有弹出窗口时，可复制内容直接寄给 ' + address + '。';
    });
    function followAnchor() {
      if (location.hash === '#contact' && !dialog.open) openContact();
    }
    window.addEventListener('hashchange', followAnchor);
  }

  const groups = all('.sq-filter');
  if (groups.length) {
    const items = all('.sq-signal');
    function filter() {
      const keys = groups.map(g => [g.dataset.key, g.querySelector('[aria-pressed="true"]').dataset.value]);
      let count = 0;
      items.forEach(item => {
        item.hidden = keys.some(([k, v]) => v && item.dataset[k] !== v);
        if (!item.hidden) count++;
      });
      $('#sq-count').textContent = count ? '共 ' + count + ' 条专题' : '当前条件没有专题，请换一个地区或分类。';
      $('#sq-reset').hidden = keys.every(([, v]) => !v);
    }
    function select(group, b) {
      group.querySelectorAll('button').forEach(a => a.setAttribute('aria-pressed', String(a === b)));
    }
    groups.forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { select(g, b); filter(); }));
    $('#sq-reset').onclick = () => {
      groups.forEach(g => select(g, g.querySelector('button')));
      filter();
      groups[0].querySelector('button').focus();
    };
    filter();
  }

  /* Brand v4.0 生态列 55ms 阶梯渐入（监听 .doors 容器统一触发，避免窄屏单卡滞留；遵循 prefers-reduced-motion） */
  const doorsWrap = $('.doors');
  if (doorsWrap && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    document.body.classList.add('sq-motion-ready');
    const revealDoors = () => doorsWrap.classList.add('is-in');
    const r = doorsWrap.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.96 || location.hash.startsWith('#eco')) {
      revealDoors();
    } else {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          revealDoors();
          io.disconnect();
        }
      }, { threshold: 0.02 });
      io.observe(doorsWrap);
      window.addEventListener('hashchange', revealDoors, { once: true });
    }
  }
})();
