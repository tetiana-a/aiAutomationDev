(() => {
  'use strict';
  const id = 'G-KY1MXCHP4R', key = 'tk.ga4.v2';
  const copy = {
    en: ['Analytics settings','May Google Analytics use cookies to measure visits, page views and clicks on services, projects and contact links? Optional. Change your choice here anytime.','Allow','Decline','Privacy'],
    cs: ['Nastavení analytiky','Může Google Analytics používat cookies k měření návštěv, zobrazení stránek a kliknutí na služby, projekty a kontakty? Volbu můžete kdykoli změnit.','Povolit','Odmítnout','Soukromí'],
    uk: ['Налаштування аналітики','Дозволити Google Analytics використовувати файли cookie для підрахунку відвідувань, переглядів і кліків на послуги, проєкти та контакти? Вибір можна змінити будь-коли.','Дозволити','Відхилити','Конфіденційність'],
    ru: ['Настройки аналитики','Разрешить Google Analytics использовать cookie для подсчёта посещений, просмотров и кликов по услугам, проектам и контактам? Выбор можно изменить в любое время.','Разрешить','Отклонить','Конфиденциальность'],
    it: ['Preferenze analisi','Consentire a Google Analytics di usare cookie per misurare visite, visualizzazioni e clic su servizi, progetti e contatti? Puoi modificare la scelta in qualsiasi momento.','Consenti','Rifiuta','Privacy']
  };
  if (document.getElementById('tk-analytics')) return;
  const host = document.createElement('div');
  host.id = 'tk-analytics';
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
  :host{display:block;text-align:center;padding:12px;font:14px/1.5 system-ui;color:inherit}
  button,a{font:inherit;cursor:pointer;color:inherit;text-decoration:underline}
  button{background:none;border:0;padding:8px}
  section{position:fixed;bottom:12px;left:12px;box-sizing:border-box;width:min(380px,100vw - 24px);z-index:2147483640;padding:16px;background:#17171b;color:white;border:1px solid #888;border-radius:12px;text-align:left;box-shadow:0 6px 24px #0004}
  p{margin:0 0 8px}div{display:flex;gap:8px;margin-top:12px}
  div button{flex:1;border:1px solid #ccc;border-radius:6px;text-decoration:none}
  button:hover,button:focus-visible{outline:2px solid currentColor}
  </style><button aria-expanded="false"></button><section hidden><p></p><a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer"></a><div><button></button><button></button></div></section>`;
  const panel = root.querySelector('section'), [settings,yes,no] = root.querySelectorAll('button');
  function label(){
    const html=document.documentElement;
    const c=copy[html.dataset.lang]||copy[html.lang.split('-')[0]]||copy.en;
    [settings.textContent,root.querySelector('p').textContent,yes.textContent,no.textContent,root.querySelector('a').textContent]=c;
  }
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-lang']});
  function display(open){panel.hidden=!open;settings.setAttribute('aria-expanded',String(open))}
  settings.onclick=()=>{display(panel.hidden);if(!panel.hidden)yes.focus()};
  let active=false, choice;
  try {const x=JSON.parse(localStorage.getItem(key));if(x?.until>Date.now())choice=x.choice}catch{}
  if(!choice)try {
    const prior=JSON.parse(localStorage.getItem('tk.ga4.v1'));
    if(prior?.choice==='no' && prior.until>Date.now())choice='no';
  }catch{}
  function start(){
    if(active || location.hostname!=='tetianakotolup.com')return;
    active=true;
    window.dataLayer=window.dataLayer||[];
    function gtag(){window.dataLayer.push(arguments)}
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:document.referrer.split(/[?#]/)[0]});
    // Send only named actions, never contact URLs, query strings or message bodies.
    document.addEventListener('click', e => {
      if (e.defaultPrevented || window['ga-disable-'+id]) return;
      const link = e.target.closest?.('a[href]');
      if (!link) return;
      const u = new URL(link.href, location.href);
      const lang = document.documentElement.lang;
      const same = u.origin === location.origin;
      const service = /^\/(services|cs\/sluzby|uk\/posluhy|ru\/uslugi)\/$/;
      const project = /^\/(cases|cs\/pripadove-studie|uk\/keisy|ru\/keisy)\/[a-z0-9-]+\/$/;
      const channel = u.protocol === 'mailto:' ? 'email' :
        u.hostname === 'mail.google.com' ? 'gmail' :
        u.hostname === 'wa.me' && u.pathname === '/420608317700' ? 'whatsapp' :
        u.hostname === 't.me' && u.pathname === '/tetiana_kotolup' ? 'telegram' : '';
      let action;
      if (channel) action = 'contact_click';
      else if (!same || link.hasAttribute('hreflang')) return;
      else if (u.hash === '#contact') action = 'contact_open';
      else if (u.pathname === location.pathname) return;
      else if (service.test(u.pathname)) action = 'services_click';
      else if (project.test(u.pathname)) action = 'case_click';
      else return;
      gtag('event', action, {
        page_language: lang,
        source_section: project.test(location.pathname) ? 'case' : service.test(location.pathname) ? 'services' : 'portfolio',
        ...(channel ? {contact_method: channel} : {}),
        ...(action === 'case_click' ? {case_name: u.pathname.split('/').at(-2)} : {})
      });
    });
    document.addEventListener('portfolio:saved',()=>{
      if(!window['ga-disable-'+id]) gtag('event','generate_lead',{page_language:document.documentElement.lang});
    });
    const tag=document.createElement('script');
    tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(tag);
  }
  function save(value){
    try{localStorage.setItem(key,JSON.stringify({choice:value,until:Date.now()+15552000000}))}catch{}
    display(false);
    if(value==='yes')start();
    else {
      window['ga-disable-'+id]=true;
      for(const name of ['_ga','_ga_'+id.slice(2)])for(const domain of ['', '; Domain=tetianakotolup.com'])
        document.cookie=name+'=; Max-Age=0; Path=/'+domain;
      if(active)location.reload();
      else window['ga-disable-'+id]=false;
    }
  }
  yes.onclick=()=>save('yes');no.onclick=()=>save('no');
  if(choice==='yes')start();
  else if(choice!=='no')display(true);
  window.addEventListener('storage',e=>{if(e.key===key)location.reload()});
})();