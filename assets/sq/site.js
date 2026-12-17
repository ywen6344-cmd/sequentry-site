/* 序引延航 · 站点导航、研究检索、邮件草稿和专题筛选 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const menu = $('.sh-menu'), nav = $('#sh-nav'), toggle = $('#sh-toggle'), research = $('#sh-research');
  const mobile = matchMedia('(max-width: 900px)');
  function openResearch(show) {
    research.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
  }
  function openMenu(show) {
    menu.setAttribute('aria-expanded', String(show));
    menu.textContent = show ? '收起' : '菜单';
    nav.classList.toggle('sh-open',show);
    openResearch(show && mobile.matches);
  }
  menu.addEventListener('click', () => openMenu(!nav.classList.contains('sh-open')));
  toggle.addEventListener('click', () => openResearch(research.hidden));
  mobile.addEventListener('change',()=>openMenu(false));
  document.addEventListener('click', e => {
    if (!e.target.closest('.sh') || e.target.closest('.sh a')) openMenu(false);
    else if (!e.target.closest('.sh-more,.sh-menu')) openResearch(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.sh')) openMenu(false);
    else if (!e.target.closest('.sh-more,.sh-menu') && !mobile.matches) openResearch(false);
  });
  for (const a of nav.querySelectorAll('a[href^="/"]')) {
    if (a.pathname !== '/' && location.pathname.startsWith(a.pathname)) {
      a.setAttribute('aria-current','page');
      if (a.closest('.sh-more')) toggle.classList.add('sh-active');
    }
  }
  function show(dialog) {
    openMenu(false);
    const previous = $('dialog[open]');
    if (previous) previous.close();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  all('dialog.sq-dialog').forEach(d => {
    d.querySelector('[data-close]').addEventListener('click',()=>d.close());
    d.addEventListener('click',e => {
      if(e.target!==d) return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  });
  const search=$('#sq-search'), results=$('#sq-results');
  let loaded=false;
  function searchSite() {
    show(search);
    const focusSearch=()=>results.querySelector('input')?.focus();
    if(loaded){ focusSearch(); return; }
    loaded=true;
    results.textContent='正在加载站内索引…';
    const css=document.createElement('link');
    css.rel='stylesheet'; css.href='/pagefind/pagefind-ui.css'; document.head.append(css);
    const js=document.createElement('script');
    js.src='/pagefind/pagefind-ui.js';
    js.onerror=()=>{results.textContent='搜索暂时无法加载，请使用下方的栏目入口。';loaded=false;};
    js.onload=()=>{
      results.textContent='';
      new PagefindUI({element:'#sq-results',showImages:false,showSubResults:false,pageSize:6,
        translations:{placeholder:'搜索品牌、研究和服务',zero_results:'没有找到与「[SEARCH_TERM]」相关的内容'}});
      requestAnimationFrame(focusSearch);
    };
    document.head.append(js);
  }
  all('[data-dialog]').forEach(b=>b.addEventListener('click',()=>{
    if (b.dataset.dialog==='sq-search') searchSite();
    else show(document.getElementById(b.dataset.dialog));
  }));
  document.addEventListener('keydown',e=>{
    if ($('dialog[open]')) return;
    if(e.key==='Escape'){
      if(nav.classList.contains('sh-open')){openMenu(false);menu.focus();}
      else if(!research.hidden){openResearch(false);toggle.focus();}
    }
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('#q')&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();searchSite();}
  });

  const form=$('#sq-intake'), f=form.elements, dialog=$('#sq-consult'), draft=$('#sq-draft');
  const address='yanhang@sequentry.com';
  const needs={
    check:['发来一款产品，看看先改哪里。','我们会用一页纸说明问题、判断依据和建议。没有官网，也可以从一款产品说起。'],
    visual:['发来产品或链接，聊聊视觉交付。','Twinlit 负责主辅图、双端 A+、多色变体与产品短视频。告诉我们品类和大致套数，方便准备适配样张与报价。'],
    storefront:['聊聊你的第一版品牌独立站。','告诉我们产品、目标市场和现有素材，方便我们梳理站点结构、分工与报价。'],
    quote:['你想先做哪一部分？','告诉我们现有材料、希望完成的工作和交付形式，方便我们梳理方案与报价。'],
    partner:['聊聊产品和合作想法。','介绍你的产品优势、现有销售渠道和需要双方共同承担的工作。']
  };
  let origin='';
  function placeholderFor(){
    if(f.need.value==='visual') return '例如，亚马逊户外水杯，需要主辅图、双端 A+、4 个颜色变体和产品短视频。';
    if(f.need.value==='storefront') return '例如，工厂做户外电源，准备面向北美搭建品牌独立站。';
    if(f.stage.value==='upgrade') return '请写下店铺或在售产品链接，以及主要销售市场。';
    return '例如，准备把户外电源卖到北美，还没有官网。';
  }
  function renderNeed(){
    const [title,note]=needs[f.need.value]||needs.check;
    $('#sq-consult-title').textContent=title;
    $('#sq-consult-note').textContent=note;
    f.product.placeholder=placeholderFor();
  }
  function write(){
    form.hidden=false;draft.hidden=true;dialog.scrollTop=0;
  }
  function consult(trigger){
    f.need.value=trigger?.dataset.inquiry||'check';
    f.stage.value=trigger?.dataset.stage||'';
    origin=trigger?.dataset.from||'';
    renderNeed();write();show(dialog);
  }
  all('[data-inquiry]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();consult(a);
  }));
  f.need.addEventListener('change',renderNeed);
  f.stage.addEventListener('change',()=>f.product.placeholder=placeholderFor());
  f.product.addEventListener('input',()=>f.product.setCustomValidity(''));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!f.product.value.trim()){f.product.setCustomValidity('请填写产品信息或链接。');f.product.reportValidity();return;}
    const label=f.need.selectedOptions[0].textContent;
    const text=['你好，我想咨询'+label+'。',origin?'我读了《'+origin+'》。':'',
      '目前阶段　'+f.stage.selectedOptions[0].textContent,'产品与市场　'+f.product.value.trim(),
      f.question.value.trim()?'我的问题　'+f.question.value.trim():'',
      f.reply.value.trim()?'联系方式　'+f.reply.value.trim():''].filter(Boolean).join('\n');
    const title='【序引延航】'+label;
    $('#sq-mail').textContent='收件人　'+address+'\n主题　'+title+'\n\n'+text;
    $('#sq-send').href='mailto:'+address+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text);
    $('#sq-status').textContent='邮件尚未发送。请打开邮件应用确认发送，或复制内容后寄给我们。';
    form.hidden=true;draft.hidden=false;dialog.scrollTop=0;$('#sq-send').focus();
  });
  $('#sq-edit').onclick=()=>{write();f.product.focus();};
  $('#sq-copy').onclick=async()=>{
    const mail=$('#sq-mail');
    try{await navigator.clipboard.writeText(mail.textContent);$('#sq-status').textContent='已复制。请粘贴到自己的邮件应用中发送。';}
    catch{const r=document.createRange();r.selectNodeContents(mail);const s=getSelection();s.removeAllRanges();s.addRange(r);$('#sq-status').textContent='已选中邮件内容，请使用系统复制命令。';}
  };
  $('#sq-send').addEventListener('click',()=>$('#sq-status').textContent='请在邮件应用里确认发送。没有弹出窗口时，可复制内容直接寄给 '+address+'。');
  function followAnchor(){
    if(location.hash==='#contact'&&!dialog.open)consult();
    if(location.hash==='#method'&&$('#method'))$('#method').open=true;
    if(location.hash==='#start'&&$('#storefront'))$('#storefront').scrollIntoView();
    if(location.hash==='#upgrade'&&$('#brand'))$('#brand').scrollIntoView();
  }
  followAnchor();
  window.addEventListener('hashchange',followAnchor);
  all('a[href$="#method"]').forEach(a=>a.addEventListener('click',()=>{if($('#method'))$('#method').open=true;}));
  const groups=all('.sq-filter');
  if(groups.length){
    const items=all('.sq-signal');
    function filter() {
      const keys=groups.map(g=>[g.dataset.key,g.querySelector('[aria-pressed="true"]').dataset.value]);
      let count=0;
      items.forEach(item=>{
        item.hidden=keys.some(([k,v])=>v&&item.dataset[k]!==v);
        if(!item.hidden) count++;
      });
      $('#sq-count').textContent=count?'共 '+count+' 条专题':'当前条件没有专题，请换一个地区或分类。';
      $('#sq-reset').hidden=keys.every(([,v])=>!v);
    }
    function select(group,b){group.querySelectorAll('button').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));}
    groups.forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{select(g,b);filter();}));
    $('#sq-reset').onclick=()=>{groups.forEach(g=>select(g,g.querySelector('button')));filter();groups[0].querySelector('button').focus();};
    filter();
  }
})();
