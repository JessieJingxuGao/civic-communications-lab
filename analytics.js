'use strict';

(() => {
  if(document.body.dataset.page==='share'&&['#thanks','#timeline','#milestones'].includes(location.hash))return;
  const id=window.CIVIC_ANALYTICS?.measurementId||'';
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const enabled=/^G-[A-Z0-9]+$/.test(id)&&!local;
  window.civicTrack=(name,details={})=>{
    if(!enabled)return;
    const allowed=['nav_click','section_click','filter_click','sort_change','post_preview','post_click','profile_click','source_click','pdf_download','template_copy'];
    if(!allowed.includes(name))return;
    window.gtag('event',name,details);
  };
  if(!enabled)return;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments);};
  window.gtag('js',new Date());
  window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
  let referrer='';
  try{referrer=document.referrer?new URL(document.referrer).origin:'';}catch{}
  window.gtag('event','page_view',{page_title:document.title,page_location:location.origin+location.pathname,page_referrer:referrer});
  const script=document.createElement('script');
  script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
  document.head.append(script);
  const note=document.getElementById('analytics-note');
  if(note){note.textContent='本页使用 Google Analytics 记录浏览、导航与链接点击，用于了解内容使用情况。';note.hidden=false;}
})();
