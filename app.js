'use strict';

(() => {
  const contentVersion=new URL(document.currentScript.src).searchParams.get('v');
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  let activeTab = 'accountability';
  const sharePosts = new Map();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sourceLink = (url, label, id='') => `<a href="${esc(url)}" target="_blank" rel="noopener" data-track="source_click" data-item-id="${esc(id)}">${esc(label)}</a>`;
  const track = (event, details) => window.civicTrack?.(event, {tab_id: activeTab, ...details});

  function selectTab(id, {scroll=false, record=false, focus=false}={}) {
    if (!tabs.some(tab => tab.dataset.tab === id)) id='accountability';
    activeTab=id;
    for (const tab of tabs) {
      const selected=tab.dataset.tab===id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex=selected?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
      if (selected && focus) tab.focus({preventScroll:true});
    }
    if (record) track('tab_click', {tab_id:id});
    if (scroll) window.scrollTo({top:document.querySelector('.hero').offsetHeight});
  }

  tabs.forEach((tab,index) => {
    tab.addEventListener('click',()=>selectTab(tab.dataset.tab,{record:true,scroll:true}));
    tab.addEventListener('keydown',event=>{
      let next;
      if(event.key==='ArrowRight') next=(index+1)%tabs.length;
      if(event.key==='ArrowLeft') next=(index+tabs.length-1)%tabs.length;
      if(event.key==='Home') next=0;
      if(event.key==='End') next=tabs.length-1;
      if(next!==undefined){event.preventDefault();selectTab(tabs[next].dataset.tab,{record:true,focus:true});tabs[next].scrollIntoView({block:'nearest',inline:'nearest'});}
    });
  });
  const resizeTemplate = box => {
    const text=box.querySelector('.share-text');
    text.style.height='auto';
    text.style.height=Math.min(text.scrollHeight+2,360)+'px';
  };
  document.addEventListener('toggle',event=>{
    if(event.target.matches('.share-template')&&event.target.open)resizeTemplate(event.target);
  },true);
  window.addEventListener('resize',()=>document.querySelectorAll('.share-template[open]').forEach(resizeTemplate));
  document.addEventListener('click',async event=>{
    const tabLink=event.target.closest('[data-select-tab]');
    if(tabLink){event.preventDefault();selectTab(tabLink.dataset.selectTab,{record:true,scroll:true});return;}
    const languageButton=event.target.closest('[data-share-language]');
    if(languageButton){
      const box=languageButton.closest('.share-template'), language=languageButton.dataset.shareLanguage;
      const post=sharePosts.get(box.dataset.postId);
      box.dataset.language=language;
      box.querySelectorAll('[data-share-language]').forEach(button=>button.setAttribute('aria-pressed',String(button===languageButton)));
      const text=box.querySelector('.share-text');
      text.value=post.share_templates[language]+'\n\n'+post.url;
      text.lang=language==='zh'?'zh-Hans':'en';
      box.querySelector('.copy-status').textContent='';
      resizeTemplate(box);
      return;
    }
    const copyButton=event.target.closest('[data-copy-template]');
    if(copyButton){
      const box=copyButton.closest('.share-template'), text=box.querySelector('.share-text');
      const status=box.querySelector('.copy-status'), language=box.dataset.language;
      copyButton.disabled=true;
      try{
        if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(text.value);
        if(box.dataset.language===language)status.textContent='已复制文案和原帖链接，可粘贴到 X。';
        track('template_copy',{post_id:box.dataset.postId,language});
      }catch{
        text.focus();text.select();
        status.textContent='请长按文案或按 Ctrl / ⌘ + C 复制。';
      }finally{copyButton.disabled=false;}
      return;
    }
    const link=event.target.closest('a[data-track]');
    if(link){track(link.dataset.track,{item_id:link.dataset.itemId||'',post_id:link.dataset.postId||'',link_url:link.href.split('?')[0]});}
  });
  window.addEventListener('hashchange',()=>{
    const id=location.hash.slice(1);
    if(tabs.some(tab=>tab.dataset.tab===id))selectTab(id);
  });

  function render(data){
    const postMap=new Map(data.posts.map(p=>[p.id,p]));
    data.posts.forEach(p=>sharePosts.set(p.id,p));
    let shareIndex=0;
    const template=p=>{
      if(!p.share_templates)return '';
      const controlId='share-'+(++shareIndex);
      return `<details class="share-template" data-post-id="${p.id}" data-language="zh">
        <summary>转发文案<span>中文 / English</span></summary>
        <div class="share-body">
          <div class="share-languages" role="group" aria-label="选择转发文案语言">
            <button type="button" data-share-language="zh" aria-pressed="true" aria-controls="${controlId}">中文</button>
            <button type="button" data-share-language="en" aria-pressed="false" aria-controls="${controlId}" lang="en">English</button>
          </div>
          <label class="sr-only" for="${controlId}">转发 ${esc(p.name)} 帖子的参考文案与原帖链接</label>
          <textarea class="share-text" id="${controlId}" lang="zh-Hans" rows="7" readonly spellcheck="false">${esc(p.share_templates.zh+'\n\n'+p.url)}</textarea>
          <button class="copy-template" type="button" data-copy-template>复制文案与链接</button>
          <p class="copy-status" role="status" aria-live="polite"></p>
        </div>
      </details>`;
    };
    const category=id=>data.post_categories.find(c=>c.id===id).post_ids;
    const intro=(title,subtitle='')=>`<div class="section-intro"><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div>`;
    const extraSources=items=>items?.length?`<div class="extra-sources">${items.map(x=>sourceLink(x.url,x.label)).join('')}</div>`:'';
    const card=(id,override={})=>{
      const p={...postMap.get(id),...override};
      const initials=p.name.split(/\s+/).filter(Boolean).map(x=>x[0]).slice(0,2).join('').toUpperCase();
      return `<article class="post-card" data-post-id="${p.id}">
        ${p.title?`<h4 class="ask">${esc(p.title)}</h4>`:''}
        <div class="poster"><span class="avatar" aria-hidden="true">${esc(initials)}</span><div><p class="poster-name">${esc(p.name)}</p><p class="poster-role">${esc(p.role)}</p></div></div>
        <p class="post-detail">${esc(p.detail)}</p>
        <div class="post-meta"><span class="views">X · 约 ${esc(p.views)} 浏览</span><div class="card-actions"><a href="${esc(p.url)}" target="_blank" rel="noopener" data-track="post_click" data-post-id="${p.id}">查看原帖</a><a href="${esc(p.profile)}" target="_blank" rel="noopener" data-track="profile_click" data-post-id="${p.id}">作者主页</a></div></div>
        ${extraSources(p.additional_sources)}
        ${template(p)}
      </article>`;
    };
    const group=(id,title,ids,note='')=>`<div class="post-group ${id}"><div class="group-title"><h3>${esc(title)}</h3>${note?`<span class="group-note">${esc(note)}</span>`:''}</div><div class="card-grid">${ids.map(x=>card(x)).join('')}</div></div>`;
    const official=data.context_notes.official_actions;
    const officialBox=`<aside class="note-box official-note"><h3>已发生的行动，也要继续跟进</h3><p>${esc(official.detail)}</p><div class="source-row">${sourceLink(official.source_url,'现场报道')}</div></aside>`;
    document.getElementById('panel-accountability').innerHTML=
      intro('请转发支持，为梁杰才追问责任','按诉求选帖，展开「转发文案」选择中文或英文。一键复制，已附原帖链接。')+
      `<div class="pill-row">${data.headline_demands.map(x=>`<a class="demand-pill" href="${esc(x.source_url)}" target="_blank" rel="noopener" data-track="post_click" data-post-id="${x.post_id}"><strong>${esc(x.title)}</strong><span>${esc(x.detail)}</span></a>`).join('')}</div>`+
      group('government','回应迟缓、选择性关注与承诺兑现',category('government'))+
      group('justice','调查与司法：选择你认可的方向',category('justice').slice(0,4))+
      group('justice','家长责任：反对替暴力开脱',category('justice').slice(4))+
      `<aside class="note-box"><h3>问责要落到有权限的部门</h3><div class="jurisdictions"><div><strong>市长 / NYPD</strong><p>巡防、响应和翻译。</p></div><div><strong>州长 / MTA</strong><p>设施、运营与安全投入。</p></div><div><strong>州议会</strong><p>未成年人严重暴力的法律改革。</p></div></div></aside>`;
    document.getElementById('panel-support').innerHTML=
      intro('扩大声量，把支持落实','让事件被看见，让援助送到位；持续追问巡防、语言服务与安全预算。')+officialBox+
      group('awareness','扩大声量',category('awareness'),'致哀与传播，也是一种支持')+
      group('family','家属支持：把援助送到位',category('family'))+
      group('safety','地铁安全与语言服务',category('safety'));
    const media=data.context_notes.media,correction=media.procedure_correction;
    document.getElementById('panel-media').innerHTML=
      intro(media.title,media.subtitle)+
      group('media','CNN / NYT：统一族裔披露与编辑标准',['2129219784432623783','2129231981661602054','2129338782310654169','2129257264410153339'])+
      group('media','ABC：回应措辞、道歉要求与报道时机',['2129349926530499016','2129026331862008143'])+
      `<aside class="note-box media-correction"><p class="minor-label">可进一步提出的要求</p><h3>要求 CNN 更正程序表述</h3><p>${esc(correction.detail)}</p><p>${esc(correction.ask)}</p><div class="source-row">${correction.sources.map(x=>sourceLink(x.url,x.label)).join('')}</div></aside>`+
      `<aside class="note-box"><h3>把批评转成可以检验的结果</h3><p>${esc(media.evaluation)}</p><p class="boundary-note">${esc(media.coverage_note)}</p><div class="source-row">${sourceLink(data.sources.abc,'ABC 正文')}${sourceLink(data.sources.cnn_follow,'CNN 现场报道')}${sourceLink('https://www.nytimes.com/2026/12/04/nyregion/subway-attack-death.html','NYT 报道')}</div></aside>`;
    document.getElementById('panel-timeline').innerHTML=
      intro(data.timeline.title,data.timeline.context)+
      `<div class="evidence-strip"><figure><a href="${esc(data.sources.abc)}" target="_blank" rel="noopener" data-track="source_click"><img loading="lazy" src="assets/jacky.jpg" width="640" height="360" alt="梁杰才生前照"></a><figcaption>生前照：Jimmy Wu / ABC</figcaption></figure><figure><a href="${esc(data.sources.family)}" target="_blank" rel="noopener" data-track="source_click"><img loading="lazy" src="assets/hospital.jpg" width="640" height="360" alt="梁杰才在医院接受治疗"></a><figcaption>住院照：家属筹款页</figcaption></figure><figure><a href="${esc(data.sources.video)}" target="_blank" rel="noopener" data-track="source_click"><img loading="lazy" src="assets/incident.jpg" width="640" height="640" alt="地铁站袭击画面"></a><figcaption>袭击画面 · 点击查看报道</figcaption></figure></div>`+
      `<div class="timeline-grid">${data.timeline.groups.map(g=>`<article class="timeline-group"><h3>${esc(g.title)}</h3>${g.events.map(ev=>`<div class="timeline-event"><span class="timeline-date">${esc(ev.date_label)}</span><h4>${esc(ev.title)}</h4><p>${esc(ev.detail)}</p><div class="source-row">${sourceLink(ev.source_url,'查看来源',ev.id)}${(ev.additional_sources||[]).map(x=>sourceLink(x.url,x.label)).join('')}</div></div>`).join('')}</article>`).join('')}</div>`;
    const thanks=data.thanks,supporters=new Map(thanks.supporters.map(p=>[p.id,p]));
    const thanksCard=id=>{
      const s=supporters.get(id);
      if(s.post_id)return card(s.post_id,{title:'',role:s.role,detail:s.summary,additional_sources:s.additional_sources});
      return `<article class="post-card" data-supporter-id="${esc(s.id)}"><p class="poster-name">${esc(s.name)}</p><p class="poster-role">${esc(s.role)}</p><p class="post-detail">${esc(s.summary)}</p>${s.source_note?`<p class="source-note">${esc(s.source_note)}</p>`:''}<div class="post-meta"><div class="card-actions">${sourceLink(s.source_url,s.source_label,s.id)}${s.profile_url?`<a href="${esc(s.profile_url)}" target="_blank" rel="noopener" data-track="profile_click" data-item-id="${esc(s.id)}">${esc(s.profile_label||'X 主页')}</a>`:''}</div></div></article>`;
    };
    document.getElementById('panel-thanks').innerHTML=
      intro(thanks.title,thanks.subtitle)+
      `<div class="thanks-banner"><strong>${esc(thanks.intro)}</strong><p>${esc(thanks.reader_action)}</p></div>`+
      thanks.groups.map(g=>`<div class="post-group"><div class="group-title"><h3>${esc(g.title)}</h3></div><div class="card-grid">${g.supporter_ids.map(thanksCard).join('')}</div></div>`).join('')+
      `<aside class="shared-demands"><h3>感谢之后，让支持延续</h3><ul>${thanks.proposed_shared_demands.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul><p class="boundary-note">${esc(thanks.boundary_note)}</p></aside>`;
    const milestones=data.milestones_context;
    document.getElementById('panel-milestones').innerHTML=
      intro(milestones.title,milestones.subtitle)+
      `<aside class="note-box official-note"><h3>已公开提出的诉求</h3><p>${esc(milestones.public_demands)}</p><p class="boundary-note">${esc(milestones.boundary_note)}</p></aside>`+
      `<div class="milestone-list">${data.milestones.map(m=>`<article class="milestone"><header><h3>${esc(m.title)}</h3><p class="owner">${esc(m.owner)}</p></header><div><p class="label">具体要求</p><p>${esc(m.ask)}</p></div><div><p class="label">怎样知道有进展</p><p>${esc(m.proof)}</p><div class="source-row">${sourceLink(m.source_url,'依据',m.id)}${(m.additional_sources||[]).filter(x=>x.url!==m.source_url).map(x=>sourceLink(x.url,x.label)).join('')}</div></div></article>`).join('')}</div>`+
      `<aside class="note-box"><h3>${esc(milestones.audit.title)}</h3><p>${esc(milestones.audit.detail)}</p><div class="source-row">${sourceLink(milestones.audit.source_url,'审计原文')}</div></aside>`;
  }

  selectTab(location.hash.slice(1));
  fetch('site-data.json'+(contentVersion?'?v='+encodeURIComponent(contentVersion):'')).then(response=>{if(!response.ok)throw new Error('Content unavailable');return response.json();}).then(data=>{
    render(data);document.getElementById('loading').hidden=true;
  }).catch(()=>{
    document.getElementById('loading').innerHTML='<div class="error-box">内容暂时无法载入。请刷新页面，或<a href="assets/the-march-is-over.pdf">下载完整 PDF</a>。</div>';
  });
})();
