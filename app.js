'use strict';

(() => {
  const contentVersion = new URL(document.currentScript.src).searchParams.get('v');
  const page = document.body.dataset.page || 'share';
  const legacyRoutes = {thanks:'thanks.html', 'filter-thanks':'thanks.html', timeline:'timeline.html', milestones:'literacy.html#milestones'};
  const legacyAnchors = {accountability:'government', support:'awareness'};
  const filterOptions = [
    {id:'all',label:'全部'},
    {id:'government',label:'政府问责'},
    {id:'justice',label:'司法追责'},
    {id:'media',label:'媒体责任'},
    {id:'safety',label:'地铁安全'},
    {id:'family',label:'家属支持'},
    {id:'awareness',label:'扩大声量'}
  ];
  let setShareFilter,setCommunityFilter;
  function followHash({scroll=false}={}) {
    const hash=location.hash.slice(1);
    const route=page==='share'&&legacyRoutes[hash];
    if(typeof route==='string') {
      location.replace(route);
      return true;
    }
    const alias=page==='share'&&legacyAnchors[hash];
    const id=typeof alias==='string'?alias:hash;
    if(page==='thanks'&&id.startsWith('community-')) {
      setCommunityFilter?.(id==='community-posts'?'all':id.slice(10));
      if(scroll)document.getElementById('community-posts')?.scrollIntoView({behavior:'instant'});
      return false;
    }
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
  const allowedSource = url => {
    try {
      const link=new URL(url);
      if(link.protocol!=='https:')return false;
      if(page==='media')return true;
      return ['gofundme.com','www.gofundme.com'].includes(link.hostname)||
        (['x.com','www.x.com','twitter.com','www.twitter.com'].includes(link.hostname)&&/^\/[^/]+\/status\/\d+(?:\/|$)/.test(link.pathname));
    } catch {return false;}
  };
  const sourceLink = (url, label, id='') => allowedSource(url)?`<a href="${esc(url)}" target="_blank" rel="noopener" data-track="source_click" data-item-id="${esc(id)}">${esc(label)}</a>`:'';
  const track = (event, details={}) => window.civicTrack?.(event, {page_id:page,...details});
  const intro = (title, subtitle='') => `<div class="section-intro"><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div>`;
  const sources = items => items?.some(x=>allowedSource(x.url)) ? `<div class="source-row">${items.map(x=>sourceLink(x.url,x.label)).join('')}</div>` : '';
  const extraSources = items => items?.some(x=>allowedSource(x.url)) ? `<div class="extra-sources">${items.map(x=>sourceLink(x.url,x.label)).join('')}</div>` : '';

  function monitorPage(monitor) {
    const kinds={all:'全部',official:'民选官员 / 议员',agency:'政府机构',media:'媒体 / 记者'};
    const actions={support:'声援与慰问',criticism:'批评与追责',commitment:'主张与承诺',action:'已采取行动',report:'报道与评论'};
    const dates=new Intl.DateTimeFormat('zh-CN',{timeZone:'America/New_York',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const stamp=value=>value?dates.format(new Date(value)):'尚未完成';
    const time=value=>`<time datetime="${esc(value)}">${esc(stamp(value))}</time>`;
    const counts=new Intl.NumberFormat('zh-CN');
    const records=new Map(monitor.entries.map(entry=>[entry.id,entry]));
    const checked=monitor.sources.filter(s=>s.status==='checked').length;
    const late=!monitor.meta.last_checked_at||Date.now()-Date.parse(monitor.meta.last_checked_at)>(monitor.meta.interval_hours+.5)*3600000;
    const status=monitor.meta.status==='error'?'本轮核查未完成':late?'更新延迟':monitor.meta.status==='partial'?'部分来源已核查':'本轮核查完成';
    const filters=Object.entries(kinds).map(([id,label])=>`<button type="button" class="post-filter" data-monitor-filter="${id}" aria-pressed="${id==='all'}" aria-controls="monitor-list">${label}</button>`).join('');
    const card=e=>`<article class="post-card monitor-card" id="statement-${esc(e.id)}" data-statement-id="${esc(e.id)}">
      <div class="monitor-card-top"><span class="post-category action-${esc(e.action_type)}">${esc(actions[e.action_type])}</span><span class="statement-date">${time(e.published_at)}</span></div>
      <div class="statement-author"><strong>${esc(e.name)}</strong><span>${esc(e.role)}</span></div>
      <h3 class="ask">${esc(e.title)}</h3><p class="post-detail">${esc(e.summary)}</p>
      ${e.target?`<p class="post-target"><span>涉及</span>${esc(e.target)}</p>`:''}
      ${e.follow_up?`<div class="statement-followup"><strong>接下来关注</strong><p>${esc(e.follow_up)}</p></div>`:''}
      ${(e.related_post_ids||[]).length?`<div class="statement-related"><span>关联表态</span>${e.related_post_ids.map(id=>{const p=records.get(id);return p?sourceLink(p.url,p.name+' 原帖 ↗',id):'';}).join('')}</div>`:''}
      <div class="post-meta"><span class="views" title="浏览量核查：${esc(stamp(e.metrics_checked_at))}（纽约时间）">${e.views===null?'浏览量未取得':counts.format(e.views)+' 次浏览'}</span><div class="card-actions"><a href="${esc(e.url)}" target="_blank" rel="noopener" data-track="post_click" data-post-id="${esc(e.id)}">查看原帖 ↗</a></div></div>
      <div class="card-expanders"><details class="post-preview" data-post-id="${esc(e.id)}" data-state="idle"><summary>预览原帖<span>X</span></summary><div class="preview-body"><p class="preview-status" role="status" aria-live="polite"></p><div class="x-embed"></div><button type="button" class="retry-preview" data-retry-preview hidden>重新载入预览</button></div></details></div>
    </article>`;
    const newest=[...monitor.entries].sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
    document.getElementById('page-content').innerHTML=intro(monitor.meta.title,monitor.meta.subtitle)+`
      <div class="monitor-status${late||monitor.meta.status==='error'?' is-delayed':''}"><div><strong>${monitor.meta.schedule_active?'每 '+monitor.meta.interval_hours+' 小时检查':'定时检查待启用'}</strong><span>${status}</span></div><p>最近核查 ${time(monitor.meta.last_checked_at)} · 纽约时间</p></div>
      <div class="post-filters" role="group" aria-label="按发布者筛选动态">${filters}</div>
      <div class="post-tools monitor-tools"><p class="post-count" id="monitor-count" role="status" aria-live="polite"></p><div class="monitor-selects"><label class="post-sort" for="monitor-type">表态<select id="monitor-type"><option value="all">全部类型</option>${Object.entries(actions).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><label class="post-sort" for="monitor-sort">排序<select id="monitor-sort"><option value="newest">最新发布</option><option value="views">浏览量优先</option></select></label></div></div>
      <div class="card-grid" id="monitor-list">${newest.map(card).join('')}</div><p class="monitor-empty" id="monitor-empty" hidden>本次收录中暂无此类表态。</p>
      <details class="context-details monitor-scope"><summary>监测范围与最近核查</summary><div><p>${esc(monitor.meta.check_note)}</p><p>时间均为纽约时间；浏览量为核查时快照。检索未发现，不等于当事人没有发声。</p><p>本轮已核查 ${checked} / ${monitor.sources.length} 组来源。</p><ul>${monitor.sources.map(s=>`<li><strong>${esc(s.name)}</strong><span>${s.status==='checked'?'已核查 '+stamp(s.last_checked_at):s.status==='unavailable'?'暂未能核查':s.last_checked_at?'已初查 · 待补查':'待核查'}</span>${s.note?`<small>${esc(s.note)}</small>`:''}</li>`).join('')}</ul></div></details>`;
    let kind='all';
    const cards=new Map([...document.querySelectorAll('[data-statement-id]')].map(el=>[el.dataset.statementId,el]));
    const list=document.getElementById('monitor-list');
    const refresh=()=>{
      const action=document.getElementById('monitor-type').value,sort=document.getElementById('monitor-sort').value;
      const sorted=sort==='views'?[...newest].sort((a,b)=>(b.views??-1)-(a.views??-1)):newest;
      let visible=0;
      sorted.forEach((entry,index)=>{
        const el=cards.get(entry.id),before=list.children[index]||null;
        el.hidden=(kind!=='all'&&entry.kind!==kind)||(action!=='all'&&entry.action_type!==action);
        if(!el.hidden)visible++;
        if(el!==before){if(list.moveBefore)list.moveBefore(el,before);else list.insertBefore(el,before);}
      });
      document.querySelectorAll('[data-monitor-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.monitorFilter===kind)));
      document.getElementById('monitor-count').textContent=`${visible} 条动态 · ${sort==='views'?'浏览量优先':'最新发布在前'}`;
      document.getElementById('monitor-empty').hidden=visible>0;
    };
    document.querySelectorAll('[data-monitor-filter]').forEach(button=>button.addEventListener('click',()=>{kind=button.dataset.monitorFilter;refresh();track('filter_click',{filter_id:'monitor-'+kind});}));
    document.getElementById('monitor-type').addEventListener('change',event=>{refresh();track('filter_click',{filter_id:'monitor-type-'+event.target.value});});
    document.getElementById('monitor-sort').addEventListener('change',event=>{refresh();track('sort_change',{sort_mode:event.target.value});});
    refresh();
  }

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

  document.addEventListener('toggle',event=>{
    const box=event.target;
    if(!box.open)return;
    if(box.matches('.post-preview')){track('post_preview',{post_id:box.dataset.postId});showPreview(box);}
  },true);
  document.addEventListener('click',event=>{
    const filterButton=event.target.closest('[data-post-filter]');
    if(filterButton){setShareFilter?.(filterButton.dataset.postFilter,{updateHash:true,trackEvent:true});return;}
    const retry=event.target.closest('[data-retry-preview]');
    if(retry){showPreview(retry.closest('.post-preview'));return;}
    const link=event.target.closest('a[data-track]');
    if(link)track(link.dataset.track,{item_id:link.dataset.itemId||'',post_id:link.dataset.postId||'',destination:link.dataset.destination||'',link_url:link.href.split('?')[0]});
  });

  function render(data) {
    data.posts.forEach(p=>sharePosts.set(p.id,p));
    const supporters=new Map(data.thanks.supporters.map(s=>[s.id,s]));
    const communityPostIds=new Set(data.thanks.supporters.map(s=>s.post_id).filter(Boolean));
    const communityGroups=data.thanks.groups;
    const supporterGroups=id=>communityGroups.filter(g=>g.supporter_ids.includes(id));
    const communityPills=id=>`<div class="post-categories" aria-label="支持社群">${supporterGroups(id).map(g=>`<span class="post-category">${esc(g.title)}</span>`).join('')}</div>`;
    const recommendedSupporters=data.thanks.recommended_supporter_ids;
    const categories=new Map((data.post_categories||[]).map(c=>[c.id,c]));
    const categoryLabels=new Map(filterOptions.map(c=>[c.id,c.label]));
    const membership=new Map([...sharePosts.keys()].map(id=>[id,new Set()]));
    categories.forEach(category=>category.post_ids.forEach(id=>membership.get(id)?.add(category.id)));
    const categoryOrder=filterOptions.filter(c=>c.id!=='all').map(c=>c.id);
    const orderedPostIds=[...new Set([
      ...(data.recommended_post_ids||[]),
      ...categoryOrder.flatMap(id=>categories.get(id)?.post_ids||[]),
      ...sharePosts.keys()
    ])].filter(id=>sharePosts.has(id)&&!communityPostIds.has(id));
    let sortMode='recommended',activeFilter='all';
    const viewCount=id=>{
      const p=sharePosts.get(id);
      if(Number.isFinite(p?.views_snapshot))return p.views_snapshot;
      const match=String(p?.x_views_display||'').replace(/,/g,'').match(/^(\d+(?:\.\d+)?)([KM])?$/i);
      return match?Number(match[1])*({K:1000,M:1000000}[match[2]?.toUpperCase()]||1):null;
    };
    const sortedIds=(ids,postId=id=>id)=>sortMode==='views'?[...ids].sort((a,b)=>(viewCount(postId(b))??-1)-(viewCount(postId(a))??-1)):ids;
    const reorderCards=(container,ids)=>{
      const cards=new Map([...container.children].map(card=>[card.dataset.postId||card.dataset.supporterId,card]));
      ids.forEach((id,index)=>{
        const card=cards.get(id),before=container.children[index]||null;
        if(!card||card===before)return;
        if(container.moveBefore)container.moveBefore(card,before);
        else container.insertBefore(card,before);
      });
    };
    const sortControl='<label class="post-sort" for="post-sort">排序<select id="post-sort" aria-label="帖子排序"><option value="recommended">综合推荐</option><option value="views">浏览量优先</option></select></label>';
    const postCategories=id=>{
      const ids=[...(membership.get(id)||[])];
      return ids.sort((a,b)=>categoryOrder.indexOf(a)-categoryOrder.indexOf(b));
    };
    const categoryPills=id=>{
      const ids=postCategories(id);
      return `<div class="post-categories" aria-label="帖子诉求">${ids.length?ids.map(c=>`<span class="post-category">${esc(categoryLabels.get(c)||categories.get(c)?.label||c)}</span>`).join(''):'<span class="post-category">其他诉求</span>'}</div>`;
    };
    const card=(id,override={})=>{
      const p={...sharePosts.get(id),...override};
      const heading='h3';
      return `<article class="post-card" data-post-id="${p.id}" data-categories="${esc(postCategories(p.id).join(' '))}">
        ${page==='share'?categoryPills(p.id):page==='thanks'?communityPills(p.supporter_id):''}
        ${p.title?`<${heading} class="ask">${esc(p.title)}</${heading}>`:''}
        ${p.target&&page==='share'?`<p class="post-target"><span>涉及</span>${esc(p.target)}</p>`:''}
        <p class="post-detail">${esc(p.detail)}</p>
        <div class="poster"><p class="poster-name">${esc(p.name)}</p><p class="poster-role">${esc(p.role)}</p></div>
        <div class="post-meta"><span class="views" title="核查：${esc(p.metrics_checked)}">约 ${esc(p.views)} 浏览</span><div class="card-actions"><a href="${esc(p.url)}" target="_blank" rel="noopener" data-track="post_click" data-post-id="${p.id}">查看原帖 ↗</a></div></div>
        ${extraSources(p.additional_sources)}
        <div class="card-expanders"><details class="post-preview" data-post-id="${p.id}" data-state="idle"><summary>预览原帖<span>X</span></summary><div class="preview-body"><p class="preview-status" role="status" aria-live="polite"></p><div class="x-embed"></div><button type="button" class="retry-preview" data-retry-preview hidden>重新载入预览</button></div></details></div>
      </article>`;
    };

    function sharePage() {
      const filters=filterOptions.map(f=>`<button type="button" class="post-filter" data-post-filter="${f.id}" aria-pressed="${f.id==='all'}" aria-controls="post-list">${esc(f.label)}</button>`).join('');
      const opening=`<div class="share-intro">${intro('请转发支持',data.share_intro.lead)}<ul class="share-demands">${data.share_intro.demands.map(d=>`<li><strong>${esc(d.title)}</strong><span>${esc(d.detail)}</span></li>`).join('')}</ul></div>`;
      return `<section>${opening}<div id="posts"><div class="post-filters" role="group" aria-label="按诉求筛选帖子">${filters}</div><div class="post-tools"><p class="post-count" id="post-count" role="status" aria-live="polite" aria-atomic="true">显示全部 ${orderedPostIds.length} 条帖子</p>${sortControl}</div><div class="card-grid share-grid" id="post-list" aria-describedby="post-count">${orderedPostIds.map(id=>card(id)).join('')}</div></div></section>`;
    }

    function thanksPage() {
      const thanks=data.thanks;
      const filters=[{id:'all',title:'全部支持'},...communityGroups].map(g=>`<button type="button" class="post-filter" data-community-filter="${esc(g.id)}" aria-pressed="${g.id==='all'}" aria-controls="supporter-list">${esc(g.title)}</button>`).join('');
      const record=id=>{
        const s=supporters.get(id);
        return `<article class="post-card" data-supporter-id="${esc(s.id)}">${communityPills(id)}<h3 class="ask">${esc(s.name)}</h3><p class="poster-role">${esc(s.role)}</p><p class="post-detail">${esc(s.summary)}</p>${s.source_note?`<p class="source-note">${esc(s.source_note)}</p>`:''}</article>`;
      };
      const posts=recommendedSupporters.filter(id=>supporters.get(id).post_id);
      const records=recommendedSupporters.filter(id=>!supporters.get(id).post_id);
      return intro(thanks.title,thanks.subtitle)+`<section id="community-posts"><div class="post-filters" role="group" aria-label="按社群筛选支持帖子">${filters}</div><div class="post-tools"><p class="post-count" id="thanks-order" role="status" aria-live="polite"></p>${sortControl}</div><div class="card-grid" id="supporter-list" aria-describedby="thanks-order">${posts.map(id=>{const s=supporters.get(id);return card(s.post_id,{supporter_id:id,name:s.name,role:s.role,detail:s.summary,additional_sources:s.additional_sources});}).join('')}</div></section><details class="context-details" id="support-records"><summary>更多现场与组织声援</summary><div><div class="card-grid">${records.map(record).join('')}</div></div></details>`;
    }

    function timelinePage() {
      const dateOrder=['11/25 夜','11/25-26','11/26','11/27-12/2','11/30','12/1','12/2','12/2、4','12/3','12/4','12/4 晚','12/5','12/14'];
      const events=data.timeline.groups.flatMap(g=>g.events.map(event=>({...event,category:g.title})));
      const dates=[...new Set(events.map(e=>e.date_label))].sort((a,b)=>dateOrder.indexOf(a)-dateOrder.indexOf(b));
      const history=dates.map(date=>`<section class="timeline-day"><h3 class="timeline-date">${esc(date)}</h3><div class="timeline-entries">${events.filter(e=>e.date_label===date).map(ev=>`<article class="timeline-event"><p class="event-category">${esc(ev.category)}</p><h4>${esc(ev.title)}</h4><p>${esc(ev.detail)}</p><div class="source-row">${sourceLink(ev.source_url,'来源 ↗',ev.id)}${(ev.additional_sources||[]).map(x=>sourceLink(x.url,x.label)).join('')}</div></article>`).join('')}</div></section>`).join('');
      return intro(data.timeline.title,data.timeline.context)+`<div class="case-dates"><p><strong>11/25</strong><span>下班途中遇袭</span></p><p><strong>12/4</strong><span>抢救九天后去世</span></p><p><strong>12/5</strong><span>跨桥声援游行</span></p></div><div class="timeline-list">${history}</div><details class="context-details evidence-details"><summary>相关影像</summary><div class="evidence-strip"><figure><img loading="lazy" src="assets/jacky.jpg" width="640" height="360" alt="梁杰才生前照"><figcaption>生前照：Jimmy Wu / ABC</figcaption></figure><figure><img loading="lazy" src="assets/incident.jpg" width="640" height="640" alt="地铁站袭击画面"><figcaption>地铁站袭击画面</figcaption></figure></div></details><aside class="next-page"><h3>从公共承诺到你的权利</h3><a href="literacy.html" class="button button-green">了解你的权利，追问具体责任</a></aside>`;
    }

    function literacyPage() {
      const l=data.literacy,m=data.milestones_context;
      const routes=[['案件与指控进展','检方 · 市法律局 · 法院','brooklyn-da'],['巡防、监控、及时通知','NYPD · MTA · 市府','nypd'],['改变少年司法制度','州议会 · 州长','state-legislature'],['家属赴美与联邦协助','国会议员办公室','federal-lawmakers']];
      return intro(l.title,l.subtitle)+`<nav class="literacy-directory" aria-label="按问题寻找责任方">${routes.map(([ask,who,id])=>`<a href="#${id}" data-track="section_click" data-item-id="${id}"><strong>${ask}</strong><span>${who}</span></a>`).join('')}</nav>`+l.groups.map(g=>`<section class="literacy-group"><div class="group-title"><h3>${esc(g.title)}</h3></div><div class="literacy-grid">${g.items.map(i=>`<article class="literacy-card" id="${esc(i.id)}"><h4>${esc(i.name)}</h4><p class="people">${esc(i.people)}</p><dl><div><dt>负责什么</dt><dd>${esc(i.role)}</dd></div><div><dt>具体追问</dt><dd>${esc(i.ask)}</dd></div></dl><details class="context-details"><summary>职责边界</summary><div><p>${esc(i.limit)}</p>${sources(i.sources)}</div></details></article>`).join('')}</div></section>`).join('')+`<section class="milestones-section" id="milestones">${intro('附录：继续跟进的政府行动','把公开表态变成能够核对的进展。')}<aside class="note-box official-note"><h3>已公开提出的诉求</h3><p>${esc(m.public_demands)}</p><p class="boundary-note">${esc(m.boundary_note)}</p></aside><div class="milestone-list">${data.milestones.map(x=>`<article class="milestone"><header><h3>${esc(x.title)}</h3><p class="owner">${esc(x.owner)}</p></header><div><p class="label">具体要求</p><p>${esc(x.ask)}</p></div><div><p class="label">怎样知道有进展</p><p>${esc(x.proof)}</p><div class="source-row">${sourceLink(x.source_url,'依据',x.id)}${(x.additional_sources||[]).filter(s=>s.url!==x.source_url).map(s=>sourceLink(s.url,s.label)).join('')}</div></div></article>`).join('')}</div><aside class="note-box"><h3>${esc(m.audit.title)}</h3><p>${esc(m.audit.detail)}</p>${sources([{url:m.audit.source_url,label:'审计原文'}])}</aside></section>`;
    }
    function mediaPage() {
      const coverage=data.media_coverage,m=data.context_notes.media,c=m.procedure_correction;
      const correction=`<details class="context-details media-context"><summary>CNN 程序表述：一项可核对的更正要求</summary><div><p>${esc(c.detail)}</p><p>${esc(c.ask)}</p>${sources(c.sources)}<p>${esc(m.evaluation)}</p></div></details>`;
      return intro(coverage.title,coverage.subtitle)+coverage.groups.map(g=>`<section class="coverage-group"><div class="group-title"><h3>${esc(g.title)}</h3></div><div class="card-grid">${g.articles.map(a=>`<article class="coverage-card" id="${esc(a.id)}"><div class="coverage-meta"><strong>${esc(a.outlet)}</strong><span>${esc(a.kind)}${a.date_label?' · '+esc(a.date_label):''}</span></div><h4>${esc(a.title)}</h4><p>${esc(a.summary)}</p><div class="source-row">${sourceLink(a.url,a.kind==='评论'?'阅读评论':a.kind==='现场发言'?'观看现场录像':a.kind==='X 报道帖'?'查看报道原帖':'阅读报道',a.id)}</div></article>`).join('')}</div></section>`).join('')+correction+`<aside class="next-page"><h3>对媒体的具体追问</h3><p>围绕措辞、事实更正与编辑标准，选择值得转发的 X 帖子。</p><a class="button button-green" href="index.html#filter-media">查看媒体问责帖子</a></aside>`;
    }
    const renderPage={share:sharePage,thanks:thanksPage,media:mediaPage,timeline:timelinePage,literacy:literacyPage};
    document.getElementById('page-content').innerHTML=(renderPage[page]||sharePage)();
    if(page==='share') {
      const cards=[...document.querySelectorAll('#post-list > .post-card')];
      const buttons=[...document.querySelectorAll('[data-post-filter]')];
      const count=document.getElementById('post-count');
      setShareFilter=(filter,{updateHash=false,trackEvent=false}={})=>{
        const option=filterOptions.find(f=>f.id===filter);
        if(!option)return;
        activeFilter=filter;
        const ranked=(filter==='all'?orderedPostIds:categories.get(filter)?.post_ids||[]).filter(id=>!communityPostIds.has(id));
        const visibleIds=sortedIds(ranked);
        const visibleSet=new Set(visibleIds);
        reorderCards(document.getElementById('post-list'),[...visibleIds,...orderedPostIds.filter(id=>!visibleSet.has(id))]);
        let visible=0;
        cards.forEach(card=>{
          card.hidden=filter!=='all'&&!membership.get(card.dataset.postId)?.has(filter);
          if(!card.hidden)visible++;
        });
        buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.postFilter===filter)));
        const orderLabel=sortMode==='views'?'浏览量优先':'综合推荐';
        count.textContent=(filter==='all'?`全部 ${visible} 条`:`${option.label} · ${visible} 条`)+` · ${orderLabel}`;
        if(updateHash)history.replaceState(null,'',filter==='all'?'#posts':'#filter-'+filter);
        if(trackEvent)track('filter_click',{filter_id:filter,visible_count:visible,total_count:cards.length});
      };
    }
    if(page==='thanks') {
      setCommunityFilter=(filter,{updateHash=false,trackEvent=false}={})=>{
        const group=communityGroups.find(g=>g.id===filter);
        if(filter!=='all'&&!group)return;
        activeFilter=filter;
        const selected=new Set(filter==='all'?recommendedSupporters:group.supporter_ids);
        const ranked=sortedIds(recommendedSupporters.filter(id=>supporters.get(id).post_id),id=>supporters.get(id).post_id);
        reorderCards(document.getElementById('supporter-list'),ranked.map(id=>supporters.get(id).post_id));
        let visible=0,recordCount=0;
        recommendedSupporters.forEach(id=>{
          const s=supporters.get(id);
          const el=s.post_id?document.querySelector(`#supporter-list [data-post-id="${s.post_id}"]`):document.querySelector(`#support-records [data-supporter-id="${s.id}"]`);
          el.hidden=!selected.has(id);
          if(!el.hidden){if(s.post_id)visible++;else recordCount++;}
        });
        document.querySelectorAll('[data-community-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.communityFilter===filter)));
        document.getElementById('thanks-order').textContent=`${filter==='all'?'全部':group.title} · ${visible} 条原帖 · ${sortMode==='views'?'浏览量优先':'综合推荐'}`;
        document.getElementById('support-records').hidden=recordCount===0;
        if(updateHash)history.replaceState(null,'',filter==='all'?'#community-posts':'#community-'+filter);
        if(trackEvent)track('filter_click',{filter_id:'community-'+filter,visible_count:visible});
      };
      document.querySelectorAll('[data-community-filter]').forEach(button=>button.addEventListener('click',()=>setCommunityFilter(button.dataset.communityFilter,{updateHash:true,trackEvent:true})));
      setCommunityFilter('all');
    }
    document.getElementById('post-sort')?.addEventListener('change',event=>{
      sortMode=event.target.value==='views'?'views':'recommended';
      if(page==='share')setShareFilter(activeFilter);
      if(page==='thanks')setCommunityFilter(activeFilter);
      track('sort_change',{sort_mode:sortMode,filter_id:activeFilter});
    });
  }

  fetch(page==='monitor'?'monitoring.json?check='+Math.floor(Date.now()/180000):'site-data.json'+(contentVersion?'?v='+encodeURIComponent(contentVersion):''),page==='monitor'?{cache:'no-store'}:{})
    .then(response=>{if(!response.ok)throw new Error('Content unavailable');return response.json();})
    .then(data=>{
      if(page==='monitor')monitorPage(data);else render(data);
      document.getElementById('loading').hidden=true;
      followHash({scroll:true});
    }).catch(()=>{
      document.getElementById('loading').innerHTML='<div class="error-box">内容暂时无法载入，请刷新页面重试。</div>';
    });
})();
