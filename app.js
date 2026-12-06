'use strict';

(() => {
  const contentVersion = new URL(document.currentScript.src).searchParams.get('v');
  const page = document.body.dataset.page || 'share';
  const legacyRoutes = {thanks:'thanks.html', timeline:'timeline.html', milestones:'literacy.html#milestones'};
  const legacyAnchors = {accountability:'government', support:'awareness'};
  const filterOptions = [
    {id:'all',label:'全部'},
    {id:'government',label:'政府问责'},
    {id:'justice',label:'司法追责'},
    {id:'media',label:'媒体责任'},
    {id:'safety',label:'地铁安全'},
    {id:'family',label:'家属支持'},
    {id:'awareness',label:'扩大声量'},
    {id:'thanks',label:'跨社群支持'}
  ];
  let setShareFilter;
  function followHash({scroll=false}={}) {
    const hash=location.hash.slice(1);
    const route=page==='share'&&legacyRoutes[hash];
    if(typeof route==='string') {
      location.replace(route);
      return true;
    }
    const alias=page==='share'&&legacyAnchors[hash];
    const id=typeof alias==='string'?alias:hash;
    if(page==='share') {
      const filter=id.startsWith('filter-')?id.slice(7):id;
      if(filterOptions.some(option=>option.id===filter)) {
        setShareFilter?.(filter);
        document.getElementById('posts')?.scrollIntoView({behavior:'instant'});
        return false;
      }
      if(!id||id==='posts')setShareFilter?.('all');
    }
    if(id&&(scroll||typeof alias==='string'))document.getElementById(id)?.scrollIntoView({behavior:'instant'});
    return false;
  }
  if(followHash())return;
  window.addEventListener('hashchange',()=>followHash());
  const sharePosts = new Map();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sourceLink = (url, label, id='') => `<a href="${esc(url)}" target="_blank" rel="noopener" data-track="source_click" data-item-id="${esc(id)}">${esc(label)}</a>`;
  const track = (event, details={}) => window.civicTrack?.(event, {page_id:page,...details});
  const intro = (title, subtitle='') => `<div class="section-intro"><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div>`;
  const sources = items => items?.length ? `<div class="source-row">${items.map(x=>sourceLink(x.url,x.label)).join('')}</div>` : '';
  const extraSources = items => items?.length ? `<div class="extra-sources">${items.map(x=>sourceLink(x.url,x.label)).join('')}</div>` : '';

  let widgetPromise;
  function getWidgets() {
    if (window.twttr?.widgets?.createTweet) return Promise.resolve(window.twttr.widgets);
    if (widgetPromise) return widgetPromise;
    widgetPromise = new Promise((resolve,reject) => {
      const script=document.createElement('script');
      let settled=false;
      const finish=(error)=>{
        if(settled)return;
        if(!error&&!window.twttr?.widgets?.createTweet)return;
        settled=true;clearTimeout(timer);
        if(error){script.remove();reject(error);}else resolve(window.twttr.widgets);
      };
      const timer=setTimeout(()=>finish(new Error('X script timeout')),12000);
      script.src='https://platform.x.com/widgets.js';script.async=true;
      script.onload=()=>{
        if(window.twttr?.widgets?.createTweet)finish();
        else if(window.twttr?.ready)window.twttr.ready(()=>finish());
      };
      script.onerror=()=>finish(new Error('X script unavailable'));
      document.head.append(script);
    }).catch(error=>{widgetPromise=undefined;throw error;});
    return widgetPromise;
  }

  async function showPreview(box) {
    if(['loading','loaded'].includes(box.dataset.state))return;
    box.dataset.state='loading';
    const status=box.querySelector('.preview-status'), slot=box.querySelector('.x-embed'), retry=box.querySelector('[data-retry-preview]');
    status.textContent='正在载入 X 原帖…';retry.hidden=true;
    const mount=document.createElement('div');slot.replaceChildren(mount);
    let timer;
    try {
      const widgets=await getWidgets();
      const widget=await Promise.race([
        widgets.createTweet(box.dataset.postId,mount,{conversation:'none',dnt:true,lang:'zh-cn',theme:'light',align:'center'}),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Post timeout')),15000);})
      ]);
      if(!widget)throw new Error('Post unavailable');
      box.dataset.state='loaded';status.textContent='';
    } catch {
      mount.remove();box.dataset.state='error';
      status.textContent='预览暂时未能加载，仍可点击「查看原帖」前往 X。';retry.hidden=false;
    } finally {clearTimeout(timer);}
  }

  function resizeTemplate(box) {
    const text=box.querySelector('.share-text');text.style.height='auto';
    text.style.height=Math.min(text.scrollHeight+2,360)+'px';
  }
  document.addEventListener('toggle',event=>{
    const box=event.target;
    if(!box.open)return;
    if(box.matches('.share-template'))resizeTemplate(box);
    if(box.matches('.post-preview')){track('post_preview',{post_id:box.dataset.postId});showPreview(box);}
  },true);
  window.addEventListener('resize',()=>document.querySelectorAll('.share-template[open]').forEach(resizeTemplate));
  document.addEventListener('click',async event=>{
    const filterButton=event.target.closest('[data-post-filter]');
    if(filterButton){setShareFilter?.(filterButton.dataset.postFilter,{updateHash:true,trackEvent:true});return;}
    const retry=event.target.closest('[data-retry-preview]');
    if(retry){showPreview(retry.closest('.post-preview'));return;}
    const languageButton=event.target.closest('[data-share-language]');
    if(languageButton){
      const box=languageButton.closest('.share-template'), language=languageButton.dataset.shareLanguage;
      const post=sharePosts.get(box.dataset.postId);box.dataset.language=language;
      box.querySelectorAll('[data-share-language]').forEach(button=>button.setAttribute('aria-pressed',String(button===languageButton)));
      const text=box.querySelector('.share-text');text.value=post.share_templates[language]+'\n\n'+post.url;
      text.lang=language==='zh'?'zh-Hans':'en';box.querySelector('.copy-status').textContent='';resizeTemplate(box);return;
    }
    const copyButton=event.target.closest('[data-copy-template]');
    if(copyButton){
      const box=copyButton.closest('.share-template'), text=box.querySelector('.share-text');
      const status=box.querySelector('.copy-status'), language=box.dataset.language;copyButton.disabled=true;
      try{
        if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(text.value);
        if(box.dataset.language===language)status.textContent='已复制文案和原帖链接，可粘贴到 X。';
        track('template_copy',{post_id:box.dataset.postId,language});
      }catch{text.focus();text.select();status.textContent='请长按文案或按 Ctrl / ⌘ + C 复制。';}
      finally{copyButton.disabled=false;}return;
    }
    const link=event.target.closest('a[data-track]');
    if(link)track(link.dataset.track,{item_id:link.dataset.itemId||'',post_id:link.dataset.postId||'',destination:link.dataset.destination||'',link_url:link.href.split('?')[0]});
  });

  function render(data) {
    data.posts.forEach(p=>sharePosts.set(p.id,p));
    const categories=new Map((data.post_categories||[]).map(c=>[c.id,c]));
    const categoryLabels=new Map(filterOptions.map(c=>[c.id,c.label]));
    const membership=new Map([...sharePosts.keys()].map(id=>[id,new Set()]));
    categories.forEach(category=>category.post_ids.forEach(id=>membership.get(id)?.add(category.id)));
    const categoryOrder=filterOptions.filter(c=>c.id!=='all').map(c=>c.id);
    const orderedPostIds=[...new Set([
      ...(data.share_featured_ids||[]),
      ...categoryOrder.flatMap(id=>categories.get(id)?.post_ids||[]),
      ...sharePosts.keys()
    ])].filter(id=>sharePosts.has(id));
    const postCategories=id=>{
      const ids=[...(membership.get(id)||[])];
      return ids.sort((a,b)=>categoryOrder.indexOf(a)-categoryOrder.indexOf(b));
    };
    const categoryPills=id=>{
      const ids=postCategories(id);
      return `<div class="post-categories" aria-label="帖子诉求">${ids.length?ids.map(c=>`<span class="post-category">${esc(categoryLabels.get(c)||categories.get(c)?.label||c)}</span>`).join(''):'<span class="post-category">其他诉求</span>'}</div>`;
    };
    let shareIndex=0;
    const template=p=>{
      if(!p.share_templates)return '';
      const controlId='share-'+(++shareIndex);
      return `<details class="share-template" data-post-id="${p.id}" data-language="zh"><summary>复制转发文案<span>中文 / English</span></summary><div class="share-body"><div class="share-languages" role="group" aria-label="选择转发文案语言"><button type="button" data-share-language="zh" aria-pressed="true" aria-controls="${controlId}">中文</button><button type="button" data-share-language="en" aria-pressed="false" aria-controls="${controlId}" lang="en">English</button></div><label class="sr-only" for="${controlId}">转发 ${esc(p.name)} 帖子的参考文案与原帖链接</label><textarea class="share-text" id="${controlId}" lang="zh-Hans" rows="7" readonly spellcheck="false">${esc(p.share_templates.zh+'\n\n'+p.url)}</textarea><button class="copy-template" type="button" data-copy-template>复制文案与链接</button><p class="copy-status" role="status" aria-live="polite"></p></div></details>`;
    };
    const card=(id,override={})=>{
      const p={...sharePosts.get(id),...override};
      const initials=p.name.split(/\s+/).filter(Boolean).map(x=>x[0]).slice(0,2).join('').toUpperCase();
      return `<article class="post-card" data-post-id="${p.id}" data-categories="${esc(postCategories(p.id).join(' '))}">${page==='share'?categoryPills(p.id):''}${p.title?`<h4 class="ask">${esc(p.title)}</h4>`:''}<div class="poster"><span class="avatar" aria-hidden="true">${esc(initials)}</span><div><p class="poster-name">${esc(p.name)}</p><p class="poster-role">${esc(p.role)}</p></div></div><p class="post-detail">${esc(p.detail)}</p><div class="post-meta"><span class="views" title="核查：${esc(p.metrics_checked)}">X · 约 ${esc(p.views)} 浏览</span><div class="card-actions"><a href="${esc(p.url)}" target="_blank" rel="noopener" data-track="post_click" data-post-id="${p.id}">查看原帖</a><a href="${esc(p.profile)}" target="_blank" rel="noopener" data-track="profile_click" data-post-id="${p.id}">作者主页</a></div></div>${extraSources(p.additional_sources)}<details class="post-preview" data-post-id="${p.id}" data-state="idle"><summary>预览 X 原帖<span>原文 · 图片 / 视频</span></summary><div class="preview-body"><p class="preview-status" role="status" aria-live="polite"></p><div class="x-embed"></div><button type="button" class="retry-preview" data-retry-preview hidden>重新载入预览</button></div></details>${template(p)}</article>`;
    };
    const official=data.context_notes.official_actions;
    const officialBox=`<aside class="note-box official-note"><h3>已发生的行动，也要继续跟进</h3><p>${esc(official.detail)}</p>${sources([{url:official.source_url,label:'现场报道'}])}</aside>`;

    function sharePage() {
      const filters=filterOptions.map(f=>`<button type="button" class="post-filter" data-post-filter="${f.id}" aria-pressed="${f.id==='all'}" aria-controls="post-list">${esc(f.label)}</button>`).join('');
      const m=data.context_notes.media,c=m.procedure_correction;
      const mediaContext=`<details class="context-details media-context" id="media-context"><summary>继续追问：更正、编辑标准与后续报道</summary><div><h4>要求 CNN 更正程序表述</h4><p>${esc(c.detail)} ${esc(c.ask)}</p>${sources(c.sources)}<p>${esc(m.evaluation)}</p><p class="boundary-note">${esc(m.coverage_note)}</p></div></details>`;
      return `<section id="posts">${intro('请转发支持','先看全部帖子，也可按诉求筛选；展开原帖预览，复制中英文转发文案。')}<div class="post-filters" role="group" aria-label="按诉求筛选帖子">${filters}</div><p class="post-count" id="post-count" role="status" aria-live="polite" aria-atomic="true">显示全部 ${orderedPostIds.length} 条帖子</p><div class="card-grid share-grid" id="post-list" aria-describedby="post-count">${orderedPostIds.map(id=>card(id)).join('')}</div>${mediaContext}</section><aside class="next-page"><h3>也请让支持者知道：他们的声音被听见了</h3><p>感谢跨社群的声援，让一次转发变成持续联系。</p><a href="thanks.html" class="button button-green">向支持者表达感谢</a></aside>`;
    }

    function thanksPage() {
      const thanks=data.thanks,supporters=new Map(thanks.supporters.map(s=>[s.id,s]));
      const supporterCard=id=>{
        const s=supporters.get(id);
        if(s.post_id)return card(s.post_id,{title:'',role:s.role,detail:s.summary,additional_sources:s.additional_sources});
        return `<article class="post-card" data-supporter-id="${esc(s.id)}"><p class="poster-name">${esc(s.name)}</p><p class="poster-role">${esc(s.role)}</p><p class="post-detail">${esc(s.summary)}</p>${s.source_note?`<p class="source-note">${esc(s.source_note)}</p>`:''}<div class="post-meta"><div class="card-actions">${sourceLink(s.source_url,s.source_label,s.id)}${s.profile_url?`<a href="${esc(s.profile_url)}" target="_blank" rel="noopener" data-track="profile_click" data-item-id="${esc(s.id)}">${esc(s.profile_label||'X 主页')}</a>`:''}</div></div></article>`;
      };
      return intro(thanks.title,thanks.subtitle)+`<div class="thanks-banner"><strong>${esc(thanks.intro)}</strong><p>${esc(thanks.reader_action)}</p></div>`+thanks.groups.map(g=>`<section class="post-group"><div class="group-title"><h3>${esc(g.title)}</h3></div><div class="card-grid">${g.supporter_ids.map(supporterCard).join('')}</div></section>`).join('')+`<aside class="shared-demands"><h3>感谢之后，让支持延续</h3><ul>${thanks.proposed_shared_demands.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul><p class="boundary-note">${esc(thanks.boundary_note)}</p><a href="literacy.html">认识这些组织与人物能推动什么</a></aside>`;
    }

    function timelinePage() {
      return intro(data.timeline.title,data.timeline.context)+`<div class="evidence-strip"><figure><a href="${esc(data.sources.abc)}" target="_blank" rel="noopener" data-track="source_click"><img src="assets/jacky.jpg" width="640" height="360" alt="梁杰才生前照"></a><figcaption>生前照：Jimmy Wu / ABC</figcaption></figure><figure><a href="${esc(data.sources.family)}" target="_blank" rel="noopener" data-track="source_click"><img loading="lazy" src="assets/hospital.jpg" width="640" height="360" alt="梁杰才在医院接受治疗"></a><figcaption>住院照：家属筹款页</figcaption></figure><figure><a href="${esc(data.sources.video)}" target="_blank" rel="noopener" data-track="source_click"><img loading="lazy" src="assets/incident.jpg" width="640" height="640" alt="地铁站袭击画面"></a><figcaption>袭击画面 · 点击查看报道</figcaption></figure></div>${officialBox}<div class="timeline-grid">${data.timeline.groups.map(g=>`<section class="timeline-group"><h3>${esc(g.title)}</h3>${g.events.map(ev=>`<div class="timeline-event"><span class="timeline-date">${esc(ev.date_label)}</span><h4>${esc(ev.title)}</h4><p>${esc(ev.detail)}</p><div class="source-row">${sourceLink(ev.source_url,'查看来源',ev.id)}${(ev.additional_sources||[]).map(x=>sourceLink(x.url,x.label)).join('')}</div></div>`).join('')}</section>`).join('')}</div><aside class="next-page"><h3>知道发生了什么，再看谁应该回应</h3><a href="literacy.html" class="button button-green">认识具体责任方</a></aside>`;
    }

    function literacyPage() {
      const l=data.literacy,m=data.milestones_context;
      const routes=[['案件与指控进展','检方 · 市法律局 · 法院','brooklyn-da'],['巡防、监控、及时通知','NYPD · MTA · 市府','nypd'],['改变少年司法制度','州议会 · 州长','state-legislature'],['让家属得到实际帮助','家属律师 · TAAF · 联邦议员','jennifer-wu']];
      return intro(l.title,l.subtitle)+`<nav class="literacy-directory" aria-label="按问题寻找责任方">${routes.map(([ask,who,id])=>`<a href="#${id}" data-track="section_click" data-item-id="${id}"><strong>${ask}</strong><span>${who}</span></a>`).join('')}</nav>`+l.groups.map(g=>`<section class="literacy-group"><div class="group-title"><h3>${esc(g.title)}</h3></div><div class="literacy-grid">${g.items.map(i=>`<article class="literacy-card" id="${esc(i.id)}"><h4>${esc(i.name)}</h4><p class="people">${esc(i.people)}</p><dl><div><dt>负责什么</dt><dd>${esc(i.role)}</dd></div><div><dt>可以要求什么</dt><dd>${esc(i.ask)}</dd></div></dl><details class="context-details"><summary>职责边界与来源</summary><div><p>${esc(i.limit)}</p>${sources(i.sources)}</div></details></article>`).join('')}</div></section>`).join('')+`<section class="milestones-section" id="milestones">${intro('附录：把问责变成可检验的结果',m.subtitle)}<aside class="note-box official-note"><h3>已公开提出的诉求</h3><p>${esc(m.public_demands)}</p><p class="boundary-note">${esc(m.boundary_note)}</p></aside><div class="milestone-list">${data.milestones.map(x=>`<article class="milestone"><header><h3>${esc(x.title)}</h3><p class="owner">${esc(x.owner)}</p></header><div><p class="label">具体要求</p><p>${esc(x.ask)}</p></div><div><p class="label">怎样知道有进展</p><p>${esc(x.proof)}</p><div class="source-row">${sourceLink(x.source_url,'依据',x.id)}${(x.additional_sources||[]).filter(s=>s.url!==x.source_url).map(s=>sourceLink(s.url,s.label)).join('')}</div></div></article>`).join('')}</div><aside class="note-box"><h3>${esc(m.audit.title)}</h3><p>${esc(m.audit.detail)}</p>${sources([{url:m.audit.source_url,label:'审计原文'}])}</aside></section>`;
    }
    const renderPage={share:sharePage,thanks:thanksPage,timeline:timelinePage,literacy:literacyPage};
    document.getElementById('page-content').innerHTML=(renderPage[page]||sharePage)();
    if(page==='share') {
      const cards=[...document.querySelectorAll('#post-list > .post-card')];
      const buttons=[...document.querySelectorAll('[data-post-filter]')];
      const count=document.getElementById('post-count');
      const mediaContext=document.getElementById('media-context');
      setShareFilter=(filter,{updateHash=false,trackEvent=false}={})=>{
        const option=filterOptions.find(f=>f.id===filter);
        if(!option)return;
        let visible=0;
        cards.forEach(card=>{
          card.hidden=filter!=='all'&&!membership.get(card.dataset.postId)?.has(filter);
          if(!card.hidden){visible++;card.querySelectorAll('.share-template[open]').forEach(resizeTemplate);}
        });
        buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.postFilter===filter)));
        count.textContent=filter==='all'?`显示全部 ${visible} 条帖子`:`${option.label} · 显示 ${visible} / ${cards.length} 条帖子`;
        mediaContext.hidden=!['all','media'].includes(filter);
        if(updateHash)history.replaceState(null,'',filter==='all'?'#posts':'#filter-'+filter);
        if(trackEvent)track('filter_click',{filter_id:filter,visible_count:visible,total_count:cards.length});
      };
    }
  }

  fetch('site-data.json'+(contentVersion?'?v='+encodeURIComponent(contentVersion):''))
    .then(response=>{if(!response.ok)throw new Error('Content unavailable');return response.json();})
    .then(data=>{
      render(data);document.getElementById('loading').hidden=true;
      followHash({scroll:true});
    }).catch(()=>{
      document.getElementById('loading').innerHTML='<div class="error-box">内容暂时无法载入。请刷新页面，或<a href="assets/the-march-is-over.pdf">下载案例 PDF</a>。</div>';
    });
})();
